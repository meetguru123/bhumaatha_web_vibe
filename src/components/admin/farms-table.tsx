"use client";

import { useState } from "react";
import { FarmWithOwner, VerificationStatus } from "@/types/database";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Search,
  MapPin,
  Phone,
  User,
  Ruler,
  CalendarDays,
  CheckCircle,
  XCircle,
  Clock,
  Tractor,
  BedDouble,
  Beef,
  Image as ImageIcon,
  ExternalLink,
  ChevronRight,
  ChevronLeft,
  ToggleLeft,
  ToggleRight,
} from "lucide-react";
import { EditFarmDialog } from "@/components/admin/edit-farm-dialog";
import { UserOption } from "@/components/admin/create-farm-dialog";
import { VolunteersOnRecord } from "@/components/admin/volunteers-on-record";
import { createClient } from "@/lib/supabase/client";
import { toast } from "sonner";
import { formatDistanceToNow } from "@/lib/utils";
import { cn } from "@/lib/utils";

const PAGE_SIZE = 20;

// ── Status helpers ─────────────────────────────────────────────────────────────

const statusConfig: Record<
  VerificationStatus,
  { label: string; icon: React.ElementType; className: string }
> = {
  pending:  { label: "Pending",  icon: Clock,        className: "bg-amber-50 text-amber-700 border-amber-200" },
  approved: { label: "Approved", icon: CheckCircle,  className: "bg-green-50 text-green-700 border-green-200" },
  rejected: { label: "Rejected", icon: XCircle,      className: "bg-red-50 text-red-700 border-red-200" },
};

function StatusBadge({ status }: { status: VerificationStatus }) {
  const cfg = statusConfig[status];
  const Icon = cfg.icon;
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium", cfg.className)}>
      <Icon className="h-3 w-3" />
      {cfg.label}
    </span>
  );
}

function ActiveBadge({ active }: { active: boolean }) {
  return (
    <span className={cn(
      "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium",
      active
        ? "bg-emerald-50 text-emerald-700 border-emerald-200"
        : "bg-slate-50 text-slate-500 border-slate-200"
    )}>
      {active ? <ToggleRight className="h-3 w-3" /> : <ToggleLeft className="h-3 w-3" />}
      {active ? "Active" : "Inactive"}
    </span>
  );
}

// ── Farm Detail Sheet ─────────────────────────────────────────────────────────

