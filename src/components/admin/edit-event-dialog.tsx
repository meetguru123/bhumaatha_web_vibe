"use client";

import { useState, useEffect } from "react";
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
import { EventCategory, EventHost, EventWithMeta } from "@/types/database";
import { createClient } from "@/lib/supabase/client";
import { toast } from "sonner";
import { Pencil, Car, Dog, CalendarDays } from "lucide-react";
import { cn } from "@/lib/utils";
import { ImageUpload } from "./image-upload";

interface EditEventDialogProps {
  event: EventWithMeta;
  categories: EventCategory[];
  hosts: EventHost[];
  onSaved: (updated: EventWithMeta) => void;
}

const NONE = "__none__";

export function EditEventDialog({ event, categories, hosts, onSaved }: EditEventDialogProps) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const supabase = createClient();

  const [form, setForm] = useState({
    name:            event.name,
    start_date:      event.start_date.slice(0, 16),
    end_date:        event.end_date ? event.end_date.slice(0, 16) : "",
    address:         event.address ?? "",
    description:     event.description ?? "",
    capacity:        event.capacity?.toString() ?? "",
    host_id:         event.host_id ?? NONE,
    host_name:       event.host_name ?? "",
    category_id:     event.category_id ?? NONE,
    is_parking:      event.is_parking,
    is_pet_friendly: event.is_pet_friendly,
    is_verified:     event.is_verified,
    photos:          event.photos ?? [] as string[],
  });

  useEffect(() => {
    setForm({
      name:            event.name,
      start_date:      event.start_date.slice(0, 16),
      end_date:        event.end_date ? event.end_date.slice(0, 16) : "",
      address:         event.address ?? "",
      description:     event.description ?? "",
      capacity:        event.capacity?.toString() ?? "",
      host_id:         event.host_id ?? NONE,
      host_name:       event.host_name ?? "",
      category_id:     event.category_id ?? NONE,
      is_parking:      event.is_parking,
      is_pet_friendly: event.is_pet_friendly,
      is_verified:     event.is_verified,
      photos:          event.photos ?? [],
    });
  }, [event]);

  function set<K extends keyof typeof form>(k: K, v: (typeof form)[K]) {
    setForm((prev) => ({ ...prev, [k]: v }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.name.trim() || !form.start_date) {
      toast.error("Event name and start date are required.");
      return;
    }

    setLoading(true);
    const categoryMap: Record<string, string> = {};
    for (const c of categories) categoryMap[c.id] = c.name;
    const hostMap: Record<string, EventHost> = {};
    for (const h of hosts) hostMap[h.id] = h;

    const payload = {
      name:            form.name.trim(),
      start_date:      form.start_date,
      end_date:        form.end_date || null,
      address:         form.address.trim() || null,
      description:     form.description.trim() || null,
      capacity:        form.capacity ? parseInt(form.capacity) : null,
      host_id:         form.host_id === NONE ? null : form.host_id,
      host_name:       form.host_name.trim() || null,
      category_id:     form.category_id === NONE ? null : form.category_id,
      is_parking:      form.is_parking,
      is_pet_friendly: form.is_pet_friendly,
      is_verified:     form.is_verified,
      photos:          form.photos,
    };

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { error } = await (supabase as any)
      .from("events")
      .update(payload)
      .eq("id", event.id);
    setLoading(false);

    if (error) { toast.error("Failed to save: " + error.message); return; }

    toast.success("Event updated.");
    onSaved({
      ...event,
      ...payload,
      category_name: payload.category_id ? (categoryMap[payload.category_id] ?? null) : null,
      host_data:     payload.host_id ? (hostMap[payload.host_id] ?? null) : null,
    });
    setOpen(false);
  }

  return (
    <>
      <Button
        size="sm"
        variant="outline"
        onClick={(e) => { e.stopPropagation(); setOpen(true); }}
      >
        <Pencil className="mr-1.5 h-3.5 w-3.5" />
        Edit Details
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit Event — {event.name}</DialogTitle>
            <DialogDescription>
              Update event details. Verification status can also be changed here.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Name */}
            <div className="space-y-1.5">
              <Label htmlFor="edit-event-name">Event Name <span className="text-red-500">*</span></Label>
              <Input
                id="edit-event-name"
                value={form.name}
                onChange={(e) => set("name", e.target.value)}
                required
              />
            </div>

            {/* Dates */}
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="edit-start-date">Start Date <span className="text-red-500">*</span></Label>
                <Input
                  id="edit-start-date"
                  type="datetime-local"
                  value={form.start_date}
                  onChange={(e) => set("start_date", e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="edit-end-date">End Date</Label>
                <Input
                  id="edit-end-date"
                  type="datetime-local"
                  value={form.end_date}
                  onChange={(e) => set("end_date", e.target.value)}
                />
              </div>
            </div>

            {/* Category + Capacity */}
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>Category</Label>
                <Select value={form.category_id} onValueChange={(v) => set("category_id", v ?? NONE)}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select category" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={NONE}>None</SelectItem>
                    {categories.map((c) => (
                      <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="edit-capacity">Max Capacity</Label>
                <Input
                  id="edit-capacity"
                  type="number"
                  min="1"
                  value={form.capacity}
                  onChange={(e) => set("capacity", e.target.value)}
                />
              </div>
            </div>

            {/* Address */}
            <div className="space-y-1.5">
              <Label htmlFor="edit-event-address">Address / Location</Label>
              <Input
                id="edit-event-address"
                value={form.address}
                onChange={(e) => set("address", e.target.value)}
              />
            </div>

            {/* Host */}
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>Registered Host</Label>
                <Select value={form.host_id} onValueChange={(v) => set("host_id", v ?? NONE)}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select host" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={NONE}>None</SelectItem>
                    {hosts.map((h) => (
                      <SelectItem key={h.id} value={h.id}>{h.host_name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="edit-host-name">Or Host Name (text)</Label>
                <Input
                  id="edit-host-name"
                  value={form.host_name}
                  onChange={(e) => set("host_name", e.target.value)}
                />
              </div>
            </div>

            {/* Description */}
            <div className="space-y-1.5">
              <Label htmlFor="edit-event-desc">Description</Label>
              <Textarea
                id="edit-event-desc"
                rows={3}
                value={form.description}
                onChange={(e) => set("description", e.target.value)}
              />
            </div>

            {/* Photos */}
            <ImageUpload
              label="Photos"
              folder="events"
              value={form.photos}
              onChange={(urls) => set("photos", urls)}
              multiple
            />

            {/* Toggles */}
            <div className="grid grid-cols-3 gap-3">
              {[
                { key: "is_parking" as const,      icon: Car,          label: "Parking Available" },
                { key: "is_pet_friendly" as const,  icon: Dog,          label: "Pet Friendly" },
                { key: "is_verified" as const,      icon: CalendarDays, label: "Mark as Verified" },
              ].map(({ key, icon: Icon, label }) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => set(key, !form[key])}
                  className={cn(
                    "flex items-center gap-2 rounded-lg border px-3 py-2 text-sm font-medium transition-colors",
                    form[key]
                      ? "bg-green-50 text-green-700 border-green-300"
                      : "hover:bg-muted text-muted-foreground"
                  )}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  {label}
                </button>
              ))}
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={loading}>
                {loading ? "Saving..." : "Save Changes"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
