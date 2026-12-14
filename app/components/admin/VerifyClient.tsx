"use client";
import { useCallback, useEffect, useState } from "react";
import StatusPill from "../StatusPill";
import { extractTicketCode as extractCode } from "@/lib/ticketCode";

type Item = {
  id: string; name: string; roll: string; dept: string; section: string; shirt: string; food: string; payMethod: string;
  status: string; ticketCode: string; checkedInAt: string; rosterMatch: string; rosterName: string; hasIdCard?: boolean; gender?: string;
};



export default function VerifyClient({ initialCode }: { initialCode: string }) {
  const [input, setInput] = useState(initialCode);
  const [item, setItem] = useState<Item | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState("");

  const lookup = useCallback(async (value: string) => {
    const code = extractCode(value);
    setItem(null); setDone(""); setError("");
    if (!code) { setError("Type, paste or scan a ticket code like FGC-7K4Q-9M2X."); return; }
    setBusy(true);
    try {
      const res = await fetch(`/api/admin/verify?code=${code}`, { cache: "no-store" });
      if (res.status === 401) { window.location.href = "/admin/login"; return; }
      const json = await res.json().catch(() => ({}));
      if (json.ok) setItem(json.item); else setError(json.message ?? "Could not look up this ticket.");
    } catch {
      setError("Network error. Check the connection and try again.");
    } finally {
      setBusy(false);
    }
  }, []);

  useEffect(() => { if (initialCode) void lookup(initialCode); }, [initialCode, lookup]);

  async function checkIn() {
    if (!item) return;
    if (!window.confirm(`Compare the student's original college ID with this ticket: ${item.name}, roll ${item.roll}, ${item.dept}. Check in now? A ticket can be used only once.`)) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/admin/registrations/${item.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "check-in" }) });
      const json = await res.json().catch(() => ({}));
      if (res.ok && json.ok) { setDone("Checked in. Let them in."); await lookup(item.ticketCode); setDone("Checked in. Let them in."); }
      else setError(json.message ?? "Could not check in.");
    } finally {
      setBusy(false);
    }
  }

  const unpaid = item && item.status !== "Confirmed";
  const flagged = item && (item.rosterMatch === "name-mismatch" || item.rosterMatch === "not-listed");
  const tone = !item ? "" : item.checkedInAt || unpaid ? "bad" : flagged ? "warn" : "ok";

  return (
    <>
      <form className="form-card" onSubmit={(e) => { e.preventDefault(); void lookup(input); }}>
        <div className="field">
          <label htmlFor="vcode">Ticket code</label>
          <input id="vcode" value={input} onChange={(e) => setInput(e.target.value)} placeholder="FGC-XXXX-XXXX" autoCapitalize="characters" spellCheck={false} autoComplete="off" />
          <span className="hint">Scanning the ticket's QR code with a phone camera opens this page with the code filled in.</span>
        </div>
        <button className="btn btn-primary" type="submit" disabled={busy} style={{ marginTop: 14 }}>{busy ? "Checking…" : "Look up ticket"}</button>
      </form>

      {error && <div className="form-msg err" style={{ marginTop: 14 }} role="alert">{error}</div>}
      {done && <div className="form-msg ok" style={{ marginTop: 14 }} role="status">{done}</div>}

      {item && (
        <div className={"card verify-card " + tone}>
          <div className="vname">{item.name}</div>
          {!item.hasIdCard && <div className="form-msg" style={{ display: "block", background: "var(--surface2)", color: "var(--muted)" }}>No ID card photo was submitted online. Check the student's original college ID.</div>}
          {item.hasIdCard && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={`/api/admin/id-card/${item.id}`} alt={`ID card submitted by ${item.name}`} className="verify-id" />
          )}
          <div className="pay-row"><span>Roll · Department</span><b>{item.roll} · {item.dept}{item.section ? ` · ${item.section}` : ""}</b></div>
          <div className="pay-row"><span>Payment</span><span><StatusPill status={item.status} /> <small>{item.payMethod}</small></span></div>
          {item.gender && <div className="pay-row"><span>Gender</span><b>{item.gender}</b></div>}
          {(item.shirt || item.food) && <div className="pay-row"><span>T-shirt · Food</span><b>{item.shirt || "—"} · {item.food || "—"}</b></div>}
          {item.rosterMatch === "verified" && <div className="pay-row"><span>College list</span><StatusPill status="Verified" /></div>}
          {item.rosterMatch === "name-mismatch" && <div className="form-msg err">Name differs from the college list: <b>{item.rosterName}</b>. Check the student's original ID carefully.</div>}
          {item.rosterMatch === "not-listed" && <div className="form-msg err">This roll is not on the college list. Check the student's original ID carefully.</div>}
          {item.checkedInAt && <div className="form-msg err">Already used. Checked in at {new Date(item.checkedInAt).toLocaleString("en-GB", { timeZone: "Asia/Dhaka", dateStyle: "medium", timeStyle: "short" })}. Do not admit again.</div>}
          {unpaid && !item.checkedInAt && <div className="form-msg err">Payment is {item.status}. Do not check in until the committee confirms it.</div>}
          {!item.checkedInAt && !unpaid && (
            <button className="btn btn-primary" onClick={checkIn} disabled={busy}>Compare ID and check in</button>
          )}
        </div>
      )}
    </>
  );
}
