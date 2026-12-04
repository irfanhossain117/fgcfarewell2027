import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { isAdmin } from "@/lib/auth";
import { COLLECTIONS, cleanInput, isCollectionKey, type CollectionConfig } from "@/lib/collections";
import { byOrder, col, db, now, rows, validId } from "@/lib/firebase";
import { deleteByUrl } from "@/lib/storage";

type Ctx = { params: Promise<{ collection: string; id: string }> };
const bad = (message: string, status = 400) => NextResponse.json({ ok: false, message }, { status });

export async function PATCH(req: Request, { params }: Ctx) {
  if (!(await isAdmin())) return bad("Unauthorized", 401);
  const { collection, id } = await params;
  if (!isCollectionKey(collection) || !validId(id)) return bad("Not found", 404);
  const cfg: CollectionConfig = COLLECTIONS[collection];
  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  try {
    if (body && (body.move === "up" || body.move === "down") && cfg.orderable) {
      const list = rows<{ order?: number; createdAt?: string }>(await col(collection).get()).sort(byOrder);
      const ids = list.map((d) => (d as unknown as { id: string }).id);
      const i = ids.indexOf(id);
      const j = body.move === "up" ? i - 1 : i + 1;
      if (i >= 0 && j >= 0 && j < ids.length) {
        [ids[i], ids[j]] = [ids[j], ids[i]];
        const batch = db().batch();
        ids.forEach((x, order) => batch.update(col(collection).doc(x), { order }));
        await batch.commit();
      }
    } else {
      const { data, error } = cleanInput(collection, body, false);
      if (error || !data) return bad(error ?? "Invalid data.");
      await col(collection).doc(id).update({ ...data, updatedAt: now() });
    }
  } catch {
    return bad("Could not update. The item may have been deleted.", 404);
  }
  revalidatePath("/", "layout");
  return NextResponse.json({ ok: true });
}

export async function DELETE(_req: Request, { params }: Ctx) {
  if (!(await isAdmin())) return bad("Unauthorized", 401);
  const { collection, id } = await params;
  if (!isCollectionKey(collection) || !validId(id)) return bad("Not found", 404);
  try {
    if (collection === "photos") {
      // Also remove the uploaded file so deleted photos / videos don't keep using storage.
      const snap = await col(collection).doc(id).get();
      await deleteByUrl((snap.data() as { url?: string } | undefined)?.url);
    }
    await col(collection).doc(id).delete();
  } catch {
    return bad("Could not delete. Check the Firebase connection.", 500);
  }
  revalidatePath("/", "layout");
  return NextResponse.json({ ok: true });
}
