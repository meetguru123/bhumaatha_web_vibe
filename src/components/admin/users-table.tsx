"use client";

import { useState } from "react";
import { UserWithTags } from "@/types/database";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  MoreHorizontal,
  Search,
  Shield,
  ShieldOff,
  ShieldCheck,
  UserCheck,
  Pencil,
  UserX,
  UserRoundCheck,
  Trash2,
  HandHeart,
} from "lucide-react";
import { toast } from "sonner";
import { formatDistanceToNow } from "@/lib/utils";
import { cn } from "@/lib/utils";
import { CreateUserDialog } from "./create-user-dialog";
import { EditUserDialog } from "./edit-user-dialog";
import { MakeVolunteerDialog } from "./make-volunteer-dialog";
import { Volunteer } from "@/types/database";

type FilterMode = "all" | "active" | "inactive" | "admin" | "verified" | "unverified";

interface UsersTableProps {
  initialData:        UserWithTags[];
  volunteerUserIds?:  Set<string>;
}

function getUserDisplayName(user: UserWithTags): string {
  const parts = [user.first_name, user.last_name].filter(Boolean);
  return parts.length > 0 ? parts.join(" ") : user.username ?? "—";
}

function getUserInitials(user: UserWithTags): string {
  const name = getUserDisplayName(user);
  if (name === "—") return "U";
  return name.slice(0, 2).toUpperCase();
}

