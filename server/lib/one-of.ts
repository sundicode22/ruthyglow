import { t } from "elysia";

/**
 * One of a fixed list of strings. Use this and not `t.UnionEnum`: that one fills in its first
 * value when the field is missing, which would change data nobody asked to change.
 */
export const oneOf = <const T extends readonly [string, ...string[]]>(values: T) =>
  t.Unsafe<T[number]>(t.Union(values.map((value) => t.Literal(value))));
