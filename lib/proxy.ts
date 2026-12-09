import { NextRequest, NextResponse } from "next/server";
import { COOKIE_NAME, verifyToken } from "@/lib/auth";

// Guards every /admin page. API routes under /api/admin also check the session themselves.
export async function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const token = req.cookies.get(COOKIE_NAME)?.value;
  const ok = token ? await verifyToken(token) : false;

  if (pathname === "/admin/login") {
    return ok ? NextResponse.redirect(new URL("/admin", req.url)) : NextResponse.next();
  }
  if (!ok) return NextResponse.redirect(new URL("/admin/login", req.url));
  return NextResponse.next();
}

export const config = { matcher: ["/admin", "/admin/:path*"] };
