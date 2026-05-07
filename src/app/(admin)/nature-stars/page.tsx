import { AdminHeader } from "@/components/admin/admin-header";
import { AwardNatureStarDialog } from "@/components/admin/award-nature-star-dialog";
import { NatureStarsTable } from "@/components/admin/nature-stars-table";
import { createClient } from "@/lib/supabase/server";
import { NatureStar, User } from "@/types/database";

interface AwardTarget {
  id: string;
  name: string;
  type: "user" | "farm";
}

interface NatureStarWithNames extends NatureStar {
  recipient_name?: string | null;
  recipient_type?: "user" | "farm";
  awarded_by_name?: string | null;
}

async function getPageData() {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const supabase = (await createClient()) as any;

  const [starsRes, usersRes, farmsRes] = await Promise.all([
    supabase.from("nature_stars").select("*").order("awarded_at", { ascending: false }),
    supabase.from("users").select("id, first_name, last_name, username").order("first_name"),
    supabase.from("farms").select("id, name").eq("verification_status", "approved").order("name"),
  ]);

  const stars = (starsRes.data ?? []) as NatureStar[];

  // Build name maps
  const userNameMap: Record<string, string> = {};
  for (const u of (usersRes.data ?? []) as Pick<User, "id" | "first_name" | "last_name" | "username">[]) {
    const parts = [u.first_name, u.last_name].filter(Boolean);
    userNameMap[u.id] = parts.length > 0 ? parts.join(" ") : u.username ?? "Unknown";
  }
  const farmNameMap: Record<string, string> = {};
  for (const f of (farmsRes.data ?? []) as Array<{ id: string; name: string }>) {
    farmNameMap[f.id] = f.name;
  }

  const starsWithNames: NatureStarWithNames[] = stars.map((s) => ({
    ...s,
    recipient_name: s.recipient_user_id
      ? userNameMap[s.recipient_user_id] ?? null
      : s.recipient_farm_id
      ? farmNameMap[s.recipient_farm_id] ?? null
      : null,
    recipient_type: s.recipient_user_id ? "user" : "farm",
    awarded_by_name: userNameMap[s.awarded_by] ?? null,
  }));

  // Build award targets for the dialog
  const targets: AwardTarget[] = [
    ...(usersRes.data ?? []).map((u: Pick<User, "id" | "first_name" | "last_name" | "username">) => ({
      id:   u.id,
      name: userNameMap[u.id],
      type: "user" as const,
    })),
    ...(farmsRes.data ?? []).map((f: { id: string; name: string }) => ({
      id:   f.id,
      name: f.name,
      type: "farm" as const,
    })),
  ];

  return { stars: starsWithNames, targets };
}

export default async function NatureStarsPage() {
  const { stars, targets } = await getPageData();
  const active = stars.filter((s) => s.is_active).length;

  return (
    <>
      <AdminHeader
        title="Nature Stars"
        subtitle={`${stars.length} badges awarded · ${active} active`}
        action={<AwardNatureStarDialog targets={targets} />}
      />
      <main className="flex-1 p-6">
        <NatureStarsTable initialData={stars} />
      </main>
    </>
  );
}
