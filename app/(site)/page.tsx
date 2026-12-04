import Link from "next/link";
import { BadgeCheck, ShieldCheck, Users } from "lucide-react";
import Countdown from "@/app/components/Countdown";
import SectionHead from "@/app/components/SectionHead";
import { getSettings } from "@/lib/settings";
import { getStats } from "@/lib/data";
import { fmtDate, money } from "@/lib/siteConfig";

export const revalidate = 60;

const icons = {
  date: <><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M3 10h18M8 3v4M16 3v4" /></>,
  venue: <><path d="M12 21s-7-5.5-7-11a7 7 0 0 1 14 0c0 5.5-7 11-7 11z" /><circle cx="12" cy="10" r="2.6" /></>,
  fee: <><rect x="2.5" y="6" width="19" height="12" rx="2" /><circle cx="12" cy="12" r="2.6" /><path d="M6 9.5h.01M18 14.5h.01" /></>,
  deadline: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3.5 2" /></>,
};

export default async function Home() {
  const s = await getSettings();
  const stats = await getStats(s.form.departments);
  const e = s.event;
  const target = e.date ? `${e.date}T${/^\d{2}:\d{2}$/.test(e.countdownTime) ? e.countdownTime : "09:00"}:00+06:00` : null;

  const cards = [
    { icon: icons.date, title: "Date & Time", val: e.date ? fmtDate(e.date) : "", sub: e.time || "Time will be announced soon." },
    { icon: icons.venue, title: "Venue", val: e.venue, sub: s.brand.name },
    { icon: icons.fee, title: "Registration Fee", val: e.fee ? `${money(e.fee)} per student` : "", sub: `Pay via ${s.form.payMethods.join(", ")}.` },
    { icon: icons.deadline, title: "Last Date", val: e.deadline ? fmtDate(e.deadline) : "", sub: "Register before the deadline." },
  ];

  return (
    <>
      <div className="hero">
        {s.hero.bgImage && (
          <>
            <div className="hero-bg" aria-hidden="true" style={{ backgroundImage: `url("${s.hero.bgImage.replace(/["\\\n]/g, "")}")`, opacity: Number(s.hero.bgOpacity) / 100 }} />
            <div className="hero-shade" aria-hidden="true" />
          </>
        )}
        <div className="wrap">
          <div className="hero-grid">
            <div>
              <span className="badge">{s.hero.badge}</span>
              <h1><span className="thin">{s.hero.kicker}</span>{s.hero.title}</h1>
              <p className="bn">{s.hero.bangla}</p>
              <p className="lead">{s.hero.lead}</p>
              <div className="dept-chips">{s.hero.chips.map((c) => <span key={c}><i>◆</i> {c}</span>)}</div>
              <div className="hero-cta">
                <Link className="btn btn-light" href="/register">{s.hero.ctaPrimary}</Link>
                <Link className="btn btn-outline-w" href="/program">{s.hero.ctaSecondary}</Link>
              </div>
            </div>
            <div className="hero-card">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={s.brand.logoUrl} alt={`${s.brand.name} logo`} />
              <div className="estd">{s.brand.name}<small>{s.brand.estd}</small></div>
              <Countdown
                target={target}
                label={s.hero.countdownLabel}
                note={e.date ? fmtDate(e.date) + (e.venue ? " · " + e.venue : "") : "Event date will be announced soon."}
                doneNote="Farewell day is here — see you at the ceremony!"
              />
            </div>
          </div>
        </div>
      </div>

      <div className="stats">
        <div className="wrap">
          <div className="stat"><b>{stats.total}</b><span>Total Registered</span></div>
          {stats.depts.map((d) => <div className="stat" key={d.name}><b>{d.n}</b><span>{d.name}</span></div>)}
        </div>
      </div>

      {/* Trust strip — Fragré de Riva TrustBar pattern, right under the hero */}
      <div className="trust-strip">
        <ul>
          <li><span className="ti-ic"><ShieldCheck size={20} strokeWidth={1.8} /></span><b>Official ceremony</b><span>Organised by the college committee</span></li>
          <li><span className="ti-ic"><BadgeCheck size={20} strokeWidth={1.8} /></span><b>Verified payment</b><span>Confirmed only after the committee checks it</span></li>
          <li><span className="ti-ic"><Users size={20} strokeWidth={1.8} /></span><b>All three streams</b><span>Science · Arts · Commerce, together</span></li>
        </ul>
      </div>

      <section style={{ paddingBottom: 0 }}>
        <div className="wrap">
          <SectionHead p={s.pages.event} />
          <div className="grid grid-4">
            {cards.map((c) => (
              <div className="card info-card" key={c.title}>
                <div className="ic"><svg className="icn" viewBox="0 0 24 24" aria-hidden="true">{c.icon}</svg></div>
                <h3>{c.title}</h3>
                <div className={"val" + (c.val ? "" : " tba")}>{c.val || "To be announced"}</div>
                <p>{c.sub}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section style={{ paddingTop: 0 }}>
        <div className="wrap">
          <SectionHead p={{ label: "How it works", title: "Three steps to your seat", desc: "Register, pay, and get confirmed — the committee verifies every payment before the ceremony." }} />
          <div className="steps-grid">
            <div className="card step-card"><span className="step-n">01</span><h3>Register</h3><p>Fill in your name, roll and department. It takes less than a minute.</p></div>
            <div className="card step-card"><span className="step-n">02</span><h3>Pay the fee</h3><p>Pay via {s.form.payMethods.join(", ")} and keep your Transaction ID.</p></div>
            <div className="card step-card"><span className="step-n">03</span><h3>Get confirmed</h3><p>Once the committee verifies your payment, your status turns Confirmed.</p></div>
          </div>
        </div>
      </section>

      <section style={{ paddingTop: 0 }}>
        <div className="wrap">
          <div className="cta-band">
            <div><h3>{s.pages.register.title}</h3><p>{s.pages.register.desc}</p></div>
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
              <Link className="btn btn-primary" href="/register">{s.hero.ctaPrimary}</Link>
              <Link className="btn btn-outline-w" href="/status">Check Status</Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
