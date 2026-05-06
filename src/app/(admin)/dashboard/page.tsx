import { AdminHeader } from "@/components/admin/admin-header";
import { StatCard } from "@/components/admin/stat-card";
import { DashboardCharts } from "@/components/admin/dashboard-charts";
import { RecentActivity } from "@/components/admin/recent-activity";
import { createClient } from "@/lib/supabase/server";
import {
  Users,
  Tractor,
  CalendarDays,
  Sprout,
  TreePine,
  BedDouble,
} from "lucide-react";

async function getDashboardStats() {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const supabase = (await createClient()) as any;

  const [
    { count: usersCount },
    { count: farmsTotal },
    { count: farmsPending },
    { count: eventsCount },
    { count: seedsCount },
    { count: bookingsCount },
  ] = await Promise.all([
    supabase.from("users").select("*", { count: "exact", head: true }),
    supabase.from("farms").select("*", { count: "exact", head: true }),
    supabase
      .from("farms")
      .select("*", { count: "exact", head: true })
      .eq("verification_status", "pending"),
    supabase.from("events").select("*", { count: "exact", head: true }),
    supabase
      .from("seed_plant_hub")
      .select("*", { count: "exact", head: true })
      .eq("is_available", true),
    supabase
      .from("bookings")
      .select("*", { count: "exact", head: true })
      .eq("status", "confirmed"),
  ]);

  return {
    usersCount: usersCount ?? 0,
    farmsTotal: farmsTotal ?? 0,
    farmsPending: farmsPending ?? 0,
    eventsCount: eventsCount ?? 0,
    seedsCount: seedsCount ?? 0,
    bookingsCount: bookingsCount ?? 0,
  };
}

export default async function DashboardPage() {
  const stats = await getDashboardStats();

  return (
    <>
      <AdminHeader
        title="Dashboard"
        subtitle="Welcome back — here's what's happening on Bhumaatha today."
      />

      <main className="flex-1 p-6 space-y-6">
        {/* ── Stat Cards ─────────────────────────────────────────────── */}
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-3 xl:grid-cols-6">
          <StatCard
            title="Total Users"
            value={stats.usersCount}
            icon={Users}
            trend={12}
            subtitle="this month"
            iconColor="text-blue-600"
          />
          <StatCard
            title="Farms Registered"
            value={stats.farmsTotal}
            icon={Tractor}
            trend={8}
            subtitle="total"
            iconColor="text-green-700"
          />
          <StatCard
            title="Pending Verification"
            value={stats.farmsPending}
            icon={Tractor}
            subtitle="farms awaiting review"
            iconColor="text-amber-600"
          />
          <StatCard
            title="Active Events"
            value={stats.eventsCount}
            icon={CalendarDays}
            trend={5}
            subtitle="on platform"
            iconColor="text-purple-600"
          />
          <StatCard
            title="Seeds & Plants"
            value={stats.seedsCount}
            icon={Sprout}
            trend={3}
            subtitle="available listings"
            iconColor="text-teal-600"
          />
          <StatCard
            title="Active Bookings"
            value={stats.bookingsCount}
            icon={BedDouble}
            subtitle="farm stays"
            iconColor="text-indigo-600"
          />
        </div>

        {/* ── Charts Row ─────────────────────────────────────────────── */}
        <DashboardCharts />

        {/* ── Recent Activity ────────────────────────────────────────── */}
        <RecentActivity />
      </main>
    </>
  );
}
