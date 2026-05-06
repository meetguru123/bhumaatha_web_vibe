import { AdminHeader } from "@/components/admin/admin-header";
import { Card, CardContent } from "@/components/ui/card";
import { Construction } from "lucide-react";

export default function MarketplacePage() {
  return (
    <>
      <AdminHeader title="Marketplace" subtitle="Approve product listings, manage orders via Medusa.js" />
      <main className="flex-1 p-6">
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-20 text-center">
            <Construction className="h-10 w-10 text-muted-foreground mb-4" />
            <h3 className="text-lg font-semibold mb-1">Organic Marketplace</h3>
            <p className="text-sm text-muted-foreground max-w-sm">
              Sprint 4 — Medusa.js integration for product listings, order management
              and Razorpay payment reconciliation.
            </p>
          </CardContent>
        </Card>
      </main>
    </>
  );
}
