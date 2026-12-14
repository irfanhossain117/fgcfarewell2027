import SiteHeader from "@/app/components/SiteHeader";
import SiteFooter from "@/app/components/SiteFooter";
import BottomNav from "@/app/components/BottomNav";
import CountdownBar from "@/app/components/CountdownBar";
import NoticeBand from "@/app/components/NoticeBand";
import { getSettings } from "@/lib/settings";
import { getNotices } from "@/lib/data";
import { eventTarget, isRegistrationOpen } from "@/lib/siteConfig";

export const revalidate = 60;

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const [s, notices] = await Promise.all([getSettings(), getNotices()]);
  return (
    <>
      <CountdownBar target={eventTarget(s.event)} registerOpen={isRegistrationOpen(s)} />
      <SiteHeader s={s} />
      <NoticeBand items={notices} />
      <main>{children}</main>
      <SiteFooter />
      <BottomNav />
    </>
  );
}
