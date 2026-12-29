import type { Answer } from "@/lib/http";
import type { reviewStatusBody } from "./server/model";
import type { ReviewService } from "./server/service";

export type { ReviewInput } from "./schemas";
export type ReviewStatus = (typeof reviewStatusBody.static)["status"];
export type AdminReview = Answer<typeof ReviewService.listAll>["items"][number];
