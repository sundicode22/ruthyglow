import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Breadcrumbs } from "@/components/site/breadcrumbs";
import { CollectionNav } from "@/features/catalog/components/collection-nav";
import { PageSkeleton } from "@/components/site/page-skeleton";
import { Heading, Section } from "@/components/site/section";
import { pageMeta } from "@/lib/seo";
import { getCategories } from "@/features/catalog/server/queries";
import { ShopList } from "@/features/catalog/components/shop-list";

type Props = PageProps<"/collections/[slug]">;
const find = async (slug: string) => (await getCategories()).find((c) => c.slug === slug);

export async function generateStaticParams() {
  const categories = await getCategories();
  return categories.length ? categories.map(({ slug }) => ({ slug })) : [{ slug: "none" }];
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const category = await find((await params).slug);
  if (!category) return { title: "Collection not found" };
  return pageMeta({
    title: `${category.name} press-on nails`,
    description: category.description,
    path: `/collections/${category.slug}`,
    image: category.image ?? undefined,
  });
}

export default function CollectionPage(props: Props) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Collection {...props} />
    </Suspense>
  );
}

async function Collection({ params, searchParams }: Props) {
  const category = await find((await params).slug);
  if (!category) notFound();
  return (
    <Section>
      <Breadcrumbs items={[{ name: "Shop", path: "/shop" }, { name: category.name, path: `/collections/${category.slug}` }]} />
      <Heading as="h1" label="Collection" title={category.name} aside={<p>{category.description}</p>} />
      <CollectionNav active={category.slug} />
      <ShopList searchParams={searchParams} path={`/collections/${category.slug}`} fixed={{ category: category.id }} empty={<p className="py-16 text-center text-muted-foreground">New sets are coming to this collection soon.</p>} />
    </Section>
  );
}
