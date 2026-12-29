import { z } from "zod";
import { listQuery } from "@/lib/list";
import { photo, requiredText, shortText, whole } from "@/lib/schemas";

export const galleryBody = z.object({
  title: requiredText("Enter a title", 80, 2),
  caption: shortText(200),
  image: photo,
  tag: requiredText("Enter a group", 40, 2),
  sortOrder: whole(-1000, 1000),
  active: z.boolean(),
});
export type GalleryInput = z.output<typeof galleryBody>;

export const galleryList = listQuery.extend({ tab: z.enum(["visible", "hidden"]).optional(), tag: z.string().max(40).optional() });
export type GalleryList = z.output<typeof galleryList>;
