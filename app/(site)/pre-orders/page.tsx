import { Breadcrumbs } from "@/components/site/breadcrumbs";
import { LinkButton } from "@/components/site/link-button";
import { ContentHeading, Section } from "@/components/site/section";
import { Empty, EmptyDescription, EmptyHeader } from "@/components/ui/empty";
import { pageMeta } from "@/lib/seo";
import { getContent } from "@/features/content/server/queries";
import { ShopList } from "@/features/catalog/components/shop-list";

export async function generateMetadata() {
  const c = await getContent("preordersPage");
  return pageMeta({ title: c.seoTitle, description: c.seoDescription, path: "/pre-orders" });
}

export default async function PreOrdersPage({ searchParams }: PageProps<"/pre-orders">) {
  const c = await getContent("preordersPage");
  return (
    <>
      <Section>
        <Breadcrumbs items={[{ name: "Pre-orders", path: "/pre-orders" }]} />
        <ContentHeading as="h1" content={c} />
        <ShopList searchParams={searchParams} path="/pre-orders" fixed={{ tab: "preorder" }} empty={
          <Empty className="py-16"><EmptyHeader><EmptyDescription className="text-base">{c.empty}</EmptyDescription></EmptyHeader><LinkButton href="/shop">Shop ready-made nails</LinkButton></Empty>
        } />
      </Section>
      {c.steps.length > 0 && (
        <Section>
          <h2 className="mb-8 text-3xl tracking-tight">{c.stepsTitle}</h2>
          <ol className="grid gap-8 md:grid-cols-3">
            {c.steps.map((s, i) => <li key={s.title}><span className="text-3xl text-foreground/50">{i + 1}</span><h3 className="mt-2 text-xl tracking-tight">{s.title}</h3><p className="mt-1.5 text-foreground/75">{s.text}</p></li>)}
          </ol>
        </Section>
      )}
    </>
  );
}
