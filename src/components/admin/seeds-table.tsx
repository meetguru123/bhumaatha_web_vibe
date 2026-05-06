"use client";

import { useState } from "react";
import { SeedPlantHub, ExchangeType } from "@/types/database";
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
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Search,
  ChevronRight,
  Sprout,
  Image as ImageIcon,
  Tag,
  Package,
  Beaker,
  User,
  ToggleLeft,
  ToggleRight,
  IndianRupee,
  Repeat2,
  Heart,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { toast } from "sonner";
import { formatDistanceToNow } from "@/lib/utils";
import { cn } from "@/lib/utils";

// ── Types ─────────────────────────────────────────────────────────────────────

export interface SeedWithOwner extends SeedPlantHub {
  owner_name?: string | null;
}

// ── Helpers ───────────────────────────────────────────────────────────────────

const exchangeConfig: Record<
  ExchangeType,
  { label: string; icon: React.ElementType; className: string }
> = {
  sale: {
    label: "For Sale",
    icon: IndianRupee,
    className: "bg-blue-50 text-blue-700 border-blue-200",
  },
  exchange: {
    label: "Exchange",
    icon: Repeat2,
    className: "bg-amber-50 text-amber-700 border-amber-200",
  },
  free: {
    label: "Free",
    icon: Heart,
    className: "bg-green-50 text-green-700 border-green-200",
  },
};

function ExchangeBadge({ type }: { type: ExchangeType }) {
  const cfg = exchangeConfig[type];
  const Icon = cfg.icon;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium",
        cfg.className
      )}
    >
      <Icon className="h-3 w-3" />
      {cfg.label}
    </span>
  );
}

// ── Detail Sheet ──────────────────────────────────────────────────────────────

