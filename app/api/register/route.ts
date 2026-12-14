import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { getSettings } from "@/lib/settings";
import { isRegistrationOpen } from "@/lib/siteConfig";
import { clientIp, rateLimit } from "@/lib/rateLimit";
import { cleanString, submittedTooFast } from "@/lib/validate";
import { createRegistration, RegistrationError } from "@/lib/registration";
import { deleteIdCard, parseIdPhoto, saveIdCard } from "@/lib/idCard";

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

  if (submittedTooFast(body)) return fail("Please take a moment to check your details, then submit again.");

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
    const gender = cleanString(body.gender, 20);

    if (!settings.form.departments.includes(dept)) return fail("Invalid department.");
    if (settings.form.genders.length && !settings.form.genders.includes(gender)) return fail("Please select your gender.");
    if (settings.form.sections.length && section && !settings.form.sections.includes(section)) return fail("Invalid section.");
    if (!settings.form.payMethods.includes(payMethod)) return fail("Invalid payment method.");
    if (shirt && !settings.form.shirtSizes.includes(shirt)) return fail("Invalid T-shirt size.");
    if (food && !settings.form.foods.includes(food)) return fail("Invalid food preference.");

    // The ID card photo is optional: nothing sent means nothing stored.
    const rawPhoto = typeof body.idPhoto === "string" ? body.idPhoto : "";
    let idCardId: string | undefined;
    if (rawPhoto) {
      const photo = parseIdPhoto(rawPhoto);
      if (!photo) return fail("That ID card photo could not be used. Choose another photo, or leave it empty (it is optional).");
      idCardId = await saveIdCard(photo);
    }
    let created;
    try {
      created = await createRegistration({
        name, roll, dept, payMethod, phone, sender, trx, shirt, food,
        section: settings.form.sections.length ? section : "", gender,
        status: "Pending",
      }, "public", idCardId ? { idCardId } : {});
    } catch (error) {
      await deleteIdCard(idCardId); // don't keep a photo for a registration that was refused
      throw error;
    }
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
