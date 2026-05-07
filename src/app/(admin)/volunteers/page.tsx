import { AdminHeader } from "@/components/admin/admin-header";
import { VolunteersTable, VolunteerWithMeta, FarmOption, EventOption } from "@/components/admin/volunteers-table";
import { createClient } from "@/lib/supabase/server";
import { Volunteer, User } from "@/types/database";

async function getFarmsAndEvents(): Promise<{ farms: FarmOption[]; events: EventOption[] }> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const supabase = (await createClient()) as any;
  const [farmRes, eventRes] = await Promise.all([
    supabase.from("farms").select("id, name").eq("is_active", true).order("name"),
    supabase.from("events").select("id, name").eq("is_active", true).order("name"),
  ]);
  return {
    farms:  (farmRes.data  ?? []) as FarmOption[],
    events: (eventRes.data ?? []) as EventOption[],
  };
}

async function getVolunteers(): Promise<VolunteerWithMeta[]> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const supabase = (await createClient()) as any;

  const [volRes, eventCountRes, farmCountRes] = await Promise.all([
    supabase.from("volunteers").select("*").order("created_at", { ascending: false }),
    supabase.from("volunteer_events").select("volunteer_id"),
    supabase.from("volunteer_farms").select("volunteer_id"),
  ]);

  const vols = (volRes.data ?? []) as Volunteer[];
  if (vols.length === 0) return [];

  // Event count per volunteer
  const eventCountMap: Record<string, number> = {};
  for (const ve of (eventCountRes.data ?? []) as Array<{ volunteer_id: string }>) {
    eventCountMap[ve.volunteer_id] = (eventCountMap[ve.volunteer_id] ?? 0) + 1;
  }

  // Farm count per volunteer
  const farmCountMap: Record<string, number> = {};
  for (const vf of (farmCountRes.data ?? []) as Array<{ volunteer_id: string }>) {
    farmCountMap[vf.volunteer_id] = (farmCountMap[vf.volunteer_id] ?? 0) + 1;
  }

  // Fetch user names + phones
  const userIds = vols.map((v) => v.user_id);
  const { data: users } = await supabase
    .from("users")
    .select("id, first_name, last_name, username, phone")
    .in("id", userIds);

  const userMap: Record<string, { name: string; phone: string | null }> = {};
  if (users) {
    for (const u of users as Pick<User, "id" | "first_name" | "last_name" | "username" | "phone">[]) {
      const parts = [u.first_name, u.last_name].filter(Boolean);
      userMap[u.id] = {
        name:  parts.length > 0 ? parts.join(" ") : u.username ?? "Unknown",
        phone: u.phone,
      };
    }
  }

  // Fetch volunteer tags
  const volIds = vols.map((v) => v.id);
  const { data: volTagsRaw } = await supabase
    .from("volunteer_tags")
    .select("volunteer_id, tags(tag_name)")
    .in("volunteer_id", volIds);

  const tagMap: Record<string, string[]> = {};
  if (volTagsRaw) {
    for (const row of volTagsRaw as Array<{
      volunteer_id: string;
      tags: { tag_name: string } | null;
    }>) {
      if (!tagMap[row.volunteer_id]) tagMap[row.volunteer_id] = [];
      if (row.tags?.tag_name) tagMap[row.volunteer_id].push(row.tags.tag_name);
    }
  }

  return vols.map((v) => ({
    ...v,
    user_name:   userMap[v.user_id]?.name ?? null,
    user_phone:  userMap[v.user_id]?.phone ?? null,
    tags:        tagMap[v.id] ?? [],
    event_count: eventCountMap[v.id] ?? 0,
    farm_count:  farmCountMap[v.id]  ?? 0,
  }));
}

export default async function VolunteersPage() {
  const [volunteers, { farms, events }] = await Promise.all([
    getVolunteers(),
    getFarmsAndEvents(),
  ]);

  const active = volunteers.filter((v) => v.is_active).length;
  const totalHours = volunteers.reduce((sum, v) => sum + v.hours_contributed, 0);

  return (
    <>
      <AdminHeader
        title="Volunteers"
        subtitle={`${volunteers.length} volunteers · ${active} active · ${totalHours} total hours contributed`}
      />
      <main className="flex-1 p-6">
        <VolunteersTable initialData={volunteers} farms={farms} events={events} />
      </main>
    </>
  );
}
