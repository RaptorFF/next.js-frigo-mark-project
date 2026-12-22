BEGIN;

CREATE OR REPLACE FUNCTION frigomark.get_first_available_time(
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
BEGIN
  IF NOT coalesce(frigomark.is_admin(), FALSE) THEN
    RAISE EXCEPTION 'Admin access required'
      USING ERRCODE = '42501';
  END IF;

  SELECT bs.*
  INTO v_settings
  FROM frigomark.booking_settings AS bs
  WHERE bs.id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Booking settings are not configured'
      USING ERRCODE = '22023';
  END IF;

  RETURN QUERY
  SELECT candidates.local_date::DATE, times.available_time
  FROM pg_catalog.generate_series(
    (pg_catalog.now() AT TIME ZONE v_settings.timezone)::DATE::TIMESTAMP,
    (
      (pg_catalog.now() AT TIME ZONE v_settings.timezone)::DATE + 90
    )::TIMESTAMP,
    INTERVAL '1 day'
  ) AS candidates(local_date)
  CROSS JOIN LATERAL frigomark.get_available_times(
    p_service_key,
    candidates.local_date::DATE,
    NULL::BIGINT
  ) AS times
  WHERE times.availability_status = 'available'
  ORDER BY candidates.local_date, times.available_time
  LIMIT 1;
END;
$function$;

REVOKE ALL ON FUNCTION frigomark.get_first_available_time(TEXT)
  FROM PUBLIC;
GRANT EXECUTE ON FUNCTION frigomark.get_first_available_time(TEXT)
  TO authenticated;

COMMIT;
