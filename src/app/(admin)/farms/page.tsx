import { AdminHeader } from "@/components/admin/admin-header";
import { FarmsTable } from "@/components/admin/farms-table";
import { createClient } from "@/lib/supabase/server";
import { FarmWithOwner } from "@/types/database";

async function getFarms(): Promise<FarmWithOwner[]> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const supabase = (await createClient()) as any;

  const { data: farms, error } = await supabase
    .from("farms")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Error fetching farms:", error);
    return [];
  }

  const farmsData = (farms ?? []) as import("@/types/database").Farm[];
  if (farmsData.length === 0) return [];

  // Collect all owner IDs (owner1 is always present, owner2 is optional)
  const ownerIds = [
    ...new Set(
      farmsData.flatMap((f) => [f.owner1, f.owner2].filter(Boolean) as string[])
    ),
  ];

  // Fetch owner names from users table
  const { data: owners } = await supabase
    .from("users")
    .select("id, first_name, last_name, username")
    .in("id", ownerIds);

  const ownerMap: Record<
    string,
    { first_name: string | null; last_name: string | null; username: string | null }
  > = {};
  if (owners) {
    for (const o of owners as Array<{
      id: string;
      first_name: string | null;
      last_name: string | null;
      username: string | null;
    }>) {
      ownerMap[o.id] = {
        first_name: o.first_name,
        last_name: o.last_name,
        username: o.username,
      };
    }
  }

  function ownerName(id: string | null): string | null {
    if (!id) return null;
    const o = ownerMap[id];
    if (!o) return null;
    const parts = [o.first_name, o.last_name].filter(Boolean);
    return parts.length > 0 ? parts.join(" ") : o.username ?? null;
  }

  return farmsData.map((f) => ({
    ...f,
    owner1_name: ownerName(f.owner1),
    owner2_name: ownerName(f.owner2),
  }));
}

export default async function FarmsPage() {
  const farms = await getFarms();

  const pending = farms.filter((f) => f.verification_status === "pending").length;
  const approved = farms.filter((f) => f.verification_status === "approved").length;
  const rejected = farms.filter((f) => f.verification_status === "rejected").length;

  return (
    <>
      <AdminHeader
        title="Farms"
        subtitle={`${farms.length} farms registered · ${pending} pending · ${approved} approved · ${rejected} rejected`}
      />
      <main className="flex-1 p-6">
        <FarmsTable initialData={farms} />
      </main>
    </>
  );
}
