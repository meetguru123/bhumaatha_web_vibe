-- Migration 006: add is_active to farms and events
ALTER TABLE public.farms
  ADD COLUMN IF NOT EXISTS is_active boolean NOT NULL DEFAULT true;

ALTER TABLE public.events
  ADD COLUMN IF NOT EXISTS is_active boolean NOT NULL DEFAULT true;

CREATE INDEX IF NOT EXISTS farms_is_active_idx  ON public.farms(is_active);
CREATE INDEX IF NOT EXISTS events_is_active_idx ON public.events(is_active);
