import { SidebarTrigger } from "@/components/ui/sidebar";

export function AdminPage({ title, text, action, children }: { title: string; text?: string; action?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="flex min-w-0 flex-1 flex-col gap-6 p-4 sm:p-6">
      <header className="flex flex-wrap items-center gap-3">
        <SidebarTrigger className="-ml-1" />
        <div className="mr-auto"><h1 className="text-2xl leading-tight tracking-tight">{title}</h1>{text && <p className="text-sm text-muted-foreground">{text}</p>}</div>
        {action}
      </header>
      {children}
    </div>
  );
}
