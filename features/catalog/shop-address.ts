import { pageNumber } from "@/lib/list";
import { productList, type ProductList } from "./schemas";

type Address = Record<string, string | string[] | undefined>;

export const SORTS: Record<string, { label: string; sort?: string; dir?: "asc" | "desc" }> = {
  "": { label: "Featured" },
  low: { label: "Price: low to high", sort: "price", dir: "asc" },
  high: { label: "Price: high to low", sort: "price", dir: "desc" },
};
export const SHOP_PAGE = 12;

/** Turns ?shape=Almond&sort=low&page=2 into a request. Anything odd in the address is ignored. */
export function shopQuery(address: Address, fixed: Partial<ProductList> = {}): ProductList {
  const one = (key: string) => { const v = address[key]; return (Array.isArray(v) ? v[0] : v) || undefined; };
  const { sort, dir } = SORTS[one("sort") ?? ""] ?? {};
  const asked = { page: pageNumber(one("page")), shape: one("shape"), length: one("length"), finish: one("finish"), sort, dir };
  const read = productList.safeParse({ ...asked, limit: SHOP_PAGE, ...fixed });
  return read.success ? read.data : productList.parse({ limit: SHOP_PAGE, ...fixed });
}

/** The address of another page of the same list. */
export function pageAddress(address: Address, page: number) {
  const next = new URLSearchParams(Object.entries(address).flatMap(([k, v]) => (typeof v === "string" && v && k !== "page" ? [[k, v]] : [])));
  if (page > 1) next.set("page", String(page));
  return `?${next}`;
}
