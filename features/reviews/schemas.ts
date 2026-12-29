import { z } from "zod";
import { listQuery } from "@/lib/list";
import { requiredText } from "@/lib/schemas";

export const reviewBody = z.object({
  name: requiredText("Enter your name", 60, 2),
  rating: z.number({ error: "Choose a rating" }).int().min(1).max(5),
  body: requiredText("Write at least 10 characters", 600, 10),
  productId: z.string().max(64).nullable(),
});
export type ReviewInput = z.output<typeof reviewBody>;

export const reviewList = listQuery.extend({ tab: z.enum(["pending", "approved", "hidden"]).optional(), rating: z.coerce.number().int().min(1).max(5).optional() });
export type ReviewList = z.output<typeof reviewList>;
