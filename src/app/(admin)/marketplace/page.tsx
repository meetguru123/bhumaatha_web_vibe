import { AdminHeader } from "@/components/admin/admin-header";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { buttonVariants } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  ExternalLink,
  ShoppingBag,
  Package,
  IndianRupee,
  Truck,
  Users,
  CheckCircle2,
  Clock,
  Database,
} from "lucide-react";

const medusaAdminUrl = process.env.NEXT_PUBLIC_MEDUSA_ADMIN_URL ?? "#";

const features = [
  { done: false, label: "Multi-vendor product listings (farmers list produce)" },
  { done: false, label: "Admin approval workflow for new listings" },
  { done: false, label: "Razorpay payment processing" },
  { done: false, label: "Order management and fulfillment tracking" },
  { done: false, label: "5% platform commission on sales" },
  { done: false, label: "Discount codes and promotions" },
  { done: false, label: "Inventory management per vendor" },
];

export default function MarketplacePage() {
  const isConfigured = medusaAdminUrl !== "#";

  return (
    <>
      <AdminHeader
        title="Marketplace"
        subtitle="Organic produce marketplace powered by Medusa.js"
      />
      <main className="flex-1 p-6 space-y-6">
        {/* Status */}
        <div className={`flex items-start gap-4 rounded-lg border p-4 ${
          isConfigured
            ? "border-green-200 bg-green-50"
            : "border-amber-200 bg-amber-50"
        }`}>
          {isConfigured
            ? <CheckCircle2 className="h-5 w-5 text-green-600 mt-0.5 shrink-0" />
            : <Clock className="h-5 w-5 text-amber-600 mt-0.5 shrink-0" />
          }
          <div>
            <p className={`text-sm font-semibold ${isConfigured ? "text-green-800" : "text-amber-800"}`}>
              {isConfigured ? "Medusa.js connected" : "Medusa.js setup needed"}
            </p>
            <p className={`text-sm mt-0.5 ${isConfigured ? "text-green-700" : "text-amber-700"}`}>
              {isConfigured
                ? "Your Medusa.js instance is configured. Use the admin panel below to manage products and orders."
                : "Deploy Medusa.js on Railway (or Render), connect it to your Supabase PostgreSQL via the transaction pooler, and set NEXT_PUBLIC_MEDUSA_ADMIN_URL in .env.local."
              }
            </p>
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          {/* Medusa link card */}
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <ShoppingBag className="h-4 w-4 text-muted-foreground" />
                <CardTitle className="text-base">Medusa.js Admin Panel</CardTitle>
              </div>
              <CardDescription>
                Product approvals, order management, inventory, and Razorpay reconciliation
                are all handled inside the Medusa admin.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <a
                href={medusaAdminUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={buttonVariants({
                  variant: isConfigured ? "default" : "outline",
                  className: isConfigured ? "bg-green-700 hover:bg-green-800" : "",
                })}
              >
                <ExternalLink className="h-4 w-4 mr-2" />
                Open Medusa Admin
              </a>
            </CardContent>
          </Card>

          {/* Feature list */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Marketplace Features</CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="space-y-2.5">
                {features.map((f) => (
                  <li key={f.label} className="flex items-center gap-3 text-sm">
                    {f.done
                      ? <CheckCircle2 className="h-4 w-4 text-green-600 shrink-0" />
                      : <div className="h-4 w-4 rounded-full border-2 border-muted-foreground/30 shrink-0" />
                    }
                    <span className={f.done ? "text-foreground" : "text-muted-foreground"}>
                      {f.label}
                    </span>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>

          {/* Setup guide */}
          <Card className="lg:col-span-2">
            <CardHeader>
              <div className="flex items-center gap-2">
                <Database className="h-4 w-4 text-muted-foreground" />
                <CardTitle className="text-base">Quick Setup Guide</CardTitle>
              </div>
            </CardHeader>
            <CardContent>
              <ol className="space-y-3 text-sm">
                {[
                  { step: 1, text: "Deploy Medusa.js on Railway or Render (Node.js + Redis)" },
                  { step: 2, text: "In Medusa config, set DATABASE_URL to your Supabase transaction pooler connection string (port 6543)" },
                  { step: 3, text: "Install medusa-payment-razorpay plugin and configure with your Razorpay keys" },
                  { step: 4, text: "Set NEXT_PUBLIC_MEDUSA_ADMIN_URL in .env.local to your deployed Medusa admin URL" },
                  { step: 5, text: "Farmers submit product listing requests → admin approves via Medusa admin → listing goes live on mobile app" },
                ].map(({ step, text }) => (
                  <li key={step} className="flex items-start gap-3">
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-bold">
                      {step}
                    </span>
                    <span className="text-muted-foreground">{text}</span>
                  </li>
                ))}
              </ol>
              <div className="mt-4 flex flex-wrap gap-2">
                <Badge variant="outline" className="text-xs">
                  <Package className="h-3 w-3 mr-1" />Product Listings
                </Badge>
                <Badge variant="outline" className="text-xs">
                  <IndianRupee className="h-3 w-3 mr-1" />Razorpay Payments
                </Badge>
                <Badge variant="outline" className="text-xs">
                  <Truck className="h-3 w-3 mr-1" />Order Fulfillment
                </Badge>
                <Badge variant="outline" className="text-xs">
                  <Users className="h-3 w-3 mr-1" />Multi-Vendor
                </Badge>
              </div>
            </CardContent>
          </Card>
        </div>
      </main>
    </>
  );
}
