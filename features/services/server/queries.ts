import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { StudioService } from "./service";

// Cached for the public pages. The dashboard expires the tag when something changes.

export async function getServices() {
  "use cache";
  cacheLife("hours");
  cacheTag("services");
  return StudioService.list();
}

export async function getService(slug: string) {
  "use cache";
  cacheLife("hours");
  cacheTag("services");
  return (await StudioService.getBySlug(slug)) ?? null;
}

export type Service = Awaited<ReturnType<typeof getServices>>[number];
