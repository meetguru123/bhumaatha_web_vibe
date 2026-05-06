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
  Star,
  Database,
  Trophy,
  Tractor,
  User,
  Clock,
  CheckCircle2,
  Leaf,
  Droplets,
  Sprout,
  TreePine,
  Sun,
} from "lucide-react";

const schema = `CREATE TABLE nature_stars (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  recipient_user_id  uuid REFERENCES public.users(id),
  recipient_farm_id  uuid REFERENCES farms(id),
  badge_type  text NOT NULL,  -- see badge types below
  reason      text,
  awarded_by  uuid REFERENCES public.users(id),  -- admin
  awarded_at  timestamptz DEFAULT now(),
  is_active   boolean DEFAULT true,
  created_at  timestamptz DEFAULT now()
  -- Note: recipient_user_id OR recipient_farm_id, not both
);`;

const badgeTypes = [
  { icon: Leaf, label: "Green Champion", color: "text-green-700 bg-green-50 border-green-200" },
  { icon: Droplets, label: "Water Guardian", color: "text-blue-700 bg-blue-50 border-blue-200" },
  { icon: Sprout, label: "Seed Saver Hero", color: "text-teal-700 bg-teal-50 border-teal-200" },
  { icon: TreePine, label: "Forest Keeper", color: "text-emerald-700 bg-emerald-50 border-emerald-200" },
  { icon: Sun, label: "Solar Farmer", color: "text-amber-700 bg-amber-50 border-amber-200" },
  { icon: Trophy, label: "Community Star", color: "text-purple-700 bg-purple-50 border-purple-200" },
];

const featureList = [
  { done: false, label: "Award badge to a user or farm" },
  { done: false, label: "Choose from predefined badge types" },
  { done: false, label: "Write custom award reason / citation" },
  { done: false, label: "Badge gallery — public recognition wall" },
  { done: false, label: "Revoke badge with reason" },
  { done: false, label: "Badge history per user/farm" },
];

export default function NatureStarsPage() {
  return (
    <>
      <AdminHeader
        title="Nature Stars"
        subtitle="Award badges to farms, individuals and community heroes"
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
              The <code className="font-mono bg-amber-100 px-1 rounded">nature_stars</code> table
              hasn't been added yet. Run migration 004 to unlock badge awarding.
            </p>
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          {/* Schema */}
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <Database className="h-4 w-4 text-muted-foreground" />
                <CardTitle className="text-base">Proposed Schema (Migration 004)</CardTitle>
              </div>
              <CardDescription>
                One table supports both user badges and farm badges
              </CardDescription>
            </CardHeader>
            <CardContent>
              <pre className="text-xs bg-muted rounded-md p-4 overflow-x-auto leading-relaxed text-muted-foreground whitespace-pre-wrap">
                {schema}
              </pre>
            </CardContent>
          </Card>

          <div className="space-y-4">
            {/* Badge types */}
            <Card>
              <CardHeader>
                <div className="flex items-center gap-2">
                  <Star className="h-4 w-4 text-muted-foreground" />
                  <CardTitle className="text-base">Badge Types</CardTitle>
                </div>
                <CardDescription>
                  Pre-defined badges — admin selects type and writes a custom reason
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 gap-2">
                  {badgeTypes.map(({ icon: Icon, label, color }) => (
                    <div
                      key={label}
                      className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium ${color}`}
                    >
                      <Icon className="h-3.5 w-3.5 shrink-0" />
                      {label}
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Recipients */}
            <Card>
              <CardHeader>
                <div className="flex items-center gap-2">
                  <Trophy className="h-4 w-4 text-muted-foreground" />
                  <CardTitle className="text-base">Who Can Receive</CardTitle>
                </div>
              </CardHeader>
              <CardContent className="space-y-2">
                <div className="flex items-center gap-2 text-sm">
                  <User className="h-4 w-4 text-blue-600" />
                  <span>Individual users (farmers, volunteers, experts, seed savers)</span>
                </div>
                <div className="flex items-center gap-2 text-sm">
                  <Tractor className="h-4 w-4 text-green-600" />
                  <span>Registered farms (verified farms only)</span>
                </div>
              </CardContent>
            </Card>

            {/* Feature list */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Module Features</CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2">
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
          </div>
        </div>
      </main>
    </>
  );
}
