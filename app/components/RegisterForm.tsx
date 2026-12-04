"use client";
import { useState } from "react";
import Link from "next/link";
import { Field, FormMsg, Honeypot, Select, postJson, type Msg } from "./FormBits";

type Props = { open: boolean; closedMessage: string; departments: string[]; shirtSizes: string[]; foods: string[]; payMethods: string[] };

export default function RegisterForm({ open, closedMessage, departments, shirtSizes, foods, payMethods }: Props) {
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<Msg>(null);

  if (!open) return <div className="form-card"><div className="form-msg err" style={{ display: "block" }}>{closedMessage}</div></div>;

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    setBusy(true);
    setMsg(null);
    const { json } = await postJson("/api/register", Object.fromEntries(new FormData(form)));
    setBusy(false);
    if (json.ok) {
      form.reset();
      setMsg({
        ok: true,
        text: <>Registration successful! Your ID is <b>{json.id}</b>. Status: Pending — it becomes Confirmed after payment verification. <Link href="/status">Check your status</Link> with your roll + mobile number.</>,
      });
    } else setMsg({ ok: false, text: json.message ?? "Something went wrong." });
  }

  return (
    <form className="form-card" onSubmit={onSubmit}>
      <div className="fgrid">
        <Field id="rName" label="Full Name" required full><input id="rName" name="name" required maxLength={120} placeholder="e.g. Md. Rahim Uddin" autoComplete="name" /></Field>
        <Field id="rRoll" label="College Roll No." required><input id="rRoll" name="roll" required maxLength={30} inputMode="numeric" placeholder="e.g. 120231" /></Field>
        <Field id="rPhone" label="Mobile Number" required hint="Use this same number to check your status later."><input id="rPhone" name="phone" required type="tel" inputMode="tel" placeholder="01XXXXXXXXX" autoComplete="tel" /></Field>
        <Field id="rDept" label="Department" required><Select id="rDept" name="dept" required options={departments} placeholder="Select department" /></Field>
        <Field id="rSection" label="Section"><input id="rSection" name="section" maxLength={20} placeholder="e.g. A / B / C" /></Field>
        <Field id="rShirt" label="T-Shirt Size"><Select id="rShirt" name="shirt" options={shirtSizes} placeholder="Select size" /></Field>
        <Field id="rFood" label="Food Preference"><Select id="rFood" name="food" options={foods} placeholder="Select preference" /></Field>
        <Field id="rPay" label="Payment Method" required><Select id="rPay" name="payMethod" required options={payMethods} placeholder="Select method" /></Field>
        <Field id="rSender" label="Sender Number"><input id="rSender" name="sender" type="tel" inputMode="tel" placeholder="Number you paid from" /></Field>
        <Field id="rTrx" label="Transaction ID" full><input id="rTrx" name="trx" maxLength={40} placeholder="bKash / Nagad TrxID (leave empty if paying cash)" /></Field>
      </div>
      <Honeypot />
      <FormMsg msg={msg} />
      <button className="btn btn-primary" type="submit" disabled={busy} style={{ marginTop: 18, width: "100%" }}>{busy ? "Submitting…" : "Submit Registration"}</button>
    </form>
  );
}
