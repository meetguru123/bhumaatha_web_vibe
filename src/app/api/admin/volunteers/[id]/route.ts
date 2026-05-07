/**
 * POST /api/admin/volunteers/[id]/assign-farm  — assign volunteer to a farm
 * POST /api/admin/volunteers/[id]/assign-event — assign volunteer to an event
 *
 * [id] is the volunteers.id (UUID), not the user_id.
 */

import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

const SUPABASE_URL     = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY!;

function adminClient() {
  return createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!SERVICE_ROLE_KEY) {
    return NextResponse.json({ error: "Server not configured." }, { status: 503 });
  }

  const { id: volunteer_id } = await params;
  const url = new URL(req.url);
  const action = url.searchParams.get("action"); // "farm" | "event"
  const body = await req.json();

  const admin = adminClient();

  if (action === "farm") {
    const { farm_id, notes } = body as { farm_id: string; notes?: string };
    if (!farm_id?.trim()) {
      return NextResponse.json({ error: "farm_id is required." }, { status: 400 });
    }

    const { data, error } = await admin
      .from("volunteer_farms")
      .insert({ volunteer_id, farm_id, notes: notes?.trim() || null })
      .select()
      .single();

    if (error) {
      const duplicate = error.code === "23505";
      return NextResponse.json(
        { error: duplicate ? "Volunteer is already assigned to this farm." : error.message },
        { status: duplicate ? 409 : 400 }
      );
    }
    return NextResponse.json({ assignment: data }, { status: 201 });
  }

  if (action === "event") {
    const { event_id, notes } = body as { event_id: string; notes?: string };
    if (!event_id?.trim()) {
      return NextResponse.json({ error: "event_id is required." }, { status: 400 });
    }

    const { data, error } = await admin
      .from("volunteer_events")
      .insert({ volunteer_id, event_id, notes: notes?.trim() || null })
      .select()
      .single();

    if (error) {
      const duplicate = error.code === "23505";
      return NextResponse.json(
        { error: duplicate ? "Volunteer is already assigned to this event." : error.message },
        { status: duplicate ? 409 : 400 }
      );
    }
    return NextResponse.json({ assignment: data }, { status: 201 });
  }

  return NextResponse.json({ error: "action must be 'farm' or 'event'." }, { status: 400 });
}
