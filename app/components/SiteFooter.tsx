import Link from "next/link";
import { parseNav, type Settings } from "@/lib/siteConfig";

export default function SiteFooter({ s }: { s: Settings }) {
  return (
    <footer>
      <div className="wrap">
        <div className="foot-brand">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={s.brand.logoUrl} alt="" />
          <div>
            <h3 style={{ marginBottom: 4 }}>{s.brand.name}</h3>
            <span className="gold-rule" aria-hidden="true" />
            <p style={{ margin: "10px 0 0" }}>{s.footer.about}<br />{s.brand.estd}</p>
          </div>
        </div>
        <div>
          <h3>Departments</h3>
          <div className="foot-chips">{s.hero.chips.map((c) => <span key={c}>{c}</span>)}</div>
        </div>
        <div>
          <h3>Quick links</h3>
          <ul>{parseNav(s.nav.links).map((l) => <li key={l.href}><Link href={l.href}>{l.label} →</Link></li>)}</ul>
        </div>
      </div>
      <div className="wrap copyright">{s.footer.copyright}</div>
    </footer>
  );
}
