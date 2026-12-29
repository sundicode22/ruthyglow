import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import type { Content, ContentKey } from "@/features/content/registry";
import { ContentService } from "./service";

// Cached for the public pages. The dashboard expires the tag when something changes.

export async function getContent<K extends ContentKey>(key: K): Promise<Content<K>> {
  "use cache";
  cacheLife("hours");
  cacheTag("content");
  return ContentService.section(key);
}
