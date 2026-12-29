import { z } from "zod";

/** What every list request can ask for. Features add their own filters with `.extend()`. */
export const listQuery = z.object({
  page: z.coerce.number().int().min(1).max(100_000).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(15),
  /** Words to look for. All of them have to be found. */
  q: z.string().trim().max(100).default(""),
  sort: z.string().max(40).optional(),
  dir: z.enum(["asc", "desc"]).default("asc"),
});
export type ListQuery = z.output<typeof listQuery>;

export const dayFilter = z.iso.date("Choose a day").optional();

/** The page number of an address, where people can type anything. */
export const pageNumber = (value: unknown) => { const n = Number(value); return Number.isInteger(n) && n > 0 && n <= 100_000 ? n : 1; };

/** One page of a list. */
export type Page<T> = { items: T[]; total: number; page: number; pages: number };
