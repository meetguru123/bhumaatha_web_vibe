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
import { FarmWithOwner } from "@/types/database";
import { UserOption } from "./create-farm-dialog";
import { createClient } from "@/lib/supabase/client";
import { toast } from "sonner";
import { Pencil, Beef, BedDouble } from "lucide-react";
import { cn } from "@/lib/utils";
import { ImageUpload } from "./image-upload";

interface EditFarmDialogProps {
  farm: FarmWithOwner;
  users: UserOption[];
  onSaved: (updated: FarmWithOwner) => void;
}

const NONE = "__none__";

export function EditFarmDialog({ farm, users, onSaved }: EditFarmDialogProps) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const supabase = createClient();

  const [form, setForm] = useState({
    name:          farm.name,
    owner1:        farm.owner1,
    owner2:        farm.owner2 ?? NONE,
    address:       farm.address ?? "",
    area_in_acres: farm.area_in_acres?.toString() ?? "",
    phone1:        farm.phone1 ?? "",
    phone2:        farm.phone2 ?? "",
    lat:           farm.lat?.toString() ?? "",
    long:          farm.long?.toString() ?? "",
    founder_date:  farm.founder_date ?? "",
    description:   farm.description ?? "",
    is_cattle:     farm.is_cattle,
    is_stay:       farm.is_stay,
    photos:        farm.photo ?? [] as string[],
  });

  // Reset form whenever the farm prop changes
  useEffect(() => {
    setForm({
      name:          farm.name,
      owner1:        farm.owner1,
      owner2:        farm.owner2 ?? NONE,
      address:       farm.address ?? "",
      area_in_acres: farm.area_in_acres?.toString() ?? "",
      phone1:        farm.phone1 ?? "",
      phone2:        farm.phone2 ?? "",
      lat:           farm.lat?.toString() ?? "",
      long:          farm.long?.toString() ?? "",
      founder_date:  farm.founder_date ?? "",
      description:   farm.description ?? "",
      is_cattle:     farm.is_cattle,
      is_stay:       farm.is_stay,
      photos:        farm.photo ?? [],
    });
  }, [farm]);

  function set<K extends keyof typeof form>(k: K, v: (typeof form)[K]) {
    setForm((prev) => ({ ...prev, [k]: v }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.name.trim()) { toast.error("Farm name is required."); return; }
    if (!form.owner1) { toast.error("Primary owner is required."); return; }

    setLoading(true);
    const payload = {
      name:          form.name.trim(),
      owner1:        form.owner1,
      owner2:        form.owner2 === NONE ? null : form.owner2,
      address:       form.address.trim() || null,
      area_in_acres: form.area_in_acres ? parseFloat(form.area_in_acres) : null,
      phone1:        form.phone1.trim() || null,
      phone2:        form.phone2.trim() || null,
      lat:           form.lat ? parseFloat(form.lat) : null,
      long:          form.long ? parseFloat(form.long) : null,
      founder_date:  form.founder_date || null,
      description:   form.description.trim() || null,
      is_cattle:     form.is_cattle,
      is_stay:       form.is_stay,
      photo:         form.photos,
    };

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { error } = await (supabase as any)
      .from("farms")
      .update(payload)
      .eq("id", farm.id);
    setLoading(false);

    if (error) { toast.error("Failed to save: " + error.message); return; }

    // Build updated owner names from users list
    const ownerById = Object.fromEntries(users.map((u) => [u.id, u.display]));

    toast.success("Farm updated.");
    onSaved({
      ...farm,
      ...payload,
      owner1_name: ownerById[form.owner1] ?? farm.owner1_name,
      owner2_name: form.owner2 !== NONE ? (ownerById[form.owner2] ?? null) : null,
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
            <DialogTitle>Edit Farm — {farm.name}</DialogTitle>
            <DialogDescription>
              Update farm details. Verification status is not changed here.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Name */}
            <div className="space-y-1.5">
              <Label htmlFor="edit-name">Farm Name <span className="text-red-500">*</span></Label>
              <Input
                id="edit-name"
                value={form.name}
                onChange={(e) => set("name", e.target.value)}
                required
              />
            </div>

            {/* Owners */}
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>Primary Owner <span className="text-red-500">*</span></Label>
                <Select value={form.owner1} onValueChange={(v) => set("owner1", v ?? form.owner1)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {users.map((u) => (
                      <SelectItem key={u.id} value={u.id}>{u.display}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Secondary Owner</Label>
                <Select value={form.owner2} onValueChange={(v) => set("owner2", v ?? NONE)}>
                  <SelectTrigger>
                    <SelectValue placeholder="None" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={NONE}>None</SelectItem>
                    {users
                      .filter((u) => u.id !== form.owner1)
                      .map((u) => (
                        <SelectItem key={u.id} value={u.id}>{u.display}</SelectItem>
                      ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Address */}
            <div className="space-y-1.5">
              <Label htmlFor="edit-address">Address</Label>
              <Input
                id="edit-address"
                placeholder="Village, Taluk, District, State"
                value={form.address}
                onChange={(e) => set("address", e.target.value)}
              />
            </div>

            {/* Area + Founded */}
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="edit-area">Area (acres)</Label>
                <Input
                  id="edit-area"
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.area_in_acres}
                  onChange={(e) => set("area_in_acres", e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="edit-founded">Founded Date</Label>
                <Input
                  id="edit-founded"
                  type="date"
                  value={form.founder_date}
                  onChange={(e) => set("founder_date", e.target.value)}
                />
              </div>
            </div>

            {/* Phones */}
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="edit-phone1">Phone 1</Label>
                <Input id="edit-phone1" type="tel" value={form.phone1} onChange={(e) => set("phone1", e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="edit-phone2">Phone 2</Label>
                <Input id="edit-phone2" type="tel" value={form.phone2} onChange={(e) => set("phone2", e.target.value)} />
              </div>
            </div>

            {/* GPS */}
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="edit-lat">Latitude</Label>
                <Input id="edit-lat" type="number" step="any" value={form.lat} onChange={(e) => set("lat", e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="edit-long">Longitude</Label>
                <Input id="edit-long" type="number" step="any" value={form.long} onChange={(e) => set("long", e.target.value)} />
              </div>
            </div>

            {/* Description */}
            <div className="space-y-1.5">
              <Label htmlFor="edit-desc">Description</Label>
              <Textarea
                id="edit-desc"
                rows={3}
                value={form.description}
                onChange={(e) => set("description", e.target.value)}
              />
            </div>

            {/* Photos */}
            <ImageUpload
              label="Photos"
              folder="farms"
              value={form.photos}
              onChange={(urls) => set("photos", urls)}
              multiple
            />

            {/* Features */}
            <div className="grid grid-cols-2 gap-3">
              {([
                { key: "is_cattle" as const, icon: Beef,      label: "Has Cattle" },
                { key: "is_stay"   as const, icon: BedDouble,  label: "Offers Farm Stay" },
              ] as const).map(({ key, icon: Icon, label }) => (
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
