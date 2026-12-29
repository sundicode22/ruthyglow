import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { getContent } from "@/features/content/server/queries";
import { Breadcrumbs } from "@/components/site/breadcrumbs";
import { RichText } from "./rich-text";
import { ContentHeading, Section } from "@/components/site/section";

type PolicyKey = "privacyPage" | "termsPage" | "deliveryPage";

export async function policyMeta(key: PolicyKey, path: string): Promise<Metadata> {
  const c = await getContent(key);
  return pageMeta({ title: c.seoTitle, description: c.seoDescription, path });
}

export async function PolicyPage({ contentKey, path }: { contentKey: PolicyKey; path: string }) {
  const c = await getContent(contentKey);
  return (
    <Section>
      <Breadcrumbs items={[{ name: c.seoTitle, path }]} />
      <ContentHeading as="h1" content={c} />
      <RichText className="max-w-2xl">{c.body}</RichText>
    </Section>
  );
}
