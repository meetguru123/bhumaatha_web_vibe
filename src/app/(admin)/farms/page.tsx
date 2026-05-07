import { AdminHeader } from "@/components/admin/admin-header";
import { FarmsTable } from "@/components/admin/farms-table";
import { CreateFarmDialog, UserOption } from "@/components/admin/create-farm-dialog";
import { createClient } from "@/lib/supabase/server";
import { FarmWithOwner } from "@/types/database";

type RawUser = { id: string; first_name: string | null; last_name: string | null; username: string | null };

async function getPageData(): Promise<{ farms: FarmWithOwner[]; userOptions: UserOption[] }> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const supabase = (await createClient()) as any;

  const [{ data: farms, error }, { data: allUsers }] = await Promise.all([
    supabase.from("farms").select("*").order("created_at", { ascending: false }),
    supabase.from("users").select("id, first_name, last_name, username").order("first_name"),
  ]);

  if (error) console.error("Error fetching farms:", error);

  const farmsData = (farms ?? []) as import("@/types/database").Farm[];
  const usersData = (allUsers ?? []) as RawUser[];

  const userOptions: UserOption[] = usersData.map((u) => {
    const parts = [u.first_name, u.last_name].filter(Boolean);
    return { id: u.id, display: parts.length > 0 ? parts.join(" ") : (u.username ?? u.id) };
  });

  const ownerMap: Record<string, string> = {};
  for (const u of userOptions) ownerMap[u.id] = u.display;

  const farmsWithOwners: FarmWithOwner[] = farmsData.map((f) => ({
    ...f,
    owner1_name: ownerMap[f.owner1] ?? null,
    owner2_name: f.owner2 ? (ownerMap[f.owner2] ?? null) : null,
  }));

  return { farms: farmsWithOwners, userOptions };
}

export default async function FarmsPage() {
  const { farms, userOptions } = await getPageData();

  const pending  = farms.filter((f) => f.verification_status === "pending").length;
  const approved = farms.filter((f) => f.verification_status === "approved").length;
  const rejected = farms.filter((f) => f.verification_status === "rejected").length;
  const active   = farms.filter((f) => f.is_active).length;
  const inactive = farms.filter((f) => !f.is_active).length;

  return (
    <>
      <AdminHeader
        title="Farms"
        subtitle={`${farms.length} farms · ${pending} pending · ${approved} approved · ${rejected} rejected · ${active} active · ${inactive} inactive`}
        action={<CreateFarmDialog users={userOptions} />}
      />
      <main className="flex-1 p-6">
        <FarmsTable initialData={farms} users={userOptions} />
      </main>
    </>
  );
}
