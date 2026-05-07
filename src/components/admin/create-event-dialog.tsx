"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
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
import { EventCategory, EventHost } from "@/types/database";
import { createClient } from "@/lib/supabase/client";
import { toast } from "sonner";
import { Plus, CalendarDays, Car, Dog } from "lucide-react";
import { cn } from "@/lib/utils";
import { ImageUpload } from "./image-upload";

interface CreateEventDialogProps {
  categories: EventCategory[];
  hosts: EventHost[];
}

const NONE = "__none__";

export function CreateEventDialog({ categories, hosts }: CreateEventDialogProps) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const supabase = createClient();

  const [form, setForm] = useState({
    name: "",
    start_date: "",
    end_date: "",
    address: "",
    description: "",
    capacity: "",
    host_id: NONE,
    host_name: "",
    category_id: NONE,
    is_parking: false,
    is_pet_friendly: false,
    is_verified: false,
    photos: [] as string[],
  });

  function set<K extends keyof typeof form>(field: K, value: (typeof form)[K]) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.name.trim() || !form.start_date) {
      toast.error("Event name and start date are required.");
      return;
    }

    setLoading(true);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { error } = await (supabase as any).from("events").insert({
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
    });
    setLoading(false);

    if (error) {
      toast.error("Failed to create event: " + error.message);
      return;
    }

    toast.success(`Event "${form.name}" created.`);
    setOpen(false);
    setForm({
      name: "", start_date: "", end_date: "", address: "", description: "",
      capacity: "", host_id: NONE, host_name: "", category_id: NONE,
      is_parking: false, is_pet_friendly: false, is_verified: false, photos: [],
    });
    router.refresh();
  }

  return (
    <>
      <Button onClick={() => setOpen(true)}>
        <Plus className="mr-2 h-4 w-4" />
        New Event
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <div className="flex items-center gap-2">
              <CalendarDays className="h-5 w-5 text-purple-600" />
              <DialogTitle>Create New Event</DialogTitle>
            </div>
            <DialogDescription>
              Add a workshop, farm visit, training session, or community event.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Name */}
            <div className="space-y-1.5">
              <Label htmlFor="event-name">
                Event Name <span className="text-red-500">*</span>
              </Label>
              <Input
                id="event-name"
                placeholder="e.g. Natural Farming Workshop at Sunrise Farm"
                value={form.name}
                onChange={(e) => set("name", e.target.value)}
                required
              />
            </div>

            {/* Dates */}
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="start-date">
                  Start Date <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="start-date"
                  type="datetime-local"
                  value={form.start_date}
                  onChange={(e) => set("start_date", e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="end-date">End Date</Label>
                <Input
                  id="end-date"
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
                <Label htmlFor="capacity">Max Capacity</Label>
                <Input
                  id="capacity"
                  type="number"
                  min="1"
                  placeholder="e.g. 50"
                  value={form.capacity}
                  onChange={(e) => set("capacity", e.target.value)}
                />
              </div>
            </div>

            {/* Address */}
            <div className="space-y-1.5">
              <Label htmlFor="address">Address / Location</Label>
              <Input
                id="address"
                placeholder="e.g. Sunrise Farm, Coorg, Karnataka"
                value={form.address}
                onChange={(e) => set("address", e.target.value)}
              />
            </div>

            {/* Host (registered or freeform) */}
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
                <Label htmlFor="host-name">Or Host Name (text)</Label>
                <Input
                  id="host-name"
                  placeholder="e.g. Dr. Ramesh Kumar"
                  value={form.host_name}
                  onChange={(e) => set("host_name", e.target.value)}
                />
              </div>
            </div>

            {/* Description */}
            <div className="space-y-1.5">
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                placeholder="What will attendees learn or experience?"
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

            {/* Feature toggles */}
            <div className="grid grid-cols-3 gap-3">
              {[
                { key: "is_parking" as const, icon: Car, label: "Parking Available" },
                { key: "is_pet_friendly" as const, icon: Dog, label: "Pet Friendly" },
                { key: "is_verified" as const, icon: CalendarDays, label: "Mark as Verified" },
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
                {loading ? "Creating..." : "Create Event"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
