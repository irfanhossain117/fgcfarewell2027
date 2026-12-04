"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";
import ThemeToggle from "./ThemeToggle";

export default function NavLinks({ links, showToggle, defaultMode }: { links: { label: string; href: string }[]; showToggle: boolean; defaultMode: "light" | "dark" | "system" }) {
  const [open, setOpen] = useState(false);
  const path = usePathname();

  // Close the dropdown when the route changes, and let the floating
  // bottom nav's Menu button toggle this same menu.
  useEffect(() => { setOpen(false); }, [path]);
  useEffect(() => {
    const toggle = () => {
      // The dropdown lives under the header, so bring it into view first.
      window.scrollTo({ top: 0, behavior: "smooth" });
      setOpen((o) => !o);
    };
    window.addEventListener("fgc:menu-toggle", toggle);
    return () => window.removeEventListener("fgc:menu-toggle", toggle);
  }, []);

  return (
    <div className="nav-right">
      <nav className={"navlinks" + (open ? " open" : "")} id="navLinks" aria-label="Main">
        {links.map((l) => (
          <Link key={l.href + l.label} href={l.href} className={path === l.href ? "active" : ""} onClick={() => setOpen(false)}>
            {l.label}
          </Link>
        ))}
        {/* Theme switch lives inside the dropdown on phones (header has no room there) */}
        {showToggle && <span className="menu-theme"><ThemeToggle defaultMode={defaultMode} /></span>}
      </nav>
      <Link className="btn btn-primary btn-sm nav-cta" href="/register">Register Now</Link>
      {showToggle && <span className="header-theme"><ThemeToggle defaultMode={defaultMode} /></span>}
      <button id="navToggle" className="btn btn-ghost btn-sm" aria-label="Menu" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        {open ? <X size={18} /> : <Menu size={18} />}
      </button>
    </div>
  );
}
