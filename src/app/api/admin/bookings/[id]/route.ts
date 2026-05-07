import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { BookingStatus } from "@/types/database";

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY!;

const VALID_STATUSES: BookingStatus[] = ["pending", "confirmed", "cancelled", "completed"];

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
  const { status, cancellation_reason, notes } = body as {
    status: BookingStatus;
    cancellation_reason?: string;
    notes?: string;
  };

  if (!VALID_STATUSES.includes(status)) {
    return NextResponse.json({ error: "Invalid status." }, { status: 400 });
  }

  const update: Record<string, unknown> = { status };

  if (status === "cancelled") {
    update.cancelled_at = new Date().toISOString();
    if (cancellation_reason) update.cancellation_reason = cancellation_reason;
  }
  if (notes !== undefined) update.notes = notes;

  const { data, error } = await adminClient()
    .from("bookings")
    .update(update)
    .eq("id", id)
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json(data);
}