function SeedDetailSheet({
  seed,
  open,
  onClose,
  onToggleAvailable,
}: {
  seed: SeedWithOwner | null;
  open: boolean;
  onClose: () => void;
  onToggleAvailable: (id: string, available: boolean) => void;
}) {
  const [loading, setLoading] = useState(false);
  const supabase = createClient();

  if (!seed) return null;

  async function toggleAvailable() {
    if (!seed) return;
    setLoading(true);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { error } = await (supabase as any)
      .from("seed_plant_hub")
      .update({ is_available: !seed.is_available })
      .eq("id", seed.id);
    setLoading(false);
    if (error) {
      toast.error("Failed to update listing.");
      return;
    }
    toast.success(
      !seed.is_available ? "Listing marked as available." : "Listing marked as unavailable."
    );
    onToggleAvailable(seed.id, !seed.is_available);
    onClose();
  }

  const photos = seed.photos ?? [];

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
                alt={`${seed.name} photo ${i + 1}`}
                className="h-full w-auto object-cover shrink-0"
              />
            ))
          )}
        </div>

        <div className="p-6 space-y-5">
          <SheetHeader className="p-0">
            <div className="flex items-start justify-between gap-4">
              <div>
                <SheetTitle className="text-xl">{seed.name}</SheetTitle>
                {seed.botanical_name && (
                  <p className="text-sm italic text-muted-foreground mt-0.5">
                    {seed.botanical_name}
                  </p>
                )}
                <SheetDescription className="mt-1">
                  Listed {formatDistanceToNow(new Date(seed.created_at))} ago
                </SheetDescription>
              </div>
              <Badge
                className={cn(
                  seed.is_available
                    ? "bg-green-50 text-green-700 border-green-200"
                    : "bg-gray-100 text-gray-500 border-gray-200"
                )}
              >
                {seed.is_available ? "Available" : "Unavailable"}
              </Badge>
            </div>
          </SheetHeader>

          {/* Details grid */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-0.5">
              <div className="flex items-center gap-1.5 text-muted-foreground">
                <Tag className="h-3.5 w-3.5" />
                <span className="text-xs uppercase tracking-wider font-medium">Exchange Type</span>
              </div>
              <div className="pl-5"><ExchangeBadge type={seed.exchange_type} /></div>
            </div>

            {seed.price !== null && seed.exchange_type === "sale" && (
              <div className="space-y-0.5">
                <div className="flex items-center gap-1.5 text-muted-foreground">
                  <IndianRupee className="h-3.5 w-3.5" />
                  <span className="text-xs uppercase tracking-wider font-medium">Price</span>
                </div>
                <p className="text-sm font-medium pl-5">₹{seed.price}</p>
              </div>
            )}

            {seed.quantity_available !== null && (
              <div className="space-y-0.5">
                <div className="flex items-center gap-1.5 text-muted-foreground">
                  <Package className="h-3.5 w-3.5" />
                  <span className="text-xs uppercase tracking-wider font-medium">Quantity</span>
                </div>
                <p className="text-sm font-medium pl-5">
                  {seed.quantity_available}{seed.uom ? ` ${seed.uom}` : ""}
                </p>
              </div>
            )}

            {seed.species && (
              <div className="space-y-0.5">
                <div className="flex items-center gap-1.5 text-muted-foreground">
                  <Beaker className="h-3.5 w-3.5" />
                  <span className="text-xs uppercase tracking-wider font-medium">Species</span>
                </div>
                <p className="text-sm font-medium pl-5">{seed.species}</p>
              </div>
            )}

            {seed.common_name && (
              <div className="space-y-0.5">
                <div className="flex items-center gap-1.5 text-muted-foreground">
                  <Sprout className="h-3.5 w-3.5" />
                  <span className="text-xs uppercase tracking-wider font-medium">Common Name</span>
                </div>
                <p className="text-sm font-medium pl-5">{seed.common_name}</p>
              </div>
            )}

            <div className="space-y-0.5">
              <div className="flex items-center gap-1.5 text-muted-foreground">
                <User className="h-3.5 w-3.5" />
                <span className="text-xs uppercase tracking-wider font-medium">Listed By</span>
              </div>
              <p className="text-sm font-medium pl-5">{seed.owner_name ?? "Unknown"}</p>
            </div>
          </div>

          {/* Description */}
          {seed.description && (
            <div>
              <p className="text-xs text-muted-foreground uppercase tracking-wider font-semibold mb-1.5">
                Description
              </p>
              <p className="text-sm text-foreground leading-relaxed">{seed.description}</p>
            </div>
          )}

          {/* Toggle availability */}
          <Button
            className={cn(
              "w-full",
              seed.is_available
                ? "border border-gray-200 text-gray-700 bg-gray-50 hover:bg-gray-100"
                : "bg-green-600 hover:bg-green-700 text-white"
            )}
            onClick={toggleAvailable}
            disabled={loading}
          >
            {seed.is_available ? (
              <><ToggleLeft className="mr-2 h-4 w-4" />Mark as Unavailable</>
            ) : (
              <><ToggleRight className="mr-2 h-4 w-4" />Mark as Available</>
            )}
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}

// ── Main Table ────────────────────────────────────────────────────────────────

type ExchangeFilter = "all" | ExchangeType;
type AvailFilter = "all" | "available" | "unavailable";

interface SeedsTableProps {
  initialData: SeedWithOwner[];
}

