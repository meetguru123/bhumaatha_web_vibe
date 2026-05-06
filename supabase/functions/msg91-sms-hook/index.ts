/**
 * Supabase Edge Function: msg91-sms-hook
 *
 * PURPOSE:
 *   Intercepts Supabase's "Send SMS" hook and routes OTP delivery through MSG91.
 *   Supabase Auth generates the OTP internally — this function only handles delivery.
 *
 * SETUP:
 *   1. Deploy this function: `supabase functions deploy msg91-sms-hook`
 *   2. In Supabase Dashboard → Auth → Hooks → "Send SMS" Hook
 *      Set URL to: https://<project-ref>.supabase.co/functions/v1/msg91-sms-hook
 *   3. Set secrets:
 *      supabase secrets set MSG91_AUTH_KEY=your_key MSG91_TEMPLATE_ID=your_template_id
 *
 * MSG91 SETUP:
 *   1. Register at msg91.com
 *   2. Complete DLT registration (required for Indian telecom)
 *   3. Create an OTP template — include {{otp}} variable
 *   4. Get your Auth Key from API section
 *
 * SUPPORTED CHANNELS:
 *   - SMS (default)
 *   - WhatsApp (set MSG91_CHANNEL=whatsapp in secrets)
 */

import { serve } from "https://deno.land/std@0.177.0/http/server.ts";

// ─── Types ───────────────────────────────────────────────────────────────────

interface SupabaseSmsHookPayload {
  user_id: string;
  phone: string;
  otp: string;
}

interface Msg91SmsPayload {
  template_id: string;
  short_url: "0" | "1";
  realTimeResponse: "0" | "1";
  recipients: Array<{
    mobiles: string;
    otp: string;
  }>;
}

// ─── Constants ───────────────────────────────────────────────────────────────

const MSG91_API_URL = "https://control.msg91.com/api/v5/flow";

// ─── Handler ─────────────────────────────────────────────────────────────────

serve(async (req: Request) => {
  // Only accept POST requests from Supabase
  if (req.method !== "POST") {
    return new Response("Method Not Allowed", { status: 405 });
  }

  try {
    // Validate hook secret (set in Supabase dashboard)
    const hookSecret = Deno.env.get("SUPABASE_HOOK_SECRET");
    if (hookSecret) {
      const authHeader = req.headers.get("authorization");
      if (authHeader !== `Bearer ${hookSecret}`) {
        return new Response("Unauthorized", { status: 401 });
      }
    }

    // Parse the payload from Supabase
    const payload: SupabaseSmsHookPayload = await req.json();
    const { phone, otp } = payload;

    if (!phone || !otp) {
      return new Response(
        JSON.stringify({ error: "Missing phone or otp in payload" }),
        { status: 400, headers: { "Content-Type": "application/json" } }
      );
    }

    // Read MSG91 config from secrets
    const authKey = Deno.env.get("MSG91_AUTH_KEY");
    const templateId = Deno.env.get("MSG91_TEMPLATE_ID");

    if (!authKey || !templateId) {
      console.error("MSG91_AUTH_KEY or MSG91_TEMPLATE_ID not set");
      return new Response(
        JSON.stringify({ error: "SMS provider not configured" }),
        { status: 500, headers: { "Content-Type": "application/json" } }
      );
    }

    // Normalize phone: strip leading + for MSG91 (expects country code without +)
    const normalizedPhone = phone.startsWith("+") ? phone.slice(1) : phone;

    // Build MSG91 request payload
    const msg91Payload: Msg91SmsPayload = {
      template_id: templateId,
      short_url: "0",
      realTimeResponse: "1",
      recipients: [
        {
          mobiles: normalizedPhone,
          otp: otp,
        },
      ],
    };

    console.log(`Sending OTP to ${normalizedPhone} via MSG91`);

    // Call MSG91 API
    const msg91Response = await fetch(MSG91_API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        authkey: authKey,
      },
      body: JSON.stringify(msg91Payload),
    });

    const msg91Data = await msg91Response.json();

    if (!msg91Response.ok || msg91Data.type === "error") {
      console.error("MSG91 error:", msg91Data);
      return new Response(
        JSON.stringify({
          error: "Failed to send OTP via MSG91",
          details: msg91Data,
        }),
        { status: 502, headers: { "Content-Type": "application/json" } }
      );
    }

    console.log(`OTP sent successfully to ${normalizedPhone}:`, msg91Data);

    // Return success — Supabase will complete the auth flow
    return new Response(
      JSON.stringify({ success: true }),
      {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }
    );
  } catch (error) {
    console.error("Unexpected error in msg91-sms-hook:", error);
    return new Response(
      JSON.stringify({ error: "Internal server error" }),
      { status: 500, headers: { "Content-Type": "application/json" } }
    );
  }
});
