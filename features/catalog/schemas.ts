import { z } from "zod";
import { listQuery } from "@/lib/list";
import { day, optionalText, photo, requiredText, shortText, slug, whole } from "@/lib/schemas";

export const productBody = z
  .object({
    slug,
    name: requiredText("Enter a name", 120, 2),
    tagline: shortText(160),
    description: shortText(5000),
    price: whole(100),
    compareAtPrice: whole(100).nullable(),
    images: z.array(photo).min(1, "Add at least one photo").max(8, "Use up to 8 photos"),
    categoryId: z.string().nullable().transform((v) => v || null),
    shape: optionalText(40),
    length: optionalText(40),
    finish: optionalText(40),
    isPreorder: z.boolean(),
    preorderShipDate: z.union([day, z.literal("")], { error: "Choose a day" }).nullable().transform((v) => v || null),
    depositPercent: whole(10, 100),
    featured: z.boolean(),
    active: z.boolean(),
    seoTitle: optionalText(70),
    seoDescription: optionalText(170),
    variants: z.array(z.object({ size: requiredText("Enter a size", 30), stock: whole(0) })).min(1, "Add at least one size").max(12),
  })
  .superRefine((p, ctx) => {
    if (p.isPreorder && !p.preorderShipDate) ctx.addIssue({ code: "custom", path: ["preorderShipDate"], message: "Choose the day it ships" });
    if (p.compareAtPrice !== null && p.compareAtPrice <= p.price) ctx.addIssue({ code: "custom", path: ["compareAtPrice"], message: "The old price must be higher than the price" });
  });
export type ProductInput = z.output<typeof productBody>;

export const categoryBody = z.object({
  slug,
  name: requiredText("Enter a name", 80, 2),
  description: shortText(500),
  image: photo.nullable(),
  sortOrder: whole(-1000, 1000),
});
export type CategoryInput = z.output<typeof categoryBody>;

const text = z.string().max(60).optional();
/** Filters of the shop. The dashboard uses `tab` and `category`. */
export const productList = listQuery.extend({
  tab: z.enum(["ready", "preorder", "out", "hidden"]).optional(),
  /** A collection's id. */
  category: z.string().max(64).optional(),
  shape: text,
  length: text,
  finish: text,
});
export type ProductList = z.output<typeof productList>;
