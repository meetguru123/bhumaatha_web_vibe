import { AdminHeader } from "@/components/admin/admin-header";
import { ForestSpacesTable, ForestSpaceWithRegistrar } from "@/components/admin/forest-spaces-table";
import { CreateForestSpaceDialog } from "@/components/admin/create-forest-space-dialog";
import { createClient } from "@/lib/supabase/server";
import { ForestSpace, User } from "@/types/database";

async function getForestSpaces(): Promise<ForestSpaceWithRegistrar[]> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const supabase = (await createClient()) as any;

  const { data: spaces, error } = await supabase
    .from("forest_spaces")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Error fetching forest spaces:", error);
    return [];
  }

  const spacesData = (spaces ?? []) as ForestSpace[];
  if (spacesData.length === 0) return [];

  const registrarIds = [
    ...new Set(spacesData.map((s) => s.registered_by).filter(Boolean) as string[]),
  ];

  const registrarMap: Record<string, string> = {};
  if (registrarIds.length > 0) {
    const { data: users } = await supabase
      .from("users")
      .select("id, first_name, last_name, username")
      .in("id", registrarIds);

    if (users) {
      for (const u of users as Pick<User, "id" | "first_name" | "last_name" | "username">[]) {
        const parts = [u.first_name, u.last_name].filter(Boolean);
        registrarMap[u.id] = parts.length > 0 ? parts.join(" ") : u.username ?? "Unknown";
      }
    }
  }

  return spacesData.map((s) => ({
    ...s,
    registrar_name: s.registered_by ? (registrarMap[s.registered_by] ?? null) : null,
  }));
}

export default async function ForestSpacesPage() {
  const spaces = await getForestSpaces();

  const active = spaces.filter((s) => s.is_active).length;
  const withGps = spaces.filter((s) => s.lat && s.long).length;

  return (
    <>
      <AdminHeader
        title="Forest Spaces"
        subtitle={`${spaces.length} spaces registered · ${active} active · ${withGps} with GPS`}
        action={<CreateForestSpaceDialog />}
      />
      <main className="flex-1 p-6">
        <ForestSpacesTable initialData={spaces} />
      </main>
    </>
  );
}
