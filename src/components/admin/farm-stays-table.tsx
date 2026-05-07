"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { FarmStay, Booking, BookingStatus, StayRoomType } from "@/types/database";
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
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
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
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import {
  Search,
  ChevronRight,
  BedDouble,
  Users,
  IndianRupee,
  CalendarDays,
  Image as ImageIcon,
  MapPin,
  CheckCircle,
  Clock,
  XCircle,
  AlertCircle,
  Tractor,
  Pencil,
  Trash2,
  PowerOff,
  Power,
  CheckCheck,
} from "lucide-react";
import { formatDistanceToNow } from "@/lib/utils";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { EditFarmStayDialog } from "./edit-farm-stay-dialog";
import { CreateRoomTypeDialog, EditRoomTypeDialog } from "./room-type-dialogs";
import { AvailabilityCalendar } from "./availability-calendar";
import { CreateBookingDialog, UserOption } from "./create-booking-dialog";
import type { FarmOption } from "./create-farm-stay-dialog";

// ── Extended types ─────────────────────────────────────────────────────────────

export interface FarmStayWithMeta extends FarmStay {
  farm_name?: string | null;
  booking_count?: number;
  active_bookings?: number;
}

export interface BookingWithGuest extends Booking {
  guest_name?: string | null;
  stay_name?: string | null;
}

// ── Helpers ───────────────────────────────────────────────────────────────────

const bookingStatusConfig: Record<
  BookingStatus,
  { label: string; icon: React.ElementType; className: string }
> = {
  pending: { label: "Pending", icon: Clock, className: "bg-amber-50 text-amber-700 border-amber-200" },
  confirmed: { label: "Confirmed", icon: CheckCircle, className: "bg-green-50 text-green-700 border-green-200" },
  cancelled: { label: "Cancelled", icon: XCircle, className: "bg-red-50 text-red-700 border-red-200" },
  completed: { label: "Completed", icon: AlertCircle, className: "bg-blue-50 text-blue-700 border-blue-200" },
};

function BookingStatusBadge({ status }: { status: BookingStatus }) {
  const cfg = bookingStatusConfig[status];
  const Icon = cfg.icon;
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium", cfg.className)}>
      <Icon className="h-3 w-3" />
      {cfg.label}
    </span>
  );
}

// ── Cancel Booking Dialog ─────────────────────────────────────────────────────

