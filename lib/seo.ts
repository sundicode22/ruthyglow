import type { Metadata } from "next";
import type { Product } from "@/features/catalog/server/queries";
import type { Service } from "@/features/services/server/queries";
import { WEEKDAYS } from "./constants";
import { sharePhoto } from "./image";
import { siteDescription, siteName, siteUrl } from "./site";
import type { StoreSettings } from "@/server/db/schema";

/** Title, description, canonical and share tags for one public page. */
export function pageMeta(input: { title: string; description: string; path: string; image?: string; absoluteTitle?: boolean }): Metadata {
  // Setting openGraph on a page replaces the inherited one, so the default image is named here.
  const { title, description, path, absoluteTitle } = input;
  const image = sharePhoto(input.image ?? "/opengraph-image");
  return {
    title: absoluteTitle ? { absolute: title } : title,
    description,
    alternates: { canonical: path },
    openGraph: { title, description, url: path, siteName, type: "website", images: [{ url: image, alt: title }] },
    twitter: { card: "summary_large_image", title, description, images: [image] },
  };
}

export const noIndex = (title: string): Metadata => ({ title, robots: { index: false, follow: false } });

export const abs = (path: string) => (path.startsWith("http") ? path : siteUrl + path);
const businessId = `${siteUrl}/#business`;

export function businessLd(s: StoreSettings) {
  return {
    "@type": "NailSalon",
    "@id": businessId,
    name: siteName,
    description: siteDescription,
    url: siteUrl,
    image: abs("/images/hero-zebra.jpg"),
    currenciesAccepted: "XAF",
    ...(s.phone || s.whatsapp ? { telephone: s.phone || s.whatsapp } : {}),
    ...(s.email ? { email: s.email } : {}),
    ...(s.address || s.city
      ? { address: { "@type": "PostalAddress", streetAddress: s.address || undefined, addressLocality: s.city || undefined, addressCountry: s.country } }
      : {}),
    openingHoursSpecification: s.hours.flatMap((h, i) =>
      h ? [{ "@type": "OpeningHoursSpecification", dayOfWeek: WEEKDAYS[i], opens: h.open, closes: h.close }] : [],
    ),
    sameAs: [s.instagram, s.tiktok, s.facebook].filter(Boolean),
  };
}

export const websiteLd = {
  "@type": "WebSite",
  "@id": `${siteUrl}/#website`,
  name: siteName,
  url: siteUrl,
  potentialAction: {
    "@type": "SearchAction",
    target: `${siteUrl}/search?q={search_term_string}`,
    "query-input": "required name=search_term_string",
  },
};

export const breadcrumbLd = (items: { name: string; path: string }[]) => ({
  "@type": "BreadcrumbList",
  itemListElement: items.map((item, i) => ({ "@type": "ListItem", position: i + 1, name: item.name, item: abs(item.path) })),
});

export function productLd(p: Product) {
  const inStock = p.variants.some((v) => v.stock > 0);
  return {
    "@type": "Product",
    name: p.name,
    description: p.description,
    image: p.images.map(abs),
    sku: p.slug,
    category: p.category?.name,
    brand: { "@type": "Brand", name: siteName },
    offers: {
      "@type": "Offer",
      url: abs(`/shop/${p.slug}`),
      price: p.price,
      priceCurrency: "XAF",
      itemCondition: "https://schema.org/NewCondition",
      availability: `https://schema.org/${!inStock ? "OutOfStock" : p.isPreorder ? "PreOrder" : "InStock"}`,
      ...(p.isPreorder && p.preorderShipDate ? { availabilityStarts: p.preorderShipDate } : {}),
      seller: { "@id": businessId },
    },
  };
}

export const serviceLd = (s: Service) => ({
  "@type": "Service",
  name: s.name,
  description: s.description,
  image: abs(s.image),
  serviceType: s.group,
  url: abs(`/services/${s.slug}`),
  provider: { "@id": businessId, "@type": "NailSalon", name: siteName },
  offers: {
    "@type": "Offer",
    priceCurrency: "XAF",
    ...(s.priceFrom ? { priceSpecification: { "@type": "PriceSpecification", minPrice: s.price, priceCurrency: "XAF" } } : { price: s.price }),
  },
});
