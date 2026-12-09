import SettingsEditor from "@/app/components/admin/SettingsEditor";
import { getSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const s = await getSettings();
  return (
    <>
      <div className="admin-head"><h1>Event settings</h1></div>
      <p style={{ color: "var(--muted)", marginTop: 0 }}>Manage only the essential event details, payment information and registration availability. The college identity, page content, navigation, departments and visual theme stay fixed for consistency.</p>
      <SettingsEditor initial={s} />
    </>
  );
}
