import { CheckoutForm } from "@/features/orders/components/checkout-form";
import { Heading, Section } from "@/components/site/section";
import { noIndex } from "@/lib/seo";
import { getContent } from "@/features/content/server/queries";

export const metadata = noIndex("Checkout");

export default async function CheckoutPage() {
  const c = await getContent("checkoutPage");
  return (
    <Section className="min-h-[60vh]">
      <Heading as="h1" label="Checkout" title={c.title} muted={c.muted} />
      <CheckoutForm content={c} />
    </Section>
  );
}
