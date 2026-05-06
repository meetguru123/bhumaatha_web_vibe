"use client";

import { useState } from "react";
import { FarmStay, Booking, BookingStatus } from "@/types/database";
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
} from "lucide-react";
import { formatDistanceToNow } from "@/lib/utils";
import { cn } from "@/lib/utils";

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
  pending: {
    label: "Pending",
    icon: Clock,
    className: "bg-amber-50 text-amber-700 border-amber-200",
  },
  confirmed: {
    label: "Confirmed",
    icon: CheckCircle,
    className: "bg-green-50 text-green-700 border-green-200",
  },
  cancelled: {
    label: "Cancelled",
    icon: XCircle,
    className: "bg-red-50 text-red-700 border-red-200",
  },
  completed: {
    label: "Completed",
    icon: AlertCircle,
    className: "bg-blue-50 text-blue-700 border-blue-200",
  },
};

function BookingStatusBadge({ status }: { status: BookingStatus }) {
  const cfg = bookingStatusConfig[status];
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

// ── Stay Detail Sheet ─────────────────────────────────────────────────────────

function StayDetailSheet({
  stay,
  bookings,
  open,
  onClose,
}: {
  stay: FarmStayWithMeta | null;
  bookings: BookingWithGuest[];
  open: boolean;
  onClose: () => void;
}) {
  if (!stay) return null;
  const photos = stay.photos ?? [];
  const stayBookings = bookings.filter((b) => b.stay_id === stay.id);

  const totalRevenue = stayBookings
    .filter((b) => b.status === "confirmed" || b.status === "completed")
    .reduce((sum, b) => sum + b.total_price, 0);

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
                alt={`Stay photo ${i + 1}`}
                className="h-full w-auto object-cover shrink-0"
              />
            ))
          )}
        </div>

        <div className="p-6 space-y-5">
          <SheetHeader className="p-0">
            <div className="flex items-start justify-between gap-4">
              <div>
                <SheetTitle className="text-xl">{stay.name}</SheetTitle>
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

          {/* Stats */}
          <div className="grid grid-cols-3 gap-3">
            <div className="rounded-lg border p-3 text-center">
              <p className="text-2xl font-bold">{stay.max_guests}</p>
              <p className="text-xs text-muted-foreground mt-0.5">Max Guests</p>
            </div>
            <div className="rounded-lg border p-3 text-center">
              <p className="text-2xl font-bold">{stayBookings.length}</p>
              <p className="text-xs text-muted-foreground mt-0.5">Total Bookings</p>
            </div>
            <div className="rounded-lg border p-3 text-center">
              <p className="text-2xl font-bold">
                ₹{totalRevenue.toLocaleString("en-IN")}
              </p>
              <p className="text-xs text-muted-foreground mt-0.5">Revenue</p>
            </div>
          </div>

          {/* Description */}
          {stay.description && (
            <div>
              <p className="text-xs text-muted-foreground uppercase tracking-wider font-semibold mb-1.5">
                About
              </p>
              <p className="text-sm leading-relaxed">{stay.description}</p>
            </div>
          )}

          {/* GPS */}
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

          {/* Bookings list */}
          {stayBookings.length > 0 && (
            <div>
              <p className="text-xs text-muted-foreground uppercase tracking-wider font-semibold mb-2">
                Bookings
              </p>
              <div className="space-y-2">
                {stayBookings.slice(0, 10).map((b) => (
                  <div
                    key={b.id}
                    className="flex items-center justify-between gap-3 rounded-md border p-2.5"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium">{b.guest_name ?? "Guest"}</p>
                      <p className="text-xs text-muted-foreground">
                        {new Date(b.check_in).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}
                        {" → "}
                        {new Date(b.check_out).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                        {" · "}
                        {b.guests_count} guest{b.guests_count !== 1 ? "s" : ""}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-sm font-medium">
                        ₹{b.total_price.toLocaleString("en-IN")}
                      </span>
                      <BookingStatusBadge status={b.status} />
                    </div>
                  </div>
                ))}
                {stayBookings.length > 10 && (
                  <p className="text-xs text-muted-foreground text-center py-1">
                    +{stayBookings.length - 10} more bookings
                  </p>
                )}
              </div>
            </div>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}

// ── Stays Tab ─────────────────────────────────────────────────────────────────

function StaysTab({
  stays,
  bookings,
}: {
  stays: FarmStayWithMeta[];
  bookings: BookingWithGuest[];
}) {
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<FarmStayWithMeta | null>(null);

  const filtered = stays.filter(
    (s) =>
      !search ||
      s.name.toLowerCase().includes(search.toLowerCase()) ||
      s.farm_name?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <>
      <div className="space-y-4">
        <div className="relative max-w-sm">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search stays..."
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
                <TableHead>Max Guests</TableHead>
                <TableHead>Bookings</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Listed</TableHead>
                <TableHead className="w-8"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-12 text-muted-foreground">
                    {stays.length === 0 ? "No farm stays listed yet." : "No stays match the search."}
                  </TableCell>
                </TableRow>
              ) : (
                filtered.map((stay) => (
                  <TableRow
                    key={stay.id}
                    className="cursor-pointer hover:bg-muted/40"
                    onClick={() => setSelected(stay)}
                  >
                    <TableCell>
                      <div className="flex items-center gap-2.5">
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-indigo-50 border border-indigo-100">
                          <BedDouble className="h-4 w-4 text-indigo-700" />
                        </div>
                        <p className="text-sm font-medium">{stay.name}</p>
                      </div>
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {stay.farm_name ?? "—"}
                    </TableCell>
                    <TableCell className="text-sm">
                      <span className="flex items-center gap-1">
                        <Users className="h-3.5 w-3.5 text-muted-foreground" />
                        {stay.max_guests}
                      </span>
                    </TableCell>
                    <TableCell className="text-sm">{stay.booking_count ?? 0}</TableCell>
                    <TableCell>
                      <Badge
                        className={cn(
                          stay.is_active
                            ? "bg-green-50 text-green-700 border-green-200 hover:bg-green-50"
                            : "bg-gray-100 text-gray-500 hover:bg-gray-100"
                        )}
                      >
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
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </div>

      <StayDetailSheet
        stay={selected}
        bookings={bookings}
        open={!!selected}
        onClose={() => setSelected(null)}
      />
    </>
  );
}

// ── Bookings Tab ──────────────────────────────────────────────────────────────

function BookingsTab({ bookings }: { bookings: BookingWithGuest[] }) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<BookingStatus | "all">("all");

  const filtered = bookings.filter((b) => {
    const matchesSearch =
      !search ||
      b.guest_name?.toLowerCase().includes(search.toLowerCase()) ||
      b.stay_name?.toLowerCase().includes(search.toLowerCase());
    const matchesStatus = statusFilter === "all" || b.status === statusFilter;
    return matchesSearch && matchesStatus;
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
      <div className="flex flex-wrap gap-2">
        {(["all", "pending", "confirmed", "cancelled", "completed"] as const).map((s) => (
          <button
            key={s}
            onClick={() => setStatusFilter(s)}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors",
              statusFilter === s
                ? s === "all"
                  ? "bg-foreground text-background border-foreground"
                  : s === "confirmed"
                  ? "bg-green-600 text-white border-green-600"
                  : s === "pending"
                  ? "bg-amber-600 text-white border-amber-600"
                  : s === "cancelled"
                  ? "bg-red-600 text-white border-red-600"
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
          placeholder="Search by guest or stay..."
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
              <TableHead>Check-in</TableHead>
              <TableHead>Check-out</TableHead>
              <TableHead>Guests</TableHead>
              <TableHead>Amount</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Booked</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.length === 0 ? (
              <TableRow>
                <TableCell colSpan={8} className="text-center py-12 text-muted-foreground">
                  {bookings.length === 0 ? "No bookings yet." : "No bookings match the filters."}
                </TableCell>
              </TableRow>
            ) : (
              filtered.map((b) => (
                <TableRow key={b.id}>
                  <TableCell className="text-sm font-medium">
                    {b.guest_name ?? "Guest"}
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {b.stay_name ?? "—"}
                  </TableCell>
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
                  <TableCell className="text-xs text-muted-foreground">
                    {formatDistanceToNow(new Date(b.created_at))}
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

// ── Main component ────────────────────────────────────────────────────────────

interface FarmStaysTableProps {
  stays: FarmStayWithMeta[];
  bookings: BookingWithGuest[];
}

export function FarmStaysTable({ stays, bookings }: FarmStaysTableProps) {
  return (
    <Tabs defaultValue="stays">
      <TabsList className="mb-4">
        <TabsTrigger value="stays">
          Stays ({stays.length})
        </TabsTrigger>
        <TabsTrigger value="bookings">
          Bookings ({bookings.length})
        </TabsTrigger>
      </TabsList>
      <TabsContent value="stays">
        <StaysTab stays={stays} bookings={bookings} />
      </TabsContent>
      <TabsContent value="bookings">
        <BookingsTab bookings={bookings} />
      </TabsContent>
    </Tabs>
  );
}
