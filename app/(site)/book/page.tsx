import { Suspense } from "react";
import { BookingForm } from "@/features/bookings/components/booking-form";
import { Breadcrumbs } from "@/components/site/breadcrumbs";
import { CartSkeleton } from "@/features/cart/components/cart-view";
import { ContentHeading, Section } from "@/components/site/section";
import { pageMeta } from "@/lib/seo";
import { getContent } from "@/features/content/server/queries";
import { getServices } from "@/features/services/server/queries";

export async function generateMetadata() {
  const c = await getContent("bookPage");
  return pageMeta({ title: c.seoTitle, description: c.seoDescription, path: "/book" });
}

export default async function BookPage() {
  const [c, services] = await Promise.all([getContent("bookPage"), getServices()]);
  return (
    <Section className="min-h-[70vh]">
      <Breadcrumbs items={[{ name: "Book", path: "/book" }]} />
      <ContentHeading as="h1" content={c} />
      <Suspense fallback={<CartSkeleton />}>
        <BookingForm services={services} policy={c.policy} />
      </Suspense>
    </Section>
  );
}
