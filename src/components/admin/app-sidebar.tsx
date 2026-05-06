"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Users,
  Tractor,
  CalendarDays,
  HandHeart,
  Star,
  ShoppingBag,
  Sprout,
  Trees,
  BedDouble,
  BookOpen,
  Bot,
  LogOut,
  Leaf,
} from "lucide-react";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarSeparator,
} from "@/components/ui/sidebar";
import { createClient } from "@/lib/supabase/client";
import { toast } from "sonner";

const navItems = [
  {
    group: "Overview",
    items: [
      { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
      { label: "Users", href: "/users", icon: Users },
    ],
  },
  {
    group: "Community",
    items: [
      { label: "Farms", href: "/farms", icon: Tractor },
      { label: "Events", href: "/events", icon: CalendarDays },
      { label: "Volunteers", href: "/volunteers", icon: HandHeart },
      { label: "Nature Stars", href: "/nature-stars", icon: Star },
    ],
  },
  {
    group: "Marketplace & Stays",
    items: [
      { label: "Marketplace", href: "/marketplace", icon: ShoppingBag },
      { label: "Seeds & Plants", href: "/seeds-plants", icon: Sprout },
      { label: "Farm Stays", href: "/farm-stays", icon: BedDouble },
    ],
  },
  {
    group: "Spaces & Content",
    items: [
      { label: "Forest Spaces", href: "/forest-spaces", icon: Trees },
      { label: "Blog", href: "/blog", icon: BookOpen },
      { label: "Chatbot", href: "/chatbot", icon: Bot },
    ],
  },
];

export function AppSidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const supabase = createClient();

  async function handleSignOut() {
    const { error } = await supabase.auth.signOut();
    if (error) {
      toast.error("Sign out failed. Try again.");
    } else {
      router.push("/login");
      router.refresh();
    }
  }

  return (
    <Sidebar>
      {/* Brand Header */}
      <SidebarHeader className="px-4 py-5">
        <Link href="/dashboard" className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-green-700 text-white">
            <Leaf className="h-4 w-4" />
          </div>
          <div className="leading-none">
            <p className="text-sm font-bold text-foreground">Bhumaatha</p>
            <p className="text-[10px] text-muted-foreground">Admin Panel</p>
          </div>
        </Link>
      </SidebarHeader>

      <SidebarSeparator />

      {/* Navigation Groups */}
      <SidebarContent>
        {navItems.map((group) => (
          <SidebarGroup key={group.group}>
            <SidebarGroupLabel>{group.group}</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {group.items.map((item) => {
                  const isActive =
                    pathname === item.href ||
                    pathname.startsWith(item.href + "/");
                  return (
                    <SidebarMenuItem key={item.href}>
                      {/* base-ui uses render prop instead of asChild */}
                      <SidebarMenuButton
                        render={<Link href={item.href} />}
                        isActive={isActive}
                        className={isActive ? "font-medium text-green-700" : undefined}
                      >
                        <item.icon className="h-4 w-4" />
                        <span>{item.label}</span>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  );
                })}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        ))}
      </SidebarContent>

      <SidebarSeparator />

      {/* Footer — Sign out */}
      <SidebarFooter className="p-2">
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              onClick={handleSignOut}
              className="w-full text-destructive hover:bg-destructive/10"
            >
              <LogOut className="h-4 w-4" />
              <span>Sign Out</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  );
}
