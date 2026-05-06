-- ─────────────────────────────────────────────────────────────────────────────
-- Migration 003: Complete schema overhaul — Bhumaatha v2 spec
-- Drops old schema, creates new one per product requirements.
-- ─────────────────────────────────────────────────────────────────────────────

-- ── Drop ALL old tables (children before parents, with CASCADE for safety) ───
DROP TABLE IF EXISTS public.bookings                CASCADE;
DROP TABLE IF EXISTS public.farm_stays              CASCADE;
DROP TABLE IF EXISTS public.seeds_plants            CASCADE;
DROP TABLE IF EXISTS public.seed_plant_hub          CASCADE;
DROP TABLE IF EXISTS public.nature_stars            CASCADE;
DROP TABLE IF EXISTS public.volunteers              CASCADE;
DROP TABLE IF EXISTS public.event_registrations     CASCADE;
DROP TABLE IF EXISTS public.reservation_types       CASCADE;
DROP TABLE IF EXISTS public.reservations            CASCADE;
DROP TABLE IF EXISTS public.events                  CASCADE;
DROP TABLE IF EXISTS public.event_host              CASCADE;
DROP TABLE IF EXISTS public.event_category          CASCADE;
DROP TABLE IF EXISTS public.stay_availability       CASCADE;
DROP TABLE IF EXISTS public.stay_pricing            CASCADE;
DROP TABLE IF EXISTS public.stay_room_types         CASCADE;
DROP TABLE IF EXISTS public.stay_cancellation_policies CASCADE;
DROP TABLE IF EXISTS public.forest_spaces           CASCADE;
DROP TABLE IF EXISTS public.farms                   CASCADE;
DROP TABLE IF EXISTS public.user_tags               CASCADE;
DROP TABLE IF EXISTS public.tags                    CASCADE;
DROP TABLE IF EXISTS public.profiles                CASCADE;
DROP TABLE IF EXISTS public.users                   CASCADE;

-- Drop old enum types
DROP TYPE IF EXISTS user_role                CASCADE;
DROP TYPE IF EXISTS audience_type            CASCADE;
DROP TYPE IF EXISTS verification_status      CASCADE;
DROP TYPE IF EXISTS farm_type               CASCADE;
DROP TYPE IF EXISTS event_type              CASCADE;
DROP TYPE IF EXISTS event_registration_status CASCADE;
DROP TYPE IF EXISTS badge_type              CASCADE;
DROP TYPE IF EXISTS booking_status          CASCADE;
DROP TYPE IF EXISTS exchange_type           CASCADE;
DROP TYPE IF EXISTS forest_access_type      CASCADE;
DROP TYPE IF EXISTS seed_plant_type         CASCADE;

-- ── Ensure extensions ────────────────────────────────────────────────────────
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";

-- ── Reusable updated_at trigger function ─────────────────────────────────────
CREATE OR REPLACE FUNCTION handle_updated_at()
RETURNS TRIGGER AS $$
BEGIN NEW.updated_at = NOW(); RETURN NEW; END;
$$ LANGUAGE plpgsql;

