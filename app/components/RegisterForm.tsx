"use client";
import { useState } from "react";
import Link from "next/link";
import { Field, FormMsg, Honeypot, Select, postJson, type Msg } from "./FormBits";
import FarewellTicket from "./FarewellTicket";

type Props = {
  open: boolean; closedMessage: string; departments: string[]; shirtSizes: string[]; foods: string[]; payMethods: string[];
  eventDate?: string; eventTime?: string; venue?: string;
};

type TicketData = { name: string; roll: string; dept: string; ticketCode: string; status: string };

export default function RegisterForm({ open, closedMessage, departments, shirtSizes, foods, payMethods, eventDate, eventTime, venue }: Props) {
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<Msg>(null);
  const [ticket, setTicket] = useState<TicketData | null>(null);

  if (!open) return <div className="form-card"><div className="form-msg err" style={{ display: "block" }}>{closedMessage}</div></div>;

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    setBusy(true);
    setMsg(null);
    const values = Object.fromEntries(new FormData(form)) as Record<string, string>;
    const { json } = await postJson("/api/register", values);
    setBusy(false);
    if (json.ok && json.ticketCode) {
      form.reset();
      setTicket({ name: values.name ?? "", roll: values.roll ?? "", dept: values.dept ?? "", ticketCode: json.ticketCode, status: "Pending" });
      setMsg({
        ok: true,
        text: <>
          <b>Registration received.</b> Your payment status is Pending until the committee verifies it.
          Your unique Farewell ticket is ready below. Save a PDF copy and bring it with your original college ID on farewell day.
          <br /><Link href="/status">Check your registration status</Link> any time using your roll number and mobile number.
        </>,
      });
    } else {
      setTicket(null);
      setMsg({ ok: false, text: json.message ?? "Something went wrong. Please try again." });
    }
  }

  return (
    <form className="form-card" onSubmit={onSubmit}>
      <div className="fgrid">
        <Field id="rName" label="Full Name" required full><input id="rName" name="name" required maxLength={120} placeholder="e.g. Md. Rahim Uddin" autoComplete="name" /></Field>
        <Field id="rRoll" label="College Roll No." required><input id="rRoll" name="roll" required maxLength={30} inputMode="text" autoCapitalize="characters" placeholder="e.g. 120231" /></Field>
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
      {ticket && <FarewellTicket {...ticket} eventDate={eventDate} eventTime={eventTime} venue={venue} />}
      <button className="btn btn-primary" type="submit" disabled={busy} aria-busy={busy} style={{ marginTop: 18, width: "100%" }}>{busy ? "Securing your registration…" : "Submit Registration"}</button>
    </form>
  );
}
