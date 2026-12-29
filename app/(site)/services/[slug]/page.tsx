import { Clock01Icon, Tag01Icon, Tick02Icon } from "@hugeicons/core-free-icons";
import type { Metadata } from "next";
import { SharedPhoto } from "@/components/shared/transitions";
import { Photo } from "@/components/shared/photo";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Icon } from "@/components/shared/icon";
import { JsonLd } from "@/components/shared/json-ld";
import { Breadcrumbs } from "@/components/site/breadcrumbs";
import { LinkButton } from "@/components/site/link-button";
import { PageSkeleton } from "@/components/site/page-skeleton";
import { Heading, Section } from "@/components/site/section";
import { ServiceRow, servicePrice } from "@/features/services/components/service-tile";
import { formatDuration } from "@/lib/format";
import { pageMeta, serviceLd } from "@/lib/seo";
import { getService, getServices } from "@/features/services/server/queries";

type Props = PageProps<"/services/[slug]">;

export async function generateStaticParams() {
  const services = await getServices();
  return services.length ? services.map(({ slug }) => ({ slug })) : [{ slug: "none" }];
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const service = await getService((await params).slug);
  if (!service) return { title: "Service not found" };
  return pageMeta({
    title: `${service.name}: price and booking`,
    description: `${service.summary} ${servicePrice(service)}, about ${formatDuration(service.durationMinutes)}. Book online at RuthyGlow.`,
    path: `/services/${service.slug}`,
    image: service.image,
  });
}

export default function ServicePage(props: Props) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <ServiceDetail {...props} />
    </Suspense>
  );
}

async function ServiceDetail({ params }: Props) {
  const { slug } = await params;
  const [service, services] = await Promise.all([getService(slug), getServices()]);
  if (!service) notFound();
  const others = services.filter((s) => s.id !== service.id).sort((a, b) => Number(b.group === service.group) - Number(a.group === service.group)).slice(0, 4);
  return (
    <>
      <JsonLd data={serviceLd(service)} />
      <Section>
        <Breadcrumbs items={[{ name: "Services", path: "/services" }, { name: service.name, path: `/services/${service.slug}` }]} />
        <div className="grid gap-8 md:grid-cols-2 lg:gap-14">
          <SharedPhoto name={`service-${service.slug}`}>
          <div className="relative aspect-square overflow-hidden rounded-2xl bg-muted">
            <Photo src={service.image} alt={service.name} fill preload sizes="(min-width: 768px) 50vw, 100vw" className="object-cover" />
          </div>
          </SharedPhoto>
          <div className="flex flex-col justify-center">
            <p className="mb-2 text-sm">/{service.group}</p>
            <h1 className="text-4xl leading-[1.12] tracking-tight text-balance sm:text-5xl">{service.name}</h1>
            <p className="mt-3 text-xl text-soft">{service.summary}</p>
            <ul className="mt-6 flex flex-wrap gap-x-6 gap-y-2">
              <li className="flex items-center gap-2"><Icon icon={Tag01Icon} className="size-5" />{servicePrice(service)}</li>
              <li className="flex items-center gap-2"><Icon icon={Clock01Icon} className="size-5" />About {formatDuration(service.durationMinutes)}</li>
            </ul>
            <p className="mt-6 leading-relaxed text-foreground/80">{service.description}</p>
            {service.includes.length > 0 && (
              <>
                <h2 className="mt-6 mb-2 text-lg">What is included</h2>
                <ul className="space-y-1.5 text-foreground/80">
                  {service.includes.map((x) => (
                    <li key={x} className="flex gap-2"><Icon icon={Tick02Icon} className="mt-0.5 size-5 shrink-0" />{x}</li>
                  ))}
                </ul>
              </>
            )}
            <div className="mt-8 flex flex-wrap gap-2">
              <LinkButton href={`/book?service=${service.slug}`}>Book this service</LinkButton>
              <LinkButton href="/contact" variant="ink">Ask a question</LinkButton>
            </div>
          </div>
        </div>
      </Section>
      <Section>
        <Heading title="You may also like" />
        <div className="grid gap-x-4 gap-y-8 sm:grid-cols-2 lg:grid-cols-4">{others.map((s) => <ServiceRow key={s.id} service={s} related />)}</div>
      </Section>
    </>
  );
}
