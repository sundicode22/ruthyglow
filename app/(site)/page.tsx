import { ArrowRight02Icon, Location01Icon } from "@hugeicons/core-free-icons";
import type { Metadata } from "next";
import { Photo } from "@/components/shared/photo";
import Link from "next/link";
import { FeatureIcon } from "@/components/shared/feature-icon";
import { Icon } from "@/components/shared/icon";
import { JsonLd } from "@/components/shared/json-ld";
import { CollectionTile } from "@/features/catalog/components/collection-tile";
import { QuestionList } from "@/features/content/components/faq-list";
import { Hours } from "@/features/settings/components/hours";
import { LinkButton } from "@/components/site/link-button";
import { ProductGrid } from "@/features/catalog/components/product-card";
import { ReviewWall } from "@/features/reviews/components/reviews";
import { getTokens } from "@/features/content/components/rich-text";
import { ContentHeading, Section } from "@/components/site/section";
import { ServiceTile } from "@/features/services/components/service-tile";
import { Badge } from "@/components/ui/badge";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import { Item, ItemContent, ItemDescription, ItemGroup, ItemTitle } from "@/components/ui/item";
import { formatDate } from "@/lib/format";
import { fillTokens } from "@/features/payments/receipt";
import { businessLd, pageMeta, websiteLd } from "@/lib/seo";
import { getCategories, getProductPage } from "@/features/catalog/server/queries";
import { getContent } from "@/features/content/server/queries";
import { getGallery } from "@/features/gallery/server/queries";
import { getReviews } from "@/features/reviews/server/queries";
import { getServices } from "@/features/services/server/queries";
import { getSettings } from "@/features/settings/server/queries";
import { galleryList } from "@/features/gallery/schemas";
import { productList } from "@/features/catalog/schemas";

export async function generateMetadata(): Promise<Metadata> {
  const hero = await getContent("hero");
  return pageMeta({ title: hero.seoTitle, absoluteTitle: true, description: hero.seoDescription, path: "/" });
}

/** Every section reads its words and photos from the dashboard, and its lists from the shop. */
export default function HomePage() {
  return (
    <>
      <Hero />
      <Services />
      <Steps />
      <Shop />
      <Collections />
      <Preorder />
      <Why />
      <Kit />
      <Gallery />
      <Reviews />
      <Questions />
      <Visit />
      <Closing />
    </>
  );
}

const more = "self-start md:self-end";
const photo = "object-cover";

async function Hero() {
  const [c, services, settings] = await Promise.all([getContent("hero"), getServices(), getSettings()]);
  return (
    <Section className="pt-8 sm:pt-12">
      <JsonLd data={businessLd(settings)} />
      <JsonLd data={websiteLd} />
      <div className="mb-8 flex flex-col gap-6 md:mb-12 md:flex-row md:items-end md:justify-between">
        <h1 className="text-4xl leading-[1.15] tracking-tight sm:text-5xl lg:text-6xl">{c.line1}<br />{c.line2}<br /><span className="text-soft">{c.muted}</span></h1>
        <div className="max-w-sm md:text-right">
          <p className="text-muted-foreground">{c.text}</p>
          <div className="mt-5 flex flex-wrap gap-2 md:justify-end">
            <LinkButton href={c.primaryHref}>{c.primaryLabel} <Icon icon={ArrowRight02Icon} /></LinkButton>
            <LinkButton href={c.secondaryHref} variant="ink">{c.secondaryLabel}</LinkButton>
          </div>
        </div>
      </div>
      <div className="relative aspect-[4/5] overflow-hidden rounded-2xl bg-muted sm:aspect-[16/9] lg:aspect-[2.4/1]">
        <Photo src={c.image} alt={c.imageAlt} fill preload sizes="(min-width: 1320px) 1240px, 100vw" className={photo} />
        <div className="absolute inset-0 bg-linear-to-t from-black/55 to-transparent" />
        <div className="absolute inset-x-5 bottom-5 flex flex-col gap-5 sm:inset-x-8 sm:bottom-8 md:flex-row md:items-end md:justify-between">
          <p className="text-4xl leading-[1.12] tracking-tight text-white sm:text-5xl">{c.overlay1}<br />{c.overlay2}</p>
          <ul className="flex max-w-md flex-wrap gap-2 md:justify-end">
            {services.slice(0, 6).map((s) => (
              <li key={s.id}><Badge render={<Link href={`/services/${s.slug}`} />} className="h-8 rounded-full bg-white/25 px-3.5 text-sm font-normal text-white backdrop-blur-md hover:bg-white/40">{s.name}</Badge></li>
            ))}
          </ul>
        </div>
      </div>
    </Section>
  );
}

