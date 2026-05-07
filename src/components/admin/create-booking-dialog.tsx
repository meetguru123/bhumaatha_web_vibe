"use client";

import { useMemo, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import { CalendarDays, IndianRupee, Plus } from "lucide-react";
import { StayRoomType, BookingStatus, Booking } from "@/types/database";

export interface UserOption {
  id: string;
  display: string;
}

interface CreateBookingDialogProps {
  stayId: string;
  stayName: string;
  roomTypes: StayRoomType[];
  users: UserOption[];
  onCreated: (booking: Booking) => void;
  trigger?: React.ReactNode;
}

const NONE = "__none__";

export function CreateBookingDialog({
  stayId,
  stayName,
  roomTypes,
  users,
  onCreated,
  trigger,
}: CreateBookingDialogProps) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  const empty = {
    room_type_id: NONE,
    guest_id: NONE,
    check_in: "",
    check_out: "",
    guests_count: "1",
    status: "confirmed" as BookingStatus,
    notes: "",
  };
  const [form, setForm] = useState(empty);

  function field(key: keyof typeof empty) {
    return (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      setForm((f) => ({ ...f, [key]: e.target.value }));
  }

  const selectedRoom = useMemo(
    () => roomTypes.find((r) => r.id === form.room_type_id) ?? null,
    [roomTypes, form.room_type_id]
  );

  const nights = useMemo(() => {
    if (!form.check_in || !form.check_out) return 0;
    const diff = new Date(form.check_out).getTime() - new Date(form.check_in).getTime();
    return Math.max(0, Math.floor(diff / (1000 * 60 * 60 * 24)));
  }, [form.check_in, form.check_out]);

  const totalPrice = useMemo(
    () => (selectedRoom ? selectedRoom.price_per_night * nights : 0),
    [selectedRoom, nights]
  );

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    if (form.guest_id === NONE) { toast.error("Please select a guest."); return; }
    if (!form.check_in) { toast.error("Check-in date is required."); return; }
    if (!form.check_out) { toast.error("Check-out date is required."); return; }
    if (nights <= 0) { toast.error("Check-out must be after check-in."); return; }

    setLoading(true);
    try {
      const res = await fetch("/api/admin/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          stay_id: stayId,
          room_type_id: form.room_type_id !== NONE ? form.room_type_id : null,
          guest_id: form.guest_id,
          check_in: form.check_in,
          check_out: form.check_out,
          guests_count: parseInt(form.guests_count) || 1,
          total_price: totalPrice,
          status: form.status,
          notes: form.notes.trim() || null,
        }),
      });

      const json = await res.json();
      if (!res.ok) { toast.error(json.error ?? "Failed to create booking."); return; }

      toast.success("Booking created.");
      onCreated(json as Booking);
      setForm(empty);
      setOpen(false);
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      {trigger ? (
        <span onClick={() => setOpen(true)} className="cursor-pointer">
          {trigger}
        </span>
      ) : (
        <Button size="sm" onClick={() => setOpen(true)}>
          <Plus className="h-3.5 w-3.5 mr-1" />
          New Booking
        </Button>
      )}

      <Dialog open={open} onOpenChange={(o) => { if (!o) setForm(empty); setOpen(o); }}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <div className="flex items-center gap-2 mb-1">
              <CalendarDays className="h-5 w-5 text-indigo-600" />
              <DialogTitle>New Booking — {stayName}</DialogTitle>
            </div>
            <DialogDescription>
              Create a booking on behalf of a guest. Status can be set to Confirmed directly.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-4 py-2">
            {/* Guest */}
            <div className="space-y-1.5">
              <Label>Guest *</Label>
              <Select
                value={form.guest_id}
                onValueChange={(v) => setForm((f) => ({ ...f, guest_id: v as string }))}
                disabled={loading}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select a guest…" />
                </SelectTrigger>
                <SelectContent>
                  {users.map((u) => (
                    <SelectItem key={u.id} value={u.id}>
                      {u.display}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Room type */}
            {roomTypes.length > 0 && (
              <div className="space-y-1.5">
                <Label>Room / Stay Type</Label>
                <Select
                  value={form.room_type_id}
                  onValueChange={(v) => setForm((f) => ({ ...f, room_type_id: v as string }))}
                  disabled={loading}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select a room type…" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={NONE}>— No specific room type —</SelectItem>
                    {roomTypes.map((r) => (
                      <SelectItem key={r.id} value={r.id}>
                        {r.name} · ₹{r.price_per_night.toLocaleString("en-IN")}/night · {r.capacity} guests
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            {/* Dates */}
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="cb-checkin">Check-in *</Label>
                <Input
                  id="cb-checkin"
                  type="date"
                  value={form.check_in}
                  onChange={field("check_in")}
                  min={new Date().toISOString().slice(0, 10)}
                  disabled={loading}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="cb-checkout">Check-out *</Label>
                <Input
                  id="cb-checkout"
                  type="date"
                  value={form.check_out}
                  onChange={field("check_out")}
                  min={form.check_in || new Date().toISOString().slice(0, 10)}
                  disabled={loading}
                />
              </div>
            </div>

            {/* Guest count + status */}
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="cb-guests">Guests</Label>
                <Input
                  id="cb-guests"
                  type="number"
                  min={1}
                  max={selectedRoom?.capacity ?? 20}
                  value={form.guests_count}
                  onChange={field("guests_count")}
                  disabled={loading}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Status</Label>
                <Select
                  value={form.status}
                  onValueChange={(v) => setForm((f) => ({ ...f, status: v as BookingStatus }))}
                  disabled={loading}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="pending">Pending</SelectItem>
                    <SelectItem value="confirmed">Confirmed</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Price preview */}
            {nights > 0 && selectedRoom && (
              <div className="rounded-lg bg-indigo-50 border border-indigo-100 p-3 flex items-center justify-between">
                <div className="text-sm text-indigo-800">
                  <span className="font-medium">{nights} night{nights !== 1 ? "s" : ""}</span>
                  {" × "}₹{selectedRoom.price_per_night.toLocaleString("en-IN")}/night
                </div>
                <div className="flex items-center gap-1 text-indigo-900 font-bold">
                  <IndianRupee className="h-4 w-4" />
                  {totalPrice.toLocaleString("en-IN")}
                </div>
              </div>
            )}

            {/* Notes */}
            <div className="space-y-1.5">
              <Label htmlFor="cb-notes">Notes</Label>
              <Textarea
                id="cb-notes"
                placeholder="Any special requests or notes…"
                rows={2}
                value={form.notes}
                onChange={field("notes")}
                disabled={loading}
              />
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => { setForm(empty); setOpen(false); }}
                disabled={loading}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={loading || nights <= 0}>
                {loading ? "Creating…" : "Create Booking"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
