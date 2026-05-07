"use client";

import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { HandHeart, Wifi, MapPin, Blend } from "lucide-react";
import { toast } from "sonner";
import { UserWithTags, Volunteer, VolunteerAvailability } from "@/types/database";

interface Props {
  user: UserWithTags;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreated: (volunteer: Volunteer) => void;
}

const AVAILABILITY_OPTIONS: { value: VolunteerAvailability; label: string; icon: React.ReactNode }[] = [
  { value: "online",  label: "Online",  icon: <Wifi    className="h-3.5 w-3.5" /> },
  { value: "offline", label: "Offline", icon: <MapPin  className="h-3.5 w-3.5" /> },
  { value: "hybrid",  label: "Hybrid",  icon: <Blend   className="h-3.5 w-3.5" /> },
];

export function MakeVolunteerDialog({ user, open, onOpenChange, onCreated }: Props) {
  const [availability, setAvailability] = useState<VolunteerAvailability | "">("");
  const [bio, setBio] = useState("");
  const [loading, setLoading] = useState(false);

  const displayName = [user.first_name, user.last_name].filter(Boolean).join(" ") || user.username || "this user";

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!availability) {
      toast.error("Please select an availability type.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/admin/volunteers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ user_id: user.id, availability, bio: bio.trim() || undefined }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Request failed");
      toast.success(`${displayName} is now a volunteer.`);
      onCreated(json.volunteer as Volunteer);
      onOpenChange(false);
      setAvailability("");
      setBio("");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to create volunteer.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-rose-50 border border-rose-100">
              <HandHeart className="h-4 w-4 text-rose-600" />
            </div>
            <DialogTitle>Make Volunteer</DialogTitle>
          </div>
          <DialogDescription>
            Enrol <span className="font-medium text-foreground">{displayName}</span> as a volunteer.
            They must be a registered, active user.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="availability">Availability <span className="text-destructive">*</span></Label>
            <Select
              value={availability}
              onValueChange={(v) => v && setAvailability(v as VolunteerAvailability)}
            >
              <SelectTrigger id="availability">
                <SelectValue placeholder="Select availability type" />
              </SelectTrigger>
              <SelectContent>
                {AVAILABILITY_OPTIONS.map((opt) => (
                  <SelectItem key={opt.value} value={opt.value}>
                    <span className="flex items-center gap-2">
                      {opt.icon}
                      {opt.label}
                    </span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="text-xs text-muted-foreground">
              Online — remote only · Offline — in-person only · Hybrid — both
            </p>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="bio">Bio (optional)</Label>
            <Textarea
              id="bio"
              placeholder="Skills, interests, or a short introduction…"
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              rows={3}
            />
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={loading}>
              Cancel
            </Button>
            <Button type="submit" disabled={loading || !availability}>
              {loading ? "Enrolling…" : "Make Volunteer"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
