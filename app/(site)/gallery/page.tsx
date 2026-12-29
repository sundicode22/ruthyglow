import { cn } from "cn";
import Link from "next/link";
import { Suspense } from "react";
import { samePage } from "@/components/shared/transitions";
import { LinkPager } from "@/components/shared/link-pager";
import { pageNumber } from "@/lib/list";
import { galleryList } from "@/features/gallery/schemas";
import { Breadcrumbs } from "@/components/site/breadcrumbs";
import { GalleryGrid } from "@/features/gallery/components/gallery-grid";
import { LinkButton } from "@/components/site/link-button";
import { ContentHeading, Section } from "@/components/site/section";
import { pageMeta } from "@/lib/seo";
import { getContent } from "@/features/content/server/queries";
import { getGallery, getGalleryTags } from "@/features/gallery/server/queries";

export async function generateMetadata() {
  const c = await getContent("galleryPage");
  return pageMeta({ title: c.seoTitle, description: c.seoDescription, path: "/gallery", image: "/images/studio-green.jpg" });
}

type Props = PageProps<"/gallery">;

export default async function GalleryPage({ searchParams }: Props) {
  const c = await getContent("galleryPage");
  return (
    <Section>
      <Breadcrumbs items={[{ name: "Gallery", path: "/gallery" }]} />
      <ContentHeading as="h1" content={c}><LinkButton href="/book" className="self-start md:self-end">{c.button}</LinkButton></ContentHeading>
      <Suspense fallback={<Photos address={{}} />}><Asked searchParams={searchParams} /></Suspense>
    </Section>
  );
}
const Asked = async ({ searchParams }: Pick<Props, "searchParams">) => <Photos address={await searchParams} />;

async function Photos({ address }: { address: Awaited<Props["searchParams"]> }) {
  const asked = galleryList.safeParse({ tag: address.tag, page: pageNumber(address.page), limit: 12 });
  const query = asked.success ? asked.data : galleryList.parse({ limit: 12 });
  const [list, tags] = await Promise.all([getGallery(query), getGalleryTags()]);
  const href = (tag: string | undefined, page = 1) => { const q = new URLSearchParams({ ...(tag ? { tag } : {}), ...(page > 1 ? { page: String(page) } : {}) }); return `/gallery${q.size ? `?${q}` : ""}`; };
  return (
    <>
      <nav aria-label="Kinds of photos" className="mb-6 flex flex-wrap gap-2">
        {[undefined, ...tags].map((tag) => (
          <Link key={tag ?? "all"} href={href(tag)} scroll={false} transitionTypes={samePage} aria-current={tag === query.tag ? "page" : undefined} className={cn("rounded-full px-4 py-2 text-sm transition-colors", tag === query.tag ? "bg-primary" : "bg-muted hover:bg-accent")}>{tag ?? "All"}</Link>
        ))}
      </nav>
      <GalleryGrid items={list.items} />
      <LinkPager page={list.page} pages={list.pages} addresses={Array.from({ length: list.pages }, (_, i) => href(query.tag, i + 1))} />
    </>
  );
}
