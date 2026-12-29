import { headers } from "next/headers";
import { Suspense } from "react";
import { ProfileForm } from "@/features/auth/components/profile-form";
import { AccountService } from "@/features/auth/server/service";
import { Skeleton } from "@/components/ui/skeleton";
import { requireUser } from "@/server/session";

export default function Page() {
  return (
    <Suspense fallback={<Skeleton className="h-72 rounded-2xl" />}>
      <Profile />
    </Suspense>
  );
}

async function Profile() {
  const user = await requireUser("/account/settings");
  const hasPassword = await AccountService.hasPassword(await headers());
  return <ProfileForm name={user.name} phone={user.phone ?? ""} email={user.email} hasPassword={hasPassword} />;
}
