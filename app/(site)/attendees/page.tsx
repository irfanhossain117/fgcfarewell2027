import type { Metadata } from "next";
import SectionHead from "@/app/components/SectionHead";
import AttendeeTable from "@/app/components/AttendeeTable";
import { getSettings } from "@/lib/settings";
import { getAttendees } from "@/lib/data";

export const revalidate = 60;
export const metadata: Metadata = { title: "Attendees" };

export default async function AttendeesPage() {
  const [s, rows] = await Promise.all([getSettings(), getAttendees()]);
  return (
    <section>
      <div className="wrap">
        <SectionHead p={s.pages.attendees} />
        <AttendeeTable rows={rows} departments={s.form.departments} emptyText={s.pages.attendees.empty} />
      </div>
    </section>
  );
}
