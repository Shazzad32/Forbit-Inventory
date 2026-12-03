"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import mongoose from "mongoose";
import { connectDb } from "@/lib/db";
import { User } from "@/lib/models";
import { assertAuth, deny } from "@/lib/session";
import { hashPassword } from "@/lib/password";
import { ROLES } from "@/lib/permissions";

// Everything here is admin-only ("users" permission) and re-checked on every call.

const USERNAME = /^[a-z0-9][a-z0-9._@-]{2,39}$/;
const MIN_PASSWORD = 6;

const back = (kind, message) => redirect(`/users?${kind}=${encodeURIComponent(message)}`);

/** Admin form on the Users page: create a login. Stays on the page and shows a result. */
export async function createUser(_prev, formData) {
  const denied = await deny("users");
  if (denied) return { error: denied, rev: Date.now() };
  const me = await assertAuth();

  const username = String(formData.get("username") ?? "").trim().toLowerCase();
  const name = String(formData.get("name") ?? "").trim().slice(0, 60);
  const password = String(formData.get("password") ?? "");
  const role = String(formData.get("role") ?? "user");
  const fail = (error) => ({ error, values: { username, name, role }, rev: Date.now() });

  if (!USERNAME.test(username)) {
    return fail("Username must be 3-40 characters: letters, numbers, dot, dash, underscore.");
  }
  if (username === String(process.env.ADMIN_EMAIL ?? "").trim().toLowerCase()) return fail("That username is reserved.");
  if (password.length < MIN_PASSWORD) return fail(`Password must be at least ${MIN_PASSWORD} characters.`);
  if (!ROLES.includes(role)) return fail("Choose a role.");

  try {
    await connectDb();
    await User.create({ username, name: name || undefined, role, passwordHash: await hashPassword(password), createdBy: me.username });
  } catch (err) {
    if (err?.code === 11000) return fail(`The username “${username}” is already taken.`);
    console.error("createUser failed:", err);
    return fail("Could not create the user. Please try again.");
  }
  revalidatePath("/users");
  return { ok: `${username} created. Give them this username and password to sign in.`, rev: Date.now() };
}

async function target(formData) {
  const denied = await deny("users");
  if (denied) back("err", denied);
  const me = await assertAuth();
  const id = String(formData.get("id") ?? "");
  if (!mongoose.isValidObjectId(id)) back("err", "User not found");
  await connectDb();
  return { id, me, isMe: me.id === id };
}

export async function setUserPassword(formData) {
  const { id } = await target(formData);
  const password = String(formData.get("password") ?? "");
  if (password.length < MIN_PASSWORD) back("err", `Password must be at least ${MIN_PASSWORD} characters.`);
  const u = await User.findByIdAndUpdate(id, { $set: { passwordHash: await hashPassword(password) } }).select("username").lean();
  if (!u) back("err", "User not found");
  back("ok", `Password changed for ${u.username}`);
}

export async function setUserRole(formData) {
  const { id, isMe } = await target(formData);
  const role = String(formData.get("role") ?? "");
  if (!ROLES.includes(role)) back("err", "Invalid role");
  if (isMe) back("err", "You cannot change your own role.");
  const u = await User.findByIdAndUpdate(id, { $set: { role } }).select("username").lean();
  if (!u) back("err", "User not found");
  back("ok", `${u.username} is now ${role === "admin" ? "an admin" : "a user"}`);
}

export async function setUserActive(formData) {
  const { id, isMe } = await target(formData);
  const active = String(formData.get("active")) === "1";
  if (isMe) back("err", "You cannot disable your own account.");
  const u = await User.findByIdAndUpdate(id, { $set: { active } }).select("username").lean();
  if (!u) back("err", "User not found");
  back("ok", `${u.username} ${active ? "enabled" : "disabled"}`);
}

export async function deleteUser(formData) {
  const { id, isMe } = await target(formData);
  if (isMe) back("err", "You cannot delete your own account.");
  const u = await User.findByIdAndDelete(id).select("username").lean();
  if (!u) back("err", "User not found");
  back("ok", `${u.username} deleted`);
}
