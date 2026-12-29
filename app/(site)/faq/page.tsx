import { JsonLd } from "@/components/shared/json-ld";
import { Breadcrumbs } from "@/components/site/breadcrumbs";
import { QuestionList } from "@/features/content/components/faq-list";
import { LinkButton } from "@/components/site/link-button";
import { getTokens } from "@/features/content/components/rich-text";
import { ContentHeading, Section } from "@/components/site/section";
import { fillTokens } from "@/features/payments/receipt";
import { pageMeta } from "@/lib/seo";
import { getContent } from "@/features/content/server/queries";

export async function generateMetadata() {
  const c = await getContent("faqPage");
  return pageMeta({ title: c.seoTitle, description: c.seoDescription, path: "/faq" });
}

export default async function FaqPage() {
  const [c, tokens] = await Promise.all([getContent("faqPage"), getTokens()]);
  const items = c.items.map((q) => ({ group: q.group, title: q.question, text: fillTokens(q.answer, tokens) }));
  const groups = [...new Set(items.map((i) => i.group))];
  return (
    <Section>
      <JsonLd data={{ "@type": "FAQPage", mainEntity: items.map((i) => ({ "@type": "Question", name: i.title, acceptedAnswer: { "@type": "Answer", text: i.text } })) }} />
      <Breadcrumbs items={[{ name: "Questions", path: "/faq" }]} />
      <ContentHeading as="h1" content={c}><LinkButton href="/contact" variant="ink" className="self-start md:self-end">Ask us</LinkButton></ContentHeading>
      <div className="space-y-10">
        {groups.map((group) => (
          <div key={group} className="grid gap-x-10 gap-y-2 border-t pt-6 md:grid-cols-[1fr_2fr]">
            <h2 className="text-2xl tracking-tight">{group}</h2>
            <QuestionList items={items.filter((i) => i.group === group)} />
          </div>
        ))}
      </div>
    </Section>
  );
}
