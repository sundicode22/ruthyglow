import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import type { ProductList } from "../schemas";
import { CatalogService } from "./service";

// Cached for the public pages. The dashboard expires the tag when something changes.

export async function getProducts() {
  "use cache";
  cacheLife("hours");
  cacheTag("catalog");
  return CatalogService.listProducts();
}

export async function getProductPage(query: ProductList) {
  "use cache";
  cacheLife("hours");
  cacheTag("catalog");
  return CatalogService.products(query);
}

export async function getFacets() {
  "use cache";
  cacheLife("hours");
  cacheTag("catalog");
  return CatalogService.facets();
}

export async function getProduct(slug: string) {
  "use cache";
  cacheLife("hours");
  cacheTag("catalog");
  return (await CatalogService.getBySlug(slug)) ?? null;
}

export async function getCategories() {
  "use cache";
  cacheLife("hours");
  cacheTag("catalog");
  return CatalogService.listCategories();
}

export type Product = Awaited<ReturnType<typeof getProducts>>[number];
export type Category = Awaited<ReturnType<typeof getCategories>>[number];
