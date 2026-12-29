import type { Answer } from "@/lib/http";
import type { GalleryService } from "./server/service";

export type { GalleryInput } from "./schemas";
export type GalleryPhoto = Answer<typeof GalleryService.page>["items"][number];
