import { CartView } from "@/features/cart/components/cart-view";
import { Heading, Section } from "@/components/site/section";
import { noIndex } from "@/lib/seo";

export const metadata = noIndex("Your cart");

export default function CartPage() {
  return (
    <Section className="min-h-[60vh]">
      <Heading as="h1" label="Cart" title="Your cart" />
      <CartView />
    </Section>
  );
}
