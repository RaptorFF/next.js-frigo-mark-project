BEGIN;

CREATE OR REPLACE FUNCTION frigomark.get_public_first_available_time(
  p_service_key TEXT
)
RETURNS TABLE (available_date DATE, available_time TIME)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
  v_settings frigomark.booking_settings%ROWTYPE;
  v_current_date DATE;
  v_local_date DATE;
  v_available_time TIME;
BEGIN
  SELECT bs.*
  INTO v_settings
  FROM frigomark.booking_settings AS bs
  WHERE bs.id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Booking settings are not configured'
      USING ERRCODE = '22023';
  END IF;

  v_current_date :=
    (pg_catalog.now() AT TIME ZONE v_settings.timezone)::DATE;

  FOR v_local_date IN
    SELECT candidates.local_date::DATE
    FROM pg_catalog.generate_series(
      v_current_date::TIMESTAMP,
      (v_current_date + 90)::TIMESTAMP,
      INTERVAL '1 day'
    ) AS candidates(local_date)
  LOOP
    SELECT times.available_time
    INTO v_available_time
    FROM frigomark.get_available_times(
      p_service_key,
      v_local_date,
      NULL::BIGINT
    ) AS times
    WHERE times.availability_status = 'available'
    ORDER BY times.available_time
    LIMIT 1;

    IF FOUND THEN
      RETURN QUERY SELECT v_local_date, v_available_time;
      RETURN;
    END IF;
  END LOOP;
END;
$function$;

REVOKE ALL ON FUNCTION frigomark.get_public_first_available_time(TEXT)
  FROM PUBLIC;
GRANT EXECUTE ON FUNCTION frigomark.get_public_first_available_time(TEXT)
  TO anon, authenticated;

COMMIT;
