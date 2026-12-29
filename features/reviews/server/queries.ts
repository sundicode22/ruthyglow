import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { ReviewService } from "./service";

// Cached for the public pages. The dashboard expires the tag when something changes.

export async function getReviews(options: { productId?: string; limit: number }) {
  "use cache";
  cacheLife("hours");
  cacheTag("reviews");
  return ReviewService.approved(options);
}

export type Review = Awaited<ReturnType<typeof getReviews>>[number];
