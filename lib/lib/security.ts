/** Reject cross-origin browser requests to state-changing admin endpoints. */
export function isSameOriginRequest(req: Request): boolean {
  const origin = req.headers.get("origin");
  const host = req.headers.get("x-forwarded-host")?.split(",")[0].trim()
    || req.headers.get("host")?.split(",")[0].trim();
  if (!origin || !host) return false;
  try {
    const parsed = new URL(origin);
    return (parsed.protocol === "https:" || parsed.protocol === "http:")
      && parsed.host.toLowerCase() === host.toLowerCase()
      && (req.headers.get("sec-fetch-site") !== "cross-site");
  } catch {
    return false;
  }
}

export function originDenied() {
  return Response.json({ ok: false, message: "This request was blocked. Refresh the page and try again." }, { status: 403 });
}
