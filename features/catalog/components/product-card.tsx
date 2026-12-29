import { Photo } from "@/components/shared/photo";
import { openPhoto, SharedPhoto } from "@/components/shared/transitions";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { formatDate, formatPrice } from "@/lib/format";
import type { ProductItem } from "../types";

/** Only what a card shows, so rows from the database and from the API both fit. */
type Product = Pick<ProductItem, "id" | "slug" | "name" | "tagline" | "images" | "price" | "compareAtPrice" | "isPreorder" | "preorderShipDate"> & { variants: { stock: number }[] };

export function ProductCard({ product, priority, related }: { product: Product; priority?: boolean; related?: boolean }) {
  const soldOut = product.variants.every((v) => v.stock === 0);
  return (
    <Card className="group relative block overflow-visible rounded-none bg-transparent py-0 text-base ring-0">
      <SharedPhoto name={related ? null : `product-${product.slug}`}>
      <div className="relative aspect-[5/6] overflow-hidden rounded-2xl bg-muted">
        <Photo
          src={product.images[0]}
          alt={`${product.name} press-on nails`}
          fill
          preload={priority}
          sizes="(min-width: 1024px) 25vw, 50vw"
          className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
        />
        {(soldOut || product.isPreorder) && (
          <Badge className="absolute top-3 left-3 h-6 bg-card px-2.5 text-xs font-normal">{soldOut ? "Sold out" : "Pre-order"}</Badge>
        )}
      </div>
      </SharedPhoto>
      <h3 className="mt-3 text-lg leading-tight">
        <Link href={`/shop/${product.slug}`} prefetch transitionTypes={openPhoto} className="after:absolute after:inset-0 after:rounded-2xl focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-ring">
          {product.name}
        </Link>
      </h3>
      <p className="mt-0.5 text-sm text-muted-foreground">{product.tagline}</p>
      <p className="mt-1.5 text-sm">
        {formatPrice(product.price)}
        {product.compareAtPrice && product.compareAtPrice > product.price && (
          <s className="ml-2 text-muted-foreground">{formatPrice(product.compareAtPrice)}</s>
        )}
        {product.isPreorder && product.preorderShipDate && (
          <span className="block text-muted-foreground">Ships {formatDate(product.preorderShipDate)}</span>
        )}
      </p>
    </Card>
  );
}

export const ProductGrid = ({ products, priority = 0, related }: { products: Product[]; priority?: number; /** On the page of another product. */ related?: boolean }) => (
  <div className="grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-4 lg:grid-cols-4">
    {products.map((p, i) => (
      <ProductCard key={p.id} product={p} priority={i < priority} related={related} />
    ))}
  </div>
);
