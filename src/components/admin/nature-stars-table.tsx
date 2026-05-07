"use client";

import { useState } from "react";
import { NatureStar, NatureStarBadge } from "@/types/database";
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
  Leaf, Droplets, Sprout, TreePine, Sun, Trophy,
  Search, User, Tractor, ToggleLeft, ToggleRight,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { toast } from "sonner";
import { formatDistanceToNow } from "@/lib/utils";
import { cn } from "@/lib/utils";

interface NatureStarWithNames extends NatureStar {
  recipient_name?: string | null;
  recipient_type?: "user" | "farm";
  awarded_by_name?: string | null;
}

const badgeConfig: Record<NatureStarBadge, { label: string; icon: React.ElementType; className: string }> = {
  green_champion:  { label: "Green Champion",  icon: Leaf,     className: "bg-green-50 text-green-700 border-green-200" },
  water_guardian:  { label: "Water Guardian",  icon: Droplets, className: "bg-blue-50 text-blue-700 border-blue-200" },
  seed_saver_hero: { label: "Seed Saver Hero", icon: Sprout,   className: "bg-teal-50 text-teal-700 border-teal-200" },
  forest_keeper:   { label: "Forest Keeper",   icon: TreePine, className: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  solar_farmer:    { label: "Solar Farmer",    icon: Sun,      className: "bg-amber-50 text-amber-700 border-amber-200" },
  community_star:  { label: "Community Star",  icon: Trophy,   className: "bg-purple-50 text-purple-700 border-purple-200" },
};

function BadgePill({ type }: { type: NatureStarBadge }) {
  const cfg = badgeConfig[type];
  const Icon = cfg.icon;
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium", cfg.className)}>
      <Icon className="h-3 w-3" />
      {cfg.label}
    </span>
  );
}

interface Props {
  initialData: NatureStarWithNames[];
}

export function NatureStarsTable({ initialData }: Props) {
  const [stars, setStars] = useState<NatureStarWithNames[]>(initialData);
  const [search, setSearch] = useState("");
  const supabase = createClient();

  const filtered = stars.filter(
    (s) =>
      !search ||
      s.recipient_name?.toLowerCase().includes(search.toLowerCase()) ||
      badgeConfig[s.badge_type]?.label.toLowerCase().includes(search.toLowerCase()) ||
      s.reason?.toLowerCase().includes(search.toLowerCase())
  );

  async function toggleActive(id: string, current: boolean) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { error } = await (supabase as any)
      .from("nature_stars")
      .update({ is_active: !current })
      .eq("id", id);
    if (error) { toast.error("Failed to update."); return; }
    setStars((prev) => prev.map((s) => s.id === id ? { ...s, is_active: !current } : s));
    toast.success(!current ? "Badge reactivated." : "Badge revoked.");
  }

  return (
    <div className="space-y-4">
      <div className="flex gap-3 items-center">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search by recipient, badge, reason..."
            className="pl-8"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="text-sm text-muted-foreground">{filtered.length} of {stars.length} awards</div>
      </div>

      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Recipient</TableHead>
              <TableHead>Badge</TableHead>
              <TableHead>Reason</TableHead>
              <TableHead>Awarded By</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Awarded</TableHead>
              <TableHead className="w-8"></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="text-center py-16 text-muted-foreground">
                  {stars.length === 0 ? "No badges awarded yet. Use the 'Award Badge' button to get started." : "No results."}
                </TableCell>
              </TableRow>
            ) : (
              filtered.map((star) => (
                <TableRow key={star.id} className={cn(!star.is_active && "opacity-50")}>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      {star.recipient_type === "farm"
                        ? <Tractor className="h-4 w-4 text-green-600 shrink-0" />
                        : <User className="h-4 w-4 text-blue-600 shrink-0" />
                      }
                      <span className="text-sm font-medium">{star.recipient_name ?? "Unknown"}</span>
                    </div>
                    <p className="text-xs text-muted-foreground pl-6 capitalize">{star.recipient_type}</p>
                  </TableCell>
                  <TableCell>
                    <BadgePill type={star.badge_type} />
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground max-w-xs">
                    <p className="truncate">{star.reason ?? "—"}</p>
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {star.awarded_by_name ?? "Admin"}
                  </TableCell>
                  <TableCell>
                    <Badge className={cn(
                      star.is_active
                        ? "bg-green-50 text-green-700 border-green-200 hover:bg-green-50"
                        : "bg-gray-100 text-gray-500 hover:bg-gray-100"
                    )}>
                      {star.is_active ? "Active" : "Revoked"}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {formatDistanceToNow(new Date(star.awarded_at))}
                  </TableCell>
                  <TableCell>
                    <button
                      onClick={() => toggleActive(star.id, star.is_active)}
                      className="text-muted-foreground hover:text-foreground transition-colors"
                      title={star.is_active ? "Revoke badge" : "Reinstate badge"}
                    >
                      {star.is_active
                        ? <ToggleRight className="h-4 w-4 text-green-600" />
                        : <ToggleLeft className="h-4 w-4" />
                      }
                    </button>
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
