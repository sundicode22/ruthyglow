"use client";

import { Logout01Icon, MoreVerticalCircle01Icon } from "@hugeicons/core-free-icons";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Icon } from "@/components/shared/icon";
import { LogoMark } from "@/components/shared/logo-mark";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Sidebar, SidebarContent, SidebarFooter, SidebarGroup, SidebarGroupLabel, SidebarHeader, SidebarMenu, SidebarMenuButton, SidebarMenuItem, SidebarRail, useSidebar } from "@/components/ui/sidebar";
import { adminNav, viewSite } from "./nav";
import { useSignOut } from "@/features/auth/hooks/use-auth";

/** shadcn sidebar-07: collapses to icons. */
export function AppSidebar({ user }: { user: { name: string; email: string } }) {
  const pathname = usePathname();
  const router = useRouter();
  const signOut = useSignOut("/sign-in");
  const { isMobile, setOpenMobile } = useSidebar();
  return (
    <Sidebar collapsible="icon">
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton size="lg" render={<Link href="/admin" />}>
              <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-primary"><LogoMark className="size-5!" /></span>
              <span className="grid leading-tight"><span className="text-base font-bold tracking-tight">RuthyGlow</span><span className="text-xs text-muted-foreground">Dashboard</span></span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent>
        {adminNav.map((group) => (
          <SidebarGroup key={group.label}>
            <SidebarGroupLabel>{group.label}</SidebarGroupLabel>
            <SidebarMenu>
              {group.items.map((item) => (
                <SidebarMenuItem key={item.url}>
                  <SidebarMenuButton tooltip={item.title} isActive={pathname === item.url} className="h-8 text-sm" render={<Link href={item.url} onClick={() => setOpenMobile(false)} />}>
                    <Icon icon={item.icon} /><span>{item.title}</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroup>
        ))}
      </SidebarContent>
      <SidebarFooter>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton tooltip={viewSite.title} className="h-8 text-sm" render={<Link href={viewSite.url} />}><Icon icon={viewSite.icon} /><span>{viewSite.title}</span></SidebarMenuButton>
          </SidebarMenuItem>
          <SidebarMenuItem>
            <DropdownMenu>
              <DropdownMenuTrigger render={<SidebarMenuButton size="lg" className="aria-expanded:bg-muted" />}>
                <Avatar className="size-8"><AvatarFallback>{user.name.charAt(0).toUpperCase()}</AvatarFallback></Avatar>
                <span className="grid flex-1 text-left leading-tight"><span className="truncate text-sm">{user.name}</span><span className="truncate text-xs text-muted-foreground">{user.email}</span></span>
                <Icon icon={MoreVerticalCircle01Icon} className="ml-auto size-4" />
              </DropdownMenuTrigger>
              <DropdownMenuContent side={isMobile ? "bottom" : "right"} align="end" className="min-w-48">
                <DropdownMenuItem onClick={() => router.push("/account/settings")}>My details</DropdownMenuItem>
                <DropdownMenuItem onClick={() => signOut.mutate()}><Icon icon={Logout01Icon} />Sign out</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  );
}
