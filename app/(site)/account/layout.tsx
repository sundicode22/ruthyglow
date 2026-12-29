import { Suspense } from "react";
import { AccountNav } from "@/features/auth/components/account-nav";
import { PageSkeleton } from "@/components/site/page-skeleton";
import { Heading, Section } from "@/components/site/section";
import { LinkButton } from "@/components/site/link-button";
import { Alert } from "@/components/ui/alert";
import { noIndex } from "@/lib/seo";
import { requireUser } from "@/server/session";

export const metadata = noIndex("My account");

export default function AccountLayout({ children }: { children: React.ReactNode }) {
  return <Suspense fallback={<PageSkeleton />}><Guarded>{children}</Guarded></Suspense>;
}

async function Guarded({ children }: { children: React.ReactNode }) {
  const user = await requireUser("/account");
  return (
    <Section className="min-h-[60vh]">
      <Heading as="h1" label="Account" title={["Hello", user.name.split(" ")[0]].filter(Boolean).join(", ")} />
      <AccountNav isAdmin={user.role === "admin"} />
      {(!user.name || !user.phone) && (
        <Alert className="mb-8 flex flex-wrap items-center justify-between gap-3 rounded-2xl border-0 bg-primary/60 p-4 text-base">
          <p>Add your {[!user.name && "name", !user.phone && "phone number"].filter(Boolean).join(" and ")}, and we fill them in for you when you order or book.</p>
          <LinkButton href="/account/settings" className="h-9 bg-card">Complete my details</LinkButton>
        </Alert>
      )}
      {children}
    </Section>
  );
}
