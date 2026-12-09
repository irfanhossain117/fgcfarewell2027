import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/auth";
import { isSameOriginRequest, originDenied } from "@/lib/security";
import { bucketName } from "@/lib/firebase";
import { ensureCors, kindOfType, maxBytes, newPath, signedUploadUrl, storageReady } from "@/lib/storage";

export const runtime = "nodejs";

const bad = (message: string, status = 400) => NextResponse.json({ ok: false, message }, { status });

/** Step 1 of a big (video) upload: hand the browser a short-lived link to upload straight to Firebase Storage. */
export async function POST(req: Request) {
  if (!isSameOriginRequest(req)) return originDenied();
  if (!(await isAdmin())) return bad("Unauthorized", 401);
  const b = (await req.json().catch(() => null)) as { name?: unknown; type?: unknown; size?: unknown } | null;
  const name = typeof b?.name === "string" ? b.name : "file";
  const type = typeof b?.type === "string" ? b.type : "";
  const size = Number(b?.size ?? 0);
  if (!kindOfType(type)) return bad("Allowed files: JPG, PNG, WebP, GIF, AVIF photos and MP4, WebM, MOV videos.");
  if (!(size > 0) || size > maxBytes(type)) return bad(`File is too large. Limit is ${Math.round(maxBytes(type) / 1048576)} MB.`, 413);

  if (!(await storageReady())) {
    return bad(
      `Videos need Firebase Storage, and the bucket "${bucketName()}" was not found. Open Firebase Console → Build → Storage → Get started (this may need the Blaze plan). If your bucket has a different name, set FIREBASE_STORAGE_BUCKET. Until then you can paste a YouTube link instead.`,
      503,
    );
  }
  await ensureCors();
  try {
    const path = newPath(name, type);
    return NextResponse.json({ ok: true, path, contentType: type, uploadUrl: await signedUploadUrl(path, type) });
  } catch {
    return bad("Could not prepare the upload. Check the Firebase service account permissions.", 500);
  }
}