async function Services() {
  const [c, services] = await Promise.all([getContent("homeServices"), getServices()]);
  const [first, second, third, fourth] = services.filter((s) => s.featured);
  if (!c.visible || !first) return null;
  return (
    <Section>
      <ContentHeading content={c}><LinkButton href="/services" variant="ink" className={more}>{c.button}</LinkButton></ContentHeading>
      <div className="grid gap-3 md:h-[30rem] md:grid-cols-3 md:grid-rows-2">
        <ServiceTile service={first} className="aspect-[4/5] md:row-span-2 md:aspect-auto" />
        {second && <ServiceTile service={second} className="aspect-[4/5] md:row-span-2 md:aspect-auto" />}
        {third && <ServiceTile service={third} />}
        {fourth && <ServiceTile service={fourth} />}
      </div>
    </Section>
  );
}

async function Steps() {
  const c = await getContent("homeSteps");
  if (!c.visible) return null;
  return (
    <Section>
      <ContentHeading content={c} />
      <ol className="grid gap-3 md:auto-cols-fr md:grid-flow-col">
        {c.steps.map((s) => (
          <li key={s.title}>
            <Card className="h-full gap-0 rounded-2xl bg-muted p-6 ring-0">
              <FeatureIcon name={s.icon} />
              <CardTitle className="mt-10 text-2xl font-normal tracking-tight"><h3>{s.title}</h3></CardTitle>
              <CardDescription className="mt-1.5 text-base">{s.text}</CardDescription>
            </Card>
          </li>
        ))}
      </ol>
    </Section>
  );
}

async function Shop() {
  const [c, products] = await Promise.all([getContent("homeShop"), getProductPage(productList.parse({ tab: "ready", limit: 4 }))]);
  const ready = products.items;
  if (!c.visible || !ready.length) return null;
  return (
    <Section>
      <ContentHeading content={c}><LinkButton href="/shop" variant="ink" className={more}>{c.button}</LinkButton></ContentHeading>
      <ProductGrid products={ready} />
    </Section>
  );
}

async function Collections() {
  const [c, categories] = await Promise.all([getContent("homeCollections"), getCategories()]);
  const shown = categories.filter((x) => x.products > 0 && x.image).slice(0, 4);
  if (!c.visible || !shown.length) return null;
  return (
    <Section>
      <ContentHeading content={c} />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">{shown.map((x) => <CollectionTile key={x.id} category={x} />)}</div>
    </Section>
  );
}

async function Preorder() {
  const [c, products] = await Promise.all([getContent("homePreorder"), getProductPage(productList.parse({ tab: "preorder", limit: 12 }))]);
  const p = products.items.find((x) => x.variants.some((v) => v.stock > 0));
  if (!c.visible || !p) return null;
  return (
    <Section className="grid gap-8 md:grid-cols-2 md:items-center">
      <div>
        <p className="mb-2 text-sm">/{c.label}</p>
        <h2 className="text-3xl leading-[1.15] tracking-tight sm:text-4xl">{p.name}<span className="block text-soft">{p.preorderShipDate && `ships ${formatDate(p.preorderShipDate)}`}</span></h2>
        <p className="mt-4 max-w-md text-muted-foreground">{p.tagline}{p.depositPercent < 100 && ` Reserve yours with a ${p.depositPercent}% deposit.`}</p>
        <div className="mt-6 flex flex-wrap gap-2">
          <LinkButton href={`/shop/${p.slug}`}>{c.button}</LinkButton>
          <LinkButton href="/pre-orders" variant="ink">{c.secondButton}</LinkButton>
        </div>
      </div>
      <div className="relative aspect-[4/3] overflow-hidden rounded-2xl"><Photo src={p.images[0]} alt={`${p.name} press-on nails`} fill sizes="(min-width: 768px) 50vw, 100vw" className={photo} /></div>
    </Section>
  );
}

async function Why() {
  const c = await getContent("homeWhy");
  if (!c.visible) return null;
  return (
    <Section className="grid gap-8 md:grid-cols-2 lg:gap-14">
      <div className="relative min-h-80 overflow-hidden rounded-2xl"><Photo src={c.image} alt={c.imageAlt} fill sizes="(min-width: 768px) 50vw, 100vw" className={photo} /></div>
      <div className="md:py-8">
        <ContentHeading content={c} />
        <ItemGroup className="gap-6">
          {c.features.map((f) => (
            <Item key={f.title} className="items-start gap-4 border-0 p-0">
              <FeatureIcon name={f.icon} />
              <ItemContent><ItemTitle className="text-xl font-normal tracking-tight"><h3>{f.title}</h3></ItemTitle><ItemDescription className="line-clamp-none text-base">{f.text}</ItemDescription></ItemContent>
            </Item>
          ))}
        </ItemGroup>
      </div>
    </Section>
  );
}

