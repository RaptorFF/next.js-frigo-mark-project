BEGIN;

DO $migration$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime'
      AND schemaname = 'frigomark'
      AND tablename = 'reservations'
  ) THEN
    ALTER PUBLICATION supabase_realtime
      ADD TABLE frigomark.reservations;
  END IF;
END;
$migration$;

COMMIT;
