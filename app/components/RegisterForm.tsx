"use client";
import { useState } from "react";
import Link from "next/link";
import { Field, FormMsg, Honeypot, Select, postJson, useFormTimer, type Msg } from "./FormBits";
import FarewellTicket from "./FarewellTicket";
import PhotoCardMaker from "./PhotoCardMaker";
import { compressToJpeg } from "@/lib/imageClient";

type Props = {
  open: boolean; closedMessage: string; departments: string[]; sections: string[]; genders: string[]; shirtSizes: string[]; foods: string[]; payMethods: string[];
  eventDate?: string; eventTime?: string; venue?: string; showQr?: boolean;
};

type TicketData = { name: string; roll: string; dept: string; ticketCode: string; status: string };

export default function RegisterForm({ open, closedMessage, departments, sections, genders, shirtSizes, foods, payMethods, eventDate, eventTime, venue, showQr }: Props) {
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<Msg>(null);
  const [ticket, setTicket] = useState<TicketData | null>(null);
  const [method, setMethod] = useState("");
  const [idPhoto, setIdPhoto] = useState("");
  const [idNote, setIdNote] = useState("");
  const elapsed = useFormTimer();
  const wallet = method !== "" && method.toLowerCase() !== "cash";

  if (!open) return <div className="form-card"><div className="form-msg err" style={{ display: "block" }}>{closedMessage}</div></div>;

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    setBusy(true);
    setMsg(null);
    const values = { ...Object.fromEntries(new FormData(form)), _t: elapsed(), idPhoto } as Record<string, string>;
    const { json } = await postJson("/api/register", values);
    setBusy(false);
    if (json.ok && json.ticketCode) {
      form.reset();
      setMethod("");
      setIdPhoto("");
      setIdNote("");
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

  async function onIdFile(file: File | undefined) {
    setIdPhoto("");
    setIdNote("");
    if (!file) return;
    try {
      setIdPhoto(await compressToJpeg(file));
      setIdNote("Photo added.");
    } catch {
      setIdNote("This photo could not be used. Please choose a clear JPG or PNG photo of your ID card.");
    }
  }

  return (
    <>
    <form className="form-card" onSubmit={onSubmit}>
      <div className="fgrid">
        <Field id="rName" label="Full Name" required full><input id="rName" name="name" required maxLength={120} placeholder="e.g. Md. Rahim Uddin" autoComplete="name" /></Field>
        <Field id="rRoll" label="College Roll No." required><input id="rRoll" name="roll" required maxLength={30} inputMode="text" autoCapitalize="characters" placeholder="e.g. 120231" /></Field>
        <Field id="rPhone" label="Mobile Number" required hint="Use this same number to check your status later."><input id="rPhone" name="phone" required type="tel" inputMode="tel" placeholder="01XXXXXXXXX" autoComplete="tel" /></Field>
        <Field id="rDept" label="Department" required><Select id="rDept" name="dept" required options={departments} placeholder="Select department" /></Field>
        {genders.length > 0 && <Field id="rGender" label="Gender" required><Select id="rGender" name="gender" required options={genders} placeholder="Select gender" /></Field>}
        {sections.length > 0 && <Field id="rSection" label="Section"><Select id="rSection" name="section" options={sections} placeholder="Select section" /></Field>}
        <Field id="rShirt" label="T-Shirt Size"><Select id="rShirt" name="shirt" options={shirtSizes} placeholder="Select size" /></Field>
        <Field id="rFood" label="Food Preference"><Select id="rFood" name="food" options={foods} placeholder="Select preference" /></Field>
        <Field id="rPay" label="Payment Method" required><Select id="rPay" name="payMethod" required options={payMethods} placeholder="Select method" onChange={setMethod} /></Field>
        <Field id="rSender" label="Sender Number" required={wallet} hint={wallet ? "The bKash / Nagad number you sent the money from." : undefined}><input id="rSender" name="sender" type="tel" inputMode="tel" required={wallet} placeholder="Number you paid from" /></Field>
        <Field id="rTrx" label="Transaction ID" full required={wallet} hint="Copy it from your bKash / Nagad confirmation message. Leave empty if paying cash."><input id="rTrx" name="trx" maxLength={40} required={wallet} autoCapitalize="characters" spellCheck={false} placeholder="e.g. 9A1B2C3D4E" /></Field>
        <Field id="rId" label="College ID Card Photo (optional)" full hint="Optional. You can skip this. If you add a clear photo of the front of your college ID card, the committee can verify you faster. Only the organising committee can see it, and only to verify your registration.">
          <input id="rId" type="file" accept="image/*" onChange={(e) => void onIdFile(e.target.files?.[0])} />
          {idNote && <span className="hint" role="status" style={{ color: idPhoto ? "var(--green)" : "var(--red)", fontWeight: 700 }}>{idNote}</span>}
        </Field>
      </div>
      <Honeypot />
      <FormMsg msg={msg} />
      {ticket && <FarewellTicket {...ticket} showQr={showQr} eventDate={eventDate} eventTime={eventTime} venue={venue} />}
      <button className="btn btn-primary" type="submit" disabled={busy} aria-busy={busy} style={{ marginTop: 18, width: "100%" }}>{busy ? "Securing your registration…" : "Submit Registration"}</button>
    </form>
    {ticket && <PhotoCardMaker name={ticket.name} dept={ticket.dept} />}
    </>
  );
}