export function UsersTable({ initialData, volunteerUserIds = new Set() }: UsersTableProps) {
  const [users, setUsers] = useState<UserWithTags[]>(initialData);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<FilterMode>("active");
  const [editTarget, setEditTarget] = useState<UserWithTags | null>(null);
  const [volunteerTarget, setVolunteerTarget] = useState<UserWithTags | null>(null);
  const [enrolledVolunteers, setEnrolledVolunteers] = useState<Set<string>>(volunteerUserIds);

  const filtered = users.filter((u) => {
    const name = getUserDisplayName(u).toLowerCase();
    const matchesSearch =
      !search ||
      name.includes(search.toLowerCase()) ||
      u.username?.toLowerCase().includes(search.toLowerCase()) ||
      u.phone?.includes(search);

    const matchesFilter =
      filter === "all" ||
      (filter === "active"     && u.is_active) ||
      (filter === "inactive"   && !u.is_active) ||
      (filter === "admin"      && u.is_admin) ||
      (filter === "verified"   && u.is_verified) ||
      (filter === "unverified" && !u.is_verified);

    return matchesSearch && matchesFilter;
  });

  // ── Actions ───────────────────────────────────────────────────────────────

  async function patchUser(userId: string, patch: Partial<UserWithTags>) {
    const res = await fetch(`/api/admin/users/${userId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error ?? "Request failed");
    return json.user as UserWithTags;
  }

  async function toggleAdmin(userId: string, current: boolean) {
    try {
      await patchUser(userId, { is_admin: !current });
      setUsers((prev) =>
        prev.map((u) => (u.id === userId ? { ...u, is_admin: !current } : u))
      );
      toast.success(!current ? "Admin access granted." : "Admin access revoked.");
    } catch {
      toast.error("Failed to update admin status.");
    }
  }

  async function toggleVerified(userId: string, current: boolean) {
    try {
      await patchUser(userId, { is_verified: !current });
      setUsers((prev) =>
        prev.map((u) => (u.id === userId ? { ...u, is_verified: !current } : u))
      );
      toast.success(!current ? "User verified." : "Verification removed.");
    } catch {
      toast.error("Failed to update verification.");
    }
  }

  async function toggleActive(userId: string, current: boolean) {
    try {
      await patchUser(userId, { is_active: !current });
      setUsers((prev) =>
        prev.map((u) => (u.id === userId ? { ...u, is_active: !current } : u))
      );
      toast.success(!current ? "User activated." : "User deactivated.");
    } catch {
      toast.error("Failed to update status.");
    }
  }

  async function deleteUser(userId: string) {
    if (
      !confirm(
        "Permanently delete this user? This cannot be undone and will remove their account and all associated data."
      )
    )
      return;

    const res = await fetch(`/api/admin/users/${userId}`, { method: "DELETE" });
    const json = await res.json();

    if (!res.ok) {
      toast.error(json.error ?? "Failed to delete user.");
      return;
    }

    setUsers((prev) => prev.filter((u) => u.id !== userId));
    toast.success("User deleted.");
  }

  // ─── Render ───────────────────────────────────────────────────────────────
  return (
    <div className="space-y-4">
      {/* Filters + Create */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search by name, username or phone…"
            className="pl-8"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <Select value={filter} onValueChange={(v) => setFilter(v as FilterMode)}>
          <SelectTrigger className="w-44">
            <SelectValue placeholder="Filter users" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Users</SelectItem>
            <SelectItem value="active">Active</SelectItem>
            <SelectItem value="inactive">Inactive</SelectItem>
            <SelectItem value="admin">Admins only</SelectItem>
            <SelectItem value="verified">Verified</SelectItem>
            <SelectItem value="unverified">Unverified</SelectItem>
          </SelectContent>
        </Select>

        <div className="text-sm text-muted-foreground flex items-center">
          {filtered.length} of {users.length} users
        </div>

        <div className="sm:ml-auto">
          <CreateUserDialog
            onCreated={(user) => setUsers((prev) => [user, ...prev])}
          />
        </div>
      </div>

      {/* Table */}
      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>User</TableHead>
              <TableHead>Phone</TableHead>
              <TableHead>Tags</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Admin</TableHead>
              <TableHead>Verified</TableHead>
              <TableHead>Joined</TableHead>
              <TableHead className="w-10"></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={8}
                  className="text-center py-12 text-muted-foreground"
                >
                  No users found.
                </TableCell>
              </TableRow>
            ) : (
              filtered.map((user) => (
                <TableRow
                  key={user.id}
                  className={cn(!user.is_active && "opacity-50")}
                >
                  {/* User info */}
                  <TableCell>
                    <div className="flex items-center gap-2.5">
                      <Avatar className="h-7 w-7">
                        <AvatarImage src={user.avatar_url ?? ""} />
                        <AvatarFallback className="text-xs bg-green-100 text-green-800">
                          {getUserInitials(user)}
                        </AvatarFallback>
                      </Avatar>
                      <div className="min-w-0">
                        <p className="text-sm font-medium truncate">
                          {getUserDisplayName(user)}
                        </p>
                        {user.username && (
                          <p className="text-xs text-muted-foreground">
                            @{user.username}
                          </p>
                        )}
                      </div>
                    </div>
                  </TableCell>

                  {/* Phone */}
                  <TableCell className="text-sm text-muted-foreground">
                    {user.phone ?? "—"}
                  </TableCell>

                  {/* Tags */}
                  <TableCell>
                    <div className="flex flex-wrap gap-1">
                      {(user.tags ?? []).slice(0, 2).map((tag) => (
                        <Badge
                          key={tag}
                          variant="outline"
                          className="text-xs capitalize"
                        >
                          {tag.replace(/_/g, " ")}
                        </Badge>
                      ))}
                      {(user.tags ?? []).length > 2 && (
                        <Badge variant="outline" className="text-xs">
                          +{(user.tags ?? []).length - 2}
                        </Badge>
                      )}
                      {(user.tags ?? []).length === 0 && (
                        <span className="text-xs text-muted-foreground">—</span>
                      )}
                    </div>
                  </TableCell>

                  {/* Active status */}
                  <TableCell>
                    <Badge
                      className={cn(
                        user.is_active
                          ? "bg-green-100 text-green-700 border-green-200 hover:bg-green-100"
                          : "bg-gray-100 text-gray-500 hover:bg-gray-100"
                      )}
                    >
                      {user.is_active ? "Active" : "Inactive"}
                    </Badge>
                  </TableCell>

                  {/* Admin badge */}
                  <TableCell>
                    {user.is_admin ? (
                      <Badge className="bg-red-100 text-red-700 border-red-200 hover:bg-red-100">
                        Admin
                      </Badge>
                    ) : (
                      <span className="text-xs text-muted-foreground">—</span>
                    )}
                  </TableCell>

                  {/* Verified */}
                  <TableCell>
                    <Badge
                      variant={user.is_verified ? "default" : "secondary"}
                      className={cn(
                        user.is_verified
                          ? "bg-blue-100 text-blue-700 border-blue-200 hover:bg-blue-100"
                          : "bg-gray-100 text-gray-500"
                      )}
                    >
                      {user.is_verified ? "Verified" : "Unverified"}
                    </Badge>
                  </TableCell>

                  {/* Joined */}
                  <TableCell className="text-xs text-muted-foreground">
                    {formatDistanceToNow(new Date(user.created_at))}
                  </TableCell>

                  {/* Actions menu */}
                  <TableCell>
                    <DropdownMenu>
                      <DropdownMenuTrigger className="inline-flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring">
                        <MoreHorizontal className="h-4 w-4" />
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="w-52">
                        <DropdownMenuGroup>
                          <DropdownMenuLabel className="text-xs">
                            User Actions
                          </DropdownMenuLabel>
                          {/* Edit */}
                          <DropdownMenuItem
                            onClick={() => setEditTarget(user)}
                            className="text-xs"
                          >
                            <Pencil className="mr-2 h-3.5 w-3.5" />
                            Edit Profile
                          </DropdownMenuItem>

                          {/* Toggle admin */}
                          <DropdownMenuItem
                            onClick={() => toggleAdmin(user.id, user.is_admin)}
                            className="text-xs"
                          >
                            {user.is_admin ? (
                              <>
                                <ShieldOff className="mr-2 h-3.5 w-3.5" />
                                Remove Admin
                              </>
                            ) : (
                              <>
                                <Shield className="mr-2 h-3.5 w-3.5" />
                                Make Admin
                              </>
                            )}
                          </DropdownMenuItem>

                          {/* Toggle verified */}
                          <DropdownMenuItem
                            onClick={() => toggleVerified(user.id, user.is_verified)}
                            className="text-xs"
                          >
                            {user.is_verified ? (
                              <>
                                <UserCheck className="mr-2 h-3.5 w-3.5" />
                                Remove Verification
                              </>
                            ) : (
                              <>
                                <ShieldCheck className="mr-2 h-3.5 w-3.5" />
                                Mark as Verified
                              </>
                            )}
                          </DropdownMenuItem>

                          {/* Make Volunteer — only for active users not yet enrolled */}
                          {user.is_active && !enrolledVolunteers.has(user.id) && (
                            <DropdownMenuItem
                              onClick={() => setVolunteerTarget(user)}
                              className="text-xs text-rose-700 focus:text-rose-700"
                            >
                              <HandHeart className="mr-2 h-3.5 w-3.5" />
                              Make Volunteer
                            </DropdownMenuItem>
                          )}
                          {enrolledVolunteers.has(user.id) && (
                            <DropdownMenuItem disabled className="text-xs text-muted-foreground">
                              <HandHeart className="mr-2 h-3.5 w-3.5" />
                              Already a Volunteer
                            </DropdownMenuItem>
                          )}
                        </DropdownMenuGroup>

                        <DropdownMenuSeparator />

                        <DropdownMenuGroup>
                          {/* Deactivate / Activate */}
                          <DropdownMenuItem
                            onClick={() => toggleActive(user.id, user.is_active)}
                            className={cn(
                              "text-xs",
                              user.is_active
                                ? "text-amber-700"
                                : "text-green-700"
                            )}
                          >
                            {user.is_active ? (
                              <>
                                <UserX className="mr-2 h-3.5 w-3.5" />
                                Deactivate
                              </>
                            ) : (
                              <>
                                <UserRoundCheck className="mr-2 h-3.5 w-3.5" />
                                Activate
                              </>
                            )}
                          </DropdownMenuItem>

                          {/* Delete */}
                          <DropdownMenuItem
                            onClick={() => deleteUser(user.id)}
                            className="text-xs text-red-600 focus:text-red-600"
                          >
                            <Trash2 className="mr-2 h-3.5 w-3.5" />
                            Delete User
                          </DropdownMenuItem>
                        </DropdownMenuGroup>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {editTarget && (
        <EditUserDialog
          user={editTarget}
          open={!!editTarget}
          onOpenChange={(open) => { if (!open) setEditTarget(null); }}
          onSaved={(updated) => {
            setUsers((prev) => prev.map((u) => (u.id === updated.id ? updated : u)));
            setEditTarget(null);
          }}
        />
      )}

      {volunteerTarget && (
        <MakeVolunteerDialog
          user={volunteerTarget}
          open={!!volunteerTarget}
          onOpenChange={(open) => { if (!open) setVolunteerTarget(null); }}
          onCreated={(_volunteer: Volunteer) => {
            setEnrolledVolunteers((prev) => new Set([...prev, volunteerTarget.id]));
            setVolunteerTarget(null);
          }}
        />
      )}
    </div>
  );
}
