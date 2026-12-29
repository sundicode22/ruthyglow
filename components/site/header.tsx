"use client";

import { Menu01Icon, Search01Icon, ShoppingBag02Icon, UserIcon } from "@hugeicons/core-free-icons";
import { cn } from "cn";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useState } from "react";
import { Icon } from "@/components/shared/icon";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { NavigationMenu, NavigationMenuItem, NavigationMenuLink, NavigationMenuList } from "@/components/ui/navigation-menu";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { useCartCount } from "@/features/cart/hooks/use-cart";
import { LinkButton } from "./link-button";
import { Logo } from "./logo";

const links = [
  { href: "/", label: "Home" },
  { href: "/services", label: "Services" },
  { href: "/shop", label: "Shop" },
  { href: "/pre-orders", label: "Pre-orders" },
  { href: "/about", label: "About us" },
  { href: "/gallery", label: "Gallery" },
];
const iconButton = buttonVariants({ variant: "ghost", size: "icon-pill" });

/** The path is only known at request time on dynamic routes, so the plain header is shown until then. */
export const Header = () => (
  <Suspense fallback={<HeaderView pathname={null} />}>
    <LiveHeader />
  </Suspense>
);
const LiveHeader = () => <HeaderView pathname={usePathname()} />;

function HeaderView({ pathname }: { pathname: string | null }) {
  const count = useCartCount();
  const [open, setOpen] = useState(false);
  const isActive = (href: string) => (href === "/" ? pathname === "/" : Boolean(pathname?.startsWith(href)));

  return (
    <header style={{ viewTransitionName: "site-header" }} className="sticky top-0 z-40 bg-background/95 backdrop-blur print:hidden">
      <div className="flex h-16 items-center justify-between px-4 sm:px-8">
        <Logo />
        <NavigationMenu aria-label="Main" className="hidden lg:flex">
          <NavigationMenuList>
            {links.map((link) => (
              <NavigationMenuItem key={link.href}>
                <NavigationMenuLink render={<Link href={link.href} />} aria-current={isActive(link.href) ? "page" : undefined} className={cn("rounded-full px-3.5 py-2 text-sm", isActive(link.href) ? "text-foreground" : "text-muted-foreground")}>
                  {link.label}
                </NavigationMenuLink>
              </NavigationMenuItem>
            ))}
          </NavigationMenuList>
        </NavigationMenu>
        <div className="-mr-2 flex items-center lg:mr-0">
          <Link href="/search" aria-label="Search" className={iconButton}><Icon icon={Search01Icon} /></Link>
          <Link href="/cart" aria-label={`Cart, ${count} item${count === 1 ? "" : "s"}`} className={cn(iconButton, "relative")}>
            <Icon icon={ShoppingBag02Icon} />
            {count > 0 && <Badge className="absolute top-1 right-0.5 h-4 min-w-4 rounded-full bg-foreground px-1 text-[10px] text-background">{count}</Badge>}
          </Link>
          <Link href="/account" aria-label="My account" className={cn(iconButton, "hidden sm:inline-flex")}><Icon icon={UserIcon} /></Link>
          <LinkButton href="/book" className="ml-2 hidden lg:inline-flex">Book now</LinkButton>
          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger aria-label="Open menu" className={cn(iconButton, "lg:hidden")}><Icon icon={Menu01Icon} /></SheetTrigger>
            <SheetContent className="site p-2">
              <SheetHeader><SheetTitle><Logo /></SheetTitle><SheetDescription className="sr-only">Menu</SheetDescription></SheetHeader>
              <nav aria-label="Mobile" className="flex flex-col px-4 text-2xl tracking-tight">
                {[...links, { href: "/contact", label: "Contact" }, { href: "/account", label: "My account" }].map((link) => (
                  <Link key={link.href} href={link.href} onClick={() => setOpen(false)} className={cn("py-2.5", isActive(link.href) ? "text-foreground" : "text-muted-foreground")}>{link.label}</Link>
                ))}
              </nav>
              <div className="mt-auto p-4"><LinkButton href="/book" onClick={() => setOpen(false)} className="w-full">Book now</LinkButton></div>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}
