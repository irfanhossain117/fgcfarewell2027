import type { Metadata } from "next";
import SectionHead from "@/app/components/SectionHead";
import StatusForm from "@/app/components/StatusForm";
import { getSettings } from "@/lib/settings";

export const revalidate = 60;
export const metadata: Metadata = { title: "Check Status" };

export default async function StatusPage() {
  const s = await getSettings();
  return (
    <section>
      <div className="wrap">
        <SectionHead p={s.pages.status} />
        <StatusForm emptyText={s.pages.status.empty} />
      </div>
    </section>
  );
}
