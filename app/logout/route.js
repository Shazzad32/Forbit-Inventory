import { NextResponse } from "next/server";
import { COOKIE } from "@/lib/auth";

// Clears the session cookie. Used when an account was deleted or disabled while signed in.
export function GET(request) {
  const res = NextResponse.redirect(new URL("/login", request.url));
  res.cookies.delete(COOKIE);
  return res;
}
