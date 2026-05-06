import { AdminHeader } from "@/components/admin/admin-header";
import { Card, CardContent } from "@/components/ui/card";
import { ExternalLink, BookOpen } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";

export default function BlogPage() {
  const ghostAdminUrl = process.env.NEXT_PUBLIC_GHOST_ADMIN_URL ?? "#";

  return (
    <>
      <AdminHeader title="Blog" subtitle="Manage articles via Ghost CMS" />
      <main className="flex-1 p-6">
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-20 text-center">
            <BookOpen className="h-10 w-10 text-muted-foreground mb-4" />
            <h3 className="text-lg font-semibold mb-1">Ghost CMS Blog</h3>
            <p className="text-sm text-muted-foreground max-w-sm mb-6">
              Blog posts are managed through Ghost CMS — a dedicated, powerful
              editorial tool with SEO, newsletters and membership built in.
            </p>
            <a
              href={ghostAdminUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={buttonVariants({ variant: "default", className: "bg-green-700 hover:bg-green-800" })}
            >
              <ExternalLink className="h-4 w-4 mr-2" />
              Open Ghost Admin
            </a>
          </CardContent>
        </Card>
      </main>
    </>
  );
}
