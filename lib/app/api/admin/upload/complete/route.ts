import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/auth";
import { isSameOriginRequest, originDenied } from "@/lib/security";
import { finalizeUpload, isUploadPath } from "@/lib/storage";

export const runtime = "nodejs";

const bad = (message: string, status = 400) => NextResponse.json({ ok: false, message }, { status });

/** Step 2 of a big upload: check the file that arrived in Storage and return its public link. */
export async function POST(req: Request) {
  if (!isSameOriginRequest(req)) return originDenied();
  if (!(await isAdmin())) return bad("Unauthorized", 401);
  const b = (await req.json().catch(() => null)) as { path?: unknown } | null;
  const path = b?.path;
  if (!isUploadPath(path)) return bad("Invalid file path.");
  try {
    const { url, kind } = await finalizeUpload(path);
    return NextResponse.json({ ok: true, url, kind, via: "storage" });
  } catch (e) {
    return bad(e instanceof Error && e.message.startsWith("That file") ? e.message : "The upload did not reach Firebase Storage. Please try again.", 500);
  }
}
