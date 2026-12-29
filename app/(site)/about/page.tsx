import { Photo } from "@/components/shared/photo";
import { Breadcrumbs } from "@/components/site/breadcrumbs";
import { LinkButton } from "@/components/site/link-button";
import { RichText } from "@/features/content/components/rich-text";
import { ContentHeading, Section } from "@/components/site/section";
import { pageMeta } from "@/lib/seo";
import { getContent } from "@/features/content/server/queries";

export async function generateMetadata() {
  const c = await getContent("aboutPage");
  return pageMeta({ title: c.seoTitle, description: c.seoDescription, path: "/about", image: c.image1 });
}

export default async function AboutPage() {
  const c = await getContent("aboutPage");
  return (
    <>
      <Section>
        <Breadcrumbs items={[{ name: "About us", path: "/about" }]} />
        <ContentHeading as="h1" content={c} />
        <div className="grid gap-3 md:h-[30rem] md:grid-cols-3">
          <div className="relative aspect-[4/3] overflow-hidden rounded-2xl md:col-span-2 md:aspect-auto"><Photo src={c.image1} alt={c.image1Alt} fill preload sizes="(min-width: 768px) 66vw, 100vw" className="object-cover" /></div>
          <div className="relative aspect-[4/3] overflow-hidden rounded-2xl md:aspect-auto"><Photo src={c.image2} alt={c.image2Alt} fill sizes="(min-width: 768px) 33vw, 100vw" className="object-cover" /></div>
        </div>
      </Section>
      <Section className="grid gap-8 md:grid-cols-2">
        <h2 className="text-3xl leading-[1.15] tracking-tight sm:text-4xl">{c.storyTitle}<span className="block text-soft">{c.storyMuted}</span></h2>
        <div>
          <RichText>{c.story}</RichText>
          <div className="mt-6 flex flex-wrap gap-2"><LinkButton href="/book">Book a visit</LinkButton><LinkButton href="/shop" variant="ink">Shop nails</LinkButton></div>
        </div>
      </Section>
      {c.values.length > 0 && (
        <Section>
          <ul className="grid gap-8 md:grid-cols-3">{c.values.map((v) => <li key={v.title}><h2 className="text-xl tracking-tight">{v.title}</h2><p className="mt-2 text-foreground/75">{v.text}</p></li>)}</ul>
        </Section>
      )}
    </>
  );
}
