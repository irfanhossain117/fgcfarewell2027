import type { Metadata } from "next";
import SectionHead from "@/app/components/SectionHead";
import StatusForm from "@/app/components/StatusForm";
import { getSettings } from "@/lib/settings";
import { fmtDate } from "@/lib/siteConfig";

export const revalidate = 60;
export const metadata: Metadata = { title: "Check Status" };

export default async function StatusPage() {
  const s = await getSettings();
  return (
    <section>
      <div className="wrap">
        <SectionHead p={s.pages.status} />
        <StatusForm emptyText={s.pages.status.empty} eventDate={fmtDate(s.event.date)} eventTime={s.event.time} venue={s.event.venue} showQr={s.form.showTicketQr} />
      </div>
    </section>
  );
}
