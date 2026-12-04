/** Browser-only upload helpers used by the admin panel. */
import { IMAGE_TYPES, MAX_FIRESTORE_IMAGE, MAX_IMAGE_BYTES, MAX_SERVER_UPLOAD, MAX_VIDEO_BYTES, VIDEO_TYPES, type MediaKind } from "@/lib/media";

export type Uploaded = { url: string; kind: MediaKind };

const BY_EXT: Record<string, string> = {
  jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp", gif: "image/gif", avif: "image/avif",
  mp4: "video/mp4", m4v: "video/mp4", webm: "video/webm", mov: "video/quicktime",
};

/** Some browsers leave file.type empty (e.g. .mov) — fall back to the extension. */
export function typeOf(file: File): string {
  return file.type || BY_EXT[file.name.split(".").pop()?.toLowerCase() ?? ""] || "";
}

export const isAcceptedFile = (file: File, accept: "image" | "media") => {
  const t = typeOf(file);
  return IMAGE_TYPES.includes(t) || (accept === "media" && VIDEO_TYPES.includes(t));
};

/** Shrink a photo in the browser so uploads are fast and fit every storage option. */
async function shrink(file: File, maxDim: number, quality: number): Promise<Blob> {
  let bmp: ImageBitmap;
  try {
    bmp = await createImageBitmap(file);
  } catch {
    throw new Error("This photo could not be read. Try saving it as JPG or PNG first.");
  }
  const scale = Math.min(1, maxDim / Math.max(bmp.width, bmp.height));
  const w = Math.max(1, Math.round(bmp.width * scale));
  const h = Math.max(1, Math.round(bmp.height * scale));
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Your browser could not process this photo.");
  ctx.fillStyle = "#fff"; // JPEG has no transparency
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(bmp, 0, 0, w, h);
  bmp.close();
  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Could not process this photo."))), "image/jpeg", quality));
}

async function prepareImage(file: File, keepPng: boolean): Promise<File> {
  const type = typeOf(file);
  if (type === "image/gif") return file; // keep animation
  if (type === "image/png" && keepPng && file.size <= MAX_FIRESTORE_IMAGE) return file; // logos keep transparency
  if (file.size <= 300 * 1024 && type !== "image/png") return file; // already small
  let blob: Blob | null = null;
  for (const [dim, q] of [[2000, 0.85], [1700, 0.78], [1400, 0.7], [1100, 0.62]] as const) {
    blob = await shrink(file, dim, q);
    if (blob.size <= MAX_FIRESTORE_IMAGE) break;
  }
  if (!blob) throw new Error("Could not process this photo.");
  return new File([blob], file.name.replace(/\.[^.]+$/, "") + ".jpg", { type: "image/jpeg" });
}

type XhrResult = { status: number; text: string };

function send(method: string, url: string, body: XMLHttpRequestBodyInit, headers: Record<string, string>, onProgress: (pct: number) => void): Promise<XhrResult> {
  return new Promise((resolve) => {
    const x = new XMLHttpRequest();
    x.open(method, url);
    for (const [k, v] of Object.entries(headers)) x.setRequestHeader(k, v);
    x.upload.onprogress = (e) => e.lengthComputable && onProgress(Math.round((e.loaded / e.total) * 100));
    x.onload = () => resolve({ status: x.status, text: x.responseText });
    x.onerror = () => resolve({ status: 0, text: "" });
    x.ontimeout = () => resolve({ status: 0, text: "" });
    x.send(body);
  });
}

const parse = (text: string): { ok?: boolean; message?: string; url?: string; kind?: MediaKind; path?: string; uploadUrl?: string; contentType?: string } => {
  try { return JSON.parse(text); } catch { return {}; }
};

async function viaStorageDirect(file: File, type: string, onProgress: (pct: number) => void): Promise<Uploaded> {
  const signRes = await fetch("/api/admin/upload/sign", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name: file.name, type, size: file.size }),
  });
  const sign = parse(await signRes.text());
  if (signRes.status === 401) { window.location.href = "/admin/login"; throw new Error("Please log in again."); }
  if (!signRes.ok || !sign.ok || !sign.uploadUrl || !sign.path) throw new Error(sign.message ?? "Could not start the upload.");

  const put = await send("PUT", sign.uploadUrl, file, { "Content-Type": sign.contentType ?? type }, (p) => onProgress(Math.min(98, p)));
  if (put.status === 0) throw new Error("Could not reach Firebase Storage. The bucket probably needs a CORS rule — see “Photos & videos” in the README.");
  if (put.status < 200 || put.status >= 300) throw new Error(`Firebase Storage refused the upload (code ${put.status}).`);

  const doneRes = await fetch("/api/admin/upload/complete", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ path: sign.path }) });
  const done = parse(await doneRes.text());
  if (!doneRes.ok || !done.ok || !done.url) throw new Error(done.message ?? "Upload finished but could not be verified.");
  onProgress(100);
  return { url: done.url, kind: done.kind ?? "video" };
}

/** Upload one photo or video. Throws Error with a message that is safe to show to the admin. */
export async function uploadFile(file: File, onProgress: (pct: number) => void, opts: { keepPng?: boolean } = {}): Promise<Uploaded> {
  const type = typeOf(file);
  if (VIDEO_TYPES.includes(type)) {
    if (file.size > MAX_VIDEO_BYTES) throw new Error(`Video is too large (limit ${Math.round(MAX_VIDEO_BYTES / 1048576)} MB).`);
    return viaStorageDirect(file, type, onProgress);
  }
  if (!IMAGE_TYPES.includes(type)) throw new Error("Unsupported file. Use JPG, PNG, WebP, GIF, MP4, WebM or MOV.");
  if (file.size > MAX_IMAGE_BYTES) throw new Error(`Photo is too large (limit ${Math.round(MAX_IMAGE_BYTES / 1048576)} MB).`);

  const img = await prepareImage(file, !!opts.keepPng);
  if (img.size > MAX_SERVER_UPLOAD) return viaStorageDirect(img, typeOf(img), onProgress); // big animated GIFs

  const form = new FormData();
  form.append("file", img);
  const res = await send("POST", "/api/admin/upload", form, {}, onProgress);
  if (res.status === 401) { window.location.href = "/admin/login"; throw new Error("Please log in again."); }
  const json = parse(res.text);
  if (res.status === 0) throw new Error("Network error. Check your connection and try again.");
  if (res.status === 413) throw new Error("This photo is too large to upload.");
  if (!json.ok || !json.url) throw new Error(json.message ?? "Upload failed.");
  onProgress(100);
  return { url: json.url, kind: "image" };
}

/** Collect files from a drop event, including whole folders. */
export async function filesFromDrop(dt: DataTransfer): Promise<File[]> {
  const items = Array.from(dt.items ?? []);
  const entries = items.map((i) => (typeof i.webkitGetAsEntry === "function" ? i.webkitGetAsEntry() : null));
  if (!entries.length || entries.some((e) => !e)) return Array.from(dt.files);

  const out: File[] = [];
  const walk = async (entry: FileSystemEntry): Promise<void> => {
    if (entry.isFile) {
      const f = await new Promise<File | null>((res) => (entry as FileSystemFileEntry).file(res, () => res(null)));
      if (f) out.push(f);
    } else if (entry.isDirectory) {
      const reader = (entry as FileSystemDirectoryEntry).createReader();
      for (;;) {
        const batch = await new Promise<FileSystemEntry[]>((res) => reader.readEntries(res, () => res([])));
        if (!batch.length) break;
        for (const e of batch) await walk(e);
      }
    }
  };
  for (const e of entries) if (e) await walk(e);
  return out;
}
