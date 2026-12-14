import RosterManager from "@/app/components/admin/RosterManager";

export const dynamic = "force-dynamic";

export default function RosterPage() {
  return (
    <>
      <div className="admin-head"><div><h1>College list</h1><span className="count">Official students allowed to register</span></div></div>
      <RosterManager />
    </>
  );
}
