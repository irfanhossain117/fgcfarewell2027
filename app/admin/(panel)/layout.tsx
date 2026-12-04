import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { isAdmin } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import AdminNav from "@/app/components/admin/AdminNav";
import ThemeToggle from "@/app/components/ThemeToggle";

export const metadata: Metadata = { title: "Admin", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  if (!(await isAdmin())) redirect("/admin/login");
  const s = await getSettings();
  return (
    <>
      <div className="admin-top">
        <div className="wrap">
          <b>{s.brand.name} · Admin</b>
          <span className="grow" />
          <Link href="/" target="_blank">View site ↗</Link>
          <ThemeToggle defaultMode={s.theme.defaultMode as "light" | "dark" | "system"} />
        </div>
      </div>
      <div className="admin-main">
        <div className="wrap admin-shell">
          <AdminNav />
          <div>{children}</div>
        </div>
      </div>
    </>
  );
}
