import type { Metadata } from "next";
import SectionHead from "@/app/components/SectionHead";
import RegisterForm from "@/app/components/RegisterForm";
import CopyButton from "@/app/components/CopyButton";
import { getSettings } from "@/lib/settings";
import { fmtDate, isRegistrationOpen, money } from "@/lib/siteConfig";

export const revalidate = 60;
export const metadata: Metadata = { title: "Register" };

export default async function RegisterPage() {
  const s = await getSettings();
  const e = s.event;
  const tba = "To be announced";
  return (
    <section style={{ background: "var(--bg2)", borderBottom: "1px solid var(--line)" }}>
      <div className="wrap">
        <SectionHead p={s.pages.register} />
        <div className="split">
          <RegisterForm
            open={isRegistrationOpen(s)}
            closedMessage={s.form.closedMessage}
            departments={s.form.departments}
            shirtSizes={s.form.shirtSizes}
            foods={s.form.foods}
            payMethods={s.form.payMethods}
            eventDate={fmtDate(e.date)}
            eventTime={e.time}
            venue={e.venue}
          />
          <div>
            <div className="pay-box" style={{ background: "var(--surface)" }}>
              <h3>How to pay</h3>
              <div className="pay-row"><span>Registration fee</span><b>{e.fee ? money(e.fee) : tba}</b></div>
              <div className="pay-row"><span>bKash (Personal)</span><span><b>{e.bkash || tba}</b> {e.bkash && <CopyButton text={e.bkash} />}</span></div>
              <div className="pay-row"><span>Nagad (Personal)</span><span><b>{e.nagad || tba}</b> {e.nagad && <CopyButton text={e.nagad} />}</span></div>
              <div className="pay-row"><span>Cash</span><b>Pay to the committee</b></div>
              <p style={{ color: "var(--muted)", fontSize: 14, margin: "12px 0 0" }}>Send money to the number above, then submit the form with your Transaction ID. The committee will verify it before confirming your registration.</p>
            </div>
            <div className="card" style={{ marginTop: 16 }}>
              <h3>Need help?</h3>
              <p>{e.help}</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
