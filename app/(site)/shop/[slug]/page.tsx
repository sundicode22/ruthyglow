import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { JsonLd } from "@/components/shared/json-ld";
import { Breadcrumbs } from "@/components/site/breadcrumbs";
import { QuestionList } from "@/features/content/components/faq-list";
import { PageSkeleton } from "@/components/site/page-skeleton";
import { ProductGrid } from "@/features/catalog/components/product-card";
import { ProductGallery } from "@/features/catalog/components/product-gallery";
import { ProductPurchase } from "@/features/catalog/components/product-purchase";
import { ReviewForm } from "@/features/reviews/components/review-form";
import { ReviewCard } from "@/features/reviews/components/reviews";
import { getTokens } from "@/features/content/components/rich-text";
import { Heading, Section } from "@/components/site/section";
import { Card } from "@/components/ui/card";
import { formatPrice } from "@/lib/format";
import { fillTokens } from "@/features/payments/receipt";
import { pageMeta, productLd } from "@/lib/seo";
import { getProduct, getProductPage, getProducts } from "@/features/catalog/server/queries";
import { getContent } from "@/features/content/server/queries";
import { getReviews } from "@/features/reviews/server/queries";
import { productList } from "@/features/catalog/schemas";

type Props = PageProps<"/shop/[slug]">;

export async function generateStaticParams() {
  const products = await getProducts();
  return products.length ? products.map(({ slug }) => ({ slug })) : [{ slug: "none" }];
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const product = await getProduct((await params).slug);
  if (!product) return { title: "Product not found" };
  return pageMeta({
    title: product.seoTitle ?? `${product.name} press-on nails`,
    description: product.seoDescription ?? `${product.tagline} ${[product.shape, product.length, product.finish].filter(Boolean).join(", ")}. ${formatPrice(product.price)}.${product.isPreorder ? " Available to pre-order." : ""}`,
    path: `/shop/${product.slug}`,
    image: product.images[0],
  });
}

export default function ProductPage(props: Props) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <ProductDetail {...props} />
    </Suspense>
  );
}

async function ProductDetail({ params }: Props) {
  const { slug } = await params;
  const [product, info, tokens] = await Promise.all([getProduct(slug), getContent("productInfo"), getTokens()]);
  if (!product) notFound();
  const [reviews, same, any] = await Promise.all([
    getReviews({ productId: product.id, limit: 20 }),
    getProductPage(productList.parse({ limit: 5, ...(product.categoryId ? { category: product.categoryId } : {}) })),
    getProductPage(productList.parse({ limit: 5 })),
  ]);
  // First the same collection, then the rest.
  const related = [...new Map([...same.items, ...any.items].map((p) => [p.id, p])).values()].filter((p) => p.id !== product.id).slice(0, 4);
  const facts = [["Shape", product.shape], ["Length", product.length], ["Finish", product.finish]].filter(([, v]) => v);

  return (
    <>
      <JsonLd data={productLd(product)} />
      <Section>
        <Breadcrumbs
          items={[
            { name: "Shop", path: "/shop" },
            ...(product.category ? [{ name: product.category.name, path: `/collections/${product.category.slug}` }] : []),
            { name: product.name, path: `/shop/${product.slug}` },
          ]}
        />
        <div className="grid gap-8 md:grid-cols-2 lg:gap-14">
          <ProductGallery images={product.images} name={product.name} slug={product.slug} />
          <div>
            <p className="mb-2 text-sm">/{product.isPreorder ? "Pre-order" : (product.category?.name ?? "Press-on nails")}</p>
            <h1 className="text-4xl leading-[1.12] tracking-tight sm:text-5xl">{product.name}</h1>
            <p className="mt-2 text-xl text-soft">{product.tagline}</p>
            <p className="mt-5 text-2xl">
              {formatPrice(product.price)}
              {product.compareAtPrice && product.compareAtPrice > product.price && <s className="ml-3 text-lg text-muted-foreground">{formatPrice(product.compareAtPrice)}</s>}
            </p>
            <ProductPurchase product={product} />
            <p className="mt-8 leading-relaxed text-foreground/80">{product.description}</p>
            {facts.length > 0 && (
              <dl className="mt-6 grid grid-cols-3 gap-2">
                {facts.map(([label, value]) => (
                  <Card key={label} className="block rounded-2xl bg-muted p-4 text-base ring-0">
                    <dt className="text-sm text-muted-foreground">{label}</dt>
                    <dd className="mt-0.5">{value}</dd>
                  </Card>
                ))}
              </dl>
            )}
            <div className="mt-6"><QuestionList items={info.items.map((i) => ({ title: i.title, text: fillTokens(i.text, tokens) }))} /></div>
          </div>
        </div>
      </Section>
      <Section>
        <Heading label="Reviews" title="Worn it?" muted="Tell us how it went" />
        <div className="grid gap-6 md:grid-cols-2">
          <div className="space-y-3">
            {reviews.length ? reviews.map((r) => <ReviewCard key={r.id} review={r} />) : <p className="text-muted-foreground">No reviews yet. Yours can be the first.</p>}
          </div>
          <ReviewForm productId={product.id} />
        </div>
      </Section>
      <Section>
        <Heading title="More to try" />
        <ProductGrid products={related} related />
      </Section>
    </>
  );
}
