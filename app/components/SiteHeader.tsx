import Link from "next/link";
import NavLinks from "./NavLinks";
import { parseNav, type Settings } from "@/lib/siteConfig";

export default function SiteHeader({ s }: { s: Settings }) {
  return (
    <header className="site site-header">
      <div className="wrap nav">
        <Link className="brand" href="/">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={s.brand.logoUrl} alt={`${s.brand.name} logo`} />
          <span className="bt"><b>{s.brand.name}</b><span>{s.brand.subtitle}</span></span>
        </Link>
        <NavLinks links={parseNav(s.nav.links)} showToggle={s.theme.showToggle} defaultMode={s.theme.defaultMode as "light" | "dark" | "system"} />
      </div>
    </header>
  );
}
