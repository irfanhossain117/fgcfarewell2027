import { byNewest, byOrder, col, rows } from "@/lib/firebase";

async function safe<T>(fn: () => Promise<T>, fallback: T): Promise<T> {
  try {
    return await fn();
  } catch {
    return fallback;
  }
}

export type ScheduleItem = { id: string; time: string; title: string; desc?: string };
export type GuestItem = { id: string; name: string; role: string; note?: string };
export type NoticeItem = { id: string; text: string; date?: string };
export type PhotoItem = { id: string; url: string; caption?: string };
export type AlbumItem = { id: string; title: string; desc?: string; folder: string };
export type Attendee = { id: string; name: string; dept: string; section?: string; status: string };
export type ApprovedPerf = { id: string; title: string; type: string; name: string; dept: string };

type Sortable = { order?: number; createdAt?: string };

export const getSchedule = () => safe(async () => rows<ScheduleItem & Sortable>(await col("schedule").get()).sort(byOrder), []);
export const getGuests = () => safe(async () => rows<GuestItem & Sortable>(await col("guests").get()).sort(byOrder), []);
export const getPhotos = () => safe(async () => rows<PhotoItem & Sortable>(await col("photos").get()).sort(byOrder), []);
export const getAlbums = () => safe(async () => rows<AlbumItem & Sortable>(await col("albums").get()).sort(byOrder), []);
export const getNotices = () => safe(async () => rows<NoticeItem & Sortable>(await col("notices").get()).sort(byNewest).slice(0, 10), []);

/** Public list: only safe fields (never phone / TrxID). */
export const getAttendees = () =>
  safe(async () => {
    const snap = await col("registrations").select("name", "dept", "section", "status", "createdAt").limit(3000).get();
    return rows<Attendee & Sortable>(snap).filter((r) => r.status === "Confirmed").sort(byNewest);
  }, []);

export const getApprovedPerformances = () =>
  safe(async () => {
    const snap = await col("performances").where("status", "==", "Approved").get();
    return rows<ApprovedPerf & Sortable>(snap).sort(byOrder);
  }, []);

export async function getStats(departments: string[]) {
  return safe(
    async () => {
      const snap = await col("registrations").select("dept", "status").limit(5000).get();
      const live = rows<{ dept: string; status: string }>(snap).filter((r) => r.status !== "Rejected");
      return { total: live.length, depts: departments.map((d) => ({ name: d, n: live.filter((r) => r.dept === d).length })) };
    },
    { total: 0, depts: departments.map((d) => ({ name: d, n: 0 })) },
  );
}
