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
import { createClient } from "@/lib/supabase/client";
import { toast } from "sonner";
import { Plus, Tractor, Beef, BedDouble } from "lucide-react";
import { cn } from "@/lib/utils";
import { ImageUpload } from "./image-upload";

export interface UserOption {
  id: string;
  display: string;
}

interface CreateFarmDialogProps {
  users: UserOption[];
}

const NONE = "__none__";

export function CreateFarmDialog({ users }: CreateFarmDialogProps) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const supabase = createClient();

  const empty = {
    name: "",
    owner1: NONE,
    owner2: NONE,
    address: "",
    area_in_acres: "",
    phone1: "",
    phone2: "",
    lat: "",
    long: "",
    founder_date: "",
    description: "",
    is_cattle: false,
    is_stay: false,
    photos: [] as string[],
  };

  const [form, setForm] = useState(empty);

  function set<K extends keyof typeof form>(k: K, v: (typeof form)[K]) {
    setForm((prev) => ({ ...prev, [k]: v }));
  }

  function reset() {
    setForm(empty);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.name.trim()) { toast.error("Farm name is required."); return; }
    if (form.owner1 === NONE) { toast.error("Primary owner is required."); return; }

    setLoading(true);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { error } = await (supabase as any).from("farms").insert({
      name:           form.name.trim(),
      owner1:         form.owner1,
      owner2:         form.owner2 === NONE ? null : form.owner2,
      address:        form.address.trim() || null,
      area_in_acres:  form.area_in_acres ? parseFloat(form.area_in_acres) : null,
      phone1:         form.phone1.trim() || null,
      phone2:         form.phone2.trim() || null,
      lat:            form.lat ? parseFloat(form.lat) : null,
      long:           form.long ? parseFloat(form.long) : null,
      founder_date:   form.founder_date || null,
      description:    form.description.trim() || null,
      is_cattle:      form.is_cattle,
      is_stay:        form.is_stay,
      verification_status: "pending",
      photo:          form.photos,
    });
    setLoading(false);

    if (error) { toast.error("Failed to register farm: " + error.message); return; }

    toast.success(`"${form.name}" registered — pending verification.`);
    setOpen(false);
    reset();
    router.refresh();
  }

  return (
    <>
      <Button onClick={() => setOpen(true)}>
        <Plus className="mr-2 h-4 w-4" />
        Register Farm
      </Button>

      <Dialog open={open} onOpenChange={(o) => { if (!o) reset(); setOpen(o); }}>
        <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <div className="flex items-center gap-2">
              <Tractor className="h-5 w-5 text-green-700" />
              <DialogTitle>Register Farm</DialogTitle>
            </div>
            <DialogDescription>
              Register a farm on behalf of a farmer. Status will be set to Pending for review.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Name */}
            <div className="space-y-1.5">
              <Label htmlFor="farm-name">Farm Name <span className="text-red-500">*</span></Label>
              <Input
                id="farm-name"
                placeholder="e.g. Sunrise Organic Farm"
                value={form.name}
                onChange={(e) => set("name", e.target.value)}
                required
              />
            </div>

            {/* Owners */}
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>Primary Owner <span className="text-red-500">*</span></Label>
                <Select value={form.owner1} onValueChange={(v) => set("owner1", v ?? NONE)}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select owner" />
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
                    <SelectValue placeholder="Optional" />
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
              <Label htmlFor="farm-address">Address</Label>
              <Input
                id="farm-address"
                placeholder="Village, Taluk, District, State"
                value={form.address}
                onChange={(e) => set("address", e.target.value)}
              />
            </div>

            {/* Area + Founded */}
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="farm-area">Area (acres)</Label>
                <Input
                  id="farm-area"
                  type="number"
                  min="0"
                  step="0.01"
                  placeholder="e.g. 12.5"
                  value={form.area_in_acres}
                  onChange={(e) => set("area_in_acres", e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="farm-founded">Founded Date</Label>
                <Input
                  id="farm-founded"
                  type="date"
                  value={form.founder_date}
                  onChange={(e) => set("founder_date", e.target.value)}
                />
              </div>
            </div>

            {/* Phones */}
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="farm-phone1">Phone 1</Label>
                <Input
                  id="farm-phone1"
                  type="tel"
                  placeholder="+91 98765 43210"
                  value={form.phone1}
                  onChange={(e) => set("phone1", e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="farm-phone2">Phone 2</Label>
                <Input
                  id="farm-phone2"
                  type="tel"
                  placeholder="Optional"
                  value={form.phone2}
                  onChange={(e) => set("phone2", e.target.value)}
                />
              </div>
            </div>

            {/* GPS */}
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="farm-lat">Latitude</Label>
                <Input
                  id="farm-lat"
                  type="number"
                  step="any"
                  placeholder="e.g. 12.9716"
                  value={form.lat}
                  onChange={(e) => set("lat", e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="farm-long">Longitude</Label>
                <Input
                  id="farm-long"
                  type="number"
                  step="any"
                  placeholder="e.g. 77.5946"
                  value={form.long}
                  onChange={(e) => set("long", e.target.value)}
                />
              </div>
            </div>

            {/* Description */}
            <div className="space-y-1.5">
              <Label htmlFor="farm-desc">Description</Label>
              <Textarea
                id="farm-desc"
                placeholder="Farming practices, crops grown, certifications..."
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

            {/* Feature toggles */}
            <div className="grid grid-cols-2 gap-3">
              {([
                { key: "is_cattle" as const, icon: Beef,     label: "Has Cattle" },
                { key: "is_stay"   as const, icon: BedDouble, label: "Offers Farm Stay" },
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
              <Button type="button" variant="outline" onClick={() => { reset(); setOpen(false); }}>
                Cancel
              </Button>
              <Button type="submit" disabled={loading}>
                {loading ? "Registering..." : "Register Farm"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
