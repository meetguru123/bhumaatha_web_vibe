"use client";

import { useEffect, useState } from "react";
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
import { BedDouble } from "lucide-react";
import { FarmStay } from "@/types/database";
import type { FarmOption } from "./create-farm-stay-dialog";
import { ImageUpload } from "./image-upload";

interface EditFarmStayDialogProps {
  stay: FarmStay;
  farms: FarmOption[];
  open: boolean;
  onClose: () => void;
  onSaved: (updated: FarmStay) => void;
}

export function EditFarmStayDialog({ stay, farms, open, onClose, onSaved }: EditFarmStayDialogProps) {
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    name: "",
    farm_id: "",
    description: "",
    max_guests: "2",
    lat: "",
    long: "",
    photos: [] as string[],
  });
  const router = useRouter();

  useEffect(() => {
    if (stay) {
      setForm({
        name: stay.name ?? "",
        farm_id: stay.farm_id ?? "",
        description: stay.description ?? "",
        max_guests: String(stay.max_guests ?? 2),
        lat: stay.lat != null ? String(stay.lat) : "",
        long: stay.long != null ? String(stay.long) : "",
        photos: stay.photos ?? [],
      });
    }
  }, [stay]);

  function field(key: keyof typeof form) {
    return (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      setForm((f) => ({ ...f, [key]: e.target.value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    if (!form.name.trim()) {
      toast.error("Stay name is required.");
      return;
    }
    if (!form.farm_id) {
      toast.error("Please select a farm.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(`/api/admin/farm-stays/${stay.id}`, {
        method: "PATCH",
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
        toast.error(json.error ?? "Failed to update farm stay.");
        return;
      }

      toast.success("Farm stay updated.");
      onSaved(json as FarmStay);
      onClose();
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) onClose(); }}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <div className="flex items-center gap-2 mb-1">
            <BedDouble className="h-5 w-5 text-indigo-600" />
            <DialogTitle>Edit Farm Stay</DialogTitle>
          </div>
          <DialogDescription>Update the farm stay details.</DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 py-2">
          <div className="space-y-1.5">
            <Label htmlFor="efs-name">Stay Name *</Label>
            <Input
              id="efs-name"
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
                {farms.map((farm) => (
                  <SelectItem key={farm.id} value={farm.id}>
                    {farm.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="efs-max-guests">Max Guests</Label>
            <Input
              id="efs-max-guests"
              type="number"
              min={1}
              value={form.max_guests}
              onChange={field("max_guests")}
              disabled={loading}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="efs-lat">Latitude</Label>
              <Input
                id="efs-lat"
                type="number"
                step="any"
                placeholder="12.9716"
                value={form.lat}
                onChange={field("lat")}
                disabled={loading}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="efs-long">Longitude</Label>
              <Input
                id="efs-long"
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
            <Label htmlFor="efs-desc">Description</Label>
            <Textarea
              id="efs-desc"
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
            <Button type="button" variant="outline" onClick={onClose} disabled={loading}>
              Cancel
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? "Saving…" : "Save Changes"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
