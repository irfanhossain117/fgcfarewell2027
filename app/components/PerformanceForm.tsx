"use client";
import { useState } from "react";
import { Field, FormMsg, Honeypot, Select, postJson, useFormTimer, type Msg } from "./FormBits";

export default function PerformanceForm({ departments, types }: { departments: string[]; types: string[] }) {
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<Msg>(null);
  const elapsed = useFormTimer();

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    setBusy(true);
    setMsg(null);
    const { json } = await postJson("/api/performances", { ...Object.fromEntries(new FormData(form)), _t: elapsed() });
    setBusy(false);
    if (json.ok) {
      form.reset();
      setMsg({ ok: true, text: "Your performance proposal is safely submitted. The cultural team will review it and contact you if any details need clarification." });
    } else setMsg({ ok: false, text: json.message ?? "Something went wrong." });
  }

  return (
    <form className="form-card" onSubmit={onSubmit} aria-busy={busy}>
      <div className="fgrid">
        <Field id="pName" label="Your Name" required><input id="pName" name="name" required maxLength={120} placeholder="Full name" /></Field>
        <Field id="pRoll" label="College Roll No." required><input id="pRoll" name="roll" required maxLength={30} inputMode="text" autoCapitalize="characters" placeholder="Roll number" /></Field>
        <Field id="pDept" label="Department" required><Select id="pDept" name="dept" required options={departments} placeholder="Select department" /></Field>
        <Field id="pType" label="Performance Type" required><Select id="pType" name="type" required options={types} placeholder="Select type" /></Field>
        <Field id="pTicket" label="Private Registration Ticket" required hint="The short ticket number from your registration, like FGC-7K4Q-9M2X."><input id="pTicket" name="ticketCode" required maxLength={40} autoCapitalize="characters" spellCheck={false} placeholder="FGC-XXXX-XXXX" /></Field>
        <Field id="pTitle" label="Title / Description" required full><input id="pTitle" name="title" required maxLength={200} placeholder="e.g. Rabindra Sangeet — solo" /></Field>
        <Field id="pMembers" label="Group Members (if any)" full><textarea id="pMembers" name="members" maxLength={1000} placeholder="Names of other performers in your group" /></Field>
      </div>
      <Honeypot />
      <FormMsg msg={msg} />
      <button className="btn btn-primary" type="submit" disabled={busy} style={{ marginTop: 18, width: "100%" }}>{busy ? "Submitting securely…" : "Submit Performance Entry"}</button>
    </form>
  );
}
