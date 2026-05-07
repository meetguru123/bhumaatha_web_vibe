"use client";

import { useState } from "react";
import { EventHost, EventCategory, EventWithMeta } from "@/types/database";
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
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
  ToggleLeft,
  ToggleRight,
  Trash2,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { toast } from "sonner";
import { formatDistanceToNow } from "@/lib/utils";
import { cn } from "@/lib/utils";
import { EditEventDialog } from "@/components/admin/edit-event-dialog";
import { VolunteersOnRecord } from "@/components/admin/volunteers-on-record";

// re-export so existing imports keep working
export type { EventWithMeta };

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
  if (
    s.getMonth() === e.getMonth() &&
    s.getFullYear() === e.getFullYear()
  ) {
    return `${s.getDate()}–${e.toLocaleDateString("en-IN", opts)}`;
  }
  return `${s.toLocaleDateString("en-IN", opts)} – ${e.toLocaleDateString("en-IN", opts)}`;
}

function ActiveBadge({ active }: { active: boolean }) {
  return (
    <span className={cn(
      "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium",
      active
        ? "bg-emerald-50 text-emerald-700 border-emerald-200"
        : "bg-slate-50 text-slate-500 border-slate-200"
    )}>
      {active ? <ToggleRight className="h-3 w-3" /> : <ToggleLeft className="h-3 w-3" />}
      {active ? "Active" : "Inactive"}
    </span>
  );
}

// ── Event Detail Sheet ────────────────────────────────────────────────────────

