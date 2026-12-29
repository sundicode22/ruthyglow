import { AppError } from "./errors";

const hits = new Map<string, { count: number; resetAt: number }>();

/** Per-process limiter. Move to Redis if the site runs on more than one server. */
export function rateLimit(key: string, max: number, windowMs: number) {
  const now = Date.now();
  if (hits.size > 10_000) for (const [k, v] of hits) if (v.resetAt < now) hits.delete(k);
  const entry = hits.get(key);
  if (!entry || entry.resetAt < now) {
    hits.set(key, { count: 1, resetAt: now + windowMs });
    return;
  }
  if (++entry.count > max) throw new AppError("Too many attempts. Please try again in a few minutes.", 429);
}

export const clientIp = (request: Request) =>
  request.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "local";

/** For public forms: 10 in 10 minutes. */
export const limitForm = (request: Request) => rateLimit(`form:${clientIp(request)}`, 10, 10 * 60_000);
