import { cn } from "cn";
import Link from "next/link";
import { LogoFull } from "@/components/shared/logo-mark";

export const Logo = ({ className }: { className?: string }) => (
  <Link href="/" aria-label="RuthyGlow, home" className="shrink-0 rounded-md focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none">
    <LogoFull className={cn("h-7 w-auto", className)} aria-hidden />
  </Link>
);
