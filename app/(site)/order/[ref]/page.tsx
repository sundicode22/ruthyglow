import { Suspense } from "react";
import { OrderView } from "@/features/orders/components/order-view";
import { PageSkeleton } from "@/components/site/page-skeleton";
import { Section } from "@/components/site/section";
import { noIndex } from "@/lib/seo";

export const metadata = { ...noIndex("Your order"), referrer: "no-referrer" as const };

export default function OrderPage(props: PageProps<"/order/[ref]">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Order {...props} />
    </Suspense>
  );
}

async function Order({ params, searchParams }: PageProps<"/order/[ref]">) {
  const [{ ref }, { t }] = await Promise.all([params, searchParams]);
  return (
    <Section className="min-h-[60vh]">
      <OrderView orderRef={ref} token={typeof t === "string" ? t : undefined} />
    </Section>
  );
}
