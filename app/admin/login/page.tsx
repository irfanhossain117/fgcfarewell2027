"use client";
import { useState } from "react";

export default function AdminLogin() {
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setErr("");
    const password = String(new FormData(e.currentTarget).get("password") ?? "");
    const res = await fetch("/api/admin/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ password }) });
    const json = await res.json().catch(() => ({}));
    if (res.ok && json.ok) {
      const next = new URLSearchParams(window.location.search).get("next") ?? "";
      // Only ever return to a page inside the admin area.
      window.location.href = /^\/admin(\/[\w\-./?=&%]*)?$/.test(next) && !next.includes("//") ? next : "/admin";
    }
    else { setErr(json.message ?? "Login failed."); setBusy(false); }
  }

  return (
    <div className="login-wrap">
      <form className="form-card" style={{ width: "100%", maxWidth: 400 }} onSubmit={onSubmit}>
        <h1 style={{ margin: "0 0 6px", fontSize: 24 }}>Admin login</h1>
        <p style={{ color: "var(--muted)", fontSize: 14.5, margin: "0 0 16px" }}>For the organising committee only.</p>
        <div className="field">
          <label htmlFor="pw">Password</label>
          <input id="pw" name="password" type="password" required autoFocus autoComplete="current-password" />
        </div>
        {err && <div className="form-msg err" style={{ marginTop: 12 }}>{err}</div>}
        <button className="btn btn-navy" type="submit" disabled={busy} style={{ marginTop: 14, width: "100%" }}>{busy ? "Checking…" : "Sign in"}</button>
      </form>
    </div>
  );
}
