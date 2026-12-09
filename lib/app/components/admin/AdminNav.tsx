"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import LogoutButton from "./LogoutButton";

const items = [
  ["/admin", "Overview"], ["/admin/registrations", "Registrations"], ["/admin/performances", "Performances"],
  ["/admin/schedule", "Program schedule"], ["/admin/guests", "Guests"], ["/admin/notices", "Notices"],
  ["/admin/photos", "Gallery"], ["/admin/audit", "Activity log"], ["/admin/settings", "Event settings"],
];

export default function AdminNav() {
  const path = usePathname();
  return (
    <nav className="admin-tabs" aria-label="Admin">
      {items.map(([href, label]) => <Link key={href} href={href} className={path === href ? "active" : ""}>{label}</Link>)}
      <LogoutButton />
    </nav>
  );
}
