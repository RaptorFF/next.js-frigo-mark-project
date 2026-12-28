BEGIN;

ALTER TABLE frigomark.booking_settings
  ADD COLUMN IF NOT EXISTS online_booking_enabled BOOLEAN NOT NULL DEFAULT FALSE;

CREATE OR REPLACE FUNCTION frigomark.enforce_online_booking_enabled()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
  v_enabled BOOLEAN;
BEGIN
  IF NOT frigomark.is_admin() THEN
    SELECT online_booking_enabled
    INTO v_enabled
    FROM frigomark.booking_settings
    WHERE id
    FOR SHARE;

    IF v_enabled IS DISTINCT FROM TRUE THEN
      RAISE EXCEPTION 'online_booking_disabled'
        USING ERRCODE = 'P0001';
    END IF;
  END IF;

  RETURN NEW;
END;
$function$;

REVOKE ALL ON FUNCTION frigomark.enforce_online_booking_enabled() FROM PUBLIC;

DROP TRIGGER IF EXISTS reservations_enforce_online_booking ON frigomark.reservations;
CREATE TRIGGER reservations_enforce_online_booking
  BEFORE INSERT ON frigomark.reservations
  FOR EACH ROW EXECUTE FUNCTION frigomark.enforce_online_booking_enabled();

COMMIT;