-- ─────────────────────────────────────────────────────────────────────────────
-- 1. USERS
-- Extends auth.users with platform profile data.
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE public.users (
  id          UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  first_name  TEXT,
  last_name   TEXT,
  username    TEXT UNIQUE,
  phone       TEXT UNIQUE,
  is_verified BOOLEAN    DEFAULT FALSE,
  is_admin    BOOLEAN    DEFAULT FALSE,
  avatar_url  TEXT,
  created_at  TIMESTAMPTZ DEFAULT NOW(),
  updated_at  TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX users_phone_idx    ON public.users(phone);
CREATE INDEX users_username_idx ON public.users(username);
CREATE INDEX users_admin_idx    ON public.users(is_admin) WHERE is_admin = TRUE;
CREATE INDEX users_name_trgm    ON public.users
  USING GIN ((first_name || ' ' || COALESCE(last_name,'')) gin_trgm_ops);

CREATE TRIGGER users_updated_at
  BEFORE UPDATE ON public.users
  FOR EACH ROW EXECUTE FUNCTION handle_updated_at();

-- Auto-create user row when Supabase auth user is created
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  BEGIN
    INSERT INTO public.users (id, phone, first_name)
    VALUES (
      NEW.id,
      NULLIF(NEW.phone, ''),
      NULLIF(NEW.raw_user_meta_data->>'full_name', '')
    )
    ON CONFLICT (id) DO UPDATE
      SET phone      = EXCLUDED.phone,
          updated_at = NOW();
  EXCEPTION WHEN OTHERS THEN
    RAISE WARNING '[handle_new_user] % for user %', SQLERRM, NEW.id;
  END;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Admin check helper (used in RLS policies)
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN AS $$
  SELECT COALESCE(
    (SELECT is_admin FROM public.users WHERE id = auth.uid() LIMIT 1),
    FALSE
  );
$$ LANGUAGE sql SECURITY DEFINER STABLE SET search_path = public;

-- ─────────────────────────────────────────────────────────────────────────────
-- 2. TAGS  &  USER_TAGS
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE public.tags (
  id       UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tag_name TEXT NOT NULL UNIQUE
);

CREATE TABLE public.user_tags (
  id      UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  tag_id  UUID NOT NULL REFERENCES public.tags(id)  ON DELETE CASCADE,
  UNIQUE(user_id, tag_id)
);

CREATE INDEX user_tags_user_idx ON public.user_tags(user_id);
CREATE INDEX user_tags_tag_idx  ON public.user_tags(tag_id);

-- ─────────────────────────────────────────────────────────────────────────────
-- 3. FARMS
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE public.farms (
  id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name                TEXT NOT NULL,
  lat                 DOUBLE PRECISION,
  long                DOUBLE PRECISION,
  owner1              UUID NOT NULL REFERENCES public.users(id) ON DELETE RESTRICT,
  owner2              UUID          REFERENCES public.users(id) ON DELETE SET NULL,
  founder_date        DATE,
  is_cattle           BOOLEAN DEFAULT FALSE,
  is_stay             BOOLEAN DEFAULT FALSE,
  area_in_acres       NUMERIC(10,2),
  address             TEXT,
  phone1              TEXT,
  phone2              TEXT,
  photo               TEXT[]  DEFAULT '{}',      -- Supabase Storage public URLs
  verification_status TEXT    DEFAULT 'pending', -- pending | approved | rejected
  rejection_reason    TEXT,
  description         TEXT,
  created_at          TIMESTAMPTZ DEFAULT NOW(),
  updated_at          TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX farms_owner1_idx  ON public.farms(owner1);
CREATE INDEX farms_status_idx  ON public.farms(verification_status);
CREATE INDEX farms_name_trgm   ON public.farms USING GIN (name gin_trgm_ops);

CREATE TRIGGER farms_updated_at
  BEFORE UPDATE ON public.farms
  FOR EACH ROW EXECUTE FUNCTION handle_updated_at();

-- ─────────────────────────────────────────────────────────────────────────────
-- 4. EVENT CATEGORIES
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE public.event_category (
  id   UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL UNIQUE
);

-- ─────────────────────────────────────────────────────────────────────────────
-- 5. EVENT HOSTS
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE public.event_host (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  host_name   TEXT NOT NULL,
  is_verified BOOLEAN DEFAULT FALSE,
  user_id     UUID REFERENCES public.users(id) ON DELETE SET NULL,
  phone       TEXT,
  email       TEXT,
  bio         TEXT,
  photo       TEXT,
  created_at  TIMESTAMPTZ DEFAULT NOW(),
  updated_at  TIMESTAMPTZ DEFAULT NOW()
);

CREATE TRIGGER event_host_updated_at
  BEFORE UPDATE ON public.event_host
  FOR EACH ROW EXECUTE FUNCTION handle_updated_at();

-- ─────────────────────────────────────────────────────────────────────────────
-- 6. EVENTS
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE public.events (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name            TEXT NOT NULL,
  start_date      TIMESTAMPTZ NOT NULL,
  end_date        TIMESTAMPTZ,
  address         TEXT,
  lat             DOUBLE PRECISION,
  long            DOUBLE PRECISION,
  is_parking      BOOLEAN DEFAULT FALSE,
  is_pet_friendly BOOLEAN DEFAULT FALSE,
  host_name       TEXT,                          -- denormalised display name
  host_id         UUID REFERENCES public.event_host(id) ON DELETE SET NULL,
  category_id     UUID REFERENCES public.event_category(id) ON DELETE SET NULL,
  is_verified     BOOLEAN DEFAULT FALSE,
  description     TEXT,
  photos          TEXT[]  DEFAULT '{}',
  capacity        INTEGER,
  created_at      TIMESTAMPTZ DEFAULT NOW(),
  updated_at      TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX events_start_idx    ON public.events(start_date);
CREATE INDEX events_category_idx ON public.events(category_id);
CREATE INDEX events_verified_idx ON public.events(is_verified);
CREATE INDEX events_name_trgm    ON public.events USING GIN (name gin_trgm_ops);

CREATE TRIGGER events_updated_at
  BEFORE UPDATE ON public.events
  FOR EACH ROW EXECUTE FUNCTION handle_updated_at();

-- ─────────────────────────────────────────────────────────────────────────────
-- 7. RESERVATION TYPES  (per event — adult/kid pricing + discounts)
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE public.reservation_types (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name          TEXT NOT NULL,              -- e.g. "General", "VIP", "Family"
  event_id      UUID NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  adult_price   NUMERIC(10,2) DEFAULT 0,   -- standard adult price
  kid_price     NUMERIC(10,2) DEFAULT 0,   -- standard kid price
  adult_d_price NUMERIC(10,2),             -- discounted adult price (early bird etc.)
  kid_d_price   NUMERIC(10,2),             -- discounted kid price
  total_slots   INTEGER,                   -- NULL = unlimited
  created_at    TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX res_types_event_idx ON public.reservation_types(event_id);

-- ─────────────────────────────────────────────────────────────────────────────
-- 8. RESERVATIONS
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE public.reservations (
  id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  event_id            UUID NOT NULL REFERENCES public.events(id) ON DELETE RESTRICT,
  reservation_type_id UUID NOT NULL REFERENCES public.reservation_types(id),
  user_id             UUID NOT NULL REFERENCES public.users(id) ON DELETE RESTRICT,
  adult_count         INTEGER DEFAULT 1,
  kid_count           INTEGER DEFAULT 0,
  total_amount        NUMERIC(10,2),
  is_paid             BOOLEAN DEFAULT FALSE,
  razorpay_order_id   TEXT,
  razorpay_payment_id TEXT,
  notes               TEXT,
  created_at          TIMESTAMPTZ DEFAULT NOW(),
  updated_at          TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX reservations_event_idx ON public.reservations(event_id);
CREATE INDEX reservations_user_idx  ON public.reservations(user_id);
CREATE INDEX reservations_paid_idx  ON public.reservations(is_paid);

CREATE TRIGGER reservations_updated_at
  BEFORE UPDATE ON public.reservations
  FOR EACH ROW EXECUTE FUNCTION handle_updated_at();

-- ─────────────────────────────────────────────────────────────────────────────
-- 9. SEED & PLANT HUB
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE public.seed_plant_hub (
  id                 UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name               TEXT NOT NULL,
  botanical_name     TEXT,
  common_name        TEXT,
  owner_id           UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  quantity_available NUMERIC(10,3),
  uom                TEXT,                      -- unit: packets, grams, pieces
  species            TEXT,
  description        TEXT,
  photos             TEXT[]  DEFAULT '{}',
  exchange_type      TEXT    DEFAULT 'exchange', -- sale | exchange | free
  price              NUMERIC(10,2),              -- if exchange_type = 'sale'
  is_available       BOOLEAN DEFAULT TRUE,
  created_at         TIMESTAMPTZ DEFAULT NOW(),
  updated_at         TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX seeds_owner_idx     ON public.seed_plant_hub(owner_id);
CREATE INDEX seeds_available_idx ON public.seed_plant_hub(is_available);
CREATE INDEX seeds_name_trgm     ON public.seed_plant_hub USING GIN (name gin_trgm_ops);

CREATE TRIGGER seed_plant_hub_updated_at
  BEFORE UPDATE ON public.seed_plant_hub
  FOR EACH ROW EXECUTE FUNCTION handle_updated_at();

-- ─────────────────────────────────────────────────────────────────────────────
-- 10. FOREST SPACES
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE public.forest_spaces (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name          TEXT NOT NULL,
  area_in_acres NUMERIC(10,2),
  photos        TEXT[]  DEFAULT '{}',
  lat           DOUBLE PRECISION,
  long          DOUBLE PRECISION,
  description   TEXT,
  registered_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
  is_active     BOOLEAN DEFAULT TRUE,
  created_at    TIMESTAMPTZ DEFAULT NOW(),
  updated_at    TIMESTAMPTZ DEFAULT NOW()
);

CREATE TRIGGER forest_spaces_updated_at
  BEFORE UPDATE ON public.forest_spaces
  FOR EACH ROW EXECUTE FUNCTION handle_updated_at();

-- ─────────────────────────────────────────────────────────────────────────────
-- 11. FARM STAYS
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE public.farm_stays (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name        TEXT NOT NULL,
  lat         DOUBLE PRECISION,
  long        DOUBLE PRECISION,
  farm_id     UUID NOT NULL REFERENCES public.farms(id) ON DELETE CASCADE,
  description TEXT,
  photos      TEXT[]  DEFAULT '{}',
  max_guests  INTEGER DEFAULT 2,
  is_active   BOOLEAN DEFAULT TRUE,
  created_at  TIMESTAMPTZ DEFAULT NOW(),
  updated_at  TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX farm_stays_farm_idx ON public.farm_stays(farm_id);

CREATE TRIGGER farm_stays_updated_at
  BEFORE UPDATE ON public.farm_stays
  FOR EACH ROW EXECUTE FUNCTION handle_updated_at();

-- ─────────────────────────────────────────────────────────────────────────────
-- 12. STAY ROOM TYPES  (accommodation options within a farm stay)
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE public.stay_room_types (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  stay_id     UUID NOT NULL REFERENCES public.farm_stays(id) ON DELETE CASCADE,
  name        TEXT NOT NULL,           -- "Deluxe Room", "Tent", "Cottage"
  description TEXT,
  capacity    INTEGER DEFAULT 2,
  photos      TEXT[]  DEFAULT '{}',
  created_at  TIMESTAMPTZ DEFAULT NOW()
);

-- ─────────────────────────────────────────────────────────────────────────────
-- 13. STAY PRICING  (seasonal / dynamic pricing rules)
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE public.stay_pricing (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  stay_id         UUID NOT NULL REFERENCES public.farm_stays(id) ON DELETE CASCADE,
  room_type_id    UUID REFERENCES public.stay_room_types(id) ON DELETE CASCADE,
  season_name     TEXT,            -- "Peak", "Off-Season", "Holiday"
  start_date      DATE NOT NULL,
  end_date        DATE NOT NULL,
  price_per_night NUMERIC(10,2) NOT NULL,
  min_nights      INTEGER DEFAULT 1,
  created_at      TIMESTAMPTZ DEFAULT NOW(),
  CONSTRAINT stay_pricing_dates CHECK (end_date >= start_date)
);

CREATE INDEX stay_pricing_stay_idx  ON public.stay_pricing(stay_id);
CREATE INDEX stay_pricing_dates_idx ON public.stay_pricing(start_date, end_date);

-- ─────────────────────────────────────────────────────────────────────────────
-- 14. STAY AVAILABILITY CALENDAR
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE public.stay_availability (
  id           UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  stay_id      UUID NOT NULL REFERENCES public.farm_stays(id) ON DELETE CASCADE,
  room_type_id UUID REFERENCES public.stay_room_types(id) ON DELETE CASCADE,
  date         DATE NOT NULL,
  is_available BOOLEAN DEFAULT TRUE,
  UNIQUE(stay_id, room_type_id, date)
);

CREATE INDEX stay_avail_stay_idx ON public.stay_availability(stay_id, date);

-- ─────────────────────────────────────────────────────────────────────────────
-- 15. STAY CANCELLATION POLICIES
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE public.stay_cancellation_policies (
  id                 UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  stay_id            UUID NOT NULL REFERENCES public.farm_stays(id) ON DELETE CASCADE,
  name               TEXT NOT NULL,         -- "Flexible", "Moderate", "Strict"
  days_before        INTEGER NOT NULL,      -- cancel X+ days before → this refund %
  refund_percentage  NUMERIC(5,2) NOT NULL, -- 100 = full refund, 0 = no refund
  description        TEXT,
  created_at         TIMESTAMPTZ DEFAULT NOW()
);

-- ─────────────────────────────────────────────────────────────────────────────
-- 16. BOOKINGS  (farm stay bookings)
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE public.bookings (
  id                     UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  stay_id                UUID NOT NULL REFERENCES public.farm_stays(id) ON DELETE RESTRICT,
  room_type_id           UUID REFERENCES public.stay_room_types(id),
  guest_id               UUID NOT NULL REFERENCES public.users(id) ON DELETE RESTRICT,
  check_in               DATE NOT NULL,
  check_out              DATE NOT NULL,
  guests_count           INTEGER DEFAULT 1,
  total_price            NUMERIC(10,2) NOT NULL,
  status                 TEXT DEFAULT 'pending',     -- pending|confirmed|cancelled|completed
  razorpay_order_id      TEXT,
  razorpay_payment_id    TEXT,
  cancellation_policy_id UUID REFERENCES public.stay_cancellation_policies(id),
  cancellation_reason    TEXT,
  cancelled_at           TIMESTAMPTZ,
  refund_amount          NUMERIC(10,2),
  notes                  TEXT,
  created_at             TIMESTAMPTZ DEFAULT NOW(),
  updated_at             TIMESTAMPTZ DEFAULT NOW(),
  CONSTRAINT bookings_dates_check CHECK (check_out > check_in)
);

CREATE INDEX bookings_stay_idx   ON public.bookings(stay_id);
CREATE INDEX bookings_guest_idx  ON public.bookings(guest_id);
CREATE INDEX bookings_status_idx ON public.bookings(status);
CREATE INDEX bookings_dates_idx  ON public.bookings(check_in, check_out);

CREATE TRIGGER bookings_updated_at
  BEFORE UPDATE ON public.bookings
  FOR EACH ROW EXECUTE FUNCTION handle_updated_at();

-- ─────────────────────────────────────────────────────────────────────────────
-- ROW LEVEL SECURITY
-- ─────────────────────────────────────────────────────────────────────────────

ALTER TABLE public.users                    ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tags                     ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_tags                ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.farms                    ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.event_category           ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.event_host               ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.events                   ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reservation_types        ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reservations             ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.seed_plant_hub           ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.forest_spaces            ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.farm_stays               ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.stay_room_types          ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.stay_pricing             ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.stay_availability        ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.stay_cancellation_policies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bookings                 ENABLE ROW LEVEL SECURITY;

-- ── users ─────────────────────────────────────────────────────────────────────
CREATE POLICY "Admin full access on users"
  ON public.users FOR ALL TO authenticated
  USING (is_admin()) WITH CHECK (is_admin());
CREATE POLICY "Users read all profiles"
  ON public.users FOR SELECT TO authenticated USING (TRUE);
CREATE POLICY "Users update own"
  ON public.users FOR UPDATE TO authenticated
  USING (id = auth.uid()) WITH CHECK (id = auth.uid());

-- ── tags & user_tags ──────────────────────────────────────────────────────────
CREATE POLICY "Anyone reads tags"
  ON public.tags FOR SELECT TO authenticated USING (TRUE);
CREATE POLICY "Admin manages tags"
  ON public.tags FOR ALL TO authenticated
  USING (is_admin()) WITH CHECK (is_admin());

CREATE POLICY "Users read user_tags"
  ON public.user_tags FOR SELECT TO authenticated USING (TRUE);
CREATE POLICY "Admin manages user_tags"
  ON public.user_tags FOR ALL TO authenticated
  USING (is_admin()) WITH CHECK (is_admin());
CREATE POLICY "Users manage own tags"
  ON public.user_tags FOR ALL TO authenticated
  USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

-- ── farms ─────────────────────────────────────────────────────────────────────
CREATE POLICY "Admin full access on farms"
  ON public.farms FOR ALL TO authenticated
  USING (is_admin()) WITH CHECK (is_admin());
CREATE POLICY "Owners manage own farms"
  ON public.farms FOR ALL TO authenticated
  USING (owner1 = auth.uid() OR owner2 = auth.uid())
  WITH CHECK (owner1 = auth.uid() OR owner2 = auth.uid());
CREATE POLICY "Anyone reads approved farms"
  ON public.farms FOR SELECT TO authenticated
  USING (verification_status = 'approved');

-- ── event_category ────────────────────────────────────────────────────────────
CREATE POLICY "Anyone reads categories"
  ON public.event_category FOR SELECT TO authenticated USING (TRUE);
CREATE POLICY "Admin manages categories"
  ON public.event_category FOR ALL TO authenticated
  USING (is_admin()) WITH CHECK (is_admin());

-- ── event_host ────────────────────────────────────────────────────────────────
CREATE POLICY "Anyone reads event hosts"
  ON public.event_host FOR SELECT TO authenticated USING (TRUE);
CREATE POLICY "Admin manages hosts"
  ON public.event_host FOR ALL TO authenticated
  USING (is_admin()) WITH CHECK (is_admin());

-- ── events ────────────────────────────────────────────────────────────────────
CREATE POLICY "Admin full access on events"
  ON public.events FOR ALL TO authenticated
  USING (is_admin()) WITH CHECK (is_admin());
CREATE POLICY "Anyone reads verified events"
  ON public.events FOR SELECT TO authenticated
  USING (is_verified = TRUE);

-- ── reservation_types ─────────────────────────────────────────────────────────
CREATE POLICY "Anyone reads reservation types"
  ON public.reservation_types FOR SELECT TO authenticated USING (TRUE);
CREATE POLICY "Admin manages reservation types"
  ON public.reservation_types FOR ALL TO authenticated
  USING (is_admin()) WITH CHECK (is_admin());

-- ── reservations ──────────────────────────────────────────────────────────────
CREATE POLICY "Admin full access on reservations"
  ON public.reservations FOR ALL TO authenticated
  USING (is_admin()) WITH CHECK (is_admin());
CREATE POLICY "Users manage own reservations"
  ON public.reservations FOR ALL TO authenticated
  USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

-- ── seed_plant_hub ────────────────────────────────────────────────────────────
CREATE POLICY "Admin full access on seeds"
  ON public.seed_plant_hub FOR ALL TO authenticated
  USING (is_admin()) WITH CHECK (is_admin());
CREATE POLICY "Owners manage own seeds"
  ON public.seed_plant_hub FOR ALL TO authenticated
  USING (owner_id = auth.uid()) WITH CHECK (owner_id = auth.uid());
CREATE POLICY "Anyone reads available seeds"
  ON public.seed_plant_hub FOR SELECT TO authenticated
  USING (is_available = TRUE);

-- ── forest_spaces ─────────────────────────────────────────────────────────────
CREATE POLICY "Admin full access on forest_spaces"
  ON public.forest_spaces FOR ALL TO authenticated
  USING (is_admin()) WITH CHECK (is_admin());
CREATE POLICY "Anyone reads active spaces"
  ON public.forest_spaces FOR SELECT TO authenticated USING (is_active = TRUE);

-- ── farm_stays + booking tables ───────────────────────────────────────────────
CREATE POLICY "Admin full access on farm_stays"
  ON public.farm_stays FOR ALL TO authenticated
  USING (is_admin()) WITH CHECK (is_admin());
CREATE POLICY "Anyone reads active stays"
  ON public.farm_stays FOR SELECT TO authenticated USING (is_active = TRUE);

CREATE POLICY "Anyone reads room types"
  ON public.stay_room_types FOR SELECT TO authenticated USING (TRUE);
CREATE POLICY "Admin manages room types"
  ON public.stay_room_types FOR ALL TO authenticated
  USING (is_admin()) WITH CHECK (is_admin());

CREATE POLICY "Anyone reads pricing"
  ON public.stay_pricing FOR SELECT TO authenticated USING (TRUE);
CREATE POLICY "Admin manages pricing"
  ON public.stay_pricing FOR ALL TO authenticated
  USING (is_admin()) WITH CHECK (is_admin());

CREATE POLICY "Anyone reads availability"
  ON public.stay_availability FOR SELECT TO authenticated USING (TRUE);
CREATE POLICY "Admin manages availability"
  ON public.stay_availability FOR ALL TO authenticated
  USING (is_admin()) WITH CHECK (is_admin());

CREATE POLICY "Anyone reads cancellation policies"
  ON public.stay_cancellation_policies FOR SELECT TO authenticated USING (TRUE);
CREATE POLICY "Admin manages cancellation policies"
  ON public.stay_cancellation_policies FOR ALL TO authenticated
  USING (is_admin()) WITH CHECK (is_admin());

CREATE POLICY "Admin full access on bookings"
  ON public.bookings FOR ALL TO authenticated
  USING (is_admin()) WITH CHECK (is_admin());
CREATE POLICY "Guests manage own bookings"
  ON public.bookings FOR ALL TO authenticated
  USING (guest_id = auth.uid()) WITH CHECK (guest_id = auth.uid());

-- ─────────────────────────────────────────────────────────────────────────────
-- REFERENCE DATA SEED
-- ─────────────────────────────────────────────────────────────────────────────

-- Default tags
INSERT INTO public.tags (tag_name) VALUES
  ('farmer'),
  ('volunteer'),
  ('seed_saver'),
  ('expert'),
  ('event_host'),
  ('nature_explorer'),
  ('wellness_expert'),
  ('gardener'),
  ('natural_builder'),
  ('consumer')
ON CONFLICT (tag_name) DO NOTHING;

-- Default event categories
INSERT INTO public.event_category (name) VALUES
  ('Workshop'),
  ('Training'),
  ('Farm Visit'),
  ('Forest Exploration'),
  ('Wellness'),
  ('Seed Exchange'),
  ('Volunteer Drive'),
  ('Natural Building'),
  ('Permaculture'),
  ('Community Gathering')
ON CONFLICT (name) DO NOTHING;

-- ─────────────────────────────────────────────────────────────────────────────
-- RESTORE ADMIN USER
-- Re-link the existing admin auth user to the new users table
-- ─────────────────────────────────────────────────────────────────────────────
INSERT INTO public.users (id, first_name, is_admin, is_verified)
SELECT
  au.id,
  'Bhumaatha Admin',
  TRUE,
  TRUE
FROM auth.users au
WHERE au.email = 'admin@bhumaatha.com'
ON CONFLICT (id) DO UPDATE
  SET is_admin    = TRUE,
      is_verified = TRUE,
      first_name  = 'Bhumaatha Admin',
      updated_at  = NOW();

SELECT 'Migration 003 — new schema applied successfully.' AS status;
