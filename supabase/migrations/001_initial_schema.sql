-- ─────────────────────────────────────────────────────────────────────────────
-- Bhumaatha Platform — Initial Schema Migration
-- Run: node scripts/run-migration.mjs
-- ─────────────────────────────────────────────────────────────────────────────

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";   -- for full-text search on names

-- ─────────────────────────────────────────────────────────────────────────────
-- ENUMS
-- ─────────────────────────────────────────────────────────────────────────────

CREATE TYPE user_role AS ENUM (
  'admin', 'farmer', 'consumer', 'volunteer', 'expert', 'seed_saver'
);

CREATE TYPE audience_type AS ENUM (
  'permaculturist', 'natural_building_expert', 'gardener', 'volunteer',
  'nature_explorer', 'wellness_expert', 'seed_plant_saver', 'consumer', 'vegan'
);

CREATE TYPE verification_status AS ENUM ('pending', 'approved', 'rejected');

CREATE TYPE farm_type AS ENUM (
  'natural_farming', 'permaculture', 'organic', 'biodynamic', 'forest_garden'
);

CREATE TYPE event_type AS ENUM (
  'workshop', 'training', 'farm_visit', 'forest_explore',
  'wellness', 'seed_exchange', 'volunteer_drive'
);

CREATE TYPE event_registration_status AS ENUM (
  'registered', 'attended', 'cancelled', 'waitlisted'
);

CREATE TYPE badge_type AS ENUM (
  'nature_star', 'community_hero', 'best_farm', 'seed_guardian',
  'forest_keeper', 'wellness_champion'
);

CREATE TYPE booking_status AS ENUM (
  'pending', 'confirmed', 'cancelled', 'completed'
);

CREATE TYPE exchange_type AS ENUM ('sale', 'exchange', 'free');

CREATE TYPE forest_access_type AS ENUM ('open', 'guided', 'restricted');

CREATE TYPE seed_plant_type AS ENUM ('seed', 'plant', 'cutting', 'sapling');

-- ─────────────────────────────────────────────────────────────────────────────
-- HELPER: auto-update updated_at timestamp
-- ─────────────────────────────────────────────────────────────────────────────

