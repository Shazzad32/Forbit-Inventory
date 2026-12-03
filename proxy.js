import { NextResponse } from "next/server";
import { COOKIE, verifySessionToken } from "@/lib/auth";

// Next.js 16 name for what used to be middleware.js.
// Everything except /login (and /logout) needs a valid signed session cookie.
// Roles (admin / user) are enforced on the server in lib/session.js, using the database.
export async function proxy(request) {
  const { pathname } = request.nextUrl;
  if (pathname === "/logout") return NextResponse.next();

  const authed = Boolean(await verifySessionToken(request.cookies.get(COOKIE)?.value));
  const onLogin = pathname === "/login";

  if (!authed && !onLogin) return NextResponse.redirect(new URL("/login", request.url));
  if (authed && onLogin) return NextResponse.redirect(new URL("/", request.url));
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
