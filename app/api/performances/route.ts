import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { col, now } from "@/lib/firebase";
import { getSettings } from "@/lib/settings";
import { clientIp, rateLimit } from "@/lib/rateLimit";
import { cleanString } from "@/lib/validate";

const fail = (message: string, status = 400) => NextResponse.json({ ok: false, message }, { status });

export async function POST(req: Request) {
  if (!rateLimit("perf:" + clientIp(req), 8, 10 * 60_000)) return fail("Too many attempts. Please wait a few minutes.", 429);
  let b: Record<string, unknown>;
  try {
    b = await req.json();
  } catch {
    return fail("Invalid request.");
  }
  if (b.website) return NextResponse.json({ ok: true });
  const s = await getSettings();
  const name = cleanString(b.name, 120), roll = cleanString(b.roll, 30), dept = cleanString(b.dept, 60);
  const type = cleanString(b.type, 60), title = cleanString(b.title, 200), members = cleanString(b.members, 1000);
  if (!name || !roll || !dept || !type || !title) return fail("Please fill in all required fields.");
  if (!s.form.departments.includes(dept) || !s.form.performanceTypes.includes(type)) return fail("Invalid department or type.");
  try {
    const t = now();
    await col("performances").add({ name, roll, dept, type, title, members, status: "Pending", createdAt: t, updatedAt: t });
    revalidatePath("/performance");
    return NextResponse.json({ ok: true });
  } catch {
    return fail("Server error. Please try again in a moment.", 500);
  }
}
