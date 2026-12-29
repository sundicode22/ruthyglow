import { createHash } from "node:crypto";
import { lt, sql } from "drizzle-orm";
import { db, schema } from "@/server/db";
import { AppError } from "./errors";

const table = schema.rateLimit;

/**
 * Counts one attempt and says whether it is still allowed. The counts are in the database, because on Vercel
 * every server instance has its own memory. One statement, so parallel requests cannot slip through together.
 */
export async function countAttempt(key: string, max: number, windowMs: number) {
  // Hashed, so no email or IP address is kept here.
  const id = createHash("sha256").update(`${key}|${process.env.BETTER_AUTH_SECRET}`).digest("hex");
  const resetAt = sql`now() + ${windowMs} * interval '1 millisecond'`;
  const [row] = await db
    .insert(table)
    .values({ key: id, count: 1, resetAt })
    .onConflictDoUpdate({
      target: table.key,
      set: {
        count: sql`case when ${table.resetAt} <= now() then 1 else ${table.count} + 1 end`,
        resetAt: sql`case when ${table.resetAt} <= now() then ${resetAt} else ${table.resetAt} end`,
      },
    })
    .returning({ count: table.count, resetAt: table.resetAt });
  // Now and then, clear what has run out.
  if (Math.random() < 0.01) await db.delete(table).where(lt(table.resetAt, sql`now()`));
  return { allowed: row.count <= max, retryAfter: Math.max(1, Math.ceil((row.resetAt.getTime() - Date.now()) / 1000)) };
}

export async function rateLimit(key: string, max: number, windowMs: number) {
  const { allowed } = await countAttempt(key, max, windowMs);
  if (!allowed) throw new AppError("Too many attempts. Please try again in a few minutes.", 429);
}

export const clientIp = (request: Request) =>
  request.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "local";

/** For public forms: 10 in 10 minutes. */
export const limitForm = (request: Request) => rateLimit(`form:${clientIp(request)}`, 10, 10 * 60_000);
