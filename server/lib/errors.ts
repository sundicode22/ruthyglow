/** An error whose message is safe to show to the person using the site. */
export class AppError extends Error {
  constructor(
    message: string,
    public status: 400 | 401 | 403 | 404 | 409 | 429 | 502 = 400,
  ) {
    super(message);
  }
}
export const notFound = (what: string) => new AppError(`${what} not found`, 404);

/** Postgres unique violation; Drizzle wraps the driver error in `cause`. */
export function isUniqueViolation(error: unknown) {
  const e = error as { code?: string; cause?: { code?: string } } | null;
  return e?.code === "23505" || e?.cause?.code === "23505";
}