export function SeedsTable({ initialData }: SeedsTableProps) {
  const [seeds, setSeeds] = useState<SeedWithOwner[]>(initialData);
  const [search, setSearch] = useState("");
  const [exchangeFilter, setExchangeFilter] = useState<ExchangeFilter>("all");
  const [availFilter, setAvailFilter] = useState<AvailFilter>("all");
  const [selected, setSelected] = useState<SeedWithOwner | null>(null);

  const filtered = seeds.filter((s) => {
    const matchesSearch =
      !search ||
      s.name.toLowerCase().includes(search.toLowerCase()) ||
      s.botanical_name?.toLowerCase().includes(search.toLowerCase()) ||
      s.common_name?.toLowerCase().includes(search.toLowerCase()) ||
      s.species?.toLowerCase().includes(search.toLowerCase()) ||
      s.owner_name?.toLowerCase().includes(search.toLowerCase());
    const matchesExchange =
      exchangeFilter === "all" || s.exchange_type === exchangeFilter;
    const matchesAvail =
      availFilter === "all" ||
      (availFilter === "available" && s.is_available) ||
      (availFilter === "unavailable" && !s.is_available);
    return matchesSearch && matchesExchange && matchesAvail;
  });

  function handleToggleAvailable(id: string, available: boolean) {
    setSeeds((prev) =>
      prev.map((s) => (s.id === id ? { ...s, is_available: available } : s))
    );
  }

  return (
    <>
      <div className="space-y-4">
        {/* Filters row */}
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search by name, species, owner..."
              className="pl-8"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <Select
            value={exchangeFilter}
            onValueChange={(v) => setExchangeFilter(v as ExchangeFilter)}
          >
            <SelectTrigger className="w-36">
              <SelectValue placeholder="Exchange type" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Types</SelectItem>
              <SelectItem value="sale">For Sale</SelectItem>
              <SelectItem value="exchange">Exchange</SelectItem>
              <SelectItem value="free">Free</SelectItem>
            </SelectContent>
          </Select>
          <Select
            value={availFilter}
            onValueChange={(v) => setAvailFilter(v as AvailFilter)}
          >
            <SelectTrigger className="w-36">
              <SelectValue placeholder="Availability" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All</SelectItem>
              <SelectItem value="available">Available</SelectItem>
              <SelectItem value="unavailable">Unavailable</SelectItem>
            </SelectContent>
          </Select>
          <div className="text-sm text-muted-foreground flex items-center">
            {filtered.length} of {seeds.length}
          </div>
        </div>

        {/* Table */}
        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Botanical / Species</TableHead>
                <TableHead>Listed By</TableHead>
                <TableHead>Exchange</TableHead>
                <TableHead>Qty</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Listed</TableHead>
                <TableHead className="w-8"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} className="text-center py-16 text-muted-foreground">
                    {seeds.length === 0 ? "No listings yet." : "No listings match the filters."}
                  </TableCell>
                </TableRow>
              ) : (
                filtered.map((seed) => (
                  <TableRow
                    key={seed.id}
                    className="cursor-pointer hover:bg-muted/40"
                    onClick={() => setSelected(seed)}
                  >
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-teal-50 border border-teal-100">
                          <Sprout className="h-3.5 w-3.5 text-teal-700" />
                        </div>
                        <span className="text-sm font-medium">{seed.name}</span>
                      </div>
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      <div>
                        {seed.botanical_name && <p className="italic">{seed.botanical_name}</p>}
                        {seed.species && <p>{seed.species}</p>}
                        {!seed.botanical_name && !seed.species && "—"}
                      </div>
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {seed.owner_name ?? "—"}
                    </TableCell>
                    <TableCell>
                      <ExchangeBadge type={seed.exchange_type} />
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {seed.quantity_available !== null
                        ? `${seed.quantity_available}${seed.uom ? ` ${seed.uom}` : ""}`
                        : "—"}
                    </TableCell>
                    <TableCell>
                      <Badge
                        className={cn(
                          seed.is_available
                            ? "bg-green-50 text-green-700 border-green-200 hover:bg-green-50"
                            : "bg-gray-100 text-gray-500 hover:bg-gray-100"
                        )}
                      >
                        {seed.is_available ? "Available" : "Unavailable"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {formatDistanceToNow(new Date(seed.created_at))}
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

      <SeedDetailSheet
        seed={selected}
        open={!!selected}
        onClose={() => setSelected(null)}
        onToggleAvailable={handleToggleAvailable}
      />
    </>
  );
}
