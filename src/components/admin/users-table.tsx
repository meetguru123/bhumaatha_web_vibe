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
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { toast } from "sonner";
import { formatDistanceToNow } from "@/lib/utils";
import { cn } from "@/lib/utils";

type FilterMode = "all" | "admin" | "verified" | "unverified";

interface UsersTableProps {
  initialData: UserWithTags[];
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

export function UsersTable({ initialData }: UsersTableProps) {
  const [users, setUsers] = useState<UserWithTags[]>(initialData);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<FilterMode>("all");
  const supabase = createClient();

  // ── Filter ────────────────────────────────────────────────────────────────
  const filtered = users.filter((u) => {
    const name = getUserDisplayName(u).toLowerCase();
    const matchesSearch =
      !search ||
      name.includes(search.toLowerCase()) ||
      u.username?.toLowerCase().includes(search.toLowerCase()) ||
      u.phone?.includes(search);

    const matchesFilter =
      filter === "all" ||
      (filter === "admin" && u.is_admin) ||
      (filter === "verified" && u.is_verified) ||
      (filter === "unverified" && !u.is_verified);

    return matchesSearch && matchesFilter;
  });

  // ── Actions ───────────────────────────────────────────────────────────────
  async function toggleAdmin(userId: string, current: boolean) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { error } = await (supabase as any)
      .from("users")
      .update({ is_admin: !current })
      .eq("id", userId);

    if (error) {
      toast.error("Failed to update admin status.");
      return;
    }

    setUsers((prev) =>
      prev.map((u) => (u.id === userId ? { ...u, is_admin: !current } : u))
    );
    toast.success(!current ? "Admin access granted." : "Admin access revoked.");
  }

  async function toggleVerified(userId: string, current: boolean) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { error } = await (supabase as any)
      .from("users")
      .update({ is_verified: !current })
      .eq("id", userId);

    if (error) {
      toast.error("Failed to update verification.");
      return;
    }

    setUsers((prev) =>
      prev.map((u) => (u.id === userId ? { ...u, is_verified: !current } : u))
    );
    toast.success(!current ? "User verified." : "Verification removed.");
  }

  // ─── Render ───────────────────────────────────────────────────────────────
  return (
    <div className="space-y-4">
      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search by name, username or phone..."
            className="pl-8"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <Select
          value={filter}
          onValueChange={(v) => setFilter(v as FilterMode)}
        >
          <SelectTrigger className="w-44">
            <SelectValue placeholder="Filter users" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Users</SelectItem>
            <SelectItem value="admin">Admins only</SelectItem>
            <SelectItem value="verified">Verified</SelectItem>
            <SelectItem value="unverified">Unverified</SelectItem>
          </SelectContent>
        </Select>

        <div className="text-sm text-muted-foreground flex items-center">
          {filtered.length} of {users.length} users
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
                  colSpan={7}
                  className="text-center py-12 text-muted-foreground"
                >
                  No users found.
                </TableCell>
              </TableRow>
            ) : (
              filtered.map((user) => (
                <TableRow key={user.id}>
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
                          ? "bg-green-100 text-green-700 border-green-200 hover:bg-green-100"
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
                        <DropdownMenuLabel className="text-xs">
                          User Actions
                        </DropdownMenuLabel>
                        <DropdownMenuSeparator />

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
                          onClick={() =>
                            toggleVerified(user.id, user.is_verified)
                          }
                          className={cn(
                            "text-xs",
                            !user.is_verified
                              ? "text-green-700"
                              : "text-muted-foreground"
                          )}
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
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
