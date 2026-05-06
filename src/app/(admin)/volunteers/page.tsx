import { AdminHeader } from "@/components/admin/admin-header";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  HandHeart,
  Database,
  CalendarDays,
  Tag,
  Clock,
  CheckCircle2,
} from "lucide-react";

const schema = `CREATE TABLE volunteers (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     uuid REFERENCES public.users(id) ON DELETE CASCADE,
  skills      text[]       DEFAULT '{}',
  bio         text,
  availability text,        -- e.g. "weekends", "full-time"
  hours_contributed integer DEFAULT 0,
  is_active   boolean      DEFAULT true,
  created_at  timestamptz  DEFAULT now(),
  updated_at  timestamptz  DEFAULT now()
);

CREATE TABLE volunteer_events (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  volunteer_id uuid REFERENCES volunteers(id) ON DELETE CASCADE,
  event_id     uuid REFERENCES events(id) ON DELETE CASCADE,
  status       text DEFAULT 'assigned', -- assigned | attended | no_show
  hours        integer,
  notes        text,
  assigned_at  timestamptz DEFAULT now()
);`;

const featureList = [
  { done: false, label: "Volunteer profile — skills, bio, availability" },
  { done: false, label: "Event assignment — link volunteers to events" },
  { done: false, label: "Hours tracking — log contributed time" },
  { done: false, label: "Skill tagging — filter by expertise" },
  { done: false, label: "Attendance marking — attended / no-show" },
];

export default function VolunteersPage() {
  return (
    <>
      <AdminHeader
        title="Volunteers"
        subtitle="Manage volunteer profiles, skills and event assignments"
      />
      <main className="flex-1 p-6 space-y-6">
        {/* Status banner */}
        <div className="flex items-start gap-4 rounded-lg border border-amber-200 bg-amber-50 p-4">
          <Clock className="h-5 w-5 text-amber-600 mt-0.5 shrink-0" />
          <div>
            <p className="text-sm font-semibold text-amber-800">
              Database migration needed
            </p>
            <p className="text-sm text-amber-700 mt-0.5">
              The <code className="font-mono bg-amber-100 px-1 rounded">volunteers</code> and{" "}
              <code className="font-mono bg-amber-100 px-1 rounded">volunteer_events</code> tables
              haven't been added yet. Run migration 004 to unlock this module.
            </p>
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          {/* Schema preview */}
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <Database className="h-4 w-4 text-muted-foreground" />
                <CardTitle className="text-base">Proposed Schema (Migration 004)</CardTitle>
              </div>
              <CardDescription>
                Add these two tables to unlock volunteer management
              </CardDescription>
            </CardHeader>
            <CardContent>
              <pre className="text-xs bg-muted rounded-md p-4 overflow-x-auto leading-relaxed text-muted-foreground whitespace-pre-wrap">
                {schema}
              </pre>
            </CardContent>
          </Card>

          {/* Features to be built */}
          <div className="space-y-4">
            <Card>
              <CardHeader>
                <div className="flex items-center gap-2">
                  <HandHeart className="h-4 w-4 text-muted-foreground" />
                  <CardTitle className="text-base">Module Features</CardTitle>
                </div>
              </CardHeader>
              <CardContent>
                <ul className="space-y-3">
                  {featureList.map((f) => (
                    <li key={f.label} className="flex items-center gap-3 text-sm">
                      {f.done ? (
                        <CheckCircle2 className="h-4 w-4 text-green-600 shrink-0" />
                      ) : (
                        <div className="h-4 w-4 rounded-full border-2 border-muted-foreground/30 shrink-0" />
                      )}
                      <span className={f.done ? "text-foreground" : "text-muted-foreground"}>
                        {f.label}
                      </span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <div className="flex items-center gap-2">
                  <Tag className="h-4 w-4 text-muted-foreground" />
                  <CardTitle className="text-base">Skill Tag System</CardTitle>
                </div>
                <CardDescription>
                  Uses the existing <code className="font-mono text-xs">tags</code> table —
                  admin can assign skill tags (e.g. "organic farming", "permaculture") to volunteers.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex flex-wrap gap-2">
                  {["Organic Farming", "Permaculture", "Seed Saving", "Water Harvesting",
                    "Composting", "Natural Building", "Foraging", "Beekeeping"].map((tag) => (
                    <Badge key={tag} variant="outline" className="text-xs">{tag}</Badge>
                  ))}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <div className="flex items-center gap-2">
                  <CalendarDays className="h-4 w-4 text-muted-foreground" />
                  <CardTitle className="text-base">Event Assignment</CardTitle>
                </div>
                <CardDescription>
                  Volunteers can be assigned to events (from the Events module).
                  The <code className="font-mono text-xs">volunteer_events</code> join table
                  tracks assignment status and hours contributed per event.
                </CardDescription>
              </CardHeader>
            </Card>
          </div>
        </div>
      </main>
    </>
  );
}
