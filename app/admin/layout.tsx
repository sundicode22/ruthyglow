import { Suspense } from "react";
import { AppSidebar } from "@/components/admin/app-sidebar";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { Skeleton } from "@/components/ui/skeleton";
import { noIndex } from "@/lib/seo";
import { requireAdmin } from "@/server/session";

export const metadata = noIndex("Dashboard");

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <Suspense fallback={<div className="p-6"><Skeleton className="h-[80vh] rounded-2xl" /></div>}><Guarded>{children}</Guarded></Suspense>;
}

async function Guarded({ children }: { children: React.ReactNode }) {
  const user = await requireAdmin();
  return (
    <SidebarProvider>
      <AppSidebar user={{ name: user.name, email: user.email }} />
      <SidebarInset className="min-w-0">{children}</SidebarInset>
    </SidebarProvider>
  );
}
