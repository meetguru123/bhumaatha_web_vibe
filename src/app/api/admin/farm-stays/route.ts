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
  const { name, farm_id, description, max_guests, lat, long, photos } = body as {
    name: string;
    farm_id: string;
    description?: string;
    max_guests?: number;
    lat?: number;
    long?: number;
    photos?: string[];
  };

  if (!name?.trim()) {
    return NextResponse.json({ error: "name is required." }, { status: 400 });
  }
  if (!farm_id) {
    return NextResponse.json({ error: "farm_id is required." }, { status: 400 });
  }

  const { data, error } = await adminClient()
    .from("farm_stays")
    .insert({
      name: name.trim(),
      farm_id,
      description: description?.trim() || null,
      max_guests: max_guests ?? 2,
      lat: lat ?? null,
      long: long ?? null,
      photos: photos ?? [],
      is_active: true,
    })
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json(data, { status: 201 });
}
