import Link from "next/link";
import { col, rows } from "@/lib/firebase";
import { getSettings } from "@/lib/settings";
import { money } from "@/lib/siteConfig";

export const dynamic = "force-dynamic";

export default async function Overview() {
  const s = await getSettings();
  let total = 0, confirmed = 0, pending = 0, perfPending = 0, dbError = false;
  const byDept = new Map<string, number>();
  try {
    const regs = rows<{ status: string; dept: string }>(await col("registrations").select("status", "dept").get());
    for (const r of regs) {
      if (r.status !== "Rejected") {
        total += 1;
        byDept.set(r.dept, (byDept.get(r.dept) ?? 0) + 1);
      }
      if (r.status === "Confirmed") confirmed += 1;
      if (r.status === "Pending") pending += 1;
    }
    perfPending = (await col("performances").where("status", "==", "Pending").select().get()).size;
  } catch {
    dbError = true;
  }
  const kpis: [string, string | number][] = [
    ["Total registrations", total], ["Confirmed", confirmed], ["Pending payment", pending], ["Collected (confirmed × fee)", money(confirmed * Number(s.event.fee || 0))],
  ];
  return (
    <>
      <div className="admin-head"><h1>Overview</h1></div>
      {dbError && <div className="form-msg err" style={{ marginBottom: 16 }}>Database not reachable. Check the FIREBASE_* environment variables.</div>}
      <div className="kpi-grid">{kpis.map(([l, v]) => <div className="kpi" key={l}><b>{v}</b><span>{l}</span></div>)}</div>
      <div className="grid grid-3">
        {s.form.departments.map((d) => <div className="kpi" key={d}><b>{byDept.get(d) ?? 0}</b><span>{d} students</span></div>)}
      </div>
      <div className="card" style={{ marginTop: 16 }}>
        <h3>Quick actions</h3>
        <p style={{ marginBottom: 14 }}>{perfPending} performance {perfPending === 1 ? "entry is" : "entries are"} waiting for approval.</p>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <Link className="btn btn-primary btn-sm" href="/admin/registrations">Review payments</Link>
          <Link className="btn btn-ghost btn-sm" href="/admin/performances">Review performances</Link>
          <Link className="btn btn-ghost btn-sm" href="/admin/settings">Edit event details</Link>
          <a className="btn btn-ghost btn-sm" href="/api/admin/export">Download CSV</a>
        </div>
      </div>
    </>
  );
}