CREATE OR REPLACE FUNCTION handle_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ─────────────────────────────────────────────────────────────────────────────
-- TABLE 1: profiles
-- Extends Supabase auth.users with platform-specific data.
-- ─────────────────────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS public.profiles (
  id            UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name     TEXT,
  avatar_url    TEXT,
  bio           TEXT,
  phone         TEXT UNIQUE,
  location      TEXT,
  audience_type audience_type[] DEFAULT '{}',
  role          user_role DEFAULT 'consumer',
  is_active     BOOLEAN DEFAULT TRUE,
  created_at    TIMESTAMPTZ DEFAULT NOW(),
  updated_at    TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS profiles_role_idx ON public.profiles(role);
CREATE INDEX IF NOT EXISTS profiles_phone_idx ON public.profiles(phone);
CREATE INDEX IF NOT EXISTS profiles_name_trgm ON public.profiles USING GIN (full_name gin_trgm_ops);

CREATE TRIGGER profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION handle_updated_at();

-- Auto-create profile when a new auth user signs up
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, phone, role)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', NULL),
    NEW.phone,
    COALESCE((NEW.raw_user_meta_data->>'role')::user_role, 'consumer')
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ─────────────────────────────────────────────────────────────────────────────
-- TABLE 2: farms
-- ─────────────────────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS public.farms (
  id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  owner_id            UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  name                TEXT NOT NULL,
  description         TEXT,
  location            TEXT,
  location_lat        DOUBLE PRECISION,
  location_lng        DOUBLE PRECISION,
  photos              TEXT[] DEFAULT '{}',
  verification_status verification_status DEFAULT 'pending',
  type                farm_type DEFAULT 'natural_farming',
  certifications      TEXT[] DEFAULT '{}',
  area_acres          NUMERIC(10, 2),
  is_stay_available   BOOLEAN DEFAULT FALSE,
  rejection_reason    TEXT,
  created_at          TIMESTAMPTZ DEFAULT NOW(),
  updated_at          TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS farms_owner_idx ON public.farms(owner_id);
CREATE INDEX IF NOT EXISTS farms_status_idx ON public.farms(verification_status);
CREATE INDEX IF NOT EXISTS farms_type_idx ON public.farms(type);
CREATE INDEX IF NOT EXISTS farms_name_trgm ON public.farms USING GIN (name gin_trgm_ops);

CREATE TRIGGER farms_updated_at
  BEFORE UPDATE ON public.farms
  FOR EACH ROW EXECUTE FUNCTION handle_updated_at();

-- ─────────────────────────────────────────────────────────────────────────────
-- TABLE 3: events
-- ─────────────────────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS public.events (
  id           UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  organizer_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  farm_id      UUID REFERENCES public.farms(id) ON DELETE SET NULL,
  title        TEXT NOT NULL,
  type         event_type NOT NULL,
  description  TEXT,
  start_date   TIMESTAMPTZ NOT NULL,
  end_date     TIMESTAMPTZ,
  location     TEXT,
  capacity     INTEGER,
  fee          NUMERIC(10, 2) DEFAULT 0,
  photos       TEXT[] DEFAULT '{}',
  tags         TEXT[] DEFAULT '{}',
  is_active    BOOLEAN DEFAULT TRUE,
  created_at   TIMESTAMPTZ DEFAULT NOW(),
  updated_at   TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS events_organizer_idx ON public.events(organizer_id);
CREATE INDEX IF NOT EXISTS events_start_date_idx ON public.events(start_date);
CREATE INDEX IF NOT EXISTS events_type_idx ON public.events(type);
CREATE INDEX IF NOT EXISTS events_active_idx ON public.events(is_active);
CREATE INDEX IF NOT EXISTS events_title_trgm ON public.events USING GIN (title gin_trgm_ops);

CREATE TRIGGER events_updated_at
  BEFORE UPDATE ON public.events
  FOR EACH ROW EXECUTE FUNCTION handle_updated_at();

-- ─────────────────────────────────────────────────────────────────────────────
-- TABLE 4: event_registrations
-- ─────────────────────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS public.event_registrations (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  event_id      UUID NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  user_id       UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  status        event_registration_status DEFAULT 'registered',
  registered_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(event_id, user_id)
);

CREATE INDEX IF NOT EXISTS event_reg_event_idx ON public.event_registrations(event_id);
CREATE INDEX IF NOT EXISTS event_reg_user_idx ON public.event_registrations(user_id);

-- ─────────────────────────────────────────────────────────────────────────────
-- TABLE 5: volunteers
-- ─────────────────────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS public.volunteers (
  id                UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id           UUID NOT NULL UNIQUE REFERENCES public.profiles(id) ON DELETE CASCADE,
  skills            TEXT[] DEFAULT '{}',
  availability      TEXT,
  hours_contributed INTEGER DEFAULT 0,
  bio               TEXT,
  is_active         BOOLEAN DEFAULT TRUE,
  created_at        TIMESTAMPTZ DEFAULT NOW(),
  updated_at        TIMESTAMPTZ DEFAULT NOW()
);

CREATE TRIGGER volunteers_updated_at
  BEFORE UPDATE ON public.volunteers
  FOR EACH ROW EXECUTE FUNCTION handle_updated_at();

-- ─────────────────────────────────────────────────────────────────────────────
-- TABLE 6: nature_stars
-- ─────────────────────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS public.nature_stars (
  id         UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id    UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  farm_id    UUID REFERENCES public.farms(id) ON DELETE CASCADE,
  badge_type badge_type NOT NULL,
  reason     TEXT NOT NULL,
  awarded_by UUID NOT NULL REFERENCES public.profiles(id),
  awarded_at TIMESTAMPTZ DEFAULT NOW(),
  -- At least one of user_id or farm_id must be set
  CONSTRAINT nature_stars_target CHECK (user_id IS NOT NULL OR farm_id IS NOT NULL)
);

CREATE INDEX IF NOT EXISTS nature_stars_user_idx ON public.nature_stars(user_id);
CREATE INDEX IF NOT EXISTS nature_stars_farm_idx ON public.nature_stars(farm_id);
CREATE INDEX IF NOT EXISTS nature_stars_badge_idx ON public.nature_stars(badge_type);

-- ─────────────────────────────────────────────────────────────────────────────
-- TABLE 7: forest_spaces
-- ─────────────────────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS public.forest_spaces (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  registered_by   UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  name            TEXT NOT NULL,
  description     TEXT,
  location        TEXT,
  location_lat    DOUBLE PRECISION,
  location_lng    DOUBLE PRECISION,
  photos          TEXT[] DEFAULT '{}',
  access_type     forest_access_type DEFAULT 'open',
  area_hectares   NUMERIC(10, 2),
  best_season     TEXT,
  is_active       BOOLEAN DEFAULT TRUE,
  created_at      TIMESTAMPTZ DEFAULT NOW(),
  updated_at      TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS forest_spaces_access_idx ON public.forest_spaces(access_type);
CREATE INDEX IF NOT EXISTS forest_spaces_active_idx ON public.forest_spaces(is_active);

CREATE TRIGGER forest_spaces_updated_at
  BEFORE UPDATE ON public.forest_spaces
  FOR EACH ROW EXECUTE FUNCTION handle_updated_at();

-- ─────────────────────────────────────────────────────────────────────────────
-- TABLE 8: farm_stays
-- ─────────────────────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS public.farm_stays (
  id               UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  farm_id          UUID NOT NULL REFERENCES public.farms(id) ON DELETE CASCADE,
  title            TEXT NOT NULL,
  description      TEXT,
  price_per_night  NUMERIC(10, 2) NOT NULL DEFAULT 0,
  amenities        TEXT[] DEFAULT '{}',
  photos           TEXT[] DEFAULT '{}',
  max_guests       INTEGER DEFAULT 2,
  min_nights       INTEGER DEFAULT 1,
  is_active        BOOLEAN DEFAULT TRUE,
  created_at       TIMESTAMPTZ DEFAULT NOW(),
  updated_at       TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS farm_stays_farm_idx ON public.farm_stays(farm_id);
CREATE INDEX IF NOT EXISTS farm_stays_active_idx ON public.farm_stays(is_active);

CREATE TRIGGER farm_stays_updated_at
  BEFORE UPDATE ON public.farm_stays
  FOR EACH ROW EXECUTE FUNCTION handle_updated_at();

-- ─────────────────────────────────────────────────────────────────────────────
-- TABLE 9: bookings
-- ─────────────────────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS public.bookings (
  id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  stay_id             UUID NOT NULL REFERENCES public.farm_stays(id) ON DELETE RESTRICT,
  guest_id            UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  check_in            DATE NOT NULL,
  check_out           DATE NOT NULL,
  guests_count        INTEGER DEFAULT 1,
  total_price         NUMERIC(10, 2) NOT NULL,
  status              booking_status DEFAULT 'pending',
  razorpay_order_id   TEXT,
  razorpay_payment_id TEXT,
  notes               TEXT,
  created_at          TIMESTAMPTZ DEFAULT NOW(),
  updated_at          TIMESTAMPTZ DEFAULT NOW(),
  -- Validate dates
  CONSTRAINT bookings_dates_check CHECK (check_out > check_in)
);

CREATE INDEX IF NOT EXISTS bookings_stay_idx ON public.bookings(stay_id);
CREATE INDEX IF NOT EXISTS bookings_guest_idx ON public.bookings(guest_id);
CREATE INDEX IF NOT EXISTS bookings_status_idx ON public.bookings(status);
CREATE INDEX IF NOT EXISTS bookings_dates_idx ON public.bookings(check_in, check_out);

CREATE TRIGGER bookings_updated_at
  BEFORE UPDATE ON public.bookings
  FOR EACH ROW EXECUTE FUNCTION handle_updated_at();

-- ─────────────────────────────────────────────────────────────────────────────
-- TABLE 10: seeds_plants
-- ─────────────────────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS public.seeds_plants (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  saver_id        UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  name            TEXT NOT NULL,
  local_name      TEXT,
  type            seed_plant_type DEFAULT 'seed',
  description     TEXT,
  exchange_type   exchange_type DEFAULT 'exchange',
  quantity        INTEGER,
  quantity_unit   TEXT DEFAULT 'packets',
  price           NUMERIC(10, 2),  -- only if exchange_type = 'sale'
  photos          TEXT[] DEFAULT '{}',
  is_available    BOOLEAN DEFAULT TRUE,
  created_at      TIMESTAMPTZ DEFAULT NOW(),
  updated_at      TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS seeds_saver_idx ON public.seeds_plants(saver_id);
CREATE INDEX IF NOT EXISTS seeds_type_idx ON public.seeds_plants(type);
CREATE INDEX IF NOT EXISTS seeds_exchange_idx ON public.seeds_plants(exchange_type);
CREATE INDEX IF NOT EXISTS seeds_available_idx ON public.seeds_plants(is_available);
CREATE INDEX IF NOT EXISTS seeds_name_trgm ON public.seeds_plants USING GIN (name gin_trgm_ops);

CREATE TRIGGER seeds_plants_updated_at
  BEFORE UPDATE ON public.seeds_plants
  FOR EACH ROW EXECUTE FUNCTION handle_updated_at();

-- ─────────────────────────────────────────────────────────────────────────────
-- ROW LEVEL SECURITY POLICIES
-- ─────────────────────────────────────────────────────────────────────────────

-- Enable RLS on all tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.farms ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.event_registrations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.volunteers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.nature_stars ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.forest_spaces ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.farm_stays ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.seeds_plants ENABLE ROW LEVEL SECURITY;

-- Helper function: is current user an admin?
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND role = 'admin'
  );
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- ── profiles ──────────────────────────────────────────────────────────────────
-- Admin: full access. Users: read all, update own.
CREATE POLICY "Admin full access on profiles"
  ON public.profiles FOR ALL TO authenticated
  USING (is_admin()) WITH CHECK (is_admin());

CREATE POLICY "Users can read all profiles"
  ON public.profiles FOR SELECT TO authenticated
  USING (true);

CREATE POLICY "Users can update own profile"
  ON public.profiles FOR UPDATE TO authenticated
  USING (id = auth.uid()) WITH CHECK (id = auth.uid());

-- ── farms ─────────────────────────────────────────────────────────────────────
-- Admin: full. Farmers: own farms. Public: read approved.
CREATE POLICY "Admin full access on farms"
  ON public.farms FOR ALL TO authenticated
  USING (is_admin()) WITH CHECK (is_admin());

CREATE POLICY "Farmers manage own farms"
  ON public.farms FOR ALL TO authenticated
  USING (owner_id = auth.uid()) WITH CHECK (owner_id = auth.uid());

CREATE POLICY "Anyone can read approved farms"
  ON public.farms FOR SELECT TO authenticated
  USING (verification_status = 'approved');

-- ── events ────────────────────────────────────────────────────────────────────
CREATE POLICY "Admin full access on events"
  ON public.events FOR ALL TO authenticated
  USING (is_admin()) WITH CHECK (is_admin());

CREATE POLICY "Organisers manage own events"
  ON public.events FOR ALL TO authenticated
  USING (organizer_id = auth.uid()) WITH CHECK (organizer_id = auth.uid());

CREATE POLICY "Authenticated users can read active events"
  ON public.events FOR SELECT TO authenticated
  USING (is_active = true);

-- ── event_registrations ───────────────────────────────────────────────────────
CREATE POLICY "Admin full access on event_registrations"
  ON public.event_registrations FOR ALL TO authenticated
  USING (is_admin()) WITH CHECK (is_admin());

CREATE POLICY "Users manage own registrations"
  ON public.event_registrations FOR ALL TO authenticated
  USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

-- ── volunteers ────────────────────────────────────────────────────────────────
CREATE POLICY "Admin full access on volunteers"
  ON public.volunteers FOR ALL TO authenticated
  USING (is_admin()) WITH CHECK (is_admin());

CREATE POLICY "Volunteers manage own record"
  ON public.volunteers FOR ALL TO authenticated
  USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

CREATE POLICY "Anyone can read volunteer profiles"
  ON public.volunteers FOR SELECT TO authenticated
  USING (true);

-- ── nature_stars ──────────────────────────────────────────────────────────────
CREATE POLICY "Admin full access on nature_stars"
  ON public.nature_stars FOR ALL TO authenticated
  USING (is_admin()) WITH CHECK (is_admin());

CREATE POLICY "Anyone can read nature stars"
  ON public.nature_stars FOR SELECT TO authenticated
  USING (true);

-- ── forest_spaces ─────────────────────────────────────────────────────────────
CREATE POLICY "Admin full access on forest_spaces"
  ON public.forest_spaces FOR ALL TO authenticated
  USING (is_admin()) WITH CHECK (is_admin());

CREATE POLICY "Registrants manage own spaces"
  ON public.forest_spaces FOR ALL TO authenticated
  USING (registered_by = auth.uid()) WITH CHECK (registered_by = auth.uid());

CREATE POLICY "Anyone can read active forest spaces"
  ON public.forest_spaces FOR SELECT TO authenticated
  USING (is_active = true);

-- ── farm_stays ────────────────────────────────────────────────────────────────
CREATE POLICY "Admin full access on farm_stays"
  ON public.farm_stays FOR ALL TO authenticated
  USING (is_admin()) WITH CHECK (is_admin());

CREATE POLICY "Farm owners manage stays"
  ON public.farm_stays FOR ALL TO authenticated
  USING (
    farm_id IN (SELECT id FROM public.farms WHERE owner_id = auth.uid())
  );

CREATE POLICY "Anyone can read active stays"
  ON public.farm_stays FOR SELECT TO authenticated
  USING (is_active = true);

-- ── bookings ──────────────────────────────────────────────────────────────────
CREATE POLICY "Admin full access on bookings"
  ON public.bookings FOR ALL TO authenticated
  USING (is_admin()) WITH CHECK (is_admin());

CREATE POLICY "Guests manage own bookings"
  ON public.bookings FOR ALL TO authenticated
  USING (guest_id = auth.uid()) WITH CHECK (guest_id = auth.uid());

CREATE POLICY "Farm owners read bookings for their stays"
  ON public.bookings FOR SELECT TO authenticated
  USING (
    stay_id IN (
      SELECT fs.id FROM public.farm_stays fs
      JOIN public.farms f ON f.id = fs.farm_id
      WHERE f.owner_id = auth.uid()
    )
  );

-- ── seeds_plants ──────────────────────────────────────────────────────────────
CREATE POLICY "Admin full access on seeds_plants"
  ON public.seeds_plants FOR ALL TO authenticated
  USING (is_admin()) WITH CHECK (is_admin());

CREATE POLICY "Savers manage own listings"
  ON public.seeds_plants FOR ALL TO authenticated
  USING (saver_id = auth.uid()) WITH CHECK (saver_id = auth.uid());

CREATE POLICY "Anyone can read available seeds"
  ON public.seeds_plants FOR SELECT TO authenticated
  USING (is_available = true);

-- ─────────────────────────────────────────────────────────────────────────────
-- SEED: First admin account placeholder
-- The first user to sign up with the email configured in Supabase auth
-- will be promoted to admin via the admin dashboard or the SQL below.
--
-- Run this after your first sign-up to promote yourself:
--   UPDATE public.profiles SET role = 'admin' WHERE phone = '+91XXXXXXXXXX';
-- ─────────────────────────────────────────────────────────────────────────────

-- Done!
SELECT 'Bhumaatha schema migration completed successfully.' AS status;
