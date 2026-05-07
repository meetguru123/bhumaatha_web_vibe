/**
 * POST /api/admin/volunteers
 *
 * Promotes an existing, active public.users row into a volunteer profile.
 * Validates that the user exists and is_active before inserting into volunteers.
 */

import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

const SUPABASE_URL      = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const SERVICE_ROLE_KEY  = process.env.SUPABASE_SERVICE_ROLE_KEY!;

function adminClient() {
  return createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}

export async function POST(req: NextRequest) {
  if (!SERVICE_ROLE_KEY) {
    return NextResponse.json({ error: "Server not configured." }, { status: 503 });
  }

  const body = await req.json();
  const { user_id, availability, bio } = body as {
    user_id:      string;
    availability: "online" | "offline" | "hybrid";
    bio?:         string;
  };

  if (!user_id?.trim()) {
    return NextResponse.json({ error: "user_id is required." }, { status: 400 });
  }
  if (!["online", "offline", "hybrid"].includes(availability)) {
    return NextResponse.json(
      { error: "availability must be online, offline, or hybrid." },
      { status: 400 }
    );
  }

  const admin = adminClient();

  // Verify user exists and is active.
  const { data: user, error: userErr } = await admin
    .from("users")
    .select("id, is_active")
    .eq("id", user_id)
    .single();

  if (userErr || !user) {
    return NextResponse.json({ error: "User not found." }, { status: 404 });
  }
  if (!user.is_active) {
    return NextResponse.json(
      { error: "Only active users can become volunteers." },
      { status: 422 }
    );
  }

  const { data: volunteer, error: insertErr } = await admin
    .from("volunteers")
    .insert({ user_id, availability, bio: bio?.trim() || null })
    .select()
    .single();

  if (insertErr) {
    const duplicate = insertErr.code === "23505";
    return NextResponse.json(
      { error: duplicate ? "This user is already a volunteer." : insertErr.message },
      { status: duplicate ? 409 : 400 }
    );
  }

  return NextResponse.json({ volunteer }, { status: 201 });
}
