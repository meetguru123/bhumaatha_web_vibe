"use client";

import { useState, useEffect } from "react";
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
import { toast } from "sonner";
import { UserWithTags } from "@/types/database";
import { ImageUpload } from "./image-upload";

interface EditUserDialogProps {
  user: UserWithTags;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved: (updated: UserWithTags) => void;
}

export function EditUserDialog({
  user,
  open,
  onOpenChange,
  onSaved,
}: EditUserDialogProps) {
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    first_name: user.first_name ?? "",
    last_name:  user.last_name  ?? "",
    username:   user.username   ?? "",
    phone:      user.phone      ?? "",
    avatar_url: user.avatar_url ?? null as string | null,
  });

  useEffect(() => {
    setForm({
      first_name: user.first_name ?? "",
      last_name:  user.last_name  ?? "",
      username:   user.username   ?? "",
      phone:      user.phone      ?? "",
      avatar_url: user.avatar_url ?? null,
    });
  }, [user]);

  function set(field: keyof typeof form) {
    return (e: React.ChangeEvent<HTMLInputElement>) =>
      setForm((f) => ({ ...f, [field]: e.target.value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.phone.trim()) {
      toast.error("Phone number is required.");
      return;
    }
    setLoading(true);

    const res = await fetch(`/api/admin/users/${user.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        first_name: form.first_name.trim() || null,
        last_name:  form.last_name.trim()  || null,
        username:   form.username.trim()   || null,
        phone:      form.phone.trim(),
        avatar_url: form.avatar_url,
      }),
    });

    const json = await res.json();
    setLoading(false);

    if (!res.ok) {
      toast.error(json.error ?? "Failed to update user.");
      return;
    }

    toast.success("User updated.");
    onSaved({ ...json.user, tags: user.tags });
    onOpenChange(false);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Edit User</DialogTitle>
          <DialogDescription>Update user profile details.</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4 py-2">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="eu-first">First Name</Label>
              <Input
                id="eu-first"
                value={form.first_name}
                onChange={set("first_name")}
                placeholder="Arjun"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="eu-last">Last Name</Label>
              <Input
                id="eu-last"
                value={form.last_name}
                onChange={set("last_name")}
                placeholder="Kumar"
              />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="eu-username">Username</Label>
            <Input
              id="eu-username"
              value={form.username}
              onChange={set("username")}
              placeholder="arjun_kumar"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="eu-phone">
              Phone <span className="text-red-500">*</span>
            </Label>
            <Input
              id="eu-phone"
              value={form.phone}
              onChange={set("phone")}
              placeholder="+91 98765 43210"
              required
            />
          </div>
          <ImageUpload
            label="Profile Photo"
            folder="users"
            value={form.avatar_url ? [form.avatar_url] : []}
            onChange={(urls) => setForm((f) => ({ ...f, avatar_url: urls[0] ?? null }))}
            multiple={false}
            disabled={loading}
          />

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? "Saving…" : "Save Changes"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
