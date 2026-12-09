import Link from "next/link";

const departments = ["Science", "Arts / Humanities", "Commerce / Business Studies"];

const quickLinks = [
  { href: "/program", label: "Program" },
  { href: "/register", label: "Register" },
  { href: "/status", label: "Check Status" },
  { href: "/performance", label: "Performance" },
  { href: "/attendees", label: "Attendees" },
  { href: "/gallery", label: "Gallery" },
];

const FRAGRE_DE_RIVA_URL = "https://www.fragrederiva.shop/";

export default function SiteFooter() {
  const year = new Date().getFullYear();

  return (
    <footer className="farewell-site-footer">
      <div className="footer-inner">
        <div className="footer-top">
          <div className="footer-college">
            <Link className="footer-college-brand" href="/" aria-label="Feni Government College home">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/crest.png" alt="Feni Government College crest" />
              <span className="footer-college-copy">
                <strong>Feni Government College</strong>
                <span>HSC Batch 2027 — Farewell Ceremony</span>
                <span>Established 1922 · Feni, Bangladesh</span>
              </span>
            </Link>
          </div>

          <div className="footer-departments">
            <h2>Departments</h2>
            <div className="footer-department-list">
              {departments.map((department) => (
                <span key={department}>{department}</span>
              ))}
            </div>
          </div>

          <nav className="footer-quick-links" aria-label="Quick links">
            <h2>Quick links</h2>
            <div className="footer-quick-link-list">
              {quickLinks.map((item) => (
                <Link href={item.href} key={item.href}>
                  {item.label} <span aria-hidden="true">→</span>
                </Link>
              ))}
            </div>
          </nav>
        </div>

        <div className="footer-credit">
          <p>
            © {year} Feni Government College HSC Batch 2027 Farewell Organising Committee.
            All Rights Reserved.
          </p>
          <p>
            Website and Design by <strong>Irfan Hossain</strong> (Cofounder of{" "}
            <a href={FRAGRE_DE_RIVA_URL} target="_blank" rel="noopener noreferrer">
              Fragré de Riva
            </a>
            )
          </p>
        </div>
      </div>
    </footer>
  );
}
