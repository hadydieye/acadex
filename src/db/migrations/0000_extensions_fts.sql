-- ACADEX — migration manuelle 0000 : extensions, recherche plein texte et fonctions communes.
-- Doit précéder la création des tables (colonnes générées et index d'unicité en dépendent).
-- Références : DATABASE_SCHEMA v1.1 §1 et §5, ADR-017 (ESR-09, ESR-16).

CREATE SCHEMA IF NOT EXISTS extensions;
--> statement-breakpoint
CREATE EXTENSION IF NOT EXISTS pgcrypto WITH SCHEMA extensions;
--> statement-breakpoint
CREATE EXTENSION IF NOT EXISTS unaccent WITH SCHEMA extensions;
--> statement-breakpoint
CREATE EXTENSION IF NOT EXISTS pgmq;
--> statement-breakpoint

-- Configuration FTS française insensible aux accents (« algebre » trouve « algèbre »).
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_ts_config WHERE cfgname = 'french_unaccent') THEN
    CREATE TEXT SEARCH CONFIGURATION public.french_unaccent (COPY = pg_catalog.french);
    ALTER TEXT SEARCH CONFIGURATION public.french_unaccent
      ALTER MAPPING FOR hword, hword_part, word
      WITH extensions.unaccent, pg_catalog.french_stem;
  END IF;
END
$$;
--> statement-breakpoint

-- Enveloppe IMMUTABLE de unaccent pour les index d'unicité (BR-016).
CREATE OR REPLACE FUNCTION public.immutable_unaccent(value text)
  RETURNS text
  LANGUAGE sql
  IMMUTABLE
  PARALLEL SAFE
  STRICT
  SET search_path = ''
AS $$
  SELECT extensions.unaccent('extensions.unaccent'::regdictionary, value)
$$;
--> statement-breakpoint

-- Maintien de updated_at quel que soit le client (application, worker, script).
CREATE OR REPLACE FUNCTION public.set_updated_at()
  RETURNS trigger
  LANGUAGE plpgsql
  SET search_path = ''
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END
$$;
