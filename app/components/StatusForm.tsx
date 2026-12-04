"use client";
import { useState } from "react";
import StatusPill from "./StatusPill";
import { Field, postJson } from "./FormBits";

type Item = Record<string, string>;

export default function StatusForm({ emptyText }: { emptyText: string }) {
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ item?: Item; error?: string; notFound?: boolean } | null>(null);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    const { status, json } = await postJson("/api/status", Object.fromEntries(new FormData(e.currentTarget)));
    setBusy(false);
    if (json.ok && json.item) setResult({ item: json.item });
    else if (status === 404) setResult({ notFound: true });
    else setResult({ error: json.message ?? "Something went wrong." });
  }

  const it = result?.item;
  const note = it?.status === "Confirmed" ? "Your payment is verified. See you at the farewell ceremony!"
    : it?.status === "Rejected" ? "Your payment could not be verified. Please contact the organising committee with your Transaction ID."
    : "Your payment is being verified by the committee. Please check again later.";

  return (
    <div className="split">
      <form className="form-card" onSubmit={onSubmit}>
        <div className="fgrid">
          <Field id="sRoll" label="College Roll No."><input id="sRoll" name="roll" required inputMode="numeric" placeholder="Your roll number" /></Field>
          <Field id="sPhone" label="Mobile Number"><input id="sPhone" name="phone" required type="tel" inputMode="tel" placeholder="01XXXXXXXXX" /></Field>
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
            <div className="pay-row"><span>Payment</span><b>{it.payMethod}{it.trx ? " · " + it.trx : ""}</b></div>
            <div className="pay-row"><span>Status</span><StatusPill status={it.status} /></div>
            <p style={{ color: "var(--muted)", fontSize: 14.5, margin: "12px 0 0" }}>{note}</p>
          </>
        )}
      </div>
    </div>
  );
}
