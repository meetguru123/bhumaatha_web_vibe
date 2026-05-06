"use client";

import { useState } from "react";
import { Event, EventHost, EventCategory } from "@/types/database";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  CalendarDays,
  MapPin,
  Users,
  Search,
  ChevronRight,
  CheckCircle,
  Clock,
  Car,
  Dog,
  Image as ImageIcon,
  ExternalLink,
  Phone,
  Mail,
  Tag,
  UserCircle,
  Ticket,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { toast } from "sonner";
import { formatDistanceToNow } from "@/lib/utils";
import { cn } from "@/lib/utils";

// ── Types ─────────────────────────────────────────────────────────────────────

export interface EventWithMeta extends Event {
  category_name?: string | null;
  host_data?: EventHost | null;
  reservation_count?: number;
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function formatEventDate(start: string, end?: string | null): string {
  const s = new Date(start);
  const opts: Intl.DateTimeFormatOptions = {
    day: "numeric",
    month: "short",
    year: "numeric",
  };
  if (!end) return s.toLocaleDateString("en-IN", opts);
  const e = new Date(end);
  // Same month/year → "3–5 Jun 2025"
  if (
    s.getMonth() === e.getMonth() &&
    s.getFullYear() === e.getFullYear()
  ) {
    return `${s.getDate()}–${e.toLocaleDateString("en-IN", opts)}`;
  }
  return `${s.toLocaleDateString("en-IN", opts)} – ${e.toLocaleDateString("en-IN", opts)}`;
}

// ── Event Detail Sheet ────────────────────────────────────────────────────────

function EventDetailSheet({
  event,
  open,
  onClose,
  onVerifyChange,
}: {
  event: EventWithMeta | null;
  open: boolean;
  onClose: () => void;
  onVerifyChange: (id: string, verified: boolean) => void;
}) {
  const [loading, setLoading] = useState(false);
  const supabase = createClient();

  if (!event) return null;

  const photos = event.photos ?? [];

  async function toggleVerified() {
    if (!event) return;
    setLoading(true);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { error } = await (supabase as any)
      .from("events")
      .update({ is_verified: !event.is_verified })
      .eq("id", event.id);
    setLoading(false);
    if (error) {
      toast.error("Failed to update event.");
      return;
    }
    toast.success(
      !event.is_verified ? `${event.name} verified.` : `${event.name} unverified.`
    );
    onVerifyChange(event.id, !event.is_verified);
    onClose();
  }

  const host = event.host_data;

  return (
    <Sheet open={open} onOpenChange={(o) => !o && onClose()}>
      <SheetContent className="w-full sm:max-w-2xl overflow-y-auto p-0">
        {/* Photos */}
        <div className="h-48 bg-muted flex overflow-x-auto gap-1 shrink-0">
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
                alt={`Event photo ${i + 1}`}
                className="h-full w-auto object-cover shrink-0"
              />
            ))
          )}
        </div>

        <div className="p-6 space-y-5">
          <SheetHeader className="p-0">
            <div className="flex items-start justify-between gap-4">
              <div>
                <SheetTitle className="text-xl">{event.name}</SheetTitle>
                <SheetDescription className="mt-1">
                  Added {formatDistanceToNow(new Date(event.created_at))} ago
                </SheetDescription>
              </div>
              <Badge
                className={cn(
                  "shrink-0",
                  event.is_verified
                    ? "bg-green-50 text-green-700 border-green-200"
                    : "bg-amber-50 text-amber-700 border-amber-200"
                )}
              >
                {event.is_verified ? (
                  <><CheckCircle className="h-3 w-3 mr-1" />Verified</>
                ) : (
                  <><Clock className="h-3 w-3 mr-1" />Unverified</>
                )}
              </Badge>
            </div>
          </SheetHeader>

          {/* Category + date + location */}
          <div className="grid grid-cols-2 gap-4">
            {event.category_name && (
              <div className="space-y-0.5">
                <div className="flex items-center gap-1.5 text-muted-foreground">
                  <Tag className="h-3.5 w-3.5" />
                  <span className="text-xs uppercase tracking-wider font-medium">Category</span>
                </div>
                <p className="text-sm font-medium pl-5">{event.category_name}</p>
              </div>
            )}
            <div className="space-y-0.5">
              <div className="flex items-center gap-1.5 text-muted-foreground">
                <CalendarDays className="h-3.5 w-3.5" />
                <span className="text-xs uppercase tracking-wider font-medium">Date</span>
              </div>
              <p className="text-sm font-medium pl-5">
                {formatEventDate(event.start_date, event.end_date)}
              </p>
            </div>
            {event.address && (
              <div className="space-y-0.5 col-span-2">
                <div className="flex items-center gap-1.5 text-muted-foreground">
                  <MapPin className="h-3.5 w-3.5" />
                  <span className="text-xs uppercase tracking-wider font-medium">Location</span>
                </div>
                <p className="text-sm font-medium pl-5">{event.address}</p>
              </div>
            )}
            {event.capacity && (
              <div className="space-y-0.5">
                <div className="flex items-center gap-1.5 text-muted-foreground">
                  <Users className="h-3.5 w-3.5" />
                  <span className="text-xs uppercase tracking-wider font-medium">Capacity</span>
                </div>
                <p className="text-sm font-medium pl-5">{event.capacity} attendees</p>
              </div>
            )}
            {event.reservation_count !== undefined && (
              <div className="space-y-0.5">
                <div className="flex items-center gap-1.5 text-muted-foreground">
                  <Ticket className="h-3.5 w-3.5" />
                  <span className="text-xs uppercase tracking-wider font-medium">Reservations</span>
                </div>
                <p className="text-sm font-medium pl-5">{event.reservation_count}</p>
              </div>
            )}
          </div>

          {/* Features */}
          <div className="flex flex-wrap gap-2">
            <span
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium",
                event.is_parking
                  ? "bg-blue-50 text-blue-700 border-blue-200"
                  : "bg-muted text-muted-foreground"
              )}
            >
              <Car className="h-3.5 w-3.5" />
              Parking {event.is_parking ? "✓" : "✗"}
            </span>
            <span
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium",
                event.is_pet_friendly
                  ? "bg-amber-50 text-amber-700 border-amber-200"
                  : "bg-muted text-muted-foreground"
              )}
            >
              <Dog className="h-3.5 w-3.5" />
              Pet Friendly {event.is_pet_friendly ? "✓" : "✗"}
            </span>
            {event.lat && event.long && (
              <a
                href={`https://www.google.com/maps?q=${event.lat},${event.long}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-full border px-3 py-1 text-xs font-medium hover:bg-muted transition-colors"
              >
                <MapPin className="h-3.5 w-3.5" />
                View on Map
                <ExternalLink className="h-3 w-3" />
              </a>
            )}
          </div>

          {/* Description */}
          {event.description && (
            <div>
              <p className="text-xs text-muted-foreground uppercase tracking-wider font-semibold mb-1.5">About</p>
              <p className="text-sm text-foreground leading-relaxed">{event.description}</p>
            </div>
          )}

          {/* Host card */}
          {host && (
            <div className="rounded-lg border p-4 space-y-2">
              <p className="text-xs text-muted-foreground uppercase tracking-wider font-semibold">Host</p>
              <div className="flex items-start gap-3">
                {host.photo ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={host.photo}
                    alt={host.host_name}
                    className="h-10 w-10 rounded-full object-cover"
                  />
                ) : (
                  <div className="h-10 w-10 rounded-full bg-muted flex items-center justify-center">
                    <UserCircle className="h-6 w-6 text-muted-foreground" />
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-medium">{host.host_name}</p>
                    {host.is_verified && (
                      <CheckCircle className="h-3.5 w-3.5 text-green-600 shrink-0" />
                    )}
                  </div>
                  {host.bio && (
                    <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2">{host.bio}</p>
                  )}
                  <div className="flex gap-3 mt-1.5 text-xs text-muted-foreground">
                    {host.phone && (
                      <span className="flex items-center gap-1">
                        <Phone className="h-3 w-3" />{host.phone}
                      </span>
                    )}
                    {host.email && (
                      <span className="flex items-center gap-1">
                        <Mail className="h-3 w-3" />{host.email}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Verify action */}
          <div className="pt-2">
            <Button
              className={cn(
                "w-full",
                event.is_verified
                  ? "border border-amber-200 text-amber-700 bg-amber-50 hover:bg-amber-100"
                  : "bg-green-600 hover:bg-green-700 text-white"
              )}
              onClick={toggleVerified}
              disabled={loading}
            >
              {event.is_verified ? (
                <><Clock className="mr-2 h-4 w-4" />Mark as Unverified</>
              ) : (
                <><CheckCircle className="mr-2 h-4 w-4" />Verify Event</>
              )}
            </Button>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}

// ── Main Table ────────────────────────────────────────────────────────────────

type VerifyFilter = "all" | "verified" | "unverified";

interface EventsTableProps {
  initialData: EventWithMeta[];
}

export function EventsTable({ initialData }: EventsTableProps) {
  const [events, setEvents] = useState<EventWithMeta[]>(initialData);
  const [search, setSearch] = useState("");
  const [verifyFilter, setVerifyFilter] = useState<VerifyFilter>("all");
  const [selected, setSelected] = useState<EventWithMeta | null>(null);

  const filtered = events.filter((e) => {
    const matchesSearch =
      !search ||
      e.name.toLowerCase().includes(search.toLowerCase()) ||
      e.address?.toLowerCase().includes(search.toLowerCase()) ||
      e.category_name?.toLowerCase().includes(search.toLowerCase()) ||
      e.host_name?.toLowerCase().includes(search.toLowerCase());
    const matchesVerify =
      verifyFilter === "all" ||
      (verifyFilter === "verified" && e.is_verified) ||
      (verifyFilter === "unverified" && !e.is_verified);
    return matchesSearch && matchesVerify;
  });

  const counts = {
    all: events.length,
    verified: events.filter((e) => e.is_verified).length,
    unverified: events.filter((e) => !e.is_verified).length,
  };

  function handleVerifyChange(id: string, verified: boolean) {
    setEvents((prev) =>
      prev.map((e) => (e.id === id ? { ...e, is_verified: verified } : e))
    );
  }

  return (
    <>
      <div className="space-y-4">
        {/* Tabs */}
        <div className="flex flex-wrap gap-2">
          {(["all", "verified", "unverified"] as const).map((f) => (
            <button
              key={f}
              onClick={() => setVerifyFilter(f)}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors",
                verifyFilter === f
                  ? f === "all"
                    ? "bg-foreground text-background border-foreground"
                    : f === "verified"
                    ? "bg-green-600 text-white border-green-600"
                    : "bg-amber-600 text-white border-amber-600"
                  : "hover:bg-muted"
              )}
            >
              <span className="capitalize">{f}</span>
              <span className={cn("rounded-full px-1.5 py-0.5 text-xs", verifyFilter === f ? "bg-white/20" : "bg-muted")}>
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
              placeholder="Search by name, category, host..."
              className="pl-8"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div className="text-sm text-muted-foreground">{filtered.length} of {events.length} events</div>
        </div>

        {/* Table */}
        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Event</TableHead>
                <TableHead>Host</TableHead>
                <TableHead>Category</TableHead>
                <TableHead>Date</TableHead>
                <TableHead>Reservations</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="w-8"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-16 text-muted-foreground">
                    {events.length === 0 ? "No events created yet." : "No events match the current filters."}
                  </TableCell>
                </TableRow>
              ) : (
                filtered.map((event) => (
                  <TableRow
                    key={event.id}
                    className="cursor-pointer hover:bg-muted/40"
                    onClick={() => setSelected(event)}
                  >
                    <TableCell>
                      <div className="flex items-start gap-2.5">
                        <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-purple-50 border border-purple-100">
                          <CalendarDays className="h-4 w-4 text-purple-700" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-medium truncate max-w-[200px]">{event.name}</p>
                          {event.address && (
                            <p className="text-xs text-muted-foreground truncate max-w-[200px]">
                              <MapPin className="inline h-3 w-3 mr-0.5" />{event.address}
                            </p>
                          )}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {event.host_name ?? event.host_data?.host_name ?? "—"}
                    </TableCell>
                    <TableCell>
                      {event.category_name ? (
                        <Badge variant="outline" className="text-xs">{event.category_name}</Badge>
                      ) : <span className="text-xs text-muted-foreground">—</span>}
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground whitespace-nowrap">
                      {formatEventDate(event.start_date, event.end_date)}
                    </TableCell>
                    <TableCell className="text-sm">
                      {event.reservation_count ?? 0}
                    </TableCell>
                    <TableCell>
                      <span className={cn(
                        "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium",
                        event.is_verified
                          ? "bg-green-50 text-green-700 border-green-200"
                          : "bg-amber-50 text-amber-700 border-amber-200"
                      )}>
                        {event.is_verified
                          ? <><CheckCircle className="h-3 w-3" />Verified</>
                          : <><Clock className="h-3 w-3" />Unverified</>
                        }
                      </span>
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

      <EventDetailSheet
        event={selected}
        open={!!selected}
        onClose={() => setSelected(null)}
        onVerifyChange={handleVerifyChange}
      />
    </>
  );
}
