// Session = "<base64url(json)>.<hmac>" in an httpOnly cookie. The JSON holds only who the
// session belongs to ({ i: userId | "env", u: username, e: expiry }). The ROLE is never stored
// in the cookie: it is read from the database on every request, so promoting, demoting,
// disabling or deleting a user takes effect immediately.
// Uses only Web Crypto, so the same code runs in the proxy and in server code.
export const COOKIE = "inv_session";
export const MAX_AGE_SECONDS = 60 * 60 * 24 * 7; // 7 days

const enc = new TextEncoder();
const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");

function toB64Url(str) {
  let bin = "";
  for (const b of enc.encode(str)) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
function fromB64Url(s) {
  const bin = atob(s.replace(/-/g, "+").replace(/_/g, "/"));
  return new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)));
}

async function hmac(value) {
  const secret = process.env.AUTH_SECRET;
  if (!secret || secret.length < 16) {
    throw new Error("AUTH_SECRET must be set (at least 16 characters). See README");
  }
  const key = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return hex(await crypto.subtle.sign("HMAC", key, enc.encode(value)));
}

function safeEqual(a, b) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

const sha256 = async (s) => hex(await crypto.subtle.digest("SHA-256", enc.encode(s)));

/** `id` is the user's database id, or "env" for the owner account from the .env file. */
export async function createSessionToken({ id, username }) {
  const payload = toB64Url(JSON.stringify({ i: String(id), u: String(username), e: Date.now() + MAX_AGE_SECONDS * 1000 }));
  return `${payload}.${await hmac(payload)}`;
}

/** Returns { id, username } for a valid, unexpired token, otherwise null. */
export async function verifySessionToken(token) {
  if (!token || typeof token !== "string") return null;
  const [payload, sig] = token.split(".");
  if (!payload || !sig) return null;
  if (!safeEqual(sig, await hmac(payload))) return null;
  try {
    const data = JSON.parse(fromB64Url(payload));
    if (!(Number(data.e) > Date.now()) || !data.i || !data.u) return null;
    return { id: String(data.i), username: String(data.u) };
  } catch {
    return null;
  }
}

/** The owner account from ADMIN_EMAIL / ADMIN_PASSWORD (.env). Always an admin; cannot be locked out. */
export async function checkEnvAdmin(username, password) {
  const wantUser = process.env.ADMIN_EMAIL;
  const wantPass = process.env.ADMIN_PASSWORD;
  if (!wantUser || !wantPass) return false;
  const [a, b, c, d] = await Promise.all([
    sha256(String(username).trim().toLowerCase()),
    sha256(wantUser.trim().toLowerCase()),
    sha256(String(password)),
    sha256(wantPass),
  ]);
  const okUser = safeEqual(a, b);
  const okPass = safeEqual(c, d);
  return okUser && okPass;
}
