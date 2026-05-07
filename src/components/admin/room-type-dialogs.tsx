"use client";

import { useEffect, useState } from "react";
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
import { toast } from "sonner";
import { Plus, BedDouble } from "lucide-react";
import { StayRoomType } from "@/types/database";
import { ImageUpload } from "./image-upload";

// ── Shared form state ─────────────────────────────────────────────────────────

interface RoomTypeForm {
  name: string;
  description: string;
  capacity: string;
  price_per_night: string;
  photos: string[];
}

const emptyForm: RoomTypeForm = {
  name: "",
  description: "",
  capacity: "2",
  price_per_night: "0",
  photos: [],
};

function RoomTypeFormFields({
  form,
  setForm,
  disabled,
}: {
  form: RoomTypeForm;
  setForm: React.Dispatch<React.SetStateAction<RoomTypeForm>>;
  disabled: boolean;
}) {
  function field(key: keyof RoomTypeForm) {
    return (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      setForm((f) => ({ ...f, [key]: e.target.value }));
  }

  return (
    <div className="space-y-4 py-2">
      <div className="space-y-1.5">
        <Label htmlFor="rt-name">Room / Stay Type Name *</Label>
        <Input
          id="rt-name"
          placeholder="e.g. Lakeside Cabin, Dorm Bed, Suite Room"
          value={form.name}
          onChange={field("name")}
          disabled={disabled}
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <Label htmlFor="rt-capacity">Capacity (guests)</Label>
          <Input
            id="rt-capacity"
            type="number"
            min={1}
            placeholder="2"
            value={form.capacity}
            onChange={field("capacity")}
            disabled={disabled}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="rt-price">Price / Night (₹)</Label>
          <Input
            id="rt-price"
            type="number"
            min={0}
            step="0.01"
            placeholder="1500"
            value={form.price_per_night}
            onChange={field("price_per_night")}
            disabled={disabled}
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="rt-desc">Description</Label>
        <Textarea
          id="rt-desc"
          placeholder="Describe the room — features, view, amenities…"
          rows={3}
          value={form.description}
          onChange={field("description")}
          disabled={disabled}
        />
      </div>

      <ImageUpload
        label="Photos"
        folder="room-types"
        value={form.photos}
        onChange={(urls) => setForm((f) => ({ ...f, photos: urls }))}
        multiple
        disabled={disabled}
      />
    </div>
  );
}

function buildPayload(form: RoomTypeForm) {
  return {
    name: form.name.trim(),
    description: form.description.trim() || null,
    capacity: parseInt(form.capacity) || 2,
    price_per_night: parseFloat(form.price_per_night) || 0,
    photos: form.photos,
  };
}

// ── Create ────────────────────────────────────────────────────────────────────

interface CreateRoomTypeDialogProps {
  stayId: string;
  onCreated: (roomType: StayRoomType) => void;
}

export function CreateRoomTypeDialog({ stayId, onCreated }: CreateRoomTypeDialogProps) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState<RoomTypeForm>(emptyForm);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.name.trim()) { toast.error("Name is required."); return; }

    setLoading(true);
    try {
      const res = await fetch("/api/admin/room-types", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ stay_id: stayId, ...buildPayload(form) }),
      });
      const json = await res.json();
      if (!res.ok) { toast.error(json.error ?? "Failed to create room type."); return; }
      toast.success("Room type added.");
      onCreated(json as StayRoomType);
      setForm(emptyForm);
      setOpen(false);
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <Button size="sm" variant="outline" onClick={() => setOpen(true)}>
        <Plus className="h-3.5 w-3.5 mr-1" />
        Add Room Type
      </Button>

      <Dialog open={open} onOpenChange={(o) => { if (!o) setForm(emptyForm); setOpen(o); }}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <div className="flex items-center gap-2 mb-1">
              <BedDouble className="h-4.5 w-4.5 text-indigo-600" />
              <DialogTitle>New Room Type</DialogTitle>
            </div>
            <DialogDescription>Add an accommodation option for this farm stay.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit}>
            <RoomTypeFormFields form={form} setForm={setForm} disabled={loading} />
            <DialogFooter className="mt-4">
              <Button type="button" variant="outline" onClick={() => setOpen(false)} disabled={loading}>
                Cancel
              </Button>
              <Button type="submit" disabled={loading}>
                {loading ? "Adding…" : "Add Room Type"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}

// ── Edit ──────────────────────────────────────────────────────────────────────

interface EditRoomTypeDialogProps {
  roomType: StayRoomType;
  open: boolean;
  onClose: () => void;
  onSaved: (updated: StayRoomType) => void;
}

export function EditRoomTypeDialog({ roomType, open, onClose, onSaved }: EditRoomTypeDialogProps) {
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState<RoomTypeForm>(emptyForm);

  useEffect(() => {
    if (roomType) {
      setForm({
        name: roomType.name ?? "",
        description: roomType.description ?? "",
        capacity: String(roomType.capacity ?? 2),
        price_per_night: String(roomType.price_per_night ?? 0),
        photos: roomType.photos ?? [],
      });
    }
  }, [roomType]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.name.trim()) { toast.error("Name is required."); return; }

    setLoading(true);
    try {
      const res = await fetch(`/api/admin/room-types/${roomType.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(buildPayload(form)),
      });
      const json = await res.json();
      if (!res.ok) { toast.error(json.error ?? "Failed to update room type."); return; }
      toast.success("Room type updated.");
      onSaved(json as StayRoomType);
      onClose();
    } finally {
      setLoading(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) onClose(); }}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Edit Room Type</DialogTitle>
          <DialogDescription>Update this accommodation option.</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit}>
          <RoomTypeFormFields form={form} setForm={setForm} disabled={loading} />
          <DialogFooter className="mt-4">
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
