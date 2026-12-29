import { revalidateTag } from "next/cache";

export type CacheTag = "catalog" | "services" | "gallery" | "reviews" | "settings" | "content";

/** Make a change visible on the next visit to the public site. */
export function expire(...tags: CacheTag[]) {
  if (process.env.NODE_ENV === "test") return; // The page cache only exists inside Next.js.
  tags.forEach((tag) => revalidateTag(tag, { expire: 0 }));
}
