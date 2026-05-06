import { AdminHeader } from "@/components/admin/admin-header";
import { EventsTable, EventWithMeta } from "@/components/admin/events-table";
import { createClient } from "@/lib/supabase/server";
import { Event, EventHost, EventCategory } from "@/types/database";

async function getEvents(): Promise<EventWithMeta[]> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const supabase = (await createClient()) as any;

  // Parallel: events, categories, hosts, reservations
  const [eventsRes, categoriesRes, hostsRes, reservationsRes] = await Promise.all([
    supabase.from("events").select("*").order("start_date", { ascending: true }),
    supabase.from("event_category").select("id, name"),
    supabase.from("event_host").select("*"),
    supabase.from("reservations").select("event_id"),
  ]);

  if (eventsRes.error) {
    console.error("Error fetching events:", eventsRes.error);
    return [];
  }

  const eventsData = (eventsRes.data ?? []) as Event[];

  // Category lookup
  const categoryMap: Record<string, string> = {};
  for (const c of (categoriesRes.data ?? []) as EventCategory[]) {
    categoryMap[c.id] = c.name;
  }

  // Host lookup
  const hostMap: Record<string, EventHost> = {};
  for (const h of (hostsRes.data ?? []) as EventHost[]) {
    hostMap[h.id] = h;
  }

  // Reservation count per event
  const resCountMap: Record<string, number> = {};
  for (const r of (reservationsRes.data ?? []) as Array<{ event_id: string }>) {
    resCountMap[r.event_id] = (resCountMap[r.event_id] ?? 0) + 1;
  }

  return eventsData.map((e) => ({
    ...e,
    category_name: e.category_id ? (categoryMap[e.category_id] ?? null) : null,
    host_data: e.host_id ? (hostMap[e.host_id] ?? null) : null,
    reservation_count: resCountMap[e.id] ?? 0,
  }));
}

export default async function EventsPage() {
  const events = await getEvents();

  const verified = events.filter((e) => e.is_verified).length;
  const unverified = events.filter((e) => !e.is_verified).length;

  return (
    <>
      <AdminHeader
        title="Events"
        subtitle={`${events.length} events · ${verified} verified · ${unverified} pending`}
      />
      <main className="flex-1 p-6">
        <EventsTable initialData={events} />
      </main>
    </>
  );
}
