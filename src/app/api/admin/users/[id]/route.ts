/**
 * PATCH /api/admin/users/[id]  — update any public.users field (bypasses RLS)
 * DELETE /api/admin/users/[id] — delete auth user (cascades to public.users)
 */

import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY!;

function adminClient() {
  return createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!SERVICE_ROLE_KEY) {
    return NextResponse.json({ error: "Server misconfigured." }, { status: 503 });
  }

  const { id } = await params;
  const body = await req.json();

  const { data, error } = await adminClient()
    .from("users")
    .update(body)
    .eq("id", id)
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ user: data });
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!SERVICE_ROLE_KEY) {
    return NextResponse.json({ error: "Server misconfigured." }, { status: 503 });
  }

  const { id } = await params;
  const admin = adminClient();

  // Deleting the auth user cascades to public.users (ON DELETE CASCADE).
  const { error } = await admin.auth.admin.deleteUser(id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ success: true });
}
