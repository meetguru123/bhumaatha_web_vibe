import { AdminHeader } from "@/components/admin/admin-header";
import { SeedsTable, SeedWithOwner } from "@/components/admin/seeds-table";
import { createClient } from "@/lib/supabase/server";
import { SeedPlantHub, User } from "@/types/database";

async function getSeeds(): Promise<SeedWithOwner[]> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const supabase = (await createClient()) as any;

  const { data: seeds, error } = await supabase
    .from("seed_plant_hub")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Error fetching seeds:", error);
    return [];
  }

  const seedsData = (seeds ?? []) as SeedPlantHub[];
  if (seedsData.length === 0) return [];

  // Fetch owner names
  const ownerIds = [...new Set(seedsData.map((s) => s.owner_id))];
  const { data: owners } = await supabase
    .from("users")
    .select("id, first_name, last_name, username")
    .in("id", ownerIds);

  const ownerMap: Record<string, string> = {};
  if (owners) {
    for (const o of owners as Pick<User, "id" | "first_name" | "last_name" | "username">[]) {
      const parts = [o.first_name, o.last_name].filter(Boolean);
      ownerMap[o.id] = parts.length > 0 ? parts.join(" ") : o.username ?? "Unknown";
    }
  }

  return seedsData.map((s) => ({
    ...s,
    owner_name: ownerMap[s.owner_id] ?? null,
  }));
}

export default async function SeedsPlantsPage() {
  const seeds = await getSeeds();

  const available = seeds.filter((s) => s.is_available).length;
  const forSale = seeds.filter((s) => s.exchange_type === "sale").length;
  const forFree = seeds.filter((s) => s.exchange_type === "free").length;

  return (
    <>
      <AdminHeader
        title="Seeds & Plants"
        subtitle={`${seeds.length} listings · ${available} available · ${forSale} for sale · ${forFree} free`}
      />
      <main className="flex-1 p-6">
        <SeedsTable initialData={seeds} />
      </main>
    </>
  );
}
