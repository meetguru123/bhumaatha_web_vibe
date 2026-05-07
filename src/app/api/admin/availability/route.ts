import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY!;

function adminClient() {
  return createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}

/**
 * GET /api/admin/availability?stay_id=X&room_type_id=Y&year=2024&month=5
 * Returns blocked dates and booking spans for the requested month.
 */
export async function GET(req: NextRequest) {
  if (!SERVICE_ROLE_KEY) return NextResponse.json({ error: "Server misconfigured." }, { status: 503 });

  const { searchParams } = new URL(req.url);
  const stay_id = searchParams.get("stay_id");
  const room_type_id = searchParams.get("room_type_id") ?? null;
  const year = parseInt(searchParams.get("year") ?? String(new Date().getFullYear()));
  const month = parseInt(searchParams.get("month") ?? String(new Date().getMonth() + 1));

  if (!stay_id) return NextResponse.json({ error: "stay_id is required." }, { status: 400 });

  const firstDay = `${year}-${String(month).padStart(2, "0")}-01`;
  const lastDay = new Date(year, month, 0).toISOString().slice(0, 10); // last day of month

  const db = adminClient();

  // Blocked / manually set availability records for this month
  let availQuery = db
    .from("stay_availability")
    .select("*")
    .eq("stay_id", stay_id)
    .gte("date", firstDay)
    .lte("date", lastDay);

  if (room_type_id) availQuery = availQuery.eq("room_type_id", room_type_id);

  // Bookings that overlap with this month
  let bookingQuery = db
    .from("bookings")
    .select("id, check_in, check_out, status, guests_count, room_type_id")
    .eq("stay_id", stay_id)
    .in("status", ["pending", "confirmed"])
    .lte("check_in", lastDay)
    .gte("check_out", firstDay);

  if (room_type_id) bookingQuery = bookingQuery.eq("room_type_id", room_type_id);

  const [availRes, bookingRes] = await Promise.all([availQuery, bookingQuery]);

  return NextResponse.json({
    availability: availRes.data ?? [],
    bookings: bookingRes.data ?? [],
  });
}

/**
 * POST /api/admin/availability
 * Body: { stay_id, room_type_id?, date, is_available }
 * Upserts a stay_availability record (toggle blocked/available).
 */
export async function POST(req: NextRequest) {
  if (!SERVICE_ROLE_KEY) return NextResponse.json({ error: "Server misconfigured." }, { status: 503 });

  const body = await req.json();
  const { stay_id, room_type_id, date, is_available } = body as {
    stay_id: string;
    room_type_id?: string | null;
    date: string;
    is_available: boolean;
  };

  if (!stay_id || !date) {
    return NextResponse.json({ error: "stay_id and date are required." }, { status: 400 });
  }

  const db = adminClient();

  if (is_available) {
    // Remove the block — delete the row
    let query = db.from("stay_availability").delete().eq("stay_id", stay_id).eq("date", date);
    if (room_type_id) query = query.eq("room_type_id", room_type_id);
    else query = query.is("room_type_id", null);
    const { error } = await query;
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ deleted: true });
  } else {
    // Upsert a block
    const { data, error } = await db
      .from("stay_availability")
      .upsert(
        { stay_id, room_type_id: room_type_id ?? null, date, is_available: false },
        { onConflict: "stay_id,room_type_id,date" }
      )
      .select()
      .single();
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json(data);
  }
}
