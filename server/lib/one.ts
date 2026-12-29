import { notFound } from "./errors";

/** The first row, or a "not found" answer. */
export const one = <T>(rows: T[], what: string) => {
  if (!rows[0]) throw notFound(what);
  return rows[0];
};
