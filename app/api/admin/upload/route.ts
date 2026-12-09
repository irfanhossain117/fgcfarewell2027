import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/auth";
import { isSameOriginRequest, originDenied } from "@/lib/security";
import { IMAGE_TYPES, MAX_FIRESTORE_IMAGE, MAX_SERVER_UPLOAD } from "@/lib/media";
import { looksLikeImage, saveToFirestore, saveToStorage } from "@/lib/storage";

export const runtime = "nodejs";

const bad = (message: string, status = 400) => NextResponse.json({ ok: false, message }, { status });

/**
 * Photos (small, after the browser has shrunk them) are sent here as multipart form data.
 * They go to Firebase Storage; if Storage is not enabled yet they are kept in Firestore instead.
 */
export async function POST(req: Request) {
  if (!isSameOriginRequest(req)) return originDenied();
  if (!(await isAdmin())) return bad("Unauthorized", 401);
  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return bad("Invalid upload.");
  }
  const file = form.get("file");
  if (!(file instanceof File)) return bad("No file received.");
  if (!IMAGE_TYPES.includes(file.type)) return bad("Only JPG, PNG, WebP, GIF or AVIF photos can be uploaded here.");
  if (file.size > MAX_SERVER_UPLOAD) return bad("This photo is too large to upload. Choose a smaller one.", 413);

  const buf = Buffer.from(await file.arrayBuffer());
  if (!looksLikeImage(buf, file.type)) return bad("This file is not a valid image.");

  try {
    return NextResponse.json({ ok: true, url: await saveToStorage(buf, file.name, file.type), kind: "image", via: "storage" });
  } catch {
    // Storage not enabled (or no permission) → keep small photos in the database so uploads still work.
    if (buf.length > MAX_FIRESTORE_IMAGE) {
      return bad("Firebase Storage is not enabled, and this photo is too big to keep in the database. Enable Storage in the Firebase console or use a smaller photo.", 503);
    }
    try {
      return NextResponse.json({ ok: true, url: await saveToFirestore(buf, file.type), kind: "image", via: "database" });
    } catch {
      return bad("Could not save the photo. Check the Firebase connection.", 500);
    }
  }
}
