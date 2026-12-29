import { Breadcrumbs } from "@/components/site/breadcrumbs";
import { CollectionNav } from "@/features/catalog/components/collection-nav";
import { ContentHeading, Section } from "@/components/site/section";
import { ShopList } from "@/features/catalog/components/shop-list";
import { pageMeta } from "@/lib/seo";
import { getContent } from "@/features/content/server/queries";

export async function generateMetadata() {
  const c = await getContent("shopPage");
  return pageMeta({ title: c.seoTitle, description: c.seoDescription, path: "/shop" });
}

export default async function ShopPage({ searchParams }: PageProps<"/shop">) {
  const c = await getContent("shopPage");
  return (
    <Section>
      <Breadcrumbs items={[{ name: "Shop", path: "/shop" }]} />
      <ContentHeading as="h1" content={c} />
      <CollectionNav />
      <ShopList searchParams={searchParams} path="/shop" filters />
    </Section>
  );
}
