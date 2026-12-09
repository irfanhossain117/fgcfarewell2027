import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { getSettings } from "@/lib/settings";
import { isRegistrationOpen } from "@/lib/siteConfig";
import { clientIp, rateLimit } from "@/lib/rateLimit";
import { cleanString } from "@/lib/validate";
import { createRegistration, RegistrationError } from "@/lib/registration";

const fail = (message: string, status = 400) => NextResponse.json(
  { ok: false, message },
  { status, headers: { "Cache-Control": "no-store" } },
);

export async function POST(req: Request) {
  if (!(await rateLimit("reg:" + clientIp(req), 8, 10 * 60_000))) {
    return fail("Too many attempts. Please wait a few minutes.", 429);
  }

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return fail("Invalid request.");
  }
  if (body.website) {
    return NextResponse.json({ ok: true, id: "OK" }, { headers: { "Cache-Control": "no-store" } });
  }

  try {
    const settings = await getSettings();
    if (!isRegistrationOpen(settings)) return fail(settings.form.closedMessage, 403);

    const name = cleanString(body.name, 120);
    const roll = cleanString(body.roll, 30);
    const dept = cleanString(body.dept, 60);
    const payMethod = cleanString(body.payMethod, 40);
    const phone = cleanString(body.phone, 30);
    const sender = cleanString(body.sender, 30);
    const trx = cleanString(body.trx, 50);
    const shirt = cleanString(body.shirt, 20);
    const food = cleanString(body.food, 40);
    const section = cleanString(body.section, 20);

    if (!settings.form.departments.includes(dept)) return fail("Invalid department.");
    if (!settings.form.payMethods.includes(payMethod)) return fail("Invalid payment method.");
    if (shirt && !settings.form.shirtSizes.includes(shirt)) return fail("Invalid T-shirt size.");
    if (food && !settings.form.foods.includes(food)) return fail("Invalid food preference.");

    const created = await createRegistration({
      name, roll, dept, payMethod, phone, sender, trx, shirt, food, section,
      status: "Pending",
    });
    revalidatePath("/", "layout");
    return NextResponse.json(
      { ok: true, ticketCode: created.ticketCode, status: "Pending" },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    if (error instanceof RegistrationError) return fail(error.message, error.status);
    return fail("Server error. Please try again in a moment.", 500);
  }
}
