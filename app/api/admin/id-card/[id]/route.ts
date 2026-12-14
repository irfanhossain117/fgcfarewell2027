import { isAdmin } from "@/lib/auth";
import { col, validId } from "@/lib/firebase";
import { readIdCard } from "@/lib/idCard";
import { logAdminAction } from "@/lib/audit";

export const runtime = "nodejs";

/** Admin only: shows the ID card photo a student submitted when registering. Never cached, never public. */
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await isAdmin())) return new Response("Unauthorized", { status: 401 });
  const { id } = await params;
  if (!validId(id)) return new Response("Not found", { status: 404 });
  try {
    const reg = await col("registrations").doc(id).get();
    const cardId = reg.data()?.idCardId;
    const buf = typeof cardId === "string" ? await readIdCard(cardId) : null;
    if (!buf) return new Response("No ID card photo for this registration.", { status: 404 });
    await logAdminAction(req, { action: "idcard.viewed", entity: "registration", recordId: id, summary: "Viewed submitted ID card photo" }).catch(() => {});
    return new Response(new Uint8Array(buf), {
      headers: {
        "Content-Type": "image/jpeg",
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
        "Content-Security-Policy": "default-src 'none'; sandbox",
      },
    });
  } catch {
    return new Response("Unavailable", { status: 503 });
  }
}
