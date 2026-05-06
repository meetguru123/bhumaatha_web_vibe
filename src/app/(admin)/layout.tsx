import { SidebarProvider, SidebarInset } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/admin/app-sidebar";
import { createClient } from "@/lib/supabase/server";
import { SupabaseProvider } from "@/providers/supabase-provider";
import { redirect } from "next/navigation";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createClient();
  const {
    data: { session },
  } = await supabase.auth.getSession();

  // Guard: only admins can access the admin panel
  if (!session) {
    redirect("/login");
  }

  return (
    <SupabaseProvider session={session}>
      <SidebarProvider>
        <AppSidebar />
        <SidebarInset className="flex flex-col min-h-screen">
          {children}
        </SidebarInset>
      </SidebarProvider>
    </SupabaseProvider>
  );
}
