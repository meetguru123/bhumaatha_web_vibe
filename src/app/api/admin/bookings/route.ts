import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { BookingStatus } from "@/types/database";

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY!;

function adminClient() {
  return createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}

export async function POST(req: NextRequest) {
  if (!SERVICE_ROLE_KEY) return NextResponse.json({ error: "Server misconfigured." }, { status: 503 });

  const body = await req.json();
  const {
    stay_id,
    room_type_id,
    guest_id,
    check_in,
    check_out,
    guests_count,
    total_price,
    status,
    notes,
  } = body as {
    stay_id: string;
    room_type_id?: string | null;
    guest_id: string;
    check_in: string;
    check_out: string;
    guests_count: number;
    total_price: number;
    status?: BookingStatus;
    notes?: string;
  };

  if (!stay_id) return NextResponse.json({ error: "stay_id is required." }, { status: 400 });
  if (!guest_id) return NextResponse.json({ error: "guest_id is required." }, { status: 400 });
  if (!check_in || !check_out) return NextResponse.json({ error: "check_in and check_out are required." }, { status: 400 });
  if (new Date(check_out) <= new Date(check_in)) {
    return NextResponse.json({ error: "check_out must be after check_in." }, { status: 400 });
  }

  const { data, error } = await adminClient()
    .from("bookings")
    .insert({
      stay_id,
      room_type_id: room_type_id ?? null,
      guest_id,
      check_in,
      check_out,
      guests_count: guests_count ?? 1,
      total_price,
      status: status ?? "pending",
      notes: notes?.trim() || null,
    })
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(data, { status: 201 });
}
