import type { Metadata } from "next";
import SectionHead from "@/app/components/SectionHead";
import Empty from "@/app/components/Empty";
import { getSettings } from "@/lib/settings";
import { getGuests, getSchedule } from "@/lib/data";

export const revalidate = 60;
export const metadata: Metadata = { title: "Program" };

export default async function ProgramPage() {
  const [s, schedule, guests] = await Promise.all([getSettings(), getSchedule(), getGuests()]);
  return (
    <>
      <section>
        <div className="wrap">
          <SectionHead p={s.pages.program} />
          {schedule.length ? (
            <div className="card">
              <ul className="timeline">
                {schedule.map((it) => (
                  <li key={it.id}>
                    <span className="time">{it.time}</span><span className="dotp" />
                    <span className="ev"><b>{it.title}</b>{it.desc && <p>{it.desc}</p>}</span>
                  </li>
                ))}
              </ul>
            </div>
          ) : <Empty title="Schedule coming soon" text={s.pages.program.empty} />}
        </div>
      </section>
      <section style={{ paddingTop: 0 }}>
        <div className="wrap">
          <SectionHead p={s.pages.guests} />
          {guests.length ? (
            <div className="grid grid-3">
              {guests.map((g) => (
                <div className="card guest" key={g.id}>
                  <span className="avatar">{g.name.trim().split(/\s+/).map((w) => w[0]).slice(0, 2).join("").toUpperCase()}</span>
                  <span><h3>{g.name}</h3><span className="role">{g.role}</span>{g.note && <p>{g.note}</p>}</span>
                </div>
              ))}
            </div>
          ) : <Empty title="Guest list coming soon" text={s.pages.guests.empty} />}
        </div>
      </section>
    </>
  );
}
