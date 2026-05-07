import { AdminHeader } from "@/components/admin/admin-header";
import { EventsTable, EventWithMeta } from "@/components/admin/events-table";
import { CreateEventDialog } from "@/components/admin/create-event-dialog";
import { createClient } from "@/lib/supabase/server";
import { Event, EventHost, EventCategory } from "@/types/database";

async function getPageData() {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const supabase = (await createClient()) as any;

  const [eventsRes, categoriesRes, hostsRes, reservationsRes] = await Promise.all([
    supabase.from("events").select("*").order("start_date", { ascending: true }),
    supabase.from("event_category").select("id, name").order("name"),
    supabase.from("event_host").select("*").order("host_name"),
    supabase.from("reservations").select("event_id"),
  ]);

  const eventsData = (eventsRes.data ?? []) as Event[];
  const categories = (categoriesRes.data ?? []) as EventCategory[];
  const hosts = (hostsRes.data ?? []) as EventHost[];

  const categoryMap: Record<string, string> = {};
  for (const c of categories) categoryMap[c.id] = c.name;

  const hostMap: Record<string, EventHost> = {};
  for (const h of hosts) hostMap[h.id] = h;

  const resCountMap: Record<string, number> = {};
  for (const r of (reservationsRes.data ?? []) as Array<{ event_id: string }>) {
    resCountMap[r.event_id] = (resCountMap[r.event_id] ?? 0) + 1;
  }

  const events: EventWithMeta[] = eventsData.map((e) => ({
    ...e,
    category_name: e.category_id ? (categoryMap[e.category_id] ?? null) : null,
    host_data:     e.host_id ? (hostMap[e.host_id] ?? null) : null,
    reservation_count: resCountMap[e.id] ?? 0,
  }));

  return { events, categories, hosts };
}

export default async function EventsPage() {
  const { events, categories, hosts } = await getPageData();

  const verified  = events.filter((e) => e.is_verified).length;
  const unverified = events.filter((e) => !e.is_verified).length;
  const active    = events.filter((e) => e.is_active).length;
  const inactive  = events.filter((e) => !e.is_active).length;

  return (
    <>
      <AdminHeader
        title="Events"
        subtitle={`${events.length} events · ${verified} verified · ${unverified} unverified · ${active} active · ${inactive} inactive`}
        action={<CreateEventDialog categories={categories} hosts={hosts} />}
      />
      <main className="flex-1 p-6">
        <EventsTable initialData={events} categories={categories} hosts={hosts} />
      </main>
    </>
  );
}
