"use client";

import { useCallback, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import { ChevronLeft, ChevronRight, Loader2 } from "lucide-react";
import { StayRoomType } from "@/types/database";
import { cn } from "@/lib/utils";

// ── Types ──────────────────────────────────────────────────────────────────────

interface AvailabilityRecord {
  id: string;
  stay_id: string;
  room_type_id: string | null;
  date: string;
  is_available: boolean;
}

interface BookingRecord {
  id: string;
  check_in: string;
  check_out: string;
  status: string;
  guests_count: number;
  room_type_id: string | null;
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function getDaysInMonth(year: number, month: number) {
  return new Date(year, month, 0).getDate();
}

function getFirstDayOfWeek(year: number, month: number) {
  return new Date(year, month - 1, 1).getDay(); // 0=Sun
}

function dateStr(year: number, month: number, day: number) {
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

function isDateInBooking(d: string, b: BookingRecord): boolean {
  // check_in <= d < check_out
  return d >= b.check_in && d < b.check_out;
}

const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

// ── Calendar component ────────────────────────────────────────────────────────

interface AvailabilityCalendarProps {
  stayId: string;
  roomTypes: StayRoomType[];
}

export function AvailabilityCalendar({ stayId, roomTypes }: AvailabilityCalendarProps) {
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [roomTypeId, setRoomTypeId] = useState<string>("__all__");
  const [availability, setAvailability] = useState<AvailabilityRecord[]>([]);
  const [bookings, setBookings] = useState<BookingRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [toggling, setToggling] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        stay_id: stayId,
        year: String(year),
        month: String(month),
      });
      if (roomTypeId !== "__all__") params.set("room_type_id", roomTypeId);

      const res = await fetch(`/api/admin/availability?${params}`);
      if (!res.ok) { toast.error("Failed to load availability."); return; }
      const json = await res.json();
      setAvailability(json.availability ?? []);
      setBookings(json.bookings ?? []);
    } finally {
      setLoading(false);
    }
  }, [stayId, year, month, roomTypeId]);

  useEffect(() => { fetchData(); }, [fetchData]);

  function prevMonth() {
    if (month === 1) { setYear((y) => y - 1); setMonth(12); }
    else setMonth((m) => m - 1);
  }

  function nextMonth() {
    if (month === 12) { setYear((y) => y + 1); setMonth(1); }
    else setMonth((m) => m + 1);
  }

  async function toggleDate(day: number) {
    const d = dateStr(year, month, day);
    const today = new Date().toISOString().slice(0, 10);
    if (d < today) return; // don't toggle past dates

    // Check if this date has a confirmed/pending booking
    const hasBooking = bookings.some((b) => isDateInBooking(d, b));
    if (hasBooking) {
      toast.error("Cannot block a date with active bookings.");
      return;
    }

    const isBlocked = availability.some((a) => a.date === d && !a.is_available);
    const newIsAvailable = isBlocked; // toggle: if blocked → make available, vice versa

    setToggling(d);
    try {
      const res = await fetch("/api/admin/availability", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          stay_id: stayId,
          room_type_id: roomTypeId !== "__all__" ? roomTypeId : null,
          date: d,
          is_available: newIsAvailable,
        }),
      });
      if (!res.ok) {
        const json = await res.json();
        toast.error(json.error ?? "Failed to update availability.");
        return;
      }

      if (newIsAvailable) {
        // Remove block
        setAvailability((prev) => prev.filter((a) => a.date !== d));
      } else {
        // Add block
        setAvailability((prev) => [
          ...prev.filter((a) => a.date !== d),
          { id: d, stay_id: stayId, room_type_id: null, date: d, is_available: false },
        ]);
      }
    } finally {
      setToggling(null);
    }
  }

  const daysInMonth = getDaysInMonth(year, month);
  const firstDow = getFirstDayOfWeek(year, month);
  const today = new Date().toISOString().slice(0, 10);

  const blockedDates = new Set(availability.filter((a) => !a.is_available).map((a) => a.date));
  const bookedDates = new Set<string>();
  for (const b of bookings) {
    const start = new Date(b.check_in);
    const end = new Date(b.check_out);
    for (let cur = new Date(start); cur < end; cur.setDate(cur.getDate() + 1)) {
      bookedDates.add(cur.toISOString().slice(0, 10));
    }
  }

  // Build calendar grid (weeks × 7)
  const cells: Array<number | null> = [
    ...Array(firstDow).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];
  while (cells.length % 7 !== 0) cells.push(null);

  return (
    <div className="space-y-4">
      {/* Controls */}
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-2">
          <Button size="icon" variant="outline" className="h-8 w-8" onClick={prevMonth} disabled={loading}>
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <span className="text-sm font-semibold min-w-32 text-center">
            {MONTH_NAMES[month - 1]} {year}
          </span>
          <Button size="icon" variant="outline" className="h-8 w-8" onClick={nextMonth} disabled={loading}>
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>

        {roomTypes.length > 0 && (
          <Select
            value={roomTypeId}
            onValueChange={(v) => setRoomTypeId(v as string)}
            disabled={loading}
          >
            <SelectTrigger className="h-8 text-xs w-52">
              <SelectValue placeholder="All room types" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="__all__">All room types</SelectItem>
              {roomTypes.map((r) => (
                <SelectItem key={r.id} value={r.id}>{r.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}

        {loading && <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />}
      </div>

      {/* Legend */}
      <div className="flex flex-wrap gap-3 text-xs">
        <span className="flex items-center gap-1.5">
          <span className="h-3 w-3 rounded-sm bg-white border border-gray-200 inline-block" />
          Available
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-3 w-3 rounded-sm bg-gray-200 inline-block" />
          Blocked
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-3 w-3 rounded-sm bg-indigo-400 inline-block" />
          Booked
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-3 w-3 rounded-sm bg-rose-300 inline-block" />
          Past
        </span>
      </div>

      {/* Calendar grid */}
      <div className="rounded-lg border overflow-hidden">
        {/* Day headers */}
        <div className="grid grid-cols-7 bg-muted/50">
          {DAY_NAMES.map((d) => (
            <div key={d} className="py-2 text-center text-xs font-medium text-muted-foreground">
              {d}
            </div>
          ))}
        </div>

        {/* Weeks */}
        <div className="divide-y">
          {Array.from({ length: cells.length / 7 }, (_, wi) => (
            <div key={wi} className="grid grid-cols-7 divide-x">
              {cells.slice(wi * 7, wi * 7 + 7).map((day, ci) => {
                if (day === null) {
                  return <div key={ci} className="h-10 bg-muted/30" />;
                }

                const d = dateStr(year, month, day);
                const isPast = d < today;
                const isToday = d === today;
                const isBooked = bookedDates.has(d);
                const isBlocked = blockedDates.has(d);
                const isToggling = toggling === d;

                return (
                  <button
                    key={ci}
                    disabled={isPast || isToggling}
                    onClick={() => toggleDate(day)}
                    className={cn(
                      "h-10 flex items-center justify-center text-sm transition-colors relative",
                      isPast && "bg-rose-50 text-rose-300 cursor-not-allowed",
                      !isPast && isBooked && "bg-indigo-100 text-indigo-800 cursor-not-allowed",
                      !isPast && !isBooked && isBlocked && "bg-gray-200 text-gray-500 hover:bg-gray-300",
                      !isPast && !isBooked && !isBlocked && "bg-white hover:bg-green-50",
                      isToday && "ring-2 ring-inset ring-indigo-400"
                    )}
                    title={
                      isBooked
                        ? "Booked — cannot block"
                        : isBlocked
                        ? "Click to unblock"
                        : "Click to block"
                    }
                  >
                    {isToggling ? (
                      <Loader2 className="h-3 w-3 animate-spin" />
                    ) : (
                      <span className={cn("text-xs font-medium", isToday && "font-bold")}>
                        {day}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      </div>

      <p className="text-xs text-muted-foreground">
        Click a date to block or unblock it. Booked and past dates cannot be changed.
      </p>
    </div>
  );
}
