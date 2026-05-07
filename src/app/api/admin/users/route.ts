/**
 * POST /api/admin/users
 *
 * Creates an auth user via the Supabase Admin API, which triggers the
 * handle_new_user() DB trigger to insert a corresponding row in public.users.
 * We then patch that row with any extra profile fields (name, username).
 *
 * Requires SUPABASE_SERVICE_ROLE_KEY.
 */

import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY!;

export async function POST(req: NextRequest) {
  if (!SERVICE_ROLE_KEY) {
    return NextResponse.json(
      { error: "Server not configured (missing service role key)." },
      { status: 503 }
    );
  }

  const body = await req.json();
  const { phone, first_name, last_name, username, avatar_url } = body as {
    phone: string;
    first_name?: string;
    last_name?: string;
    username?: string;
    avatar_url?: string | null;
  };

  if (!phone?.trim()) {
    return NextResponse.json(
      { error: "Phone number is required." },
      { status: 400 }
    );
  }

  const admin = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  // Create auth user — the DB trigger will auto-insert the public.users row.
  const { data: authData, error: authError } =
    await admin.auth.admin.createUser({
      phone: phone.trim(),
      phone_confirm: true,
      user_metadata: {
        full_name: [first_name, last_name].filter(Boolean).join(" ") || undefined,
      },
    });

  if (authError) {
    return NextResponse.json({ error: authError.message }, { status: 400 });
  }

  const userId = authData.user.id;

  // Patch extra fields on the public.users row created by the trigger.
  const patch: Record<string, string | null> = {
    first_name: first_name?.trim() || null,
    last_name:  last_name?.trim()  || null,
    username:   username?.trim()   || null,
    phone:      phone.trim(),
    ...(avatar_url !== undefined ? { avatar_url: avatar_url ?? null } : {}),
  };

  const { data: userRow, error: patchError } = await admin
    .from("users")
    .update(patch)
    .eq("id", userId)
    .select()
    .single();

  if (patchError) {
    // Auth user was created; return what we have even if patch failed.
    console.error("[admin/users] patch error:", patchError);
    return NextResponse.json(
      { user: { id: userId, ...patch, is_verified: false, is_admin: false, is_active: true, avatar_url: null, created_at: new Date().toISOString(), updated_at: new Date().toISOString() } },
      { status: 201 }
    );
  }

  return NextResponse.json({ user: userRow }, { status: 201 });
}
