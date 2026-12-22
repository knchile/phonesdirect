import { createHash, randomBytes, scrypt as scryptCb, timingSafeEqual, type ScryptOptions } from "node:crypto";

const N = 2 ** 16, r = 8, p = 1, KEYLEN = 32;

function scrypt(password: string, salt: Buffer, opts: ScryptOptions): Promise<Buffer> {
  return new Promise((resolve, reject) =>
    scryptCb(password.normalize("NFKC"), salt, KEYLEN, { ...opts, maxmem: 128 * 1024 * 1024 }, (e, k) => (e ? reject(e) : resolve(k))));
}

/** scrypt from Node's standard library: memory-hard, no native dependency to break a deploy. */
export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  const key = await scrypt(password, salt, { N, r, p });
  return `scrypt$${N}$${r}$${p}$${salt.toString("base64")}$${key.toString("base64")}`;
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [alg, n, rr, pp, salt, key] = stored.split("$");
  if (alg !== "scrypt" || !key) return false;
  const actual = await scrypt(password, Buffer.from(salt, "base64"), { N: Number(n), r: Number(rr), p: Number(pp) });
  return safeEqual(actual, Buffer.from(key, "base64"));
}

let dummy: Promise<string> | undefined;
/** Spend the same time when the account does not exist, so logins do not reveal who has one. */
export async function verifyNothing(password: string): Promise<false> {
  dummy ??= hashPassword("no such account");
  await verifyPassword(password, await dummy);
  return false;
}

export const newToken = (bytes = 32) => randomBytes(bytes).toString("base64url");
export const sha256 = (s: string) => createHash("sha256").update(s).digest("hex");
export const safeEqual = (a: Buffer, b: Buffer) => a.length === b.length && timingSafeEqual(a, b);
export const safeEqualText = (a: string, b: string) => safeEqual(Buffer.from(sha256(a)), Buffer.from(sha256(b)));
