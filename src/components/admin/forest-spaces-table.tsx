"use client";

import { useState } from "react";
import { ForestSpace } from "@/types/database";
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
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  Search,
  ChevronRight,
  TreePine,
  Ruler,
  MapPin,
  Image as ImageIcon,
  ExternalLink,
  ToggleLeft,
  ToggleRight,
  User,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { toast } from "sonner";
import { formatDistanceToNow } from "@/lib/utils";
import { cn } from "@/lib/utils";

// ── Extended type ─────────────────────────────────────────────────────────────

export interface ForestSpaceWithRegistrar extends ForestSpace {
  registrar_name?: string | null;
}

// ── Detail Sheet ──────────────────────────────────────────────────────────────

function ForestSpaceSheet({
  space,
  open,
  onClose,
  onToggleActive,
}: {
  space: ForestSpaceWithRegistrar | null;
  open: boolean;
  onClose: () => void;
  onToggleActive: (id: string, active: boolean) => void;
}) {
  const [loading, setLoading] = useState(false);
  const supabase = createClient();

  if (!space) return null;
  const photos = space.photos ?? [];

  async function toggleActive() {
    if (!space) return;
    setLoading(true);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { error } = await (supabase as any)
      .from("forest_spaces")
      .update({ is_active: !space.is_active })
      .eq("id", space.id);
    setLoading(false);
    if (error) {
      toast.error("Failed to update forest space.");
      return;
    }
    toast.success(!space.is_active ? "Space activated." : "Space deactivated.");
    onToggleActive(space.id, !space.is_active);
    onClose();
  }

  return (
    <Sheet open={open} onOpenChange={(o) => !o && onClose()}>
      <SheetContent className="w-full sm:max-w-xl overflow-y-auto p-0">
        {/* Photos */}
        <div className="h-44 bg-muted flex overflow-x-auto gap-1 shrink-0">
          {photos.length === 0 ? (
            <div className="flex-1 flex items-center justify-center text-muted-foreground gap-2">
              <ImageIcon className="h-8 w-8" />
              <span className="text-sm">No photos uploaded</span>
            </div>
          ) : (
            photos.map((url, i) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                key={i}
                src={url}
                alt={`Forest space photo ${i + 1}`}
                className="h-full w-auto object-cover shrink-0"
              />
            ))
          )}
        </div>

        <div className="p-6 space-y-5">
          <SheetHeader className="p-0">
            <div className="flex items-start justify-between gap-4">
              <div>
                <SheetTitle className="text-xl">{space.name}</SheetTitle>
                <SheetDescription className="mt-1">
                  Registered {formatDistanceToNow(new Date(space.created_at))} ago
                </SheetDescription>
              </div>
              <Badge
                className={cn(
                  space.is_active
                    ? "bg-green-50 text-green-700 border-green-200"
                    : "bg-gray-100 text-gray-500 border-gray-200"
                )}
              >
                {space.is_active ? "Active" : "Inactive"}
              </Badge>
            </div>
          </SheetHeader>

          {/* Details */}
          <div className="grid grid-cols-2 gap-4">
            {space.area_in_acres && (
              <div className="space-y-0.5">
                <div className="flex items-center gap-1.5 text-muted-foreground">
                  <Ruler className="h-3.5 w-3.5" />
                  <span className="text-xs uppercase tracking-wider font-medium">Area</span>
                </div>
                <p className="text-sm font-medium pl-5">{space.area_in_acres} acres</p>
              </div>
            )}
            {space.registrar_name && (
              <div className="space-y-0.5">
                <div className="flex items-center gap-1.5 text-muted-foreground">
                  <User className="h-3.5 w-3.5" />
                  <span className="text-xs uppercase tracking-wider font-medium">Registered By</span>
                </div>
                <p className="text-sm font-medium pl-5">{space.registrar_name}</p>
              </div>
            )}
          </div>

          {/* GPS */}
          {space.lat && space.long && (
            <a
              href={`https://www.google.com/maps?q=${space.lat},${space.long}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium hover:bg-muted transition-colors"
            >
              <MapPin className="h-3.5 w-3.5" />
              View on Google Maps
              <ExternalLink className="h-3 w-3" />
            </a>
          )}

          {/* Description */}
          {space.description && (
            <div>
              <p className="text-xs text-muted-foreground uppercase tracking-wider font-semibold mb-1.5">About</p>
              <p className="text-sm text-foreground leading-relaxed">{space.description}</p>
            </div>
          )}

          {/* Toggle active */}
          <Button
            className={cn(
              "w-full",
              space.is_active
                ? "border border-gray-200 text-gray-700 bg-gray-50 hover:bg-gray-100"
                : "bg-green-600 hover:bg-green-700 text-white"
            )}
            onClick={toggleActive}
            disabled={loading}
          >
            {space.is_active ? (
              <><ToggleLeft className="mr-2 h-4 w-4" />Deactivate Space</>
            ) : (
              <><ToggleRight className="mr-2 h-4 w-4" />Activate Space</>
            )}
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}

// ── Main Table ────────────────────────────────────────────────────────────────

type ActiveFilter = "all" | "active" | "inactive";

interface ForestSpacesTableProps {
  initialData: ForestSpaceWithRegistrar[];
}

export function ForestSpacesTable({ initialData }: ForestSpacesTableProps) {
  const [spaces, setSpaces] = useState<ForestSpaceWithRegistrar[]>(initialData);
  const [search, setSearch] = useState("");
  const [activeFilter, setActiveFilter] = useState<ActiveFilter>("all");
  const [selected, setSelected] = useState<ForestSpaceWithRegistrar | null>(null);

  const filtered = spaces.filter((s) => {
    const matchesSearch =
      !search ||
      s.name.toLowerCase().includes(search.toLowerCase()) ||
      s.registrar_name?.toLowerCase().includes(search.toLowerCase());
    const matchesActive =
      activeFilter === "all" ||
      (activeFilter === "active" && s.is_active) ||
      (activeFilter === "inactive" && !s.is_active);
    return matchesSearch && matchesActive;
  });

  const counts = {
    all: spaces.length,
    active: spaces.filter((s) => s.is_active).length,
    inactive: spaces.filter((s) => !s.is_active).length,
  };

  function handleToggleActive(id: string, active: boolean) {
    setSpaces((prev) =>
      prev.map((s) => (s.id === id ? { ...s, is_active: active } : s))
    );
  }

  return (
    <>
      <div className="space-y-4">
        {/* Filter tabs */}
        <div className="flex gap-2 flex-wrap">
          {(["all", "active", "inactive"] as const).map((f) => (
            <button
              key={f}
              onClick={() => setActiveFilter(f)}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors",
                activeFilter === f
                  ? f === "all"
                    ? "bg-foreground text-background border-foreground"
                    : f === "active"
                    ? "bg-green-600 text-white border-green-600"
                    : "bg-gray-500 text-white border-gray-500"
                  : "hover:bg-muted"
              )}
            >
              <span className="capitalize">{f}</span>
              <span className={cn("rounded-full px-1.5 py-0.5 text-xs", activeFilter === f ? "bg-white/20" : "bg-muted")}>
                {counts[f]}
              </span>
            </button>
          ))}
        </div>

        {/* Search */}
        <div className="flex gap-3 items-center">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search by name or registrar..."
              className="pl-8"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div className="text-sm text-muted-foreground">{filtered.length} of {spaces.length}</div>
        </div>

        {/* Table */}
        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Forest Space</TableHead>
                <TableHead>Area</TableHead>
                <TableHead>Location</TableHead>
                <TableHead>Registered By</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Registered</TableHead>
                <TableHead className="w-8"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-16 text-muted-foreground">
                    {spaces.length === 0 ? "No forest spaces registered yet." : "No spaces match the filters."}
                  </TableCell>
                </TableRow>
              ) : (
                filtered.map((space) => (
                  <TableRow
                    key={space.id}
                    className="cursor-pointer hover:bg-muted/40"
                    onClick={() => setSelected(space)}
                  >
                    <TableCell>
                      <div className="flex items-center gap-2.5">
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-emerald-50 border border-emerald-100">
                          <TreePine className="h-4 w-4 text-emerald-700" />
                        </div>
                        <p className="text-sm font-medium">{space.name}</p>
                      </div>
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {space.area_in_acres ? `${space.area_in_acres} ac` : "—"}
                    </TableCell>
                    <TableCell>
                      {space.lat && space.long ? (
                        <span className="inline-flex items-center gap-1 text-xs text-blue-600">
                          <MapPin className="h-3 w-3" />
                          {space.lat.toFixed(4)}, {space.long.toFixed(4)}
                        </span>
                      ) : (
                        <span className="text-xs text-muted-foreground">—</span>
                      )}
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {space.registrar_name ?? "—"}
                    </TableCell>
                    <TableCell>
                      <Badge
                        className={cn(
                          space.is_active
                            ? "bg-green-50 text-green-700 border-green-200 hover:bg-green-50"
                            : "bg-gray-100 text-gray-500 hover:bg-gray-100"
                        )}
                      >
                        {space.is_active ? "Active" : "Inactive"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {formatDistanceToNow(new Date(space.created_at))}
                    </TableCell>
                    <TableCell>
                      <ChevronRight className="h-4 w-4 text-muted-foreground" />
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </div>

      <ForestSpaceSheet
        space={selected}
        open={!!selected}
        onClose={() => setSelected(null)}
        onToggleActive={handleToggleActive}
      />
    </>
  );
}
