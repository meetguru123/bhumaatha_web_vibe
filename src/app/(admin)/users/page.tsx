import { AdminHeader } from "@/components/admin/admin-header";
import { UsersTable } from "@/components/admin/users-table";
import { createClient } from "@/lib/supabase/server";
import { UserWithTags } from "@/types/database";

async function getUsers(): Promise<UserWithTags[]> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const supabase = (await createClient()) as any;

  // Fetch users
  const { data: users, error } = await supabase
    .from("users")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(200);

  if (error) {
    console.error("Error fetching users:", error);
    return [];
  }

  const usersData = (users ?? []) as import("@/types/database").User[];
  if (usersData.length === 0) return [];

  // Fetch user_tags with tag names joined
  const userIds = usersData.map((u) => u.id);
  const { data: userTagsRaw } = await supabase
    .from("user_tags")
    .select("user_id, tags(tag_name)")
    .in("user_id", userIds);

  // Build a map of userId → tag names
  const tagMap: Record<string, string[]> = {};
  if (userTagsRaw) {
    for (const row of userTagsRaw as Array<{
      user_id: string;
      tags: { tag_name: string } | null;
    }>) {
      if (!tagMap[row.user_id]) tagMap[row.user_id] = [];
      if (row.tags?.tag_name) tagMap[row.user_id].push(row.tags.tag_name);
    }
  }

  return usersData.map((u) => ({ ...u, tags: tagMap[u.id] ?? [] }));
}

async function getVolunteerUserIds(): Promise<Set<string>> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const supabase = (await createClient()) as any;
  const { data } = await supabase.from("volunteers").select("user_id");
  return new Set((data ?? []).map((v: { user_id: string }) => v.user_id));
}

export default async function UsersPage() {
  const [users, volunteerUserIds] = await Promise.all([getUsers(), getVolunteerUserIds()]);

  return (
    <>
      <AdminHeader
        title="Users"
        subtitle={`${users.length} registered users on the platform`}
      />
      <main className="flex-1 p-6">
        <UsersTable initialData={users} volunteerUserIds={volunteerUserIds} />
      </main>
    </>
  );
}
