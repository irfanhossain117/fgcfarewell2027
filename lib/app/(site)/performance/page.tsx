import type { Metadata } from "next";
import SectionHead from "@/app/components/SectionHead";
import PerformanceForm from "@/app/components/PerformanceForm";
import Empty from "@/app/components/Empty";
import { getSettings } from "@/lib/settings";
import { getApprovedPerformances } from "@/lib/data";

export const revalidate = 60;
export const metadata: Metadata = { title: "Performance" };

export default async function PerformancePage() {
  const [s, approved] = await Promise.all([getSettings(), getApprovedPerformances()]);
  return (
    <section style={{ background: "var(--bg2)", borderBottom: "1px solid var(--line)" }}>
      <div className="wrap">
        <SectionHead p={s.pages.performance} />
        <div className="split">
          <PerformanceForm departments={s.form.departments} types={s.form.performanceTypes} />
          <div className="card">
            <h3>Approved performances</h3>
            <p style={{ marginBottom: 14 }}>Only students with a confirmed registration can submit a proposal. Approved entries are listed here and added to the program.</p>
            {approved.length ? approved.map((p) => (
              <div key={p.id} style={{ padding: "10px 0", borderBottom: "1px solid var(--line)" }}>
                <b>{p.title}</b>
                <span style={{ color: "var(--faint)", fontSize: 13, display: "block" }}>{p.type} — {p.name} ({p.dept})</span>
              </div>
            )) : <Empty card={false} title="Nothing approved yet" text={s.pages.performance.empty} />}
          </div>
        </div>
      </div>
    </section>
  );
}
