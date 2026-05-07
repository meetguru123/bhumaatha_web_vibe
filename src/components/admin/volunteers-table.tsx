"use client";

import { useState } from "react";
import { Volunteer } from "@/types/database";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import {
  Search,
  ChevronRight,
  HandHeart,
  Clock,
  User,
  CalendarDays,
  Tag,
  ToggleLeft,
  ToggleRight,
  Tractor,
  PlusCircle,
  Wifi,
  MapPin,
  Blend,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { toast } from "sonner";
import { formatDistanceToNow } from "@/lib/utils";
import { cn } from "@/lib/utils";
import { AssignVolunteerDialog, FarmOption, EventOption } from "./assign-volunteer-dialog";
export type { FarmOption, EventOption };

export interface VolunteerWithMeta extends Volunteer {
  user_name?:   string | null;
  user_phone?:  string | null;
  tags?:        string[];
  event_count?: number;
  farm_count?:  number;
}

const AVAILABILITY_ICON: Record<string, React.ReactNode> = {
  online:  <Wifi    className="h-3 w-3" />,
  offline: <MapPin  className="h-3 w-3" />,
  hybrid:  <Blend   className="h-3 w-3" />,
};

function VolunteerDetailSheet({
  volunteer,
  open,
  onClose,
  onToggleActive,
  farms,
  events,
}: {
  volunteer:      VolunteerWithMeta | null;
  open:           boolean;
  onClose:        () => void;
  onToggleActive: (id: string, active: boolean) => void;
  farms:          FarmOption[];
  events:         EventOption[];
}) {
  const [loading, setLoading] = useState(false);
  const [assignOpen, setAssignOpen] = useState(false);
  const supabase = createClient();

  if (!volunteer) return null;

  async function toggleActive() {
    if (!volunteer) return;
    setLoading(true);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { error } = await (supabase as any)
      .from("volunteers")
      .update({ is_active: !volunteer.is_active })
      .eq("id", volunteer.id);
    setLoading(false);
    if (error) { toast.error("Failed to update."); return; }
    toast.success(!volunteer.is_active ? "Volunteer activated." : "Volunteer deactivated.");
    onToggleActive(volunteer.id, !volunteer.is_active);
    onClose();
  }

  return (
    <Sheet open={open} onOpenChange={(o) => !o && onClose()}>
      <SheetContent className="w-full sm:max-w-lg overflow-y-auto">
        <SheetHeader>
          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-rose-50 border border-rose-100">
                  <HandHeart className="h-4 w-4 text-rose-600" />
                </div>
                <SheetTitle>{volunteer.user_name ?? "Volunteer"}</SheetTitle>
              </div>
              <SheetDescription className="mt-1 ml-11">
                Joined {formatDistanceToNow(new Date(volunteer.created_at))} ago
              </SheetDescription>
            </div>
            <Badge className={cn(
              volunteer.is_active
                ? "bg-green-50 text-green-700 border-green-200"
                : "bg-gray-100 text-gray-500"
            )}>
              {volunteer.is_active ? "Active" : "Inactive"}
            </Badge>
          </div>
        </SheetHeader>

        <div className="mt-6 space-y-5">
          {/* Stats */}
          <div className="grid grid-cols-3 gap-3">
            <div className="rounded-lg border p-3 text-center">
              <p className="text-2xl font-bold">{volunteer.hours_contributed}</p>
              <p className="text-xs text-muted-foreground mt-0.5">Hours</p>
            </div>
            <div className="rounded-lg border p-3 text-center">
              <p className="text-2xl font-bold">{volunteer.event_count ?? 0}</p>
              <p className="text-xs text-muted-foreground mt-0.5">Events</p>
            </div>
            <div className="rounded-lg border p-3 text-center">
              <p className="text-2xl font-bold">{volunteer.farm_count ?? 0}</p>
              <p className="text-xs text-muted-foreground mt-0.5">Farms</p>
            </div>
          </div>

          {/* Details */}
          <div className="space-y-3">
            {volunteer.user_phone && (
              <div className="space-y-0.5">
                <div className="flex items-center gap-1.5 text-muted-foreground">
                  <User className="h-3.5 w-3.5" />
                  <span className="text-xs uppercase tracking-wider font-medium">Phone</span>
                </div>
                <p className="text-sm pl-5">{volunteer.user_phone}</p>
              </div>
            )}
            {volunteer.availability && (
              <div className="space-y-0.5">
                <div className="flex items-center gap-1.5 text-muted-foreground">
                  <CalendarDays className="h-3.5 w-3.5" />
                  <span className="text-xs uppercase tracking-wider font-medium">Availability</span>
                </div>
                <p className="text-sm pl-5 capitalize flex items-center gap-1.5">
                  {AVAILABILITY_ICON[volunteer.availability]}
                  {volunteer.availability}
                </p>
              </div>
            )}
            {volunteer.bio && (
              <div className="space-y-0.5">
                <div className="flex items-center gap-1.5 text-muted-foreground">
                  <User className="h-3.5 w-3.5" />
                  <span className="text-xs uppercase tracking-wider font-medium">Bio</span>
                </div>
                <p className="text-sm pl-5 leading-relaxed">{volunteer.bio}</p>
              </div>
            )}
            {(volunteer.tags ?? []).length > 0 && (
              <div className="space-y-1.5">
                <div className="flex items-center gap-1.5 text-muted-foreground">
                  <Tag className="h-3.5 w-3.5" />
                  <span className="text-xs uppercase tracking-wider font-medium">Skills</span>
                </div>
                <div className="flex flex-wrap gap-1.5 pl-5">
                  {(volunteer.tags ?? []).map((tag) => (
                    <Badge key={tag} variant="outline" className="text-xs capitalize">
                      {tag.replace(/_/g, " ")}
                    </Badge>
                  ))}
                </div>
              </div>
            )}
          </div>

          <Button
            className="w-full bg-rose-600 hover:bg-rose-700 text-white"
            onClick={() => setAssignOpen(true)}
          >
            <PlusCircle className="mr-2 h-4 w-4" />Assign to Farm or Event
          </Button>

          <Button
            className={cn(
              "w-full",
              volunteer.is_active
                ? "border border-gray-200 text-gray-700 bg-gray-50 hover:bg-gray-100"
                : "bg-green-600 hover:bg-green-700 text-white"
            )}
            onClick={toggleActive}
            disabled={loading}
          >
            {volunteer.is_active
              ? <><ToggleLeft className="mr-2 h-4 w-4" />Deactivate Volunteer</>
              : <><ToggleRight className="mr-2 h-4 w-4" />Activate Volunteer</>
            }
          </Button>
        </div>
      </SheetContent>

      <AssignVolunteerDialog
        volunteerId={volunteer.id}
        volunteerName={volunteer.user_name ?? "Volunteer"}
        farms={farms}
        events={events}
        open={assignOpen}
        onOpenChange={setAssignOpen}
        onAssigned={() => { /* counts updated on next page load */ }}
      />
    </Sheet>
  );
}

interface Props {
  initialData: VolunteerWithMeta[];
  farms:       FarmOption[];
  events:      EventOption[];
}

export function VolunteersTable({ initialData, farms, events }: Props) {
  const [volunteers, setVolunteers] = useState<VolunteerWithMeta[]>(initialData);
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<VolunteerWithMeta | null>(null);

  const filtered = volunteers.filter(
    (v) =>
      !search ||
      v.user_name?.toLowerCase().includes(search.toLowerCase()) ||
      v.availability?.toLowerCase().includes(search.toLowerCase()) ||
      (v.tags ?? []).some((t) => t.toLowerCase().includes(search.toLowerCase()))
  );

  function handleToggleActive(id: string, active: boolean) {
    setVolunteers((prev) => prev.map((v) => v.id === id ? { ...v, is_active: active } : v));
  }

  return (
    <>
      <div className="space-y-4">
        <div className="flex gap-3 items-center">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search by name, skill or availability..."
              className="pl-8"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div className="text-sm text-muted-foreground">{filtered.length} of {volunteers.length}</div>
        </div>

        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Volunteer</TableHead>
                <TableHead>Skills</TableHead>
                <TableHead>Availability</TableHead>
                <TableHead>Hours</TableHead>
                <TableHead>Events</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Since</TableHead>
                <TableHead className="w-8"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} className="text-center py-16 text-muted-foreground">
                    {volunteers.length === 0 ? "No volunteers registered yet." : "No volunteers match the search."}
                  </TableCell>
                </TableRow>
              ) : (
                filtered.map((v) => (
                  <TableRow
                    key={v.id}
                    className="cursor-pointer hover:bg-muted/40"
                    onClick={() => setSelected(v)}
                  >
                    <TableCell>
                      <div className="flex items-center gap-2.5">
                        <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-rose-50 border border-rose-100">
                          <HandHeart className="h-3.5 w-3.5 text-rose-600" />
                        </div>
                        <div>
                          <p className="text-sm font-medium">{v.user_name ?? "Unknown"}</p>
                          {v.user_phone && (
                            <p className="text-xs text-muted-foreground">{v.user_phone}</p>
                          )}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-wrap gap-1">
                        {(v.tags ?? []).slice(0, 2).map((tag) => (
                          <Badge key={tag} variant="outline" className="text-xs capitalize">
                            {tag.replace(/_/g, " ")}
                          </Badge>
                        ))}
                        {(v.tags ?? []).length > 2 && (
                          <Badge variant="outline" className="text-xs">+{(v.tags ?? []).length - 2}</Badge>
                        )}
                        {(v.tags ?? []).length === 0 && (
                          <span className="text-xs text-muted-foreground">—</span>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      {v.availability ? (
                        <span className="flex items-center gap-1.5 text-sm text-muted-foreground capitalize">
                          {AVAILABILITY_ICON[v.availability]}
                          {v.availability}
                        </span>
                      ) : <span className="text-sm text-muted-foreground">—</span>}
                    </TableCell>
                    <TableCell>
                      <span className="flex items-center gap-1 text-sm">
                        <Clock className="h-3.5 w-3.5 text-muted-foreground" />
                        {v.hours_contributed}h
                      </span>
                    </TableCell>
                    <TableCell className="text-sm">{v.event_count ?? 0}</TableCell>
                    <TableCell>
                      <Badge className={cn(
                        v.is_active
                          ? "bg-green-50 text-green-700 border-green-200 hover:bg-green-50"
                          : "bg-gray-100 text-gray-500 hover:bg-gray-100"
                      )}>
                        {v.is_active ? "Active" : "Inactive"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {formatDistanceToNow(new Date(v.created_at))}
                    </TableCell>
                    <TableCell>
                      <ChevronRight className="h-4 w-4 text-muted-foreground" />
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </div>

      <VolunteerDetailSheet
        volunteer={selected}
        open={!!selected}
        onClose={() => setSelected(null)}
        onToggleActive={handleToggleActive}
        farms={farms}
        events={events}
      />
    </>
  );
}
