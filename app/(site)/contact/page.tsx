import { WhatsappIcon } from "@hugeicons/core-free-icons";
import { Icon } from "@/components/shared/icon";
import { JsonLd } from "@/components/shared/json-ld";
import { Breadcrumbs } from "@/components/site/breadcrumbs";
import { ContactForm } from "@/features/messages/components/contact-form";
import { Hours } from "@/features/settings/components/hours";
import { ContentHeading, PanelCard, Section } from "@/components/site/section";
import { buttonVariants } from "@/components/ui/button";
import { businessLd, pageMeta } from "@/lib/seo";
import { whatsappLink } from "@/lib/whatsapp";
import { getContent } from "@/features/content/server/queries";
import { getSettings } from "@/features/settings/server/queries";

export async function generateMetadata() {
  const c = await getContent("contactPage");
  return pageMeta({ title: c.seoTitle, description: c.seoDescription, path: "/contact" });
}

export default async function ContactPage() {
  const [c, s] = await Promise.all([getContent("contactPage"), getSettings()]);
  const details = [["Phone", s.phone], ["Email", s.email], ["Address", [s.address, s.city].filter(Boolean).join(", ")]].filter(([, v]) => v);
  return (
    <Section>
      <JsonLd data={businessLd(s)} />
      <Breadcrumbs items={[{ name: "Contact", path: "/contact" }]} />
      <ContentHeading as="h1" content={c} />
      <div className="grid gap-8 md:grid-cols-2 lg:gap-14">
        <ContactForm />
        <PanelCard className="space-y-8 sm:p-8">
          <div>
            <h2 className="mb-3 text-xl tracking-tight">Opening hours</h2>
            <Hours hours={s.hours} />
          </div>
          {details.length > 0 && <dl className="space-y-3">{details.map(([k, v]) => <div key={k}><dt className="text-sm text-foreground/60">{k}</dt><dd>{v}</dd></div>)}</dl>}
          {s.whatsapp && <a href={whatsappLink(s.whatsapp, "Hello RuthyGlow! I have a question.")} target="_blank" rel="noreferrer" className={buttonVariants({ size: "pill", className: "bg-card" })}><Icon icon={WhatsappIcon} />Chat on WhatsApp</a>}
        </PanelCard>
      </div>
    </Section>
  );
}
