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
import { toast } from "sonner";
import { Plus, BedDouble } from "lucide-react";
import { ImageUpload } from "./image-upload";

export interface FarmOption {
  id: string;
  name: string;
}

interface CreateFarmStayDialogProps {
  farms: FarmOption[];
}

const NONE = "__none__";

const empty = {
  name: "",
  farm_id: NONE,
  description: "",
  max_guests: "2",
  lat: "",
  long: "",
  photos: [] as string[],
};

export function CreateFarmStayDialog({ farms }: CreateFarmStayDialogProps) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState(empty);
  const router = useRouter();

  function field(key: keyof typeof empty) {
    return (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      setForm((f) => ({ ...f, [key]: e.target.value }));
  }

  function reset() {
    setForm(empty);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    if (!form.name.trim()) {
      toast.error("Stay name is required.");
      return;
    }
    if (form.farm_id === NONE) {
      toast.error("Please select a farm.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/admin/farm-stays", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.name.trim(),
          farm_id: form.farm_id,
          description: form.description.trim() || null,
          max_guests: parseInt(form.max_guests) || 2,
          lat: form.lat ? parseFloat(form.lat) : null,
          long: form.long ? parseFloat(form.long) : null,
          photos: form.photos,
        }),
      });

      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error ?? "Failed to create farm stay.");
        return;
      }

      toast.success("Farm stay created.");
      reset();
      setOpen(false);
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <Button size="sm" onClick={() => setOpen(true)}>
        <Plus className="h-4 w-4 mr-1" />
        Add Farm Stay
      </Button>

      <Dialog open={open} onOpenChange={(o) => { if (!o) reset(); setOpen(o); }}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <div className="flex items-center gap-2 mb-1">
              <BedDouble className="h-5 w-5 text-indigo-600" />
              <DialogTitle>New Farm Stay</DialogTitle>
            </div>
            <DialogDescription>
              Add a farm stay listing linked to an existing farm.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-4 py-2">
            <div className="space-y-1.5">
              <Label htmlFor="fs-name">Stay Name *</Label>
              <Input
                id="fs-name"
                placeholder="e.g. Sunrise Cottage"
                value={form.name}
                onChange={field("name")}
                disabled={loading}
              />
            </div>

            <div className="space-y-1.5">
              <Label>Farm *</Label>
              <Select
                value={form.farm_id}
                onValueChange={(v) => setForm((f) => ({ ...f, farm_id: v as string }))}
                disabled={loading}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select a farm…" />
                </SelectTrigger>
                <SelectContent>
                  {farms.length === 0 ? (
                    <SelectItem value={NONE} disabled>
                      No approved farms available
                    </SelectItem>
                  ) : (
                    farms.map((farm) => (
                      <SelectItem key={farm.id} value={farm.id}>
                        {farm.name}
                      </SelectItem>
                    ))
                  )}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="fs-max-guests">Max Guests</Label>
              <Input
                id="fs-max-guests"
                type="number"
                min={1}
                placeholder="2"
                value={form.max_guests}
                onChange={field("max_guests")}
                disabled={loading}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="fs-lat">Latitude</Label>
                <Input
                  id="fs-lat"
                  type="number"
                  step="any"
                  placeholder="12.9716"
                  value={form.lat}
                  onChange={field("lat")}
                  disabled={loading}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="fs-long">Longitude</Label>
                <Input
                  id="fs-long"
                  type="number"
                  step="any"
                  placeholder="77.5946"
                  value={form.long}
                  onChange={field("long")}
                  disabled={loading}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="fs-desc">Description</Label>
              <Textarea
                id="fs-desc"
                placeholder="Describe the stay, amenities, surroundings…"
                rows={3}
                value={form.description}
                onChange={field("description")}
                disabled={loading}
              />
            </div>

            <ImageUpload
              label="Photos"
              folder="farm-stays"
              value={form.photos}
              onChange={(urls) => setForm((f) => ({ ...f, photos: urls }))}
              multiple
              disabled={loading}
            />

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => { reset(); setOpen(false); }}
                disabled={loading}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={loading}>
                {loading ? "Creating…" : "Create Stay"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
