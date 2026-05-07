-- ─────────────────────────────────────────────────────────────────────────────
-- Migration 007: Volunteer ↔ Farm assignments + availability constraint
-- ─────────────────────────────────────────────────────────────────────────────

-- ── Volunteer ↔ Farm assignments ──────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS public.volunteer_farms (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  volunteer_id uuid NOT NULL REFERENCES public.volunteers(id) ON DELETE CASCADE,
  farm_id      uuid NOT NULL REFERENCES public.farms(id) ON DELETE CASCADE,
  status       text NOT NULL DEFAULT 'assigned'
               CHECK (status IN ('assigned', 'attended', 'no_show')),
  notes        text,
  assigned_at  timestamptz NOT NULL DEFAULT now(),
  UNIQUE (volunteer_id, farm_id)
);

CREATE INDEX IF NOT EXISTS volunteer_farms_volunteer_idx ON public.volunteer_farms(volunteer_id);
CREATE INDEX IF NOT EXISTS volunteer_farms_farm_idx      ON public.volunteer_farms(farm_id);

ALTER TABLE public.volunteer_farms ENABLE ROW LEVEL SECURITY;

CREATE POLICY "admin_all_volunteer_farms"  ON public.volunteer_farms
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "public_read_vol_farms" ON public.volunteer_farms
  FOR SELECT USING (true);

-- ── Constrain availability to online / offline / hybrid ───────────────────────

ALTER TABLE public.volunteers
  ADD CONSTRAINT volunteers_availability_check
  CHECK (availability IS NULL OR availability IN ('online', 'offline', 'hybrid'));

SELECT 'Migration 007 applied — volunteer_farms, availability constraint.' AS status;
