import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PageSkeleton } from "@/components/site/page-skeleton";
import { ReceiptView } from "@/features/payments/components/receipt";
import { Section } from "@/components/site/section";
import { noIndex } from "@/lib/seo";
import { getContent } from "@/features/content/server/queries";

export const metadata = { ...noIndex("Receipt"), referrer: "no-referrer" as const };

export default function ReceiptPage(props: PageProps<"/receipt/[kind]/[ref]">) {
  return <Suspense fallback={<PageSkeleton />}><Receipt {...props} /></Suspense>;
}

async function Receipt({ params, searchParams }: PageProps<"/receipt/[kind]/[ref]">) {
  const [{ kind, ref }, { t }, content] = await Promise.all([params, searchParams, getContent("receipt")]);
  if (kind !== "order" && kind !== "booking") notFound();
  return (
    <Section className="min-h-[60vh] print:p-0">
      <ReceiptView kind={kind} reference={ref} token={typeof t === "string" ? t : undefined} content={content} />
    </Section>
  );
}
