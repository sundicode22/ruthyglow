import { Suspense } from "react";
import { AuthCard } from "@/features/auth/components/auth-card";
import { ResetForm } from "@/features/auth/components/auth-forms";
import { noIndex } from "@/lib/seo";

export const metadata = noIndex("New password");

export default function Page() {
  return (
    <AuthCard title="Choose a new" muted="password" image="/images/white-gems.jpg">
      <Suspense><ResetForm /></Suspense>
    </AuthCard>
  );
}
