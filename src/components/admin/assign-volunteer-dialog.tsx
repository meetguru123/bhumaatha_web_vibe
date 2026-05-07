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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Tractor, CalendarDays } from "lucide-react";
import { toast } from "sonner";

export interface FarmOption  { id: string; name: string }
export interface EventOption { id: string; name: string }

interface Props {
  volunteerId:   string;
  volunteerName: string;
  farms:         FarmOption[];
  events:        EventOption[];
  open:          boolean;
  onOpenChange:  (open: boolean) => void;
  onAssigned:    (type: "farm" | "event") => void;
}

const NONE = "__none__";

export function AssignVolunteerDialog({
  volunteerId, volunteerName, farms, events, open, onOpenChange, onAssigned,
}: Props) {
  const [tab, setTab]       = useState<"farm" | "event">("farm");
  const [farmId, setFarmId] = useState(NONE);
  const [eventId, setEventId] = useState(NONE);
  const [notes, setNotes]   = useState("");
  const [loading, setLoading] = useState(false);

  function reset() {
    setFarmId(NONE);
    setEventId(NONE);
    setNotes("");
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const targetId = tab === "farm" ? farmId : eventId;
    if (!targetId || targetId === NONE) {
      toast.error(`Please select a ${tab}.`);
      return;
    }

    setLoading(true);
    try {
      const body = tab === "farm"
        ? { farm_id: targetId,  notes: notes.trim() || undefined }
        : { event_id: targetId, notes: notes.trim() || undefined };

      const res = await fetch(
        `/api/admin/volunteers/${volunteerId}?action=${tab}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        }
      );
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Request failed");

      toast.success(`${volunteerName} assigned to ${tab} successfully.`);
      onAssigned(tab);
      onOpenChange(false);
      reset();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Assignment failed.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) reset(); onOpenChange(o); }}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Assign Volunteer</DialogTitle>
          <DialogDescription>
            Assign <span className="font-medium text-foreground">{volunteerName}</span> to a farm or event.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <Tabs value={tab} onValueChange={(v) => setTab(v as "farm" | "event")}>
            <TabsList className="w-full">
              <TabsTrigger value="farm"  className="flex-1 gap-1.5">
                <Tractor className="h-3.5 w-3.5" />Farm
              </TabsTrigger>
              <TabsTrigger value="event" className="flex-1 gap-1.5">
                <CalendarDays className="h-3.5 w-3.5" />Event
              </TabsTrigger>
            </TabsList>

            <TabsContent value="farm" className="mt-3 space-y-3">
              <div className="space-y-1.5">
                <Label htmlFor="farm-select">Farm <span className="text-destructive">*</span></Label>
                <Select value={farmId} onValueChange={(v) => setFarmId(v ?? NONE)}>
                  <SelectTrigger id="farm-select">
                    <SelectValue placeholder="Select a farm…" />
                  </SelectTrigger>
                  <SelectContent>
                    {farms.length === 0 ? (
                      <SelectItem value={NONE} disabled>No active farms available</SelectItem>
                    ) : (
                      farms.map((f) => (
                        <SelectItem key={f.id} value={f.id}>{f.name}</SelectItem>
                      ))
                    )}
                  </SelectContent>
                </Select>
              </div>
            </TabsContent>

            <TabsContent value="event" className="mt-3 space-y-3">
              <div className="space-y-1.5">
                <Label htmlFor="event-select">Event <span className="text-destructive">*</span></Label>
                <Select value={eventId} onValueChange={(v) => setEventId(v ?? NONE)}>
                  <SelectTrigger id="event-select">
                    <SelectValue placeholder="Select an event…" />
                  </SelectTrigger>
                  <SelectContent>
                    {events.length === 0 ? (
                      <SelectItem value={NONE} disabled>No active events available</SelectItem>
                    ) : (
                      events.map((ev) => (
                        <SelectItem key={ev.id} value={ev.id}>{ev.name}</SelectItem>
                      ))
                    )}
                  </SelectContent>
                </Select>
              </div>
            </TabsContent>
          </Tabs>

          <div className="space-y-1.5">
            <Label htmlFor="notes">Notes (optional)</Label>
            <Textarea
              id="notes"
              placeholder="Any notes about this assignment…"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={2}
            />
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={loading}>
              Cancel
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? "Assigning…" : "Assign"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
