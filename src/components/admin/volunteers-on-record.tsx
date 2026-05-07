"use client";

/**
 * Displays the list of volunteers assigned to a farm or event.
 * Fetched client-side when the parent sheet/dialog opens.
 */

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Badge } from "@/components/ui/badge";
import { HandHeart, Wifi, MapPin, Blend, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

interface VolunteerEntry {
  name:         string;
  phone:        string | null;
  availability: string | null;
  status:       string;
  notes:        string | null;
}

const AVAILABILITY_ICON: Record<string, React.ReactNode> = {
  online:  <Wifi   className="h-3 w-3" />,
  offline: <MapPin className="h-3 w-3" />,
  hybrid:  <Blend  className="h-3 w-3" />,
};

const STATUS_CLASS: Record<string, string> = {
  assigned: "bg-blue-50 text-blue-700 border-blue-200",
  attended: "bg-green-50 text-green-700 border-green-200",
  no_show:  "bg-red-50 text-red-600 border-red-200",
};

interface Props {
  farmId?:  string;
  eventId?: string;
}

export function VolunteersOnRecord({ farmId, eventId }: Props) {
  const [volunteers, setVolunteers] = useState<VolunteerEntry[]>([]);
  const [loading, setLoading]       = useState(true);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setVolunteers([]);

    async function load() {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const supabase = createClient() as any;
      let rows: Array<{
        volunteer_id: string;
        status: string;
        notes: string | null;
        volunteers: {
          availability: string | null;
          user_id: string;
        } | null;
      }> = [];

      if (farmId) {
        const { data } = await supabase
          .from("volunteer_farms")
          .select("volunteer_id, status, notes, volunteers(availability, user_id)")
          .eq("farm_id", farmId);
        rows = data ?? [];
      } else if (eventId) {
        const { data } = await supabase
          .from("volunteer_events")
          .select("volunteer_id, status, notes, volunteers(availability, user_id)")
          .eq("event_id", eventId);
        rows = data ?? [];
      }

      if (rows.length === 0) {
        if (!cancelled) { setVolunteers([]); setLoading(false); }
        return;
      }

      const userIds = rows.map((r) => r.volunteers?.user_id).filter(Boolean) as string[];
      const { data: users } = await supabase
        .from("users")
        .select("id, first_name, last_name, username, phone")
        .in("id", userIds);

      const userMap: Record<string, { name: string; phone: string | null }> = {};
      for (const u of (users ?? []) as Array<{
        id: string; first_name: string | null; last_name: string | null;
        username: string | null; phone: string | null;
      }>) {
        const parts = [u.first_name, u.last_name].filter(Boolean);
        userMap[u.id] = {
          name:  parts.length > 0 ? parts.join(" ") : (u.username ?? "Unknown"),
          phone: u.phone,
        };
      }

      const entries: VolunteerEntry[] = rows.map((r) => {
        const uid = r.volunteers?.user_id ?? "";
        return {
          name:         userMap[uid]?.name  ?? "Unknown",
          phone:        userMap[uid]?.phone ?? null,
          availability: r.volunteers?.availability ?? null,
          status:       r.status,
          notes:        r.notes,
        };
      });

      if (!cancelled) { setVolunteers(entries); setLoading(false); }
    }

    load();
    return () => { cancelled = true; };
  }, [farmId, eventId]);

  return (
    <div className="space-y-2">
      <p className="text-xs text-muted-foreground uppercase tracking-wider font-semibold flex items-center gap-1.5">
        <HandHeart className="h-3.5 w-3.5" />
        Volunteers ({loading ? "…" : volunteers.length})
      </p>

      {loading ? (
        <div className="flex items-center gap-2 py-3 text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" />
          <span className="text-sm">Loading volunteers…</span>
        </div>
      ) : volunteers.length === 0 ? (
        <p className="text-sm text-muted-foreground py-2">No volunteers assigned yet.</p>
      ) : (
        <div className="divide-y rounded-md border overflow-hidden">
          {volunteers.map((v, i) => (
            <div key={i} className="flex items-center justify-between gap-3 px-3 py-2.5 bg-background hover:bg-muted/40 transition-colors">
              <div className="min-w-0">
                <p className="text-sm font-medium truncate">{v.name}</p>
                {v.phone && (
                  <p className="text-xs text-muted-foreground">{v.phone}</p>
                )}
                {v.notes && (
                  <p className="text-xs text-muted-foreground italic mt-0.5 line-clamp-1">{v.notes}</p>
                )}
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {v.availability && (
                  <span className="flex items-center gap-1 text-xs text-muted-foreground capitalize">
                    {AVAILABILITY_ICON[v.availability]}
                    {v.availability}
                  </span>
                )}
                <Badge className={cn("text-xs capitalize border", STATUS_CLASS[v.status] ?? "bg-gray-100 text-gray-600")}>
                  {v.status.replace("_", " ")}
                </Badge>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
