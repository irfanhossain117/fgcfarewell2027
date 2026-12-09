"use client";
import CopyButton from "./CopyButton";

type Props = {
  name: string;
  roll: string;
  dept: string;
  ticketCode: string;
  status: string;
  eventDate?: string;
  eventTime?: string;
  venue?: string;
};

export default function FarewellTicket({ name, roll, dept, ticketCode, status, eventDate, eventTime, venue }: Props) {
  function downloadTicket() {
    // The browser's print dialog supports a real PDF download through
    // "Save as PDF" and preserves the installed Bangla-capable web fonts.
    window.print();
  }

  return (
    <section className="farewell-ticket" aria-label="Personal Farewell admission ticket">
      <div className="ticket-print-content">
        <div className="farewell-ticket-head">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/crest.png" alt="Feni Government College crest" />
          <div>
            <b>Feni Government College</b>
            <span>HSC Batch 2027 · Farewell Ceremony</span>
          </div>
          <strong className="ticket-admit-label">FAREWELL TICKET</strong>
        </div>
        <div className="farewell-ticket-rule" />
        <div className="farewell-ticket-details">
          <div className="ticket-detail-main"><small>STUDENT NAME</small><b>{name}</b></div>
          <div><small>COLLEGE ROLL</small><b>{roll}</b></div>
          <div><small>DEPARTMENT</small><b>{dept}</b></div>
          <div><small>PAYMENT STATUS</small><b>{status}</b></div>
          {eventDate && <div><small>EVENT DATE</small><b>{eventDate}</b></div>}
          {eventTime && <div><small>EVENT TIME</small><b>{eventTime}</b></div>}
          {venue && <div className="ticket-detail-main"><small>VENUE</small><b>{venue}</b></div>}
        </div>
        <div className="farewell-ticket-code">
          <small>YOUR UNIQUE FAREWELL TICKET NUMBER</small>
          <code>{ticketCode}</code>
          <div className="farewell-ticket-copy"><CopyButton text={ticketCode} /></div>
        </div>
        <p className="farewell-ticket-instruction">
          Bring this ticket and your original college ID on farewell day. The organising committee will verify your name, roll and department against your college ID before check-in. This ticket is personal and must not be shared.
        </p>
        <div className="farewell-ticket-bottom">
          <span>Feni Government College · HSC Batch 2027</span>
          <span>Keep this ticket safe</span>
        </div>
      </div>
      <div className="ticket-actions">
        <button type="button" className="btn btn-primary btn-sm" onClick={downloadTicket}>Download Ticket (PDF)</button>
        <span>Choose “Save as PDF” in the print window to download your ticket.</span>
      </div>
    </section>
  );
}
