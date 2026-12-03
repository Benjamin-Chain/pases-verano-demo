-- Club de Verano - PostgreSQL schema
-- Run this on the target database (defaultdb) before starting the API.

BEGIN;

CREATE TABLE IF NOT EXISTS pases (
  id BIGSERIAL PRIMARY KEY,
  numero INTEGER NOT NULL UNIQUE,
  nombre TEXT NOT NULL,
  clase TEXT NOT NULL,
  grupo TEXT NOT NULL,
  extraviado BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT pases_numero_range_chk CHECK (numero >= 1 AND numero <= 550)
);

CREATE INDEX IF NOT EXISTS pases_nombre_lower_idx ON pases ((lower(nombre)));
CREATE INDEX IF NOT EXISTS pases_extraviado_idx ON pases (extraviado);

CREATE TABLE IF NOT EXISTS remeras (
  id BIGSERIAL PRIMARY KEY,
  nombre TEXT NOT NULL,
  -- For "voluntario" we allow class/group to be null
  clase TEXT NULL,
  grupo TEXT NULL,
  talle TEXT NOT NULL,
  color TEXT NOT NULL,
  persona_tipo TEXT NOT NULL DEFAULT 'alumno',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS remeras_nombre_lower_idx ON remeras ((lower(nombre)));

-- Idempotent migrations for existing databases
ALTER TABLE remeras ADD COLUMN IF NOT EXISTS persona_tipo TEXT NOT NULL DEFAULT 'alumno';
ALTER TABLE remeras ALTER COLUMN clase DROP NOT NULL;
ALTER TABLE remeras ALTER COLUMN grupo DROP NOT NULL;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'remeras_persona_tipo_chk'
  ) THEN
    ALTER TABLE remeras
      ADD CONSTRAINT remeras_persona_tipo_chk
      CHECK (persona_tipo IN ('alumno', 'voluntario'));
  END IF;
END $$;

COMMIT;


