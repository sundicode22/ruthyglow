import { z } from "zod";
import { listQuery } from "@/lib/list";
import { photo, requiredText, shortText, slug, whole } from "@/lib/schemas";

export const serviceBody = z.object({
  slug,
  name: requiredText("Enter a name", 120, 2),
  group: requiredText("Enter a group", 60, 2),
  summary: shortText(200),
  description: shortText(5000),
  includes: z.array(z.string().trim()).transform((lines) => lines.filter(Boolean)).pipe(z.array(z.string().max(120, "Use up to 120 characters a line")).max(12, "Use up to 12 lines")),
  price: whole(0),
  priceFrom: z.boolean(),
  durationMinutes: whole(15, 480),
  image: photo,
  featured: z.boolean(),
  active: z.boolean(),
  sortOrder: whole(-1000, 1000),
});
export type ServiceInput = z.output<typeof serviceBody>;

export const serviceList = listQuery.extend({ tab: z.enum(["visible", "hidden"]).optional() });
export type ServiceList = z.output<typeof serviceList>;
