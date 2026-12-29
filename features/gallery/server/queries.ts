import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import type { GalleryList } from "../schemas";
import { GalleryService } from "./service";

// Cached for the public pages. The dashboard expires the tag when something changes.

export async function getGallery(query: GalleryList) {
  "use cache";
  cacheLife("hours");
  cacheTag("gallery");
  return GalleryService.page(query);
}

export async function getGalleryTags() {
  "use cache";
  cacheLife("hours");
  cacheTag("gallery");
  return GalleryService.tags();
}

export type GalleryItem = Awaited<ReturnType<typeof getGallery>>["items"][number];
