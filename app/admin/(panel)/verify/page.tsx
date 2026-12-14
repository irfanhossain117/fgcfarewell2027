import VerifyClient from "@/app/components/admin/VerifyClient";

export const dynamic = "force-dynamic";

export default async function VerifyPage({ searchParams }: { searchParams: Promise<{ code?: string }> }) {
  const { code } = await searchParams;
  return (
    <>
      <div className="admin-head"><div><h1>Door check-in</h1><span className="count">Scan the QR on a ticket, or paste its code</span></div></div>
      <VerifyClient initialCode={typeof code === "string" ? code : ""} />
    </>
  );
}