function FarmDetailSheet({
  farm,
  users,
  open,
  onClose,
  onStatusChange,
  onActiveChange,
  onEdit,
}: {
  farm: FarmWithOwner | null;
  users: UserOption[];
  open: boolean;
  onClose: () => void;
  onStatusChange: (id: string, status: VerificationStatus, reason?: string) => void;
  onActiveChange: (id: string, active: boolean) => void;
  onEdit: (updated: FarmWithOwner) => void;
}) {
  const [rejectDialogOpen, setRejectDialogOpen] = useState(false);
  const [rejectReason, setRejectReason] = useState("");
  const [loading, setLoading] = useState(false);
  const supabase = createClient();

  if (!farm) return null;

  async function handleApprove() {
    if (!farm) return;
    setLoading(true);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { error } = await (supabase as any)
      .from("farms")
      .update({ verification_status: "approved", rejection_reason: null })
      .eq("id", farm.id);
    setLoading(false);
    if (error) { toast.error("Failed to approve farm."); return; }
    toast.success(`${farm.name} approved.`);
    onStatusChange(farm.id, "approved");
    onClose();
  }

  async function handleReject() {
    if (!farm || !rejectReason.trim()) { toast.error("Please provide a rejection reason."); return; }
    setLoading(true);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { error } = await (supabase as any)
      .from("farms")
      .update({ verification_status: "rejected", rejection_reason: rejectReason.trim() })
      .eq("id", farm.id);
    setLoading(false);
    if (error) { toast.error("Failed to reject farm."); return; }
    toast.success(`${farm.name} rejected.`);
    onStatusChange(farm.id, "rejected", rejectReason.trim());
    setRejectDialogOpen(false);
    setRejectReason("");
    onClose();
  }

  async function handleToggleActive() {
    if (!farm) return;
    const next = !farm.is_active;
    setLoading(true);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { error } = await (supabase as any)
      .from("farms")
      .update({ is_active: next })
      .eq("id", farm.id);
    setLoading(false);
    if (error) { toast.error("Failed to update farm."); return; }
    toast.success(`${farm.name} ${next ? "activated" : "deactivated"}.`);
    onActiveChange(farm.id, next);
  }

  const photos = farm.photo ?? [];

  return (
    <>
      <Sheet open={open} onOpenChange={(o) => !o && onClose()}>
        <SheetContent className="w-full sm:max-w-2xl overflow-y-auto p-0">
          {/* Photos strip */}
          <div className="h-52 bg-muted flex overflow-x-auto gap-1 shrink-0">
            {photos.length === 0 ? (
              <div className="flex-1 flex items-center justify-center text-muted-foreground gap-2">
                <ImageIcon className="h-8 w-8" />
                <span className="text-sm">No photos uploaded</span>
              </div>
            ) : (
              photos.map((url, i) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img key={i} src={url} alt={`Farm photo ${i + 1}`} className="h-full w-auto object-cover shrink-0" />
              ))
            )}
          </div>

          <div className="p-6 space-y-5">
            {/* Header */}
            <SheetHeader className="p-0">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <SheetTitle className="text-xl">{farm.name}</SheetTitle>
                  <SheetDescription className="mt-1">
                    Registered {formatDistanceToNow(new Date(farm.created_at))} ago
                  </SheetDescription>
                </div>
                <div className="flex items-center gap-2 shrink-0 flex-wrap justify-end">
                  <StatusBadge status={farm.verification_status} />
                  <ActiveBadge active={farm.is_active} />
                  <EditFarmDialog
                    farm={farm}
                    users={users}
                    onSaved={(updated) => {
                      onEdit(updated);
                      onClose();
                    }}
                  />
                </div>
              </div>
            </SheetHeader>

            {/* Rejection reason */}
            {farm.verification_status === "rejected" && farm.rejection_reason && (
              <div className="rounded-md bg-red-50 border border-red-200 p-3">
                <p className="text-xs font-semibold text-red-700 mb-1">Rejection Reason</p>
                <p className="text-sm text-red-600">{farm.rejection_reason}</p>
              </div>
            )}

            {/* Description */}
            {farm.description && (
              <div>
                <p className="text-xs text-muted-foreground uppercase tracking-wider font-semibold mb-1.5">About</p>
                <p className="text-sm leading-relaxed">{farm.description}</p>
              </div>
            )}

            {/* Details grid */}
            <div className="grid grid-cols-2 gap-4">
              <DetailItem icon={User}        label="Primary Owner"   value={farm.owner1_name ?? farm.owner1} />
              {farm.owner2 && (
                <DetailItem icon={User}      label="Secondary Owner" value={farm.owner2_name ?? farm.owner2} />
              )}
              {farm.area_in_acres && (
                <DetailItem icon={Ruler}     label="Area"            value={`${farm.area_in_acres} acres`} />
              )}
              {farm.founder_date && (
                <DetailItem icon={CalendarDays} label="Founded"      value={new Date(farm.founder_date).toLocaleDateString("en-IN", { month: "long", year: "numeric" })} />
              )}
              {farm.phone1 && (
                <DetailItem icon={Phone}     label="Phone 1"         value={farm.phone1} />
              )}
              {farm.phone2 && (
                <DetailItem icon={Phone}     label="Phone 2"         value={farm.phone2} />
              )}
              {farm.address && (
                <DetailItem icon={MapPin}    label="Address"         value={farm.address} span2 />
              )}
            </div>

            {/* Features */}
            <div>
              <p className="text-xs text-muted-foreground uppercase tracking-wider font-semibold mb-2">Features</p>
              <div className="flex flex-wrap gap-2">
                <FeatureBadge icon={Beef}     label="Cattle"     active={farm.is_cattle} />
                <FeatureBadge icon={BedDouble} label="Farm Stay"  active={farm.is_stay} />
                {farm.lat && farm.long && (
                  <a
                    href={`https://www.google.com/maps?q=${farm.lat},${farm.long}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-full border px-3 py-1 text-xs font-medium hover:bg-muted transition-colors"
                  >
                    <MapPin className="h-3.5 w-3.5" />View on Map
                    <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </div>
            </div>

            {/* Volunteers */}
            <VolunteersOnRecord farmId={farm.id} />

            {/* Verification Actions */}
            {farm.verification_status === "pending" && (
              <div className="flex gap-3 pt-2">
                <Button className="flex-1 bg-green-600 hover:bg-green-700 text-white" onClick={handleApprove} disabled={loading}>
                  <CheckCircle className="mr-2 h-4 w-4" />Approve Farm
                </Button>
                <Button variant="outline" className="flex-1 border-red-200 text-red-600 hover:bg-red-50" onClick={() => setRejectDialogOpen(true)} disabled={loading}>
                  <XCircle className="mr-2 h-4 w-4" />Reject
                </Button>
              </div>
            )}
            {farm.verification_status === "approved" && (
              <Button variant="outline" className="w-full border-red-200 text-red-600 hover:bg-red-50" onClick={() => setRejectDialogOpen(true)} disabled={loading}>
                <XCircle className="mr-2 h-4 w-4" />Revoke Approval
              </Button>
            )}
            {farm.verification_status === "rejected" && (
              <Button className="w-full bg-green-600 hover:bg-green-700 text-white" onClick={handleApprove} disabled={loading}>
                <CheckCircle className="mr-2 h-4 w-4" />Approve Anyway
              </Button>
            )}

            {/* Activate / Deactivate */}
            <Button
              variant="outline"
              className={cn(
                "w-full",
                farm.is_active
                  ? "border-slate-200 text-slate-600 hover:bg-slate-50"
                  : "border-emerald-200 text-emerald-700 hover:bg-emerald-50"
              )}
              onClick={handleToggleActive}
              disabled={loading}
            >
              {farm.is_active ? (
                <><ToggleLeft className="mr-2 h-4 w-4" />Deactivate Farm</>
              ) : (
                <><ToggleRight className="mr-2 h-4 w-4" />Activate Farm</>
              )}
            </Button>
          </div>
        </SheetContent>
      </Sheet>

      {/* Reject / Revoke dialog */}
      <Dialog open={rejectDialogOpen} onOpenChange={(o) => { if (!o) { setRejectDialogOpen(false); setRejectReason(""); } }}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{farm.verification_status === "approved" ? "Revoke Approval" : "Reject Farm"}</DialogTitle>
            <DialogDescription>Provide a reason that will be visible to the farm owner.</DialogDescription>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <Label htmlFor="reject-reason">Reason <span className="text-red-500">*</span></Label>
            <Textarea
              id="reject-reason"
              placeholder="e.g. Photos are unclear, please re-upload clear images of the farm..."
              className="resize-none"
              rows={4}
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => { setRejectDialogOpen(false); setRejectReason(""); }}>Cancel</Button>
            <Button className="bg-red-600 hover:bg-red-700 text-white" onClick={handleReject} disabled={loading || !rejectReason.trim()}>
              {farm.verification_status === "approved" ? "Revoke Approval" : "Reject Farm"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

// ── Small helpers ─────────────────────────────────────────────────────────────

function DetailItem({ icon: Icon, label, value, span2 = false }: {
  icon: React.ElementType; label: string; value: string; span2?: boolean;
}) {
  return (
    <div className={cn("space-y-0.5", span2 && "col-span-2")}>
      <div className="flex items-center gap-1.5 text-muted-foreground">
        <Icon className="h-3.5 w-3.5" />
        <span className="text-xs uppercase tracking-wider font-medium">{label}</span>
      </div>
      <p className="text-sm font-medium pl-5">{value}</p>
    </div>
  );
}

function FeatureBadge({ icon: Icon, label, active }: {
  icon: React.ElementType; label: string; active: boolean;
}) {
  return (
    <span className={cn(
      "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium",
      active ? "bg-green-50 text-green-700 border-green-200" : "bg-muted text-muted-foreground border-border"
    )}>
      <Icon className="h-3.5 w-3.5" />
      {label}{active ? " ✓" : " ✗"}
    </span>
  );
}

// ── Main FarmsTable ───────────────────────────────────────────────────────────

type StatusFilter  = "all" | VerificationStatus;
type FeatureFilter = "all" | "cattle" | "stay";
type ActiveFilter  = "all" | "active" | "inactive";

interface FarmsTableProps {
  initialData: FarmWithOwner[];
  users: UserOption[];
}

export function FarmsTable({ initialData, users }: FarmsTableProps) {
  const [farms, setFarms]               = useState<FarmWithOwner[]>(initialData);
  const [search, setSearch]             = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [featureFilter, setFeatureFilter] = useState<FeatureFilter>("all");
  const [activeFilter, setActiveFilter] = useState<ActiveFilter>("all");
  const [selectedFarm, setSelectedFarm] = useState<FarmWithOwner | null>(null);
  const [page, setPage]                 = useState(1);

  // ── Filter ─────────────────────────────────────────────────────────────────
  const filtered = farms.filter((f) => {
    const q = search.toLowerCase();
    const matchesSearch =
      !search ||
      f.name.toLowerCase().includes(q) ||
      f.address?.toLowerCase().includes(q) ||
      f.owner1_name?.toLowerCase().includes(q) ||
      f.owner2_name?.toLowerCase().includes(q) ||
      f.phone1?.includes(search) ||
      f.phone2?.includes(search);
    const matchesStatus  = statusFilter === "all" || f.verification_status === statusFilter;
    const matchesFeature =
      featureFilter === "all" ||
      (featureFilter === "cattle" && f.is_cattle) ||
      (featureFilter === "stay"   && f.is_stay);
    const matchesActive =
      activeFilter === "all" ||
      (activeFilter === "active"   &&  f.is_active) ||
      (activeFilter === "inactive" && !f.is_active);
    return matchesSearch && matchesStatus && matchesFeature && matchesActive;
  });

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage   = Math.min(page, totalPages);
  const paginated  = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  // ── Callbacks ──────────────────────────────────────────────────────────────
  function handleStatusChange(id: string, status: VerificationStatus, reason?: string) {
    setFarms((prev) =>
      prev.map((f) =>
        f.id === id
          ? { ...f, verification_status: status, rejection_reason: reason ?? f.rejection_reason }
          : f
      )
    );
    setSelectedFarm((prev) =>
      prev?.id === id
        ? { ...prev, verification_status: status, rejection_reason: reason ?? prev.rejection_reason }
        : prev
    );
  }

  function handleActiveChange(id: string, active: boolean) {
    setFarms((prev) => prev.map((f) => (f.id === id ? { ...f, is_active: active } : f)));
    setSelectedFarm((prev) => (prev?.id === id ? { ...prev, is_active: active } : prev));
  }

  function handleEdit(updated: FarmWithOwner) {
    setFarms((prev) => prev.map((f) => (f.id === updated.id ? updated : f)));
  }

  const counts = {
    all:      farms.length,
    pending:  farms.filter((f) => f.verification_status === "pending").length,
    approved: farms.filter((f) => f.verification_status === "approved").length,
    rejected: farms.filter((f) => f.verification_status === "rejected").length,
  };

  const activeCounts = {
    all:      farms.length,
    active:   farms.filter((f) => f.is_active).length,
    inactive: farms.filter((f) => !f.is_active).length,
  };

  return (
    <>
      <div className="space-y-4">
        {/* Status tabs */}
        <div className="flex flex-wrap gap-2">
          {(["all", "pending", "approved", "rejected"] as const).map((s) => (
            <button
              key={s}
              onClick={() => { setStatusFilter(s); setPage(1); }}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors",
                statusFilter === s
                  ? s === "all" ? "bg-foreground text-background border-foreground"
                    : s === "pending" ? "bg-amber-600 text-white border-amber-600"
                    : s === "approved" ? "bg-green-600 text-white border-green-600"
                    : "bg-red-600 text-white border-red-600"
                  : "hover:bg-muted"
              )}
            >
              <span className="capitalize">{s}</span>
              <span className={cn("rounded-full px-1.5 py-0.5 text-xs", statusFilter === s ? "bg-white/20" : "bg-muted")}>
                {counts[s]}
              </span>
            </button>
          ))}

          <div className="w-px bg-border mx-1 self-stretch" />

          {/* Active / Inactive tabs */}
          {(["all", "active", "inactive"] as const).map((a) => (
            <button
              key={a}
              onClick={() => { setActiveFilter(a); setPage(1); }}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors",
                activeFilter === a
                  ? a === "all" ? "bg-foreground text-background border-foreground"
                    : a === "active" ? "bg-emerald-600 text-white border-emerald-600"
                    : "bg-slate-500 text-white border-slate-500"
                  : "hover:bg-muted"
              )}
            >
              <span className="capitalize">{a}</span>
              <span className={cn("rounded-full px-1.5 py-0.5 text-xs", activeFilter === a ? "bg-white/20" : "bg-muted")}>
                {activeCounts[a]}
              </span>
            </button>
          ))}
        </div>

        {/* Search + feature filter */}
        <div className="flex flex-col sm:flex-row gap-3 items-start">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search by name, address, owner, phone..."
              className="pl-8"
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            />
          </div>

          <div className="flex gap-2">
            {(["all", "cattle", "stay"] as const).map((f) => (
              <button
                key={f}
                onClick={() => { setFeatureFilter(f); setPage(1); }}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors",
                  featureFilter === f ? "bg-foreground text-background border-foreground" : "hover:bg-muted"
                )}
              >
                {f === "cattle" && <Beef className="h-3.5 w-3.5" />}
                {f === "stay"   && <BedDouble className="h-3.5 w-3.5" />}
                {f === "all" ? "All Features" : f === "cattle" ? "Cattle" : "Farm Stay"}
              </button>
            ))}
          </div>

          <div className="text-sm text-muted-foreground flex items-center pt-1 shrink-0">
            {filtered.length} farm{filtered.length !== 1 ? "s" : ""}
          </div>
        </div>

        {/* Table */}
        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Farm</TableHead>
                <TableHead>Owner</TableHead>
                <TableHead>Area</TableHead>
                <TableHead>Features</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Active</TableHead>
                <TableHead>Registered</TableHead>
                <TableHead className="w-8"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {paginated.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} className="text-center py-16 text-muted-foreground">
                    {farms.length === 0 ? "No farms registered yet." : "No farms match the current filters."}
                  </TableCell>
                </TableRow>
              ) : (
                paginated.map((farm) => (
                  <TableRow
                    key={farm.id}
                    className="cursor-pointer hover:bg-muted/40"
                    onClick={() => setSelectedFarm(farm)}
                  >
                    <TableCell>
                      <div className="flex items-start gap-2.5">
                        <div className={cn(
                          "mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-md border",
                          farm.is_active ? "bg-green-50 border-green-100" : "bg-muted border-border opacity-60"
                        )}>
                          <Tractor className={cn("h-4 w-4", farm.is_active ? "text-green-700" : "text-muted-foreground")} />
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-medium truncate max-w-[200px]">{farm.name}</p>
                          {farm.address && (
                            <p className="text-xs text-muted-foreground truncate max-w-[200px]">
                              <MapPin className="inline h-3 w-3 mr-0.5" />{farm.address}
                            </p>
                          )}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="text-sm">
                      <div>
                        <p className="font-medium">{farm.owner1_name ?? "Unknown"}</p>
                        {farm.owner2_name && (
                          <p className="text-xs text-muted-foreground">+ {farm.owner2_name}</p>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {farm.area_in_acres ? `${farm.area_in_acres} ac` : "—"}
                    </TableCell>
                    <TableCell>
                      <div className="flex gap-1">
                        {farm.is_cattle && (
                          <Badge variant="outline" className="text-xs bg-amber-50 border-amber-200 text-amber-700">
                            <Beef className="h-3 w-3 mr-0.5" />Cattle
                          </Badge>
                        )}
                        {farm.is_stay && (
                          <Badge variant="outline" className="text-xs bg-blue-50 border-blue-200 text-blue-700">
                            <BedDouble className="h-3 w-3 mr-0.5" />Stay
                          </Badge>
                        )}
                        {!farm.is_cattle && !farm.is_stay && (
                          <span className="text-xs text-muted-foreground">—</span>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={farm.verification_status} />
                    </TableCell>
                    <TableCell>
                      <ActiveBadge active={farm.is_active} />
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {formatDistanceToNow(new Date(farm.created_at))}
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

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between px-1">
            <p className="text-xs text-muted-foreground">
              Showing {(safePage - 1) * PAGE_SIZE + 1}–{Math.min(safePage * PAGE_SIZE, filtered.length)} of {filtered.length}
            </p>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={safePage === 1}
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <span className="text-sm font-medium">
                {safePage} / {totalPages}
              </span>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={safePage === totalPages}
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* Detail Sheet */}
      <FarmDetailSheet
        farm={selectedFarm}
        users={users}
        open={!!selectedFarm}
        onClose={() => setSelectedFarm(null)}
        onStatusChange={handleStatusChange}
        onActiveChange={handleActiveChange}
        onEdit={handleEdit}
      />
    </>
  );
}
