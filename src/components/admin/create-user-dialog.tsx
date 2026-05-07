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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { UserPlus } from "lucide-react";
import { UserWithTags } from "@/types/database";
import { ImageUpload } from "./image-upload";

interface CreateUserDialogProps {
  onCreated: (user: UserWithTags) => void;
}

const empty = { first_name: "", last_name: "", username: "", phone: "", avatar_url: null as string | null };

export function CreateUserDialog({ onCreated }: CreateUserDialogProps) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState(empty);

  function set(field: keyof typeof empty) {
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

    const res = await fetch("/api/admin/users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        first_name: form.first_name,
        last_name: form.last_name,
        username: form.username,
        phone: form.phone,
        avatar_url: form.avatar_url,
      }),
    });

    const json = await res.json();
    setLoading(false);

    if (!res.ok) {
      toast.error(json.error ?? "Failed to create user.");
      return;
    }

    toast.success("User created.");
    onCreated({ ...json.user, tags: [] });
    setForm(empty);
    setOpen(false);
  }

  return (
    <>
      <Button size="sm" className="gap-1.5" onClick={() => setOpen(true)}>
        <UserPlus className="h-4 w-4" />
        Add User
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Add User</DialogTitle>
            <DialogDescription>
              Manually register a new user on the platform.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4 py-2">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="cu-first">First Name</Label>
                <Input
                  id="cu-first"
                  value={form.first_name}
                  onChange={set("first_name")}
                  placeholder="Arjun"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="cu-last">Last Name</Label>
                <Input
                  id="cu-last"
                  value={form.last_name}
                  onChange={set("last_name")}
                  placeholder="Kumar"
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="cu-username">Username</Label>
              <Input
                id="cu-username"
                value={form.username}
                onChange={set("username")}
                placeholder="arjun_kumar"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="cu-phone">
                Phone <span className="text-red-500">*</span>
              </Label>
              <Input
                id="cu-phone"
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
                onClick={() => setOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={loading}>
                {loading ? "Creating…" : "Create User"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
