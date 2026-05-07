-- ── Migration 008: Room-type base price + missing RLS policies ────────────────
--
-- stay_room_types, stay_pricing, and stay_availability had RLS enabled in 003
-- but no policies were created, meaning no one could access them via the
-- regular Supabase client.  Add admin + read policies here.
-- Also add a base price_per_night column to stay_room_types so admins can set
-- a simple nightly rate without needing a seasonal pricing row.
-- ─────────────────────────────────────────────────────────────────────────────

-- 1. Add price_per_night to stay_room_types
ALTER TABLE public.stay_room_types
  ADD COLUMN IF NOT EXISTS price_per_night NUMERIC(10,2) NOT NULL DEFAULT 0;

-- 2. RLS policies for stay_room_types
CREATE POLICY "Admin full access on stay_room_types"
  ON public.stay_room_types FOR ALL TO authenticated
  USING (is_admin()) WITH CHECK (is_admin());

CREATE POLICY "Anyone reads stay room types"
  ON public.stay_room_types FOR SELECT TO authenticated USING (TRUE);

-- 3. RLS policies for stay_pricing
CREATE POLICY "Admin full access on stay_pricing"
  ON public.stay_pricing FOR ALL TO authenticated
  USING (is_admin()) WITH CHECK (is_admin());

CREATE POLICY "Anyone reads stay pricing"
  ON public.stay_pricing FOR SELECT TO authenticated USING (TRUE);

-- 4. RLS policies for stay_availability
CREATE POLICY "Admin full access on stay_availability"
  ON public.stay_availability FOR ALL TO authenticated
  USING (is_admin()) WITH CHECK (is_admin());

CREATE POLICY "Anyone reads stay availability"
  ON public.stay_availability FOR SELECT TO authenticated USING (TRUE);

-- 5. RLS policies for stay_cancellation_policies
CREATE POLICY "Admin full access on stay_cancellation_policies"
  ON public.stay_cancellation_policies FOR ALL TO authenticated
  USING (is_admin()) WITH CHECK (is_admin());

CREATE POLICY "Anyone reads cancellation policies"
  ON public.stay_cancellation_policies FOR SELECT TO authenticated USING (TRUE);
