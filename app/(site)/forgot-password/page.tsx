import { Suspense } from "react";
import { AuthCard } from "@/features/auth/components/auth-card";
import { ForgotForm } from "@/features/auth/components/auth-forms";
import { noIndex } from "@/lib/seo";

export const metadata = noIndex("Forgot password");

export default function Page() {
  return (
    <AuthCard title="Forgot it?" muted="It happens" image="/images/white-gems.jpg">
      <Suspense><ForgotForm /></Suspense>
    </AuthCard>
  );
}
