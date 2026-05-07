-- ─────────────────────────────────────────────────────────────────────────────
-- Migration 004: Volunteers, Volunteer Events, Nature Stars
-- ─────────────────────────────────────────────────────────────────────────────

-- ── Volunteers ────────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS public.volunteers (
  id                 uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id            uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  bio                text,
  availability       text,             -- e.g. "weekends", "full-time", "occasional"
  hours_contributed  integer NOT NULL DEFAULT 0,
  is_active          boolean NOT NULL DEFAULT true,
  created_at         timestamptz NOT NULL DEFAULT now(),
  updated_at         timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id)   -- one volunteer profile per user
);

-- Volunteer ↔ Event assignments
CREATE TABLE IF NOT EXISTS public.volunteer_events (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  volunteer_id uuid NOT NULL REFERENCES public.volunteers(id) ON DELETE CASCADE,
  event_id     uuid NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  status       text NOT NULL DEFAULT 'assigned'
               CHECK (status IN ('assigned', 'attended', 'no_show')),
  hours        integer,
  notes        text,
  assigned_at  timestamptz NOT NULL DEFAULT now(),
  UNIQUE (volunteer_id, event_id)
);

-- Volunteer skill tags (reuses public.tags table)
CREATE TABLE IF NOT EXISTS public.volunteer_tags (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  volunteer_id uuid NOT NULL REFERENCES public.volunteers(id) ON DELETE CASCADE,
  tag_id       uuid NOT NULL REFERENCES public.tags(id) ON DELETE CASCADE,
  UNIQUE (volunteer_id, tag_id)
);

-- ── Nature Stars ──────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS public.nature_stars (
  id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  recipient_user_id   uuid REFERENCES public.users(id) ON DELETE CASCADE,
  recipient_farm_id   uuid REFERENCES public.farms(id) ON DELETE CASCADE,
  badge_type          text NOT NULL
                      CHECK (badge_type IN (
                        'green_champion', 'water_guardian', 'seed_saver_hero',
                        'forest_keeper', 'solar_farmer', 'community_star'
                      )),
  reason              text,
  awarded_by          uuid NOT NULL REFERENCES public.users(id),
  is_active           boolean NOT NULL DEFAULT true,
  awarded_at          timestamptz NOT NULL DEFAULT now(),
  created_at          timestamptz NOT NULL DEFAULT now(),
  -- Exactly one of recipient_user_id or recipient_farm_id must be set
  CONSTRAINT recipient_xor CHECK (
    (recipient_user_id IS NOT NULL)::int + (recipient_farm_id IS NOT NULL)::int = 1
  )
);

-- ── Updated-at triggers ───────────────────────────────────────────────────────

CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS volunteers_updated_at ON public.volunteers;
CREATE TRIGGER volunteers_updated_at
  BEFORE UPDATE ON public.volunteers
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ── Indexes ───────────────────────────────────────────────────────────────────

CREATE INDEX IF NOT EXISTS volunteers_user_id_idx     ON public.volunteers(user_id);
CREATE INDEX IF NOT EXISTS volunteer_events_event_idx  ON public.volunteer_events(event_id);
CREATE INDEX IF NOT EXISTS nature_stars_user_idx       ON public.nature_stars(recipient_user_id);
CREATE INDEX IF NOT EXISTS nature_stars_farm_idx       ON public.nature_stars(recipient_farm_id);

-- ── Row Level Security ────────────────────────────────────────────────────────

ALTER TABLE public.volunteers       ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.volunteer_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.volunteer_tags   ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.nature_stars     ENABLE ROW LEVEL SECURITY;

-- Admins: full access
CREATE POLICY "admin_all_volunteers"       ON public.volunteers
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "admin_all_volunteer_events" ON public.volunteer_events
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "admin_all_volunteer_tags"   ON public.volunteer_tags
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "admin_all_nature_stars"     ON public.nature_stars
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- Read: volunteers and nature_stars are publicly readable
CREATE POLICY "public_read_volunteers"    ON public.volunteers   FOR SELECT USING (true);
CREATE POLICY "public_read_nature_stars"  ON public.nature_stars FOR SELECT USING (true);
CREATE POLICY "public_read_vol_events"    ON public.volunteer_events FOR SELECT USING (true);
CREATE POLICY "public_read_vol_tags"      ON public.volunteer_tags   FOR SELECT USING (true);

SELECT 'Migration 004 applied — volunteers, volunteer_events, volunteer_tags, nature_stars.' AS status;
