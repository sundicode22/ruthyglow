import type { Answer } from "@/lib/http";
import type { CatalogService } from "./server/service";

export type { CategoryInput, ProductInput } from "./schemas";
export type ProductItem = Answer<typeof CatalogService.products>["items"][number];
export type CategoryItem = Answer<typeof CatalogService.listCategories>[number];
export type SavedProduct = Answer<typeof CatalogService.saveProduct>;
export type SavedCategory = Answer<typeof CatalogService.saveCategory>;
