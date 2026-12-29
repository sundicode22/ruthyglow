import type { MetadataRoute } from "next";
import { abs } from "@/lib/seo";
import { siteUrl } from "@/lib/site";
import { getCategories, getProducts } from "@/features/catalog/server/queries";
import { getServices } from "@/features/services/server/queries";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [products, services, categories] = await Promise.all([getProducts(), getServices(), getCategories()]);
  const pages = ["", "/services", "/shop", "/pre-orders", "/book", "/gallery", "/about", "/contact", "/faq", "/size-guide", "/delivery-returns", "/privacy", "/terms"];
  return [
    ...pages.map((path) => ({ url: siteUrl + path })),
    ...categories.map((c) => ({ url: `${siteUrl}/collections/${c.slug}` })),
    ...services.map((s) => ({ url: `${siteUrl}/services/${s.slug}`, lastModified: s.updatedAt, images: [abs(s.image)] })),
    ...products.map((p) => ({ url: `${siteUrl}/shop/${p.slug}`, lastModified: p.updatedAt, images: p.images.map(abs) })),
  ];
}
