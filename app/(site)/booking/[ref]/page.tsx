import { Suspense } from "react";
import { BookingView } from "@/features/bookings/components/booking-view";
import { PageSkeleton } from "@/components/site/page-skeleton";
import { Section } from "@/components/site/section";
import { noIndex } from "@/lib/seo";

export const metadata = { ...noIndex("Your booking"), referrer: "no-referrer" as const };

export default function BookingPage(props: PageProps<"/booking/[ref]">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Booking {...props} />
    </Suspense>
  );
}

async function Booking({ params, searchParams }: PageProps<"/booking/[ref]">) {
  const [{ ref }, { t }] = await Promise.all([params, searchParams]);
  return (
    <Section className="min-h-[60vh]">
      <BookingView bookingRef={ref} token={typeof t === "string" ? t : undefined} />
    </Section>
  );
}
