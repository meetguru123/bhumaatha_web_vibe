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
import { createClient } from "@/lib/supabase/client";
import { useSupabase } from "@/providers/supabase-provider";
import { toast } from "sonner";
import { Plus, TreePine } from "lucide-react";
import { ImageUpload } from "./image-upload";

export function CreateForestSpaceDialog() {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const supabase = createClient();
  const { session } = useSupabase();

  const [form, setForm] = useState({
    name: "",
    area_in_acres: "",
    lat: "",
    long: "",
    description: "",
    is_active: true,
    photos: [] as string[],
  });

  function set<K extends keyof typeof form>(field: K, value: (typeof form)[K]) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.name.trim()) {
      toast.error("Space name is required.");
      return;
    }

    setLoading(true);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { error } = await (supabase as any).from("forest_spaces").insert({
      name:           form.name.trim(),
      area_in_acres:  form.area_in_acres ? parseFloat(form.area_in_acres) : null,
      lat:            form.lat ? parseFloat(form.lat) : null,
      long:           form.long ? parseFloat(form.long) : null,
      description:    form.description.trim() || null,
      registered_by:  session?.user?.id ?? null,
      is_active:      form.is_active,
      photos:         form.photos,
    });
    setLoading(false);

    if (error) {
      toast.error("Failed to create forest space: " + error.message);
      return;
    }

    toast.success(`"${form.name}" registered.`);
    setOpen(false);
    setForm({ name: "", area_in_acres: "", lat: "", long: "", description: "", is_active: true, photos: [] });
    router.refresh();
  }

  return (
    <>
      <Button onClick={() => setOpen(true)}>
        <Plus className="mr-2 h-4 w-4" />
        Register Space
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <div className="flex items-center gap-2">
              <TreePine className="h-5 w-5 text-emerald-600" />
              <DialogTitle>Register Forest Space</DialogTitle>
            </div>
            <DialogDescription>
              Add a new forest or green space to the Bhumaatha registry.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="fs-name">
                Name <span className="text-red-500">*</span>
              </Label>
              <Input
                id="fs-name"
                placeholder="e.g. Agumbe Forest Reserve"
                value={form.name}
                onChange={(e) => set("name", e.target.value)}
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="fs-area">Area (acres)</Label>
              <Input
                id="fs-area"
                type="number"
                min="0"
                step="0.01"
                placeholder="e.g. 120.5"
                value={form.area_in_acres}
                onChange={(e) => set("area_in_acres", e.target.value)}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="fs-lat">Latitude</Label>
                <Input
                  id="fs-lat"
                  type="number"
                  step="any"
                  placeholder="e.g. 13.5031"
                  value={form.lat}
                  onChange={(e) => set("lat", e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="fs-long">Longitude</Label>
                <Input
                  id="fs-long"
                  type="number"
                  step="any"
                  placeholder="e.g. 75.0940"
                  value={form.long}
                  onChange={(e) => set("long", e.target.value)}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="fs-description">Description</Label>
              <Textarea
                id="fs-description"
                placeholder="Describe the forest type, key features, flora/fauna..."
                rows={3}
                value={form.description}
                onChange={(e) => set("description", e.target.value)}
              />
            </div>

            <ImageUpload
              label="Photos"
              folder="forest-spaces"
              value={form.photos}
              onChange={(urls) => set("photos", urls)}
              multiple
              disabled={loading}
            />

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={loading}>
                {loading ? "Registering..." : "Register Space"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
