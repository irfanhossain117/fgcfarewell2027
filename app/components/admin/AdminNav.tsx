"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import LogoutButton from "./LogoutButton";

const items = [
  ["/admin", "Overview"], ["/admin/registrations", "Registrations"], ["/admin/verify", "Door check-in"], ["/admin/roster", "College list"], ["/admin/performances", "Performances"],
  ["/admin/schedule", "Program schedule"], ["/admin/guests", "Guests"], ["/admin/notices", "Notices"],
  ["/admin/albums", "Photo albums"], ["/admin/photos", "Gallery uploads"], ["/admin/audit", "Activity log"], ["/admin/settings", "Event settings"],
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
