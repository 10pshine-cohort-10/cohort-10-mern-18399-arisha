-- Safe, repeatable timestamp migration.
-- TIMESTAMPTZ columns are left unchanged.
-- Legacy TIMESTAMP WITHOUT TIME ZONE columns are converted only after
-- explicitly confirming that their stored wall-clock values represent UTC.
-- To authorize that conversion, uncomment the SET LOCAL line below.

BEGIN;

-- Uncomment ONLY if you have confirmed that every legacy timestamp value
-- in this database represents UTC:
-- SET LOCAL app.legacy_timestamp_timezone = 'UTC';

DO $migration$
DECLARE
    column_type TEXT;
    confirmed_timezone TEXT := current_setting('app.legacy_timestamp_timezone', true);
BEGIN
    SELECT data_type INTO column_type
    FROM information_schema.columns
    WHERE table_schema = current_schema()
      AND table_name = 'users'
      AND column_name = 'created_at';

    IF column_type IS NULL THEN
        RAISE EXCEPTION 'Expected column users.created_at was not found in schema %', current_schema();
    ELSIF column_type = 'timestamp without time zone' THEN
        IF confirmed_timezone IS DISTINCT FROM 'UTC' THEN
            RAISE EXCEPTION 'users.created_at is timezone-less. Confirm its stored timezone is UTC before enabling this migration.';
        END IF;
        ALTER TABLE users
            ALTER COLUMN created_at TYPE TIMESTAMPTZ
            USING created_at AT TIME ZONE 'UTC';
    ELSIF column_type <> 'timestamp with time zone' THEN
        RAISE EXCEPTION 'Unsupported type for users.created_at: %', column_type;
    END IF;

    SELECT data_type INTO column_type
    FROM information_schema.columns
    WHERE table_schema = current_schema()
      AND table_name = 'notes'
      AND column_name = 'created_at';

    IF column_type IS NULL THEN
        RAISE EXCEPTION 'Expected column notes.created_at was not found in schema %', current_schema();
    ELSIF column_type = 'timestamp without time zone' THEN
        IF confirmed_timezone IS DISTINCT FROM 'UTC' THEN
            RAISE EXCEPTION 'notes.created_at is timezone-less. Confirm its stored timezone is UTC before enabling this migration.';
        END IF;
        ALTER TABLE notes
            ALTER COLUMN created_at TYPE TIMESTAMPTZ
            USING created_at AT TIME ZONE 'UTC';
    ELSIF column_type <> 'timestamp with time zone' THEN
        RAISE EXCEPTION 'Unsupported type for notes.created_at: %', column_type;
    END IF;

    SELECT data_type INTO column_type
    FROM information_schema.columns
    WHERE table_schema = current_schema()
      AND table_name = 'notes'
      AND column_name = 'updated_at';

    IF column_type IS NULL THEN
        RAISE EXCEPTION 'Expected column notes.updated_at was not found in schema %', current_schema();
    ELSIF column_type = 'timestamp without time zone' THEN
        IF confirmed_timezone IS DISTINCT FROM 'UTC' THEN
            RAISE EXCEPTION 'notes.updated_at is timezone-less. Confirm its stored timezone is UTC before enabling this migration.';
        END IF;
        ALTER TABLE notes
            ALTER COLUMN updated_at TYPE TIMESTAMPTZ
            USING updated_at AT TIME ZONE 'UTC';
    ELSIF column_type <> 'timestamp with time zone' THEN
        RAISE EXCEPTION 'Unsupported type for notes.updated_at: %', column_type;
    END IF;
END
$migration$;

COMMIT;
