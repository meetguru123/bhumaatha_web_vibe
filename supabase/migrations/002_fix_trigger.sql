-- ─────────────────────────────────────────────────────────────────────────────
-- Migration 002: Fix handle_new_user trigger
-- Wraps profile insert in exception handler so trigger never blocks user creation
-- ─────────────────────────────────────────────────────────────────────────────

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  BEGIN
    INSERT INTO public.profiles (id, full_name, phone, role)
    VALUES (
      NEW.id,
      NEW.raw_user_meta_data->>'full_name',
      NULLIF(NEW.phone, ''),   -- store NULL instead of empty string
      CASE
        WHEN NEW.raw_user_meta_data->>'role' IN (
          'admin','farmer','consumer','volunteer','expert','seed_saver'
        )
        THEN (NEW.raw_user_meta_data->>'role')::user_role
        ELSE 'consumer'::user_role
      END
    )
    ON CONFLICT (id) DO UPDATE SET
      full_name = EXCLUDED.full_name,
      phone     = COALESCE(EXCLUDED.phone, public.profiles.phone),
      updated_at = NOW();

  EXCEPTION WHEN OTHERS THEN
    -- Never block user creation — log and continue
    RAISE WARNING '[handle_new_user] Profile creation failed for %: %', NEW.id, SQLERRM;
  END;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

SELECT 'Trigger fix applied.' AS status;
