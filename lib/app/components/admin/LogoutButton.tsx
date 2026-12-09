"use client";
import { LogOut } from "lucide-react";

export default function LogoutButton() {
  async function out() {
    await fetch("/api/admin/logout", { method: "POST" });
    window.location.href = "/admin/login";
  }
  return <button type="button" onClick={out} style={{ color: "var(--red)" }}><LogOut size={15} style={{ verticalAlign: -2 }} /> Log out</button>;
}
