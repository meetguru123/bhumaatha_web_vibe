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
    .from("farm_stays")
    .update(body)
    .eq("id", id)
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json(data);
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!SERVICE_ROLE_KEY) {
    return NextResponse.json({ error: "Server misconfigured." }, { status: 503 });
  }

  const { id } = await params;

  // Check for active (non-cancelled/completed) bookings first
  const { data: activeBookings } = await adminClient()
    .from("bookings")
    .select("id")
    .eq("stay_id", id)
    .in("status", ["pending", "confirmed"])
    .limit(1);

  if (activeBookings && activeBookings.length > 0) {
    return NextResponse.json(
      { error: "Cannot delete a stay with active bookings. Cancel or complete them first." },
      { status: 409 }
    );
  }

  const { error } = await adminClient()
    .from("farm_stays")
    .delete()
    .eq("id", id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json({ success: true });
}
