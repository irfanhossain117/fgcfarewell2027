import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { isAdmin } from "@/lib/auth";
import { COLLECTIONS, cleanInput, isCollectionKey, type CollectionConfig } from "@/lib/collections";
import { byNewest, byOrder, col, now, rows } from "@/lib/firebase";

type Ctx = { params: Promise<{ collection: string }> };
const deny = () => NextResponse.json({ ok: false, message: "Unauthorized" }, { status: 401 });
const bad = (message: string, status = 400) => NextResponse.json({ ok: false, message }, { status });

export async function GET(_req: Request, { params }: Ctx) {
  if (!(await isAdmin())) return deny();
  const { collection } = await params;
  if (!isCollectionKey(collection)) return bad("Unknown collection", 404);
  const cfg: CollectionConfig = COLLECTIONS[collection];
  try {
    const list = rows<{ order?: number; createdAt?: string }>(await col(collection).limit(5000).get());
    return NextResponse.json({ ok: true, items: list.sort(cfg.orderable ? byOrder : byNewest) });
  } catch {
    return bad("Database not reachable. Check the Firebase environment variables.", 500);
  }
}

export async function POST(req: Request, { params }: Ctx) {
  if (!(await isAdmin())) return deny();
  const { collection } = await params;
  if (!isCollectionKey(collection)) return bad("Unknown collection", 404);
  const { data, error } = cleanInput(collection, await req.json().catch(() => null), true);
  if (error || !data) return bad(error ?? "Invalid data.");
  const cfg: CollectionConfig = COLLECTIONS[collection];
  const t = now();
  const doc: Record<string, unknown> = { ...data, createdAt: t, updatedAt: t };
  if (cfg.statuses && !doc.status) doc.status = "Pending";
  try {
    if (cfg.orderable) {
      const all = rows<{ order?: number }>(await col(collection).select("order").get());
      doc.order = all.reduce((m, r) => Math.max(m, r.order ?? -1), -1) + 1;
    }
    await col(collection).add(doc);
  } catch {
    return bad("Could not save. Check the Firebase connection.", 500);
  }
  revalidatePath("/", "layout");
  return NextResponse.json({ ok: true });
}
