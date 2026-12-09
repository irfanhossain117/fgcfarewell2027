import { db, MEDIA_COLLECTION, validId } from "@/lib/firebase";
import { IMAGE_TYPES } from "@/lib/media";

export const runtime = "nodejs";

/** Public: serves the small photos that were kept in Firestore (used only when Firebase Storage is not enabled). */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!validId(id)) return new Response("Not found", { status: 404 });
  try {
    const snap = await db().collection(MEDIA_COLLECTION).doc(id).get();
    const d = snap.data() as { data?: Buffer | Uint8Array; type?: string } | undefined;
    if (!d?.data || !d.type || !IMAGE_TYPES.includes(d.type)) return new Response("Not found", { status: 404 });
    return new Response(new Uint8Array(d.data), {
      headers: { "Content-Type": d.type, "Cache-Control": "public, max-age=31536000, immutable", "Content-Security-Policy": "default-src 'none'; sandbox" },
    });
  } catch {
    return new Response("Unavailable", { status: 503 });
  }
}
