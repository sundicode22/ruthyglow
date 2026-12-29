import { randomBytes, randomInt, timingSafeEqual } from "node:crypto";

// No 0/O or 1/I, so a reference can be read out over the phone.
const ALPHABET = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";

export const makeRef = (prefix: string) =>
  `${prefix}-${Array.from({ length: 7 }, () => ALPHABET[randomInt(ALPHABET.length)]).join("")}`;

export const makeToken = () => randomBytes(24).toString("base64url");

export function safeEqual(a: string, b: string) {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}
