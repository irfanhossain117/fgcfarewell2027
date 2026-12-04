import SiteHeader from "@/app/components/SiteHeader";
import SiteFooter from "@/app/components/SiteFooter";
import BottomNav from "@/app/components/BottomNav";
import NoticeBand from "@/app/components/NoticeBand";
import { getSettings } from "@/lib/settings";
import { getNotices } from "@/lib/data";

export const revalidate = 60;

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const [s, notices] = await Promise.all([getSettings(), getNotices()]);
  return (
    <>
      <SiteHeader s={s} />
      <NoticeBand items={notices} />
      <main>{children}</main>
      <SiteFooter s={s} />
      <BottomNav />
    </>
  );
}
