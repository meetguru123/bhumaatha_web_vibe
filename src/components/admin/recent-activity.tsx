import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { createClient } from "@/lib/supabase/server";
import { Farm, Event } from "@/types/database";
import { formatDistanceToNow } from "@/lib/utils";

async function getRecentData() {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const supabase = (await createClient()) as any;

  const [{ data: recentFarms }, { data: recentEvents }] = await Promise.all([
    supabase
      .from("farms")
      .select("id, name, verification_status, created_at")
      .order("created_at", { ascending: false })
      .limit(5),
    supabase
      .from("events")
      .select("id, name, start_date, created_at")
      .order("created_at", { ascending: false })
      .limit(5),
  ]);

  return {
    recentFarms: (recentFarms ?? []) as Pick<
      Farm,
      "id" | "name" | "verification_status" | "created_at"
    >[],
    recentEvents: (recentEvents ?? []) as Pick<
      Event,
      "id" | "name" | "start_date" | "created_at"
    >[],
  };
}

const statusColors: Record<
  string,
  "default" | "secondary" | "destructive" | "outline"
> = {
  approved: "default",
  pending: "secondary",
  rejected: "destructive",
};

export async function RecentActivity() {
  const { recentFarms, recentEvents } = await getRecentData();

  return (
    <div className="grid gap-4 md:grid-cols-2">
      {/* Recent Farm Registrations */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium">
            Recent Farm Registrations
          </CardTitle>
          <CardDescription className="text-xs">
            Latest farms awaiting or recently verified
          </CardDescription>
        </CardHeader>
        <CardContent>
          {recentFarms.length === 0 ? (
            <p className="text-sm text-muted-foreground py-4 text-center">
              No farms registered yet.
            </p>
          ) : (
            <div className="space-y-3">
              {recentFarms.map((farm) => (
                <div
                  key={farm.id}
                  className="flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium truncate">{farm.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {formatDistanceToNow(new Date(farm.created_at))}
                    </p>
                  </div>
                  <Badge
                    variant={statusColors[farm.verification_status] ?? "outline"}
                    className="capitalize shrink-0"
                  >
                    {farm.verification_status}
                  </Badge>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Recent Events */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium">Upcoming Events</CardTitle>
          <CardDescription className="text-xs">
            Recently created events on the platform
          </CardDescription>
        </CardHeader>
        <CardContent>
          {recentEvents.length === 0 ? (
            <p className="text-sm text-muted-foreground py-4 text-center">
              No events created yet.
            </p>
          ) : (
            <div className="space-y-3">
              {recentEvents.map((event) => (
                <div
                  key={event.id}
                  className="flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium truncate">{event.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {new Date(event.start_date).toLocaleDateString("en-IN", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })}
                    </p>
                  </div>
                  <Badge variant="outline" className="capitalize shrink-0 text-xs">
                    Event
                  </Badge>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
