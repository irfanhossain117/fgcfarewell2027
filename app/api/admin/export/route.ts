import { isAdmin } from "@/lib/auth";
import { byNewest, col, rows } from "@/lib/firebase";

const cols = ["name", "roll", "phone", "dept", "gender", "section", "ticketCode", "checkedInAt", "shirt", "food", "payMethod", "sender", "trx", "status", "note", "createdAt"] as const;
// Prefix risky leading characters so spreadsheets don't execute them as formulas.
const cell = (v: unknown) => {
  let s = v == null ? "" : String(v);
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
  return `"${s.replace(/"/g, '""')}"`;
};

export async function GET() {
  if (!(await isAdmin())) return new Response("Unauthorized", { status: 401 });
  const list = rows<Record<string, unknown> & { createdAt?: string }>(await col("registrations").get()).sort(byNewest);
  const csv = "\uFEFF" + [cols.join(","), ...list.map((r) => cols.map((c) => cell(r[c])).join(","))].join("\r\n");
  return new Response(csv, {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": 'attachment; filename="fgc-registrations.csv"' },
  });
}
