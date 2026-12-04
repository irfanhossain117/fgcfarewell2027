import { randomUUID } from "crypto";
import { bucket, bucketName, db, MEDIA_COLLECTION, now } from "@/lib/firebase";
import { IMAGE_TYPES, VIDEO_TYPES, MAX_IMAGE_BYTES, MAX_VIDEO_BYTES, type MediaKind } from "@/lib/media";

const EXT: Record<string, string> = {
  "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/gif": "gif", "image/avif": "avif",
  "video/mp4": "mp4", "video/webm": "webm", "video/quicktime": "mov",
};

export const kindOfType = (type: string): MediaKind | null =>
  IMAGE_TYPES.includes(type) ? "image" : VIDEO_TYPES.includes(type) ? "video" : null;

export const maxBytes = (type: string) => (VIDEO_TYPES.includes(type) ? MAX_VIDEO_BYTES : MAX_IMAGE_BYTES);

/** uploads/2026-12/ab12cd34-my-photo.jpg — safe, unique, always ends with the right extension. */
export function newPath(originalName: string, type: string): string {
  const base = originalName.replace(/\.[^.]+$/, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40) || "file";
  const month = new Date().toISOString().slice(0, 7);
  return `uploads/${month}/${randomUUID().slice(0, 8)}-${base}.${EXT[type] ?? "bin"}`;
}

export const isUploadPath = (p: unknown): p is string =>
  typeof p === "string" && /^uploads\/\d{4}-\d{2}\/[a-z0-9][a-z0-9.-]{0,80}$/.test(p) && !p.includes("..");

/** Public link in the same format the Firebase client SDK produces (works without making the bucket public). */
export function downloadUrl(path: string, token: string): string {
  return `https://firebasestorage.googleapis.com/v0/b/${bucketName()}/o/${encodeURIComponent(path)}?alt=media&token=${token}`;
}

/** Check the real file signature so a renamed file can't pass as an image. */
export function looksLikeImage(buf: Buffer, type: string): boolean {
  const hex = (a: number, b: number) => buf.subarray(a, b).toString("hex");
  switch (type) {
    case "image/jpeg": return hex(0, 3) === "ffd8ff";
    case "image/png": return hex(0, 8) === "89504e470d0a1a0a";
    case "image/gif": return buf.subarray(0, 3).toString("ascii") === "GIF";
    case "image/webp": return buf.subarray(0, 4).toString("ascii") === "RIFF" && buf.subarray(8, 12).toString("ascii") === "WEBP";
    case "image/avif": return buf.subarray(4, 8).toString("ascii") === "ftyp";
    default: return false;
  }
}

/** Upload a small file straight from the server. Throws if Firebase Storage is not usable. */
export async function saveToStorage(buf: Buffer, name: string, type: string): Promise<string> {
  const path = newPath(name, type);
  const token = randomUUID();
  await bucket().file(path).save(buf, {
    resumable: false,
    contentType: type,
    metadata: { cacheControl: "public, max-age=31536000, immutable", metadata: { firebaseStorageDownloadTokens: token } },
  });
  return downloadUrl(path, token);
}

/** Fallback for small images when Firebase Storage is not enabled: keep the bytes in Firestore. */
export async function saveToFirestore(buf: Buffer, type: string): Promise<string> {
  const ref = await db().collection(MEDIA_COLLECTION).add({ data: buf, type, size: buf.length, createdAt: now() });
  return `/api/media/${ref.id}`;
}

export async function storageReady(): Promise<boolean> {
  try {
    const [exists] = await bucket().exists();
    return exists;
  } catch {
    return false;
  }
}

let corsChecked = false;
/** Browsers upload big videos straight to the bucket, which needs a CORS rule. Added once, only if the bucket has none. */
export async function ensureCors(): Promise<void> {
  if (corsChecked) return;
  try {
    const [meta] = await bucket().getMetadata();
    if (!Array.isArray(meta.cors) || meta.cors.length === 0) {
      await bucket().setMetadata({ cors: [{ origin: ["*"], method: ["PUT", "GET", "HEAD", "OPTIONS"], responseHeader: ["Content-Type", "x-goog-resumable"], maxAgeSeconds: 3600 }] });
    }
    corsChecked = true;
  } catch {
    /* no permission to read/set CORS — the upload itself will tell the admin what to do */
  }
}

/** One-time link the browser PUTs the file to (valid 20 minutes, locked to one path + content type). */
export async function signedUploadUrl(path: string, type: string): Promise<string> {
  const [url] = await bucket().file(path).getSignedUrl({ version: "v4", action: "write", expires: Date.now() + 20 * 60_000, contentType: type });
  return url;
}

/** After a direct upload: verify the file, give it a public download token, return its link. */
export async function finalizeUpload(path: string): Promise<{ url: string; kind: MediaKind }> {
  const file = bucket().file(path);
  const [meta] = await file.getMetadata();
  const type = String(meta.contentType ?? "");
  const kind = kindOfType(type);
  const size = Number(meta.size ?? 0);
  if (!kind || size > maxBytes(type)) {
    await file.delete().catch(() => {});
    throw new Error("That file type or size is not allowed.");
  }
  const token = randomUUID();
  await file.setMetadata({ cacheControl: "public, max-age=31536000, immutable", metadata: { firebaseStorageDownloadTokens: token } });
  return { url: downloadUrl(path, token), kind };
}

/** Best-effort cleanup when a gallery item is deleted. Never throws. */
export async function deleteByUrl(url: string | undefined): Promise<void> {
  if (!url) return;
  try {
    const m = url.match(/^\/api\/media\/([A-Za-z0-9_-]{1,40})$/);
    if (m) return void (await db().collection(MEDIA_COLLECTION).doc(m[1]).delete());
    const prefix = `https://firebasestorage.googleapis.com/v0/b/${bucketName()}/o/`;
    if (url.startsWith(prefix)) {
      const path = decodeURIComponent(url.slice(prefix.length).split("?")[0]);
      if (isUploadPath(path)) await bucket().file(path).delete({ ignoreNotFound: true });
    }
  } catch {
    /* ignore */
  }
}