function CancelBookingDialog({
  booking,
  open,
  onClose,
  onCancelled,
}: {
  booking: BookingWithGuest | null;
  open: boolean;
  onClose: () => void;
  onCancelled: (id: string) => void;
}) {
  const [reason, setReason] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleCancel() {
    if (!booking) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/bookings/${booking.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "cancelled", cancellation_reason: reason.trim() || null }),
      });
      const json = await res.json();
      if (!res.ok) { toast.error(json.error ?? "Failed to cancel."); return; }
      toast.success("Booking cancelled.");
      onCancelled(booking.id);
      onClose();
    } finally {
      setLoading(false);
      setReason("");
    }
  }

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) { setReason(""); onClose(); } }}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>Cancel Booking</DialogTitle>
          <DialogDescription>
            Cancel the booking for{" "}
            <span className="font-medium">{booking?.guest_name ?? "Guest"}</span>{" "}
            at <span className="font-medium">{booking?.stay_name ?? "this stay"}</span>?
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-1.5 py-2">
          <Label htmlFor="cancel-reason">Reason (optional)</Label>
          <Textarea
            id="cancel-reason"
            placeholder="Reason for cancellation…"
            rows={3}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            disabled={loading}
          />
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => { setReason(""); onClose(); }} disabled={loading}>
            Keep Booking
          </Button>
          <Button variant="destructive" onClick={handleCancel} disabled={loading}>
            {loading ? "Cancelling…" : "Cancel Booking"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ── Booking Actions ────────────────────────────────────────────────────────────

function BookingActions({
  booking,
  onStatusChange,
}: {
  booking: BookingWithGuest;
  onStatusChange: (id: string, status: BookingStatus) => void;
}) {
  const [loading, setLoading] = useState<BookingStatus | null>(null);
  const [cancelOpen, setCancelOpen] = useState(false);

  async function updateStatus(status: BookingStatus) {
    setLoading(status);
    try {
      const res = await fetch(`/api/admin/bookings/${booking.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      const json = await res.json();
      if (!res.ok) { toast.error(json.error ?? "Failed to update booking."); return; }
      toast.success(`Booking ${status}.`);
      onStatusChange(booking.id, status);
    } finally {
      setLoading(null);
    }
  }

  if (booking.status === "cancelled" || booking.status === "completed") return null;

  return (
    <div className="flex gap-1.5 flex-wrap">
      {booking.status === "pending" && (
        <Button
          size="sm"
          variant="outline"
          className="h-7 text-xs px-2 text-green-700 border-green-200 hover:bg-green-50"
          disabled={!!loading}
          onClick={() => updateStatus("confirmed")}
        >
          <CheckCircle className="h-3 w-3 mr-1" />
          {loading === "confirmed" ? "…" : "Confirm"}
        </Button>
      )}
      {booking.status === "confirmed" && (
        <Button
          size="sm"
          variant="outline"
          className="h-7 text-xs px-2 text-blue-700 border-blue-200 hover:bg-blue-50"
          disabled={!!loading}
          onClick={() => updateStatus("completed")}
        >
          <CheckCheck className="h-3 w-3 mr-1" />
          {loading === "completed" ? "…" : "Complete"}
        </Button>
      )}
      <Button
        size="sm"
        variant="outline"
        className="h-7 text-xs px-2 text-red-700 border-red-200 hover:bg-red-50"
        disabled={!!loading}
        onClick={() => setCancelOpen(true)}
      >
        <XCircle className="h-3 w-3 mr-1" />
        Cancel
      </Button>
      <CancelBookingDialog
        booking={booking}
        open={cancelOpen}
        onClose={() => setCancelOpen(false)}
        onCancelled={(id) => onStatusChange(id, "cancelled")}
      />
    </div>
  );
}

// ── Room Types Tab (inside Stay Detail) ───────────────────────────────────────

function RoomTypesTab({
  stayId,
  roomTypes: initial,
  bookings,
}: {
  stayId: string;
  roomTypes: StayRoomType[];
  bookings: BookingWithGuest[];
}) {
  const [roomTypes, setRoomTypes] = useState(initial);
  const [editTarget, setEditTarget] = useState<StayRoomType | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<StayRoomType | null>(null);
  const [deleting, setDeleting] = useState(false);

  function handleCreated(rt: StayRoomType) {
    setRoomTypes((prev) => [...prev, rt]);
  }

  function handleSaved(updated: StayRoomType) {
    setRoomTypes((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
  }

  async function handleDelete(rt: StayRoomType) {
    setDeleting(true);
    try {
      const res = await fetch(`/api/admin/room-types/${rt.id}`, { method: "DELETE" });
      const json = await res.json();
      if (!res.ok) { toast.error(json.error ?? "Failed to delete."); return; }
      toast.success("Room type deleted.");
      setRoomTypes((prev) => prev.filter((r) => r.id !== rt.id));
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  }

  const bookingCountByRoom: Record<string, number> = {};
  for (const b of bookings) {
    if (b.room_type_id) {
      bookingCountByRoom[b.room_type_id] = (bookingCountByRoom[b.room_type_id] ?? 0) + 1;
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          {roomTypes.length === 0
            ? "No accommodation types added yet."
            : `${roomTypes.length} type${roomTypes.length !== 1 ? "s" : ""}`}
        </p>
        <CreateRoomTypeDialog stayId={stayId} onCreated={handleCreated} />
      </div>

      {roomTypes.length > 0 && (
        <div className="space-y-2">
          {roomTypes.map((rt) => (
            <div
              key={rt.id}
              className="flex items-start justify-between gap-3 rounded-lg border p-3"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <p className="text-sm font-medium">{rt.name}</p>
                  {bookingCountByRoom[rt.id] > 0 && (
                    <Badge className="text-xs bg-indigo-50 text-indigo-700 border-indigo-200 hover:bg-indigo-50">
                      {bookingCountByRoom[rt.id]} booking{bookingCountByRoom[rt.id] !== 1 ? "s" : ""}
                    </Badge>
                  )}
                </div>
                {rt.description && (
                  <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2">{rt.description}</p>
                )}
                <div className="flex items-center gap-3 mt-1.5">
                  <span className="flex items-center gap-1 text-xs text-muted-foreground">
                    <Users className="h-3 w-3" />
                    {rt.capacity} guests
                  </span>
                  <span className="flex items-center gap-0.5 text-xs font-semibold text-indigo-700">
                    <IndianRupee className="h-3 w-3" />
                    {rt.price_per_night.toLocaleString("en-IN")}/night
                  </span>
                </div>
              </div>
              <div className="flex gap-1.5 shrink-0">
                <Button size="sm" variant="outline" className="h-7 px-2" onClick={() => setEditTarget(rt)}>
                  <Pencil className="h-3 w-3" />
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  className="h-7 px-2 text-destructive hover:text-destructive"
                  onClick={() => setDeleteTarget(rt)}
                >
                  <Trash2 className="h-3 w-3" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      {editTarget && (
        <EditRoomTypeDialog
          roomType={editTarget}
          open={!!editTarget}
          onClose={() => setEditTarget(null)}
          onSaved={handleSaved}
        />
      )}

      {/* Delete confirm dialog */}
      <Dialog open={!!deleteTarget} onOpenChange={(o) => { if (!o) setDeleteTarget(null); }}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Delete Room Type?</DialogTitle>
            <DialogDescription>
              Delete <span className="font-medium">{deleteTarget?.name}</span>? Room types with active bookings cannot be deleted.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteTarget(null)} disabled={deleting}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={() => deleteTarget && handleDelete(deleteTarget)}
              disabled={deleting}
            >
              {deleting ? "Deleting…" : "Delete"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

// ── Bookings Tab (inside Stay Detail) ────────────────────────────────────────

function StayBookingsTab({
  stay,
  bookings: initialBookings,
  users,
  roomTypes,
  onBookingCreated,
}: {
  stay: FarmStayWithMeta;
  bookings: BookingWithGuest[];
  users: UserOption[];
  roomTypes: StayRoomType[];
  onBookingCreated: (b: Booking) => void;
}) {
  const [bookings, setBookings] = useState(initialBookings);

  function handleStatusChange(id: string, status: BookingStatus) {
    setBookings((prev) => prev.map((b) => (b.id === id ? { ...b, status } : b)));
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">{bookings.length} booking{bookings.length !== 1 ? "s" : ""}</p>
        <CreateBookingDialog
          stayId={stay.id}
          stayName={stay.name}
          roomTypes={roomTypes}
          users={users}
          onCreated={(b) => {
            const enriched: BookingWithGuest = {
              ...b,
              stay_name: stay.name,
              guest_name: users.find((u) => u.id === b.guest_id)?.display ?? null,
            };
            setBookings((prev) => [enriched, ...prev]);
            onBookingCreated(b);
          }}
        />
      </div>

      {bookings.length === 0 ? (
        <p className="text-sm text-muted-foreground text-center py-8">No bookings yet.</p>
      ) : (
        <div className="space-y-2">
          {bookings.map((b) => (
            <div key={b.id} className="rounded-lg border p-3 space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-sm font-medium">{b.guest_name ?? "Guest"}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {new Date(b.check_in).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                    {" → "}
                    {new Date(b.check_out).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                    {" · "}
                    {b.guests_count} guest{b.guests_count !== 1 ? "s" : ""}
                    {b.room_type_id && (
                      <> · {roomTypes.find((r) => r.id === b.room_type_id)?.name ?? "Room"}</>
                    )}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-sm font-semibold">
                    ₹{b.total_price.toLocaleString("en-IN")}
                  </span>
                  <BookingStatusBadge status={b.status} />
                </div>
              </div>
              {b.notes && (
                <p className="text-xs text-muted-foreground italic">{b.notes}</p>
              )}
              <BookingActions booking={b} onStatusChange={handleStatusChange} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ── Stay Detail Sheet ─────────────────────────────────────────────────────────

function StayDetailSheet({
  stay,
  farms,
  roomTypes,
  bookings,
  users,
  open,
  onClose,
  onUpdated,
  onDeleted,
  onBookingCreated,
}: {
  stay: FarmStayWithMeta | null;
  farms: FarmOption[];
  roomTypes: StayRoomType[];
  bookings: BookingWithGuest[];
  users: UserOption[];
  open: boolean;
  onClose: () => void;
  onUpdated: (updated: FarmStay) => void;
  onDeleted: (id: string) => void;
  onBookingCreated: (b: Booking) => void;
}) {
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [toggling, setToggling] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const router = useRouter();

  if (!stay) return null;

  const stayBookings = bookings.filter((b) => b.stay_id === stay.id);
  const totalRevenue = stayBookings
    .filter((b) => b.status === "confirmed" || b.status === "completed")
    .reduce((sum, b) => sum + b.total_price, 0);
  const photos = stay.photos ?? [];

  async function handleToggleActive() {
    setToggling(true);
    try {
      const res = await fetch(`/api/admin/farm-stays/${stay!.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ is_active: !stay!.is_active }),
      });
      const json = await res.json();
      if (!res.ok) { toast.error(json.error ?? "Failed to update."); return; }
      toast.success(stay!.is_active ? "Stay deactivated." : "Stay activated.");
      onUpdated(json as FarmStay);
      router.refresh();
    } finally {
      setToggling(false);
    }
  }

  async function handleDelete() {
    setDeleting(true);
    try {
      const res = await fetch(`/api/admin/farm-stays/${stay!.id}`, { method: "DELETE" });
      const json = await res.json();
      if (!res.ok) { toast.error(json.error ?? "Failed to delete."); return; }
      toast.success("Farm stay deleted.");
      onDeleted(stay!.id);
      onClose();
      router.refresh();
    } finally {
      setDeleting(false);
      setDeleteOpen(false);
    }
  }

  return (
    <>
      <Sheet open={open} onOpenChange={(o) => !o && onClose()}>
        <SheetContent className="w-full sm:max-w-2xl overflow-y-auto p-0 flex flex-col">
          {/* Photos strip */}
          <div className="h-40 bg-muted flex overflow-x-auto gap-1 shrink-0">
            {photos.length === 0 ? (
              <div className="flex-1 flex items-center justify-center text-muted-foreground gap-2">
                <ImageIcon className="h-8 w-8" />
                <span className="text-sm">No photos uploaded</span>
              </div>
            ) : (
              photos.map((url, i) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img key={i} src={url} alt="" className="h-full w-auto object-cover shrink-0" />
              ))
            )}
          </div>

          <div className="p-5 flex-1 overflow-y-auto">
            {/* Header */}
            <SheetHeader className="p-0 mb-4">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <SheetTitle className="text-lg">{stay.name}</SheetTitle>
                  {stay.farm_name && (
                    <p className="text-sm text-muted-foreground mt-0.5 flex items-center gap-1">
                      <Tractor className="h-3.5 w-3.5" />
                      {stay.farm_name}
                    </p>
                  )}
                  <SheetDescription className="mt-1">
                    Listed {formatDistanceToNow(new Date(stay.created_at))} ago
                  </SheetDescription>
                </div>
                <Badge
                  className={cn(
                    stay.is_active
                      ? "bg-green-50 text-green-700 border-green-200"
                      : "bg-gray-100 text-gray-500 border-gray-200"
                  )}
                >
                  {stay.is_active ? "Active" : "Inactive"}
                </Badge>
              </div>
            </SheetHeader>

            {/* Tabbed content */}
            <Tabs defaultValue="overview">
              <TabsList className="w-full mb-4">
                <TabsTrigger value="overview" className="flex-1 text-xs">Overview</TabsTrigger>
                <TabsTrigger value="room-types" className="flex-1 text-xs">
                  Room Types ({roomTypes.length})
                </TabsTrigger>
                <TabsTrigger value="availability" className="flex-1 text-xs">Availability</TabsTrigger>
                <TabsTrigger value="bookings" className="flex-1 text-xs">
                  Bookings ({stayBookings.length})
                </TabsTrigger>
              </TabsList>

              {/* ─ Overview ─ */}
              <TabsContent value="overview" className="space-y-4 mt-0">
                {/* Actions */}
                <div className="flex flex-wrap gap-2">
                  <Button size="sm" variant="outline" onClick={() => setEditOpen(true)}>
                    <Pencil className="h-3.5 w-3.5 mr-1" />
                    Edit
                  </Button>
                  <Button size="sm" variant="outline" onClick={handleToggleActive} disabled={toggling}>
                    {stay.is_active
                      ? <><PowerOff className="h-3.5 w-3.5 mr-1" />Deactivate</>
                      : <><Power className="h-3.5 w-3.5 mr-1" />Activate</>}
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    className="text-destructive hover:text-destructive"
                    onClick={() => setDeleteOpen(true)}
                  >
                    <Trash2 className="h-3.5 w-3.5 mr-1" />
                    Delete
                  </Button>
                </div>

                {/* Stats */}
                <div className="grid grid-cols-3 gap-3">
                  <div className="rounded-lg border p-3 text-center">
                    <p className="text-xl font-bold">{stay.max_guests}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">Max Guests</p>
                  </div>
                  <div className="rounded-lg border p-3 text-center">
                    <p className="text-xl font-bold">{stayBookings.length}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">Bookings</p>
                  </div>
                  <div className="rounded-lg border p-3 text-center">
                    <p className="text-xl font-bold">₹{(totalRevenue / 1000).toFixed(0)}k</p>
                    <p className="text-xs text-muted-foreground mt-0.5">Revenue</p>
                  </div>
                </div>

                {stay.description && (
                  <div>
                    <p className="text-xs text-muted-foreground uppercase tracking-wider font-semibold mb-1.5">About</p>
                    <p className="text-sm leading-relaxed">{stay.description}</p>
                  </div>
                )}

                {stay.lat && stay.long && (
                  <a
                    href={`https://www.google.com/maps?q=${stay.lat},${stay.long}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium hover:bg-muted transition-colors"
                  >
                    <MapPin className="h-3.5 w-3.5" />
                    View on Google Maps
                  </a>
                )}
              </TabsContent>

              {/* ─ Room Types ─ */}
              <TabsContent value="room-types" className="mt-0">
                <RoomTypesTab stayId={stay.id} roomTypes={roomTypes} bookings={stayBookings} />
              </TabsContent>

              {/* ─ Availability ─ */}
              <TabsContent value="availability" className="mt-0">
                <AvailabilityCalendar stayId={stay.id} roomTypes={roomTypes} />
              </TabsContent>

              {/* ─ Bookings ─ */}
              <TabsContent value="bookings" className="mt-0">
                <StayBookingsTab
                  stay={stay}
                  bookings={stayBookings}
                  users={users}
                  roomTypes={roomTypes}
                  onBookingCreated={onBookingCreated}
                />
              </TabsContent>
            </Tabs>
          </div>
        </SheetContent>
      </Sheet>

      <EditFarmStayDialog
        stay={stay}
        farms={farms}
        open={editOpen}
        onClose={() => setEditOpen(false)}
        onSaved={(u) => { onUpdated(u); setEditOpen(false); }}
      />

      <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Delete Farm Stay?</DialogTitle>
            <DialogDescription>
              Permanently delete <span className="font-medium">{stay.name}</span>?
              Stays with active bookings cannot be deleted.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteOpen(false)} disabled={deleting}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleDelete} disabled={deleting}>
              {deleting ? "Deleting…" : "Delete"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

// ── Stays Tab (main table) ────────────────────────────────────────────────────

function StaysTab({
  stays: initialStays,
  farms,
  roomTypesByStay,
  bookings,
  users,
}: {
  stays: FarmStayWithMeta[];
  farms: FarmOption[];
  roomTypesByStay: Record<string, StayRoomType[]>;
  bookings: BookingWithGuest[];
  users: UserOption[];
}) {
  const [stays, setStays] = useState(initialStays);
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<FarmStayWithMeta | null>(null);
  const [allBookings, setAllBookings] = useState(bookings);

  const selectedRoomTypes = selected ? (roomTypesByStay[selected.id] ?? []) : [];
  const filtered = stays.filter(
    (s) =>
      !search ||
      s.name.toLowerCase().includes(search.toLowerCase()) ||
      s.farm_name?.toLowerCase().includes(search.toLowerCase())
  );

  function handleUpdated(updated: FarmStay) {
    setStays((prev) => prev.map((s) => (s.id === updated.id ? { ...s, ...updated } : s)));
    setSelected((sel) => (sel?.id === updated.id ? { ...sel, ...updated } : sel));
  }

  function handleDeleted(id: string) {
    setStays((prev) => prev.filter((s) => s.id !== id));
    setSelected(null);
  }

  function handleBookingCreated(b: Booking) {
    const stay = stays.find((s) => s.id === b.stay_id);
    setAllBookings((prev) => [{ ...b, stay_name: stay?.name ?? null }, ...prev]);
    setStays((prev) =>
      prev.map((s) => s.id === b.stay_id
        ? { ...s, booking_count: (s.booking_count ?? 0) + 1 }
        : s
      )
    );
  }

  return (
    <>
      <div className="space-y-4">
        <div className="relative max-w-sm">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search stays or farms…"
            className="pl-8"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Stay</TableHead>
                <TableHead>Farm</TableHead>
                <TableHead>Room Types</TableHead>
                <TableHead>Max Guests</TableHead>
                <TableHead>Bookings</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Listed</TableHead>
                <TableHead className="w-8" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} className="text-center py-12 text-muted-foreground">
                    {stays.length === 0 ? "No farm stays yet." : "No stays match the search."}
                  </TableCell>
                </TableRow>
              ) : (
                filtered.map((stay) => {
                  const rt = roomTypesByStay[stay.id] ?? [];
                  return (
                    <TableRow key={stay.id} className="cursor-pointer hover:bg-muted/40" onClick={() => setSelected(stay)}>
                      <TableCell>
                        <div className="flex items-center gap-2.5">
                          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-indigo-50 border border-indigo-100">
                            <BedDouble className="h-4 w-4 text-indigo-700" />
                          </div>
                          <p className="text-sm font-medium">{stay.name}</p>
                        </div>
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">{stay.farm_name ?? "—"}</TableCell>
                      <TableCell className="text-sm">
                        {rt.length === 0 ? (
                          <span className="text-muted-foreground">—</span>
                        ) : (
                          <div className="flex flex-col gap-0.5">
                            {rt.slice(0, 2).map((r) => (
                              <span key={r.id} className="text-xs">
                                {r.name} · ₹{r.price_per_night.toLocaleString("en-IN")}
                              </span>
                            ))}
                            {rt.length > 2 && (
                              <span className="text-xs text-muted-foreground">+{rt.length - 2} more</span>
                            )}
                          </div>
                        )}
                      </TableCell>
                      <TableCell className="text-sm">
                        <span className="flex items-center gap-1">
                          <Users className="h-3.5 w-3.5 text-muted-foreground" />
                          {stay.max_guests}
                        </span>
                      </TableCell>
                      <TableCell className="text-sm">{stay.booking_count ?? 0}</TableCell>
                      <TableCell>
                        <Badge className={cn(stay.is_active ? "bg-green-50 text-green-700 border-green-200 hover:bg-green-50" : "bg-gray-100 text-gray-500 hover:bg-gray-100")}>
                          {stay.is_active ? "Active" : "Inactive"}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {formatDistanceToNow(new Date(stay.created_at))}
                      </TableCell>
                      <TableCell>
                        <ChevronRight className="h-4 w-4 text-muted-foreground" />
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </div>
      </div>

      <StayDetailSheet
        stay={selected}
        farms={farms}
        roomTypes={selectedRoomTypes}
        bookings={allBookings}
        users={users}
        open={!!selected}
        onClose={() => setSelected(null)}
        onUpdated={handleUpdated}
        onDeleted={handleDeleted}
        onBookingCreated={handleBookingCreated}
      />
    </>
  );
}

// ── All Bookings Tab (global across all stays) ─────────────────────────────────

function BookingsTab({
  bookings: initialBookings,
  roomTypesByStay,
}: {
  bookings: BookingWithGuest[];
  roomTypesByStay: Record<string, StayRoomType[]>;
}) {
  const [bookings, setBookings] = useState(initialBookings);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<BookingStatus | "all">("all");

  function handleStatusChange(id: string, status: BookingStatus) {
    setBookings((prev) => prev.map((b) => (b.id === id ? { ...b, status } : b)));
  }

  const filtered = bookings.filter((b) => {
    const matchesSearch =
      !search ||
      b.guest_name?.toLowerCase().includes(search.toLowerCase()) ||
      b.stay_name?.toLowerCase().includes(search.toLowerCase());
    return matchesSearch && (statusFilter === "all" || b.status === statusFilter);
  });

  const counts: Record<BookingStatus | "all", number> = {
    all: bookings.length,
    pending: bookings.filter((b) => b.status === "pending").length,
    confirmed: bookings.filter((b) => b.status === "confirmed").length,
    cancelled: bookings.filter((b) => b.status === "cancelled").length,
    completed: bookings.filter((b) => b.status === "completed").length,
  };

  return (
    <div className="space-y-4">
      {/* Status filter pills */}
      <div className="flex flex-wrap gap-2">
        {(["all", "pending", "confirmed", "cancelled", "completed"] as const).map((s) => (
          <button
            key={s}
            onClick={() => setStatusFilter(s)}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors",
              statusFilter === s
                ? s === "all" ? "bg-foreground text-background border-foreground"
                  : s === "confirmed" ? "bg-green-600 text-white border-green-600"
                  : s === "pending" ? "bg-amber-600 text-white border-amber-600"
                  : s === "cancelled" ? "bg-red-600 text-white border-red-600"
                  : "bg-blue-600 text-white border-blue-600"
                : "hover:bg-muted"
            )}
          >
            <span className="capitalize">{s}</span>
            <span className={cn("rounded-full px-1.5 py-0.5 text-xs", statusFilter === s ? "bg-white/20" : "bg-muted")}>
              {counts[s]}
            </span>
          </button>
        ))}
      </div>

      <div className="relative max-w-sm">
        <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Search by guest or stay…"
          className="pl-8"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Guest</TableHead>
              <TableHead>Stay</TableHead>
              <TableHead>Room Type</TableHead>
              <TableHead>Check-in</TableHead>
              <TableHead>Check-out</TableHead>
              <TableHead>Guests</TableHead>
              <TableHead>Amount</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Actions</TableHead>
              <TableHead>Booked</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.length === 0 ? (
              <TableRow>
                <TableCell colSpan={10} className="text-center py-12 text-muted-foreground">
                  {bookings.length === 0 ? "No bookings yet." : "No bookings match the filters."}
                </TableCell>
              </TableRow>
            ) : (
              filtered.map((b) => {
                const roomType = b.room_type_id
                  ? (roomTypesByStay[b.stay_id] ?? []).find((r) => r.id === b.room_type_id)
                  : null;
                return (
                  <TableRow key={b.id}>
                    <TableCell className="text-sm font-medium">{b.guest_name ?? "Guest"}</TableCell>
                    <TableCell className="text-sm text-muted-foreground">{b.stay_name ?? "—"}</TableCell>
                    <TableCell className="text-xs text-muted-foreground">{roomType?.name ?? "—"}</TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      <span className="flex items-center gap-1">
                        <CalendarDays className="h-3 w-3" />
                        {new Date(b.check_in).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                      </span>
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {new Date(b.check_out).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                    </TableCell>
                    <TableCell className="text-sm">
                      <span className="flex items-center gap-1">
                        <Users className="h-3.5 w-3.5 text-muted-foreground" />
                        {b.guests_count}
                      </span>
                    </TableCell>
                    <TableCell className="text-sm font-medium">
                      <span className="flex items-center gap-0.5">
                        <IndianRupee className="h-3.5 w-3.5 text-muted-foreground" />
                        {b.total_price.toLocaleString("en-IN")}
                      </span>
                    </TableCell>
                    <TableCell>
                      <BookingStatusBadge status={b.status} />
                    </TableCell>
                    <TableCell>
                      <BookingActions booking={b} onStatusChange={handleStatusChange} />
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {formatDistanceToNow(new Date(b.created_at))}
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}

// ── Main component ────────────────────────────────────────────────────────────

interface FarmStaysTableProps {
  stays: FarmStayWithMeta[];
  bookings: BookingWithGuest[];
  farms: FarmOption[];
  roomTypesByStay: Record<string, StayRoomType[]>;
  users: UserOption[];
}

export function FarmStaysTable({ stays, bookings, farms, roomTypesByStay, users }: FarmStaysTableProps) {
  return (
    <Tabs defaultValue="stays">
      <TabsList className="mb-4">
        <TabsTrigger value="stays">Stays ({stays.length})</TabsTrigger>
        <TabsTrigger value="bookings">All Bookings ({bookings.length})</TabsTrigger>
      </TabsList>
      <TabsContent value="stays">
        <StaysTab stays={stays} farms={farms} roomTypesByStay={roomTypesByStay} bookings={bookings} users={users} />
      </TabsContent>
      <TabsContent value="bookings">
        <BookingsTab bookings={bookings} roomTypesByStay={roomTypesByStay} />
      </TabsContent>
    </Tabs>
  );
}
