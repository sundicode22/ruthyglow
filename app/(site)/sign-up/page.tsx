import { Suspense } from "react";
import { AuthCard } from "@/features/auth/components/auth-card";
import { SignInForm } from "@/features/auth/components/auth-forms";
import { noIndex } from "@/lib/seo";
import { getContent } from "@/features/content/server/queries";

export const metadata = noIndex("Create an account");

export default async function Page() {
  const c = await getContent("accountPages");
  return (
    <AuthCard title={c.signUpTitle} muted={c.signUpMuted} image={c.signUpImage}>
      <Suspense><SignInForm isNew /></Suspense>
    </AuthCard>
  );
}
