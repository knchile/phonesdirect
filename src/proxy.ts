import { NextResponse, type NextRequest } from "next/server";

/** A quick redirect for visitors without a session cookie. Real authorisation is requireAdmin(), called by every page and action. */
export function proxy(req: NextRequest) {
  if (!req.cookies.has("pd_admin") && req.nextUrl.pathname !== "/admin/login") return NextResponse.redirect(new URL("/admin/login", req.url));
  const res = NextResponse.next();
  res.headers.set("X-Robots-Tag", "noindex, nofollow");
  res.headers.set("Cache-Control", "no-store");
  return res;
}
export const config = { matcher: "/admin/:path*" };
