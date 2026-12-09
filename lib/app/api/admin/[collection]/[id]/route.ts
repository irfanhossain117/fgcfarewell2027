import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { isAdmin } from "@/lib/auth";
import { COLLECTIONS, cleanInput, isCollectionKey, type CollectionConfig } from "@/lib/collections";
import { byOrder, col, db, now, rows, validId } from "@/lib/firebase";
import { checkInRegistration, deleteRegistration, ensureTicketCode, RegistrationError, updateRegistration } from "@/lib/registration";
import { deleteByUrl } from "@/lib/storage";
import { isSameOriginRequest, originDenied } from "@/lib/security";
import { logAdminAction } from "@/lib/audit";

type Ctx = { params: Promise<{ collection: string; id: string }> };
const bad = (message: string, status = 400) => NextResponse.json({ ok: false, message }, { status });

export async function PATCH(req: Request, { params }: Ctx) {
  if (!isSameOriginRequest(req)) return originDenied();
  if (!(await isAdmin())) return bad("Unauthorized", 401);
  const { collection, id } = await params;
  if (!isCollectionKey(collection) || !validId(id)) return bad("Not found", 404);
  const config: CollectionConfig = COLLECTIONS[collection];
  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;

  try {
    if (collection === "registrations" && body?.action === "issue-ticket") {
      const ticketCode = await ensureTicketCode(id, "admin");
      revalidatePath("/", "layout");
      return NextResponse.json({ ok: true, ticketCode });
    }
    if (collection === "registrations" && body?.action === "check-in") {
      await checkInRegistration(id);
      revalidatePath("/", "layout");
      return NextResponse.json({ ok: true });
    }

    if (body && (body.move === "up" || body.move === "down") && config.orderable) {
      const list = rows<{ id: string; order?: number; createdAt?: string }>(await col(collection).get()).sort(byOrder);
      const ids = list.map((item) => item.id);
      const index = ids.indexOf(id);
      const next = body.move === "up" ? index - 1 : index + 1;
      if (index >= 0 && next >= 0 && next < ids.length) {
        [ids[index], ids[next]] = [ids[next], ids[index]];
        const batch = db().batch();
        ids.forEach((itemId, order) => batch.update(col(collection).doc(itemId), { order }));
        await batch.commit();
      }
    } else {
      const { data, error } = cleanInput(collection, body, false);
      if (error || !data) return bad(error ?? "Invalid data.");
      if (collection === "registrations") {
        await updateRegistration(id, data);
      } else {
        await col(collection).doc(id).update({ ...data, updatedAt: now() });
        await logAdminAction(req, { action: `${collection}.updated`, entity: collection, recordId: id, summary: `Updated ${config.singular}` }).catch(() => {});
      }
    }
  } catch (error) {
    if (error instanceof RegistrationError) return bad(error.message, error.status);
    return bad("Could not update. The item may have been deleted.", 404);
  }
  revalidatePath("/", "layout");
  return NextResponse.json({ ok: true });
}

export async function DELETE(req: Request, { params }: Ctx) {
  if (!isSameOriginRequest(req)) return originDenied();
  if (!(await isAdmin())) return bad("Unauthorized", 401);
  const { collection, id } = await params;
  if (!isCollectionKey(collection) || !validId(id)) return bad("Not found", 404);
  try {
    if (collection === "registrations") {
      await deleteRegistration(id);
    } else {
      if (collection === "photos") {
        const snap = await col(collection).doc(id).get();
        await deleteByUrl((snap.data() as { url?: string } | undefined)?.url);
      }
      await col(collection).doc(id).delete();
      await logAdminAction(req, { action: `${collection}.deleted`, entity: collection, recordId: id, summary: `Deleted ${COLLECTIONS[collection].singular}` }).catch(() => {});
    }
  } catch {
    return bad("Could not delete. Check the Firebase connection.", 500);
  }
  revalidatePath("/", "layout");
  return NextResponse.json({ ok: true });
}
