/**
 * POST /api/auth/dev-phone-login
 *
 * Dev-only bypass for phone OTP login.
 * When OTP 000000 is entered, this creates/finds the user by phone and
 * returns a valid session using the Supabase service role key.
 *
 * FLOW:
 *  1. Create or find user by phone (admin client, bypasses RLS)
 *  2. Generate a magic link for the user's internal dev email
 *  3. Return the one-time sign-in URL → client navigates to it → session set
 *
 * Only works when:
 *  - NEXT_PUBLIC_DEV_MODE=true
 *  - SUPABASE_SERVICE_ROLE_KEY is configured
 *  - NODE_ENV !== 'production'
 */

import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const DEV_MODE = process.env.NEXT_PUBLIC_DEV_MODE === "true";

export async function POST(req: NextRequest) {
  // Guard: production is never allowed
  if (process.env.NODE_ENV === "production") {
    return NextResponse.json(
      { error: "Dev login is not available in production." },
      { status: 403 }
    );
  }

  // Guard: dev mode must be enabled
  if (!DEV_MODE) {
    return NextResponse.json(
      { error: "Dev mode is not enabled." },
      { status: 403 }
    );
  }

  // Guard: service role key must be configured
  if (!SERVICE_ROLE_KEY || SERVICE_ROLE_KEY === "PASTE_SERVICE_ROLE_KEY_HERE") {
    return NextResponse.json(
      {
        error: "Service role key not configured.",
        hint:
          "Go to Supabase Dashboard → Settings → API → Copy the 'service_role' (secret) key → Paste into .env.local as SUPABASE_SERVICE_ROLE_KEY",
      },
      { status: 503 }
    );
  }

  const body = await req.json();
  const { phone } = body as { phone: string };

  if (!phone) {
    return NextResponse.json({ error: "Phone number is required." }, { status: 400 });
  }

  // Create Supabase admin client (bypasses RLS)
  const adminClient = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  try {
    // Use a deterministic internal dev email for this phone number
    // Format: +919876543210 → 919876543210@dev.bhumaatha.internal
    const normalizedPhone = phone.replace(/^\+/, "");
    const devEmail = `${normalizedPhone}@dev.bhumaatha.internal`;

    // Step 1: Try to find existing user by phone
    let userId: string | undefined;

    const { data: userList } = await adminClient.auth.admin.listUsers({
      page: 1,
      perPage: 1000,
    });

    const existingUser = userList?.users?.find(
      (u) => u.phone === phone || u.email === devEmail
    );

    if (existingUser) {
      userId = existingUser.id;
      console.log(`[dev-phone-login] Found existing user: ${userId}`);
    } else {
      // Step 2: Create new user with phone + dev email (both confirmed)
      const { data: newUser, error: createError } =
        await adminClient.auth.admin.createUser({
          email: devEmail,
          phone: phone,
          phone_confirm: true,
          email_confirm: true,
          user_metadata: {
            full_name: `Dev User (${phone})`,
            role: "consumer",
            is_dev_user: true,
          },
        });

      if (createError) {
        console.error("[dev-phone-login] Create user error:", createError);
        return NextResponse.json(
          { error: createError.message },
          { status: 500 }
        );
      }

      userId = newUser.user.id;
      console.log(`[dev-phone-login] Created new dev user: ${userId}`);
    }

    // Step 3: Generate a magic link for this user's dev email → returns a sign-in URL
    const { data: linkData, error: linkError } =
      await adminClient.auth.admin.generateLink({
        type: "magiclink",
        email: devEmail,
        options: {
          redirectTo: `${process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"}/dashboard`,
        },
      });

    if (linkError) {
      console.error("[dev-phone-login] Generate link error:", linkError);
      return NextResponse.json({ error: linkError.message }, { status: 500 });
    }

    // The generated link contains a one-time token — redirect client to it
    const redirectUrl = linkData?.properties?.action_link;

    if (!redirectUrl) {
      return NextResponse.json(
        { error: "Failed to generate sign-in link." },
        { status: 500 }
      );
    }

    console.log(`[dev-phone-login] Magic link generated for ${phone}`);

    return NextResponse.json({ redirect_url: redirectUrl });
  } catch (err) {
    console.error("[dev-phone-login] Unexpected error:", err);
    return NextResponse.json({ error: "Internal server error." }, { status: 500 });
  }
}