function EventDetailSheet({
  event,
  categories,
  hosts,
  open,
  onClose,
  onVerifyChange,
  onActiveChange,
  onEdit,
  onDelete,
}: {
  event: EventWithMeta | null;
  categories: EventCategory[];
  hosts: EventHost[];
  open: boolean;
  onClose: () => void;
  onVerifyChange: (id: string, verified: boolean) => void;
  onActiveChange: (id: string, active: boolean) => void;
  onEdit: (updated: EventWithMeta) => void;
  onDelete: (id: string) => void;
}) {
  const [loading, setLoading] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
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
    if (error) { toast.error("Failed to update event."); return; }
    toast.success(!event.is_verified ? `${event.name} verified.` : `${event.name} unverified.`);
    onVerifyChange(event.id, !event.is_verified);
  }

  async function toggleActive() {
    if (!event) return;
    const next = !event.is_active;
    setLoading(true);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { error } = await (supabase as any)
      .from("events")
      .update({ is_active: next })
      .eq("id", event.id);
    setLoading(false);
    if (error) { toast.error("Failed to update event. Ensure migration 006 has been applied."); return; }
    toast.success(`${event.name} ${next ? "activated" : "deactivated"}.`);
    onActiveChange(event.id, next);
  }

  async function handleDelete() {
    if (!event) return;
    setLoading(true);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { error } = await (supabase as any)
      .from("events")
      .delete()
      .eq("id", event.id);
    setLoading(false);
    if (error) { toast.error("Failed to delete event: " + error.message); return; }
    toast.success(`${event.name} deleted.`);
    setDeleteDialogOpen(false);
    onDelete(event.id);
    onClose();
  }

  const host = event.host_data;

  return (
    <>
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
                <div className="flex items-center gap-2 shrink-0 flex-wrap justify-end">
                  <Badge
                    className={cn(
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
                  <ActiveBadge active={!!event.is_active} />
                  <EditEventDialog
                    event={event}
                    categories={categories}
                    hosts={hosts}
                    onSaved={(updated) => { onEdit(updated); onClose(); }}
                  />
                </div>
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
              <span className={cn(
                "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium",
                event.is_parking ? "bg-blue-50 text-blue-700 border-blue-200" : "bg-muted text-muted-foreground"
              )}>
                <Car className="h-3.5 w-3.5" />Parking {event.is_parking ? "✓" : "✗"}
              </span>
              <span className={cn(
                "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium",
                event.is_pet_friendly ? "bg-amber-50 text-amber-700 border-amber-200" : "bg-muted text-muted-foreground"
              )}>
                <Dog className="h-3.5 w-3.5" />Pet Friendly {event.is_pet_friendly ? "✓" : "✗"}
              </span>
              {event.lat && event.long && (
                <a
                  href={`https://www.google.com/maps?q=${event.lat},${event.long}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded-full border px-3 py-1 text-xs font-medium hover:bg-muted transition-colors"
                >
                  <MapPin className="h-3.5 w-3.5" />View on Map<ExternalLink className="h-3 w-3" />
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
                    <img src={host.photo} alt={host.host_name} className="h-10 w-10 rounded-full object-cover" />
                  ) : (
                    <div className="h-10 w-10 rounded-full bg-muted flex items-center justify-center">
                      <UserCircle className="h-6 w-6 text-muted-foreground" />
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-medium">{host.host_name}</p>
                      {host.is_verified && <CheckCircle className="h-3.5 w-3.5 text-green-600 shrink-0" />}
                    </div>
                    {host.bio && <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2">{host.bio}</p>}
                    <div className="flex gap-3 mt-1.5 text-xs text-muted-foreground">
                      {host.phone && <span className="flex items-center gap-1"><Phone className="h-3 w-3" />{host.phone}</span>}
                      {host.email && <span className="flex items-center gap-1"><Mail className="h-3 w-3" />{host.email}</span>}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Volunteers */}
            <VolunteersOnRecord eventId={event.id} />

            {/* Action buttons */}
            <div className="space-y-2 pt-1">
              {/* Verify / Unverify */}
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
                {event.is_verified
                  ? <><Clock className="mr-2 h-4 w-4" />Mark as Unverified</>
                  : <><CheckCircle className="mr-2 h-4 w-4" />Verify Event</>
                }
              </Button>

              {/* Activate / Deactivate */}
              <Button
                variant="outline"
                className={cn(
                  "w-full",
                  event.is_active
                    ? "border-slate-200 text-slate-600 hover:bg-slate-50"
                    : "border-emerald-200 text-emerald-700 hover:bg-emerald-50"
                )}
                onClick={toggleActive}
                disabled={loading}
              >
                {event.is_active
                  ? <><ToggleLeft className="mr-2 h-4 w-4" />Deactivate Event</>
                  : <><ToggleRight className="mr-2 h-4 w-4" />Activate Event</>
                }
              </Button>

              {/* Delete */}
              <Button
                variant="outline"
                className="w-full border-red-200 text-red-600 hover:bg-red-50"
                onClick={() => setDeleteDialogOpen(true)}
                disabled={loading}
              >
                <Trash2 className="mr-2 h-4 w-4" />Delete Event
              </Button>
            </div>
          </div>
        </SheetContent>
      </Sheet>

      {/* Delete confirmation */}
      <Dialog open={deleteDialogOpen} onOpenChange={(o) => { if (!o) setDeleteDialogOpen(false); }}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Delete Event</DialogTitle>
            <DialogDescription>
              This will permanently delete <strong>{event.name}</strong> and all its reservations. This cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteDialogOpen(false)}>Cancel</Button>
            <Button
              className="bg-red-600 hover:bg-red-700 text-white"
              onClick={handleDelete}
              disabled={loading}
            >
              <Trash2 className="mr-2 h-4 w-4" />
              {loading ? "Deleting..." : "Delete Event"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

// ── Main Table ────────────────────────────────────────────────────────────────

type VerifyFilter = "all" | "verified" | "unverified";
type ActiveFilter = "all" | "active" | "inactive";

interface EventsTableProps {
  initialData: EventWithMeta[];
  categories: EventCategory[];
  hosts: EventHost[];
}

export function EventsTable({ initialData, categories, hosts }: EventsTableProps) {
  const [events, setEvents]             = useState<EventWithMeta[]>(initialData);
  const [search, setSearch]             = useState("");
  const [verifyFilter, setVerifyFilter] = useState<VerifyFilter>("all");
  const [activeFilter, setActiveFilter] = useState<ActiveFilter>("all");
  const [selected, setSelected]         = useState<EventWithMeta | null>(null);

  const filtered = events.filter((e) => {
    const matchesSearch =
      !search ||
      e.name.toLowerCase().includes(search.toLowerCase()) ||
      e.address?.toLowerCase().includes(search.toLowerCase()) ||
      e.category_name?.toLowerCase().includes(search.toLowerCase()) ||
      e.host_name?.toLowerCase().includes(search.toLowerCase());
    const matchesVerify =
      verifyFilter === "all" ||
      (verifyFilter === "verified"   &&  e.is_verified) ||
      (verifyFilter === "unverified" && !e.is_verified);
    const matchesActive =
      activeFilter === "all" ||
      (activeFilter === "active"   &&  e.is_active) ||
      (activeFilter === "inactive" && !e.is_active);
    return matchesSearch && matchesVerify && matchesActive;
  });

  const counts = {
    all:        events.length,
    verified:   events.filter((e) => e.is_verified).length,
    unverified: events.filter((e) => !e.is_verified).length,
  };

  const activeCounts = {
    all:      events.length,
    active:   events.filter((e) => e.is_active).length,
    inactive: events.filter((e) => !e.is_active).length,
  };

  function handleVerifyChange(id: string, verified: boolean) {
    setEvents((prev) => prev.map((e) => (e.id === id ? { ...e, is_verified: verified } : e)));
    setSelected((prev) => (prev?.id === id ? { ...prev, is_verified: verified } : prev));
  }

  function handleActiveChange(id: string, active: boolean) {
    setEvents((prev) => prev.map((e) => (e.id === id ? { ...e, is_active: active } : e)));
    setSelected((prev) => (prev?.id === id ? { ...prev, is_active: active } : prev));
  }

  function handleEdit(updated: EventWithMeta) {
    setEvents((prev) => prev.map((e) => (e.id === updated.id ? updated : e)));
  }

  function handleDelete(id: string) {
    setEvents((prev) => prev.filter((e) => e.id !== id));
    setSelected(null);
  }

  return (
    <>
      <div className="space-y-4">
        {/* Verified tabs */}
        <div className="flex flex-wrap gap-2">
          {(["all", "verified", "unverified"] as const).map((f) => (
            <button
              key={f}
              onClick={() => setVerifyFilter(f)}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors",
                verifyFilter === f
                  ? f === "all" ? "bg-foreground text-background border-foreground"
                    : f === "verified" ? "bg-green-600 text-white border-green-600"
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

          <div className="w-px bg-border mx-1 self-stretch" />

          {/* Active tabs */}
          {(["all", "active", "inactive"] as const).map((a) => (
            <button
              key={a}
              onClick={() => setActiveFilter(a)}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors",
                activeFilter === a
                  ? a === "all" ? "bg-foreground text-background border-foreground"
                    : a === "active" ? "bg-emerald-600 text-white border-emerald-600"
                    : "bg-slate-500 text-white border-slate-500"
                  : "hover:bg-muted"
              )}
            >
              <span className="capitalize">{a}</span>
              <span className={cn("rounded-full px-1.5 py-0.5 text-xs", activeFilter === a ? "bg-white/20" : "bg-muted")}>
                {activeCounts[a]}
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
                <TableHead>Verified</TableHead>
                <TableHead>Active</TableHead>
                <TableHead className="w-8"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} className="text-center py-16 text-muted-foreground">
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
                        <div className={cn(
                          "mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-md border",
                          event.is_active !== false ? "bg-purple-50 border-purple-100" : "bg-muted border-border opacity-60"
                        )}>
                          <CalendarDays className={cn("h-4 w-4", event.is_active !== false ? "text-purple-700" : "text-muted-foreground")} />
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
                    <TableCell className="text-sm">{event.reservation_count ?? 0}</TableCell>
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
                      <ActiveBadge active={event.is_active !== false} />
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
        categories={categories}
        hosts={hosts}
        open={!!selected}
        onClose={() => setSelected(null)}
        onVerifyChange={handleVerifyChange}
        onActiveChange={handleActiveChange}
        onEdit={handleEdit}
        onDelete={handleDelete}
      />
    </>
  );
}
