import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { col, now, rows } from "@/lib/firebase";
import { getSettings } from "@/lib/settings";
import { isRegistrationOpen } from "@/lib/siteConfig";
import { clientIp, rateLimit } from "@/lib/rateLimit";
import { cleanString, normalizePhone } from "@/lib/validate";

const fail = (message: string, status = 400) => NextResponse.json({ ok: false, message }, { status });

export async function POST(req: Request) {
  if (!rateLimit("reg:" + clientIp(req), 8, 10 * 60_000)) return fail("Too many attempts. Please wait a few minutes.", 429);
  let b: Record<string, unknown>;
  try {
    b = await req.json();
  } catch {
    return fail("Invalid request.");
  }
  if (b.website) return NextResponse.json({ ok: true, id: "OK" }); // honeypot

  const s = await getSettings();
  if (!isRegistrationOpen(s)) return fail(s.form.closedMessage, 403);

  const name = cleanString(b.name, 120);
  const roll = cleanString(b.roll, 30);
  const dept = cleanString(b.dept, 60);
  const payMethod = cleanString(b.payMethod, 40);
  const phone = normalizePhone(cleanString(b.phone, 20));
  const sender = cleanString(b.sender, 20);
  const trx = cleanString(b.trx, 40).toUpperCase();
  const shirt = cleanString(b.shirt, 20);
  const food = cleanString(b.food, 40);

  if (!name || !roll || !dept || !payMethod) return fail("Please fill in all required fields.");
  if (!phone) return fail("Please enter a valid 11-digit mobile number (01XXXXXXXXX).");
  if (!s.form.departments.includes(dept)) return fail("Invalid department.");
  if (!s.form.payMethods.includes(payMethod)) return fail("Invalid payment method.");
  if (shirt && !s.form.shirtSizes.includes(shirt)) return fail("Invalid T-shirt size.");
  if (food && !s.form.foods.includes(food)) return fail("Invalid food preference.");
  if (payMethod.toLowerCase() !== "cash" && !trx) return fail("Please enter your Transaction ID, or choose Cash as the payment method.");

  try {
    const regs = col("registrations");
    const sameRoll = rows<{ status: string }>(await regs.where("roll", "==", roll).where("dept", "==", dept).get());
    if (sameRoll.some((r) => r.status !== "Rejected")) return fail(`This roll number is already registered in ${dept}. Use "Check Status" instead.`, 409);
    if (trx) {
      const sameTrx = rows<{ status: string }>(await regs.where("trx", "==", trx).get());
      if (sameTrx.some((r) => r.status !== "Rejected")) return fail("This Transaction ID has already been used.", 409);
    }
    const t = now();
    const ref = await regs.add({
      name, roll, phone, dept, payMethod, trx, shirt, food,
      section: cleanString(b.section, 20),
      sender: sender ? normalizePhone(sender) ?? sender : "",
      note: "", status: "Pending", createdAt: t, updatedAt: t,
    });
    revalidatePath("/", "layout");
    return NextResponse.json({ ok: true, id: ref.id.slice(0, 6).toUpperCase() });
  } catch {
    return fail("Server error. Please try again in a moment.", 500);
  }
}
