"use client";
import { useState } from "react";
import StatusPill from "./StatusPill";
import { Field, postJson } from "./FormBits";
import FarewellTicket from "./FarewellTicket";
import PhotoCardMaker from "./PhotoCardMaker";

type Item = Record<string, string>;

export default function StatusForm({ emptyText, eventDate, eventTime, venue, showQr }: { emptyText: string; eventDate?: string; eventTime?: string; venue?: string; showQr?: boolean }) {
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ item?: Item; error?: string; notFound?: boolean } | null>(null);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setResult(null);
    const { status, json } = await postJson("/api/status", Object.fromEntries(new FormData(e.currentTarget)));
    setBusy(false);
    if (json.ok && json.item) setResult({ item: json.item });
    else if (status === 404) setResult({ notFound: true });
    else setResult({ error: json.message ?? "Something went wrong." });
  }

  const it = result?.item;
  const note = it?.status === "Confirmed" ? "Your payment is verified. See you at the farewell ceremony!"
    : it?.status === "Rejected" ? "Your payment could not be verified. Please contact the organising committee and quote your ticket number."
    : "Your payment is being verified by the committee. Please check again later.";

  return (
    <div className="split">
      <form className="form-card" onSubmit={onSubmit} aria-busy={busy}>
        <div className="fgrid">
          <Field id="sRoll" label="College Roll No."><input id="sRoll" name="roll" required inputMode="text" autoCapitalize="characters" placeholder="Your roll number" /></Field>
          <Field id="sPhone" label="Mobile Number"><input id="sPhone" name="phone" required type="tel" inputMode="tel" autoComplete="tel" placeholder="01XXXXXXXXX" /></Field>
        </div>
        <button className="btn btn-navy" type="submit" disabled={busy} style={{ marginTop: 16 }}>{busy ? "Checking…" : "Check Status"}</button>
      </form>
      <div className="card" aria-live="polite">
        {!result && <div className="empty" style={{ padding: "16px 6px" }}><b>No search yet</b>{emptyText}</div>}
        {result?.notFound && <div className="empty" style={{ padding: "16px 6px" }}><b>Not found</b>No registration matches this roll number and mobile number. Please check the numbers, or register first.</div>}
        {result?.error && <div className="form-msg err" style={{ display: "block" }}>{result.error}</div>}
        {it && (
          <>
            <h3 style={{ margin: "0 0 10px" }}>{it.name}</h3>
            <div className="pay-row"><span>Roll / Department</span><b>{it.roll} · {it.dept}</b></div>
            <div className="pay-row"><span>Payment method</span><b>{it.payMethod}</b></div>
            <div className="pay-row"><span>Status</span><StatusPill status={it.status} /></div>
            <FarewellTicket
              name={it.name}
              roll={it.roll}
              dept={it.dept}
              ticketCode={it.ticketCode}
              showQr={showQr}
              status={it.status}
              eventDate={eventDate}
              eventTime={eventTime}
              venue={venue}
            />
            {it.status !== "Rejected" && <div style={{ marginTop: 14 }}><PhotoCardMaker name={it.name} dept={it.dept} /></div>}
            {it.checkedIn === "true" && <div className="form-msg ok" style={{ marginTop: 12 }}>This ticket has already been checked in.</div>}
            <p style={{ color: "var(--muted)", fontSize: 14.5, margin: "12px 0 0" }}>{note}</p>
          </>
        )}
      </div>
    </div>
  );
}
