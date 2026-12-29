"use client";

import { cn } from "cn";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Button } from "@/components/ui/button";
import { useSignOut } from "../hooks/use-auth";

const links = [["Overview", "/account"], ["Orders", "/account/orders"], ["Bookings", "/account/bookings"], ["Details", "/account/settings"]];

export function AccountNav({ isAdmin }: { isAdmin: boolean }) {
  const pathname = usePathname();
  const signOut = useSignOut("/");
  return (
    <nav aria-label="Account" className="mb-8 flex flex-wrap items-center gap-2">
      {[...links, ...(isAdmin ? [["Dashboard", "/admin"]] : [])].map(([label, href]) => (
        <Link key={href} href={href} aria-current={pathname === href ? "page" : undefined} className={cn("rounded-full px-4 py-2 text-sm transition-colors", pathname === href ? "bg-primary" : "bg-muted hover:bg-accent")}>{label}</Link>
      ))}
      <Button variant="ink" size="pill" className="h-9 sm:ml-auto" disabled={signOut.isPending} onClick={() => signOut.mutate()}>Sign out</Button>
    </nav>
  );
}