async function Kit() {
  const c = await getContent("homeKit");
  if (!c.visible) return null;
  return (
    <Section className="grid gap-8 md:grid-cols-2 md:items-center lg:gap-14">
      <div>
        <ContentHeading content={c} />
        <ul className="grid grid-cols-2 gap-3">
          {c.items.map((i) => (
            <li key={i.title}><Card className="h-full gap-0.5 rounded-2xl bg-muted p-5 ring-0"><CardTitle className="text-lg font-normal">{i.title}</CardTitle><CardDescription className="text-sm">{i.text}</CardDescription></Card></li>
          ))}
        </ul>
        <LinkButton href={c.href} variant="ink" className="mt-6">{c.button}</LinkButton>
      </div>
      <div className="relative aspect-[5/4] overflow-hidden rounded-2xl md:order-first"><Photo src={c.image} alt={c.imageAlt} fill sizes="(min-width: 768px) 50vw, 100vw" className={photo} /></div>
    </Section>
  );
}

async function Gallery() {
  const [c, gallery] = await Promise.all([getContent("homeGallery"), getGallery(galleryList.parse({ limit: 6 }))]);
  if (!c.visible || !gallery.items.length) return null;
  return (
    <Section>
      <ContentHeading content={c}><LinkButton href="/gallery" variant="ink" className={more}>{c.button}</LinkButton></ContentHeading>
      <ul className="grid grid-cols-2 gap-x-3 gap-y-6 sm:gap-x-4 lg:grid-cols-3">
        {gallery.items.map((item) => (
          <li key={item.id}>
            <div className="relative aspect-[6/7] overflow-hidden rounded-2xl bg-muted"><Photo src={item.image} alt={`${item.title}. ${item.caption}`} fill sizes="(min-width: 1024px) 33vw, 50vw" className={photo} /></div>
            <h3 className="mt-3 text-lg leading-tight">{item.title}</h3>
            <p className="mt-0.5 text-sm text-muted-foreground">{item.caption}</p>
          </li>
        ))}
      </ul>
    </Section>
  );
}

async function Reviews() {
  const [c, reviews] = await Promise.all([getContent("homeReviews"), getReviews({ limit: 9 })]);
  if (!c.visible || !reviews.length) return null;
  return <Section className="overflow-hidden"><ContentHeading center content={c} /><ReviewWall reviews={reviews} /></Section>;
}

async function Questions() {
  const [c, faq, tokens] = await Promise.all([getContent("homeFaq"), getContent("faqPage"), getTokens()]);
  const items = faq.items.filter((q) => q.home).map((q) => ({ title: q.question, text: fillTokens(q.answer, tokens) }));
  if (!c.visible || !items.length) return null;
  return (
    <Section className="grid gap-x-14 md:grid-cols-2">
      <div>
        <ContentHeading content={{ ...c, text: "" }} />
        <LinkButton href="/faq" variant="ink" className="max-md:hidden">{c.button}</LinkButton>
      </div>
      <QuestionList items={items} />
      <LinkButton href="/faq" variant="ink" className="mt-6 justify-self-start md:hidden">{c.button}</LinkButton>
    </Section>
  );
}

async function Visit() {
  const [c, s] = await Promise.all([getContent("homeVisit"), getSettings()]);
  if (!c.visible) return null;
  const place = [s.address, s.city].filter(Boolean).join(", ");
  return (
    <Section className="grid gap-8 md:grid-cols-2 lg:gap-14">
      <div>
        <ContentHeading content={c} />
        <Hours hours={s.hours} />
        {place && (
          <p className="mt-5 flex items-center gap-2"><Icon icon={Location01Icon} className="size-5" />
            <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${place}, ${s.country}`)}`} target="_blank" rel="noreferrer" className="underline underline-offset-4">{place}</a>
          </p>
        )}
        <LinkButton href="/book" className="mt-6">{c.button}</LinkButton>
      </div>
      <div className="relative min-h-80 overflow-hidden rounded-2xl"><Photo src={c.image} alt={c.imageAlt} fill sizes="(min-width: 768px) 50vw, 100vw" className={photo} /></div>
    </Section>
  );
}

async function Closing() {
  const c = await getContent("homeClosing");
  if (!c.visible) return null;
  return (
    <Section className="flex flex-col items-center py-16 text-center sm:py-24">
      <h2 className="text-4xl leading-[1.12] tracking-tight sm:text-6xl">{c.title}<span className="block text-soft">{c.muted}</span></h2>
      <p className="mt-4 text-muted-foreground">{c.text}</p>
      <div className="mt-7 flex flex-wrap justify-center gap-2">
        <LinkButton href={c.primaryHref}>{c.primaryLabel}</LinkButton>
        <LinkButton href={c.secondaryHref} variant="ink">{c.secondaryLabel}</LinkButton>
      </div>
    </Section>
  );
}
