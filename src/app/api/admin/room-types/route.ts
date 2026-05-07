import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY!;

function adminClient() {
  return createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}

export async function POST(req: NextRequest) {
  if (!SERVICE_ROLE_KEY) {
    return NextResponse.json({ error: "Server misconfigured." }, { status: 503 });
  }

  const body = await req.json();
  const { stay_id, name, description, capacity, price_per_night } = body as {
    stay_id: string;
    name: string;
    description?: string;
    capacity?: number;
    price_per_night?: number;
  };

  if (!stay_id) return NextResponse.json({ error: "stay_id is required." }, { status: 400 });
  if (!name?.trim()) return NextResponse.json({ error: "name is required." }, { status: 400 });

  const { data, error } = await adminClient()
    .from("stay_room_types")
    .insert({
      stay_id,
      name: name.trim(),
      description: description?.trim() || null,
      capacity: capacity ?? 2,
      price_per_night: price_per_night ?? 0,
      photos: [],
    })
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(data, { status: 201 });
}
