import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import mongoose from "mongoose";
import { COOKIE, verifySessionToken } from "./auth";
import { connectDb } from "./db";
import { User } from "./models";
import { can, DENIED_MESSAGE } from "./permissions";

/** The signed cookie only (no database): who the session claims to be. */
export async function getSession() {
  const jar = await cookies();
  return verifySessionToken(jar.get(COOKIE)?.value);
}

/**
 * The signed-in user as the database sees them right now: { id, username, name, role, owner }.
 * Returns null when nobody is signed in, or the account was deleted / disabled.
 * Cached per request, so calling it many times costs one query.
 */
export const getCurrentUser = cache(async () => {
  const s = await getSession();
  if (!s) return null;
  if (s.id === "env") return { id: "env", username: s.username, name: "Owner", role: "admin", owner: true };
  if (!mongoose.isValidObjectId(s.id)) return null;
  await connectDb();
  const u = await User.findById(s.id).select("username name role active").lean();
  if (!u || !u.active) return null;
  return { id: String(u._id), username: u.username, name: u.name || "", role: u.role, owner: false };
});

/** Any signed-in user. A deleted or disabled account is signed out (via /logout, which clears the cookie). */
export async function assertAuth() {
  if (!(await getSession())) redirect("/login");
  const user = await getCurrentUser();
  if (!user) redirect("/logout");
  return user;
}

/** For pages: needs the permission, otherwise goes home with a message. */
export async function requirePerm(permission) {
  const user = await assertAuth();
  if (!can(user.role, permission)) redirect(`/?err=${encodeURIComponent(DENIED_MESSAGE)}`);
  return user;
}

/** For server actions: returns a message when NOT allowed (null when allowed). */
export async function deny(permission) {
  const user = await assertAuth();
  return can(user.role, permission) ? null : DENIED_MESSAGE;
}
