import SettingsEditor from "@/app/components/admin/SettingsEditor";
import { getSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const s = await getSettings();
  return (
    <>
      <div className="admin-head"><h1>Site settings</h1></div>
      <p style={{ color: "var(--muted)", marginTop: 0 }}>Every piece of text, option list, colour and page heading on the public site can be changed here.</p>
      <SettingsEditor initial={s} />
    </>
  );
}
