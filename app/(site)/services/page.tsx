import { Breadcrumbs } from "@/components/site/breadcrumbs";
import { LinkButton } from "@/components/site/link-button";
import { ContentHeading, Section } from "@/components/site/section";
import { ServiceRow } from "@/features/services/components/service-tile";
import { pageMeta } from "@/lib/seo";
import { getContent } from "@/features/content/server/queries";
import { getServices } from "@/features/services/server/queries";

export async function generateMetadata() {
  const c = await getContent("servicesPage");
  return pageMeta({ title: c.seoTitle, description: c.seoDescription, path: "/services" });
}

export default async function ServicesPage() {
  const [c, services] = await Promise.all([getContent("servicesPage"), getServices()]);
  return (
    <Section>
      <Breadcrumbs items={[{ name: "Services", path: "/services" }]} />
      <ContentHeading as="h1" content={c}><LinkButton href="/book" className="self-start md:self-end">{c.button}</LinkButton></ContentHeading>
      <div className="grid gap-x-4 gap-y-8 sm:grid-cols-2 lg:grid-cols-4">
        {services.map((s) => <ServiceRow key={s.id} service={s} />)}
      </div>
    </Section>
  );
}
