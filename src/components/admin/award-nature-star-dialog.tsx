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
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { NatureStarBadge } from "@/types/database";
import { createClient } from "@/lib/supabase/client";
import { useSupabase } from "@/providers/supabase-provider";
import { toast } from "sonner";
import {
  Trophy,
  Leaf,
  Droplets,
  Sprout,
  TreePine,
  Sun,
  Star,
  User,
  Tractor,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface AwardTarget {
  id: string;
  name: string;
  type: "user" | "farm";
}

interface AwardNatureStarDialogProps {
  targets: AwardTarget[];
}

const badges: Array<{
  value: NatureStarBadge;
  label: string;
  icon: React.ElementType;
  className: string;
}> = [
  { value: "green_champion",   label: "Green Champion",   icon: Leaf,     className: "bg-green-50 text-green-700 border-green-300" },
  { value: "water_guardian",   label: "Water Guardian",   icon: Droplets, className: "bg-blue-50 text-blue-700 border-blue-300" },
  { value: "seed_saver_hero",  label: "Seed Saver Hero",  icon: Sprout,   className: "bg-teal-50 text-teal-700 border-teal-300" },
  { value: "forest_keeper",    label: "Forest Keeper",    icon: TreePine, className: "bg-emerald-50 text-emerald-700 border-emerald-300" },
  { value: "solar_farmer",     label: "Solar Farmer",     icon: Sun,      className: "bg-amber-50 text-amber-700 border-amber-300" },
  { value: "community_star",   label: "Community Star",   icon: Trophy,   className: "bg-purple-50 text-purple-700 border-purple-300" },
];

const NONE = "__none__";

export function AwardNatureStarDialog({ targets }: AwardNatureStarDialogProps) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [selectedBadge, setSelectedBadge] = useState<NatureStarBadge | null>(null);
  const [targetId, setTargetId] = useState<string>(NONE);
  const [reason, setReason] = useState("");
  const router = useRouter();
  const supabase = createClient();
  const { session } = useSupabase();

  const users = targets.filter((t) => t.type === "user");
  const farms = targets.filter((t) => t.type === "farm");

  const selectedTarget = targets.find((t) => t.id === targetId);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedBadge) { toast.error("Select a badge type."); return; }
    if (targetId === NONE) { toast.error("Select a recipient."); return; }
    if (!reason.trim()) { toast.error("Provide a reason for the award."); return; }
    if (!session?.user?.id) { toast.error("Not authenticated."); return; }

    setLoading(true);
    const payload: Record<string, unknown> = {
      badge_type:  selectedBadge,
      reason:      reason.trim(),
      awarded_by:  session.user.id,
    };
    if (selectedTarget?.type === "user") {
      payload.recipient_user_id = targetId;
    } else {
      payload.recipient_farm_id = targetId;
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { error } = await (supabase as any).from("nature_stars").insert(payload);
    setLoading(false);

    if (error) {
      toast.error("Failed to award badge: " + error.message);
      return;
    }

    toast.success(`${badges.find((b) => b.value === selectedBadge)?.label} awarded to ${selectedTarget?.name}!`);
    setOpen(false);
    setSelectedBadge(null);
    setTargetId(NONE);
    setReason("");
    router.refresh();
  }

  return (
    <>
      <Button onClick={() => setOpen(true)}>
        <Star className="mr-2 h-4 w-4" />
        Award Badge
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <div className="flex items-center gap-2">
              <Trophy className="h-5 w-5 text-purple-600" />
              <DialogTitle>Award Nature Star</DialogTitle>
            </div>
            <DialogDescription>
              Recognise a community hero — a user or a farm.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Badge selector */}
            <div className="space-y-2">
              <Label>Badge Type <span className="text-red-500">*</span></Label>
              <div className="grid grid-cols-2 gap-2">
                {badges.map((b) => {
                  const Icon = b.icon;
                  return (
                    <button
                      key={b.value}
                      type="button"
                      onClick={() => setSelectedBadge(b.value)}
                      className={cn(
                        "flex items-center gap-2 rounded-lg border px-3 py-2 text-sm font-medium transition-all",
                        selectedBadge === b.value
                          ? cn(b.className, "ring-2 ring-offset-1")
                          : "hover:bg-muted"
                      )}
                    >
                      <Icon className="h-4 w-4 shrink-0" />
                      {b.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Recipient */}
            <div className="space-y-1.5">
              <Label>Recipient <span className="text-red-500">*</span></Label>
              <Select value={targetId} onValueChange={(v) => setTargetId(v ?? NONE)}>
                <SelectTrigger>
                  <SelectValue placeholder="Choose user or farm..." />
                </SelectTrigger>
                <SelectContent>
                  {users.length > 0 && (
                    <>
                      <div className="px-2 py-1.5 text-xs font-semibold text-muted-foreground flex items-center gap-1">
                        <User className="h-3 w-3" /> Users
                      </div>
                      {users.map((u) => (
                        <SelectItem key={u.id} value={u.id}>{u.name}</SelectItem>
                      ))}
                    </>
                  )}
                  {farms.length > 0 && (
                    <>
                      <div className="px-2 py-1.5 text-xs font-semibold text-muted-foreground flex items-center gap-1">
                        <Tractor className="h-3 w-3" /> Farms
                      </div>
                      {farms.map((f) => (
                        <SelectItem key={f.id} value={f.id}>{f.name}</SelectItem>
                      ))}
                    </>
                  )}
                </SelectContent>
              </Select>
            </div>

            {/* Reason */}
            <div className="space-y-1.5">
              <Label htmlFor="award-reason">
                Reason / Citation <span className="text-red-500">*</span>
              </Label>
              <Textarea
                id="award-reason"
                placeholder="e.g. Consistently practices zero-waste farming and has inspired 50+ farmers in the region..."
                rows={3}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
              />
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={loading || !selectedBadge || targetId === NONE}
              >
                {loading ? "Awarding..." : "Award Badge"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
