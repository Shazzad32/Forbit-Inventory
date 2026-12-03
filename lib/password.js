// Password hashing with scrypt (built into Node, no extra package). Server-only.
import { scrypt, randomBytes, timingSafeEqual } from "node:crypto";

const run = (password, salt) =>
  new Promise((resolve, reject) =>
    scrypt(String(password), salt, 64, { N: 16384, r: 8, p: 1 }, (err, key) => (err ? reject(err) : resolve(key)))
  );

export async function hashPassword(password) {
  const salt = randomBytes(16);
  const key = await run(password, salt);
  return `scrypt$${salt.toString("hex")}$${key.toString("hex")}`;
}

export async function verifyPassword(password, stored) {
  const [alg, saltHex, keyHex] = String(stored ?? "").split("$");
  if (alg !== "scrypt" || !saltHex || !keyHex) return false;
  const key = await run(password, Buffer.from(saltHex, "hex"));
  const want = Buffer.from(keyHex, "hex");
  return want.length === key.length && timingSafeEqual(key, want);
}

// Used when the username does not exist, so a wrong username takes as long as a wrong password.
let dummy;
export const dummyHash = () => (dummy ??= hashPassword("not-a-real-password"));
