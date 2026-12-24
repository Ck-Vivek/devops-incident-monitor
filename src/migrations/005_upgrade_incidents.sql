BEGIN;

DO $$
BEGIN
    IF EXISTS (
        SELECT 1
        FROM information_schema.columns
        WHERE table_schema = 'public'
          AND table_name = 'incidents'
          AND column_name = 'started_at'
    ) AND NOT EXISTS (
        SELECT 1
        FROM information_schema.columns
        WHERE table_schema = 'public'
          AND table_name = 'incidents'
          AND column_name = 'created_at'
    ) THEN
        ALTER TABLE public.incidents RENAME COLUMN started_at TO created_at;
    END IF;

    IF EXISTS (
        SELECT 1
        FROM information_schema.columns
        WHERE table_schema = 'public'
          AND table_name = 'incidents'
          AND column_name = 'resloved_at'
    ) AND NOT EXISTS (
        SELECT 1
        FROM information_schema.columns
        WHERE table_schema = 'public'
          AND table_name = 'incidents'
          AND column_name = 'resolved_at'
    ) THEN
        ALTER TABLE public.incidents RENAME COLUMN resloved_at TO resolved_at;
    END IF;
END
$$;

ALTER TABLE public.incidents
    ADD COLUMN IF NOT EXISTS title VARCHAR(200),
    ADD COLUMN IF NOT EXISTS description TEXT,
    ADD COLUMN IF NOT EXISTS severity VARCHAR(20) NOT NULL DEFAULT 'HIGH',
    ADD COLUMN IF NOT EXISTS assigned_to INT REFERENCES public.users(id) ON DELETE SET NULL,
    ADD COLUMN IF NOT EXISTS resolution_note TEXT,
    ADD COLUMN IF NOT EXISTS created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    ADD COLUMN IF NOT EXISTS resolved_at TIMESTAMP;

DO $$
BEGIN
    IF EXISTS (
        SELECT 1
        FROM information_schema.columns
        WHERE table_schema = 'public'
          AND table_name = 'incidents'
          AND column_name = 'error_message'
    ) THEN
        EXECUTE 'UPDATE public.incidents SET description = error_message WHERE description IS NULL';
    END IF;
END
$$;

UPDATE public.incidents
SET title = 'Incident ' || id::TEXT
WHERE title IS NULL;

ALTER TABLE public.incidents
    ALTER COLUMN title SET NOT NULL;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM pg_constraint
        WHERE conrelid = 'public.incidents'::regclass
          AND conname = 'incidents_severity_check'
    ) THEN
        ALTER TABLE public.incidents
            ADD CONSTRAINT incidents_severity_check
            CHECK (severity IN ('LOW', 'MEDIUM', 'HIGH', 'CRITICAL'));
    END IF;

    IF NOT EXISTS (
        SELECT 1
        FROM pg_constraint
        WHERE conrelid = 'public.incidents'::regclass
          AND conname = 'incidents_status_check'
    ) THEN
        ALTER TABLE public.incidents
            ADD CONSTRAINT incidents_status_check
            CHECK (status IN ('OPEN', 'INVESTIGATING', 'RESOLVED'));
    END IF;
END
$$;

CREATE INDEX IF NOT EXISTS idx_incidents_users_status
    ON public.incidents(user_id, status);

CREATE UNIQUE INDEX IF NOT EXISTS idx_unique_active_incident_per_service
    ON public.incidents(service_id)
    WHERE status IN ('OPEN', 'INVESTIGATING');

COMMIT;
