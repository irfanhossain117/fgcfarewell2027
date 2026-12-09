import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { isAdmin } from "@/lib/auth";
import { COLLECTIONS, cleanInput, isCollectionKey, type CollectionConfig } from "@/lib/collections";
import { byNewest, byOrder, col, now, rows } from "@/lib/firebase";
import { createRegistration, RegistrationError } from "@/lib/registration";
import { getSettings } from "@/lib/settings";
import { isSameOriginRequest, originDenied } from "@/lib/security";
import { logAdminAction } from "@/lib/audit";

type Ctx = { params: Promise<{ collection: string }> };
const deny = () => NextResponse.json({ ok: false, message: "Unauthorized" }, { status: 401 });
const bad = (message: string, status = 400) => NextResponse.json({ ok: false, message }, { status });

export async function GET(_req: Request, { params }: Ctx) {
  if (!(await isAdmin())) return deny();
  const { collection } = await params;
  if (!isCollectionKey(collection)) return bad("Unknown collection", 404);
  const config: CollectionConfig = COLLECTIONS[collection];
  try {
    const list = rows<{ order?: number; createdAt?: string }>(await col(collection).limit(5000).get());
    return NextResponse.json({ ok: true, items: list.sort(config.orderable ? byOrder : byNewest) }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return bad("Database not reachable. Check the Firebase environment variables.", 500);
  }
}

export async function POST(req: Request, { params }: Ctx) {
  if (!isSameOriginRequest(req)) return originDenied();
  if (!(await isAdmin())) return deny();
  const { collection } = await params;
  if (!isCollectionKey(collection)) return bad("Unknown collection", 404);
  const body = await req.json().catch(() => null);
  const { data, error } = cleanInput(collection, body, true);
  if (error || !data) return bad(error ?? "Invalid data.");

  try {
    if (collection === "registrations") {
      const settings = await getSettings();
      if (!settings.form.departments.includes(data.dept)) return bad("Invalid department.");
      if (!settings.form.payMethods.includes(data.payMethod)) return bad("Invalid payment method.");
      if (data.shirt && !settings.form.shirtSizes.includes(data.shirt)) return bad("Invalid T-shirt size.");
      if (data.food && !settings.form.foods.includes(data.food)) return bad("Invalid food preference.");
      const created = await createRegistration({
        name: data.name,
        roll: data.roll,
        phone: data.phone,
        dept: data.dept,
        payMethod: data.payMethod,
        trx: data.trx,
        shirt: data.shirt,
        food: data.food,
        section: data.section,
        sender: data.sender,
        note: data.note,
        status: data.status,
      }, "admin");
      revalidatePath("/", "layout");
      return NextResponse.json({ ok: true, id: created.id, ticketCode: created.ticketCode });
    }

    const config: CollectionConfig = COLLECTIONS[collection];
    const timestamp = now();
    const doc: Record<string, unknown> = { ...data, createdAt: timestamp, updatedAt: timestamp };
    if (config.statuses && !doc.status) doc.status = "Pending";
    if (config.orderable) {
      const all = rows<{ order?: number }>(await col(collection).select("order").get());
      doc.order = all.reduce((max, item) => Math.max(max, item.order ?? -1), -1) + 1;
    }
    const ref = await col(collection).add(doc);
    await logAdminAction(req, { action: `${collection}.created`, entity: collection, recordId: ref.id, summary: `Created ${config.singular}` }).catch(() => {});
    revalidatePath("/", "layout");
    return NextResponse.json({ ok: true, id: ref.id });
  } catch (error) {
    if (error instanceof RegistrationError) return bad(error.message, error.status);
    return bad("Could not save. Check the Firebase connection.", 500);
  }
}
