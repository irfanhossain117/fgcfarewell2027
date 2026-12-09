"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BadgeCheck, CalendarDays, Home, Menu, UserPlus } from "lucide-react";

/**
 * Floating bottom nav — copied from Fragré de Riva's mobile navbar:
 * a frosted pill bar, phone only (hidden on desktop by CSS), with the
 * Register action raised in gold in the centre. The Menu button toggles
 * the same dropdown the header hamburger opens (via a window event).
 */
export default function BottomNav() {
  const path = usePathname();
  const item = (href: string, label: string, Icon: typeof Home) => (
    <Link href={href} className={path === href ? "active" : ""} aria-current={path === href ? "page" : undefined}>
      <Icon size={20} strokeWidth={1.9} />
      <span>{label}</span>
    </Link>
  );
  return (
    <nav className="bottom-nav" aria-label="Quick">
      <div className="bn-bar">
        {item("/", "Home", Home)}
        {item("/program", "Program", CalendarDays)}
        <Link href="/register" className="bn-center" aria-current={path === "/register" ? "page" : undefined}>
          <span className="bn-dot"><UserPlus size={22} strokeWidth={2} /></span>
          <b>Register</b>
        </Link>
        {item("/status", "Status", BadgeCheck)}
        <button
          type="button"
          aria-label="Open menu"
          onClick={() => window.dispatchEvent(new Event("fgc:menu-toggle"))}
        >
          <Menu size={20} strokeWidth={1.9} />
          <span>Menu</span>
        </button>
      </div>
    </nav>
  );
}
