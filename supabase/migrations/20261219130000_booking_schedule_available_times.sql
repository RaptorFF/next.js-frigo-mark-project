BEGIN;

UPDATE frigomark.booking_settings
SET timezone = 'Europe/Belgrade',
    slot_interval_minutes = 30
WHERE id = TRUE;

INSERT INTO frigomark.business_hours (weekday, opens_at, closes_at)
VALUES
  (1, '09:00', '17:00'),
  (2, '09:00', '17:00'),
  (3, '09:00', '17:00'),
  (4, '09:00', '17:00'),
  (5, '09:00', '17:00')
ON CONFLICT (weekday) DO UPDATE
SET opens_at = EXCLUDED.opens_at,
    closes_at = EXCLUDED.closes_at;

DELETE FROM frigomark.business_hours
WHERE weekday IN (6, 7);

UPDATE frigomark.services
SET duration_minutes = 60,
    is_active = TRUE
WHERE service_key IN (
  'installation',
  'maintenance',
  'repair',
  'heatPump',
  'cleaning',
  'thermostat',
  'emergency'
);

CREATE OR REPLACE FUNCTION frigomark.get_available_times(
  p_service_key TEXT,
  p_date DATE
)
RETURNS TABLE (available_time TIME, availability_status TEXT)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
  v_service frigomark.services%ROWTYPE;
  v_settings frigomark.booking_settings%ROWTYPE;
  v_business_hours frigomark.business_hours%ROWTYPE;
  v_first_start TIMESTAMP WITHOUT TIME ZONE;
  v_last_start TIMESTAMP WITHOUT TIME ZONE;
BEGIN
  IF p_date IS NULL THEN
    RAISE EXCEPTION 'A date is required'
      USING ERRCODE = '22023';
  END IF;

  SELECT bs.*
  INTO v_settings
  FROM frigomark.booking_settings AS bs
  WHERE bs.id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Booking settings are not configured'
      USING ERRCODE = '22023';
  END IF;

  IF p_date < (pg_catalog.now() AT TIME ZONE v_settings.timezone)::DATE
    OR p_date > (pg_catalog.now() AT TIME ZONE v_settings.timezone)::DATE + 90
  THEN
    RAISE EXCEPTION 'The selected date is outside the booking window'
      USING ERRCODE = '22023';
  END IF;

  SELECT s.*
  INTO v_service
  FROM frigomark.services AS s
  WHERE s.service_key = p_service_key
    AND s.is_active;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'The selected service is unavailable'
      USING ERRCODE = '22023';
  END IF;

  SELECT bh.*
  INTO v_business_hours
  FROM frigomark.business_hours AS bh
  WHERE bh.weekday = EXTRACT(ISODOW FROM p_date)::SMALLINT;

  IF NOT FOUND THEN
    RETURN;
  END IF;

  v_first_start := p_date + v_business_hours.opens_at;
  v_last_start := p_date + v_business_hours.closes_at
    - v_service.duration_minutes * INTERVAL '1 minute';

  IF v_last_start < v_first_start THEN
    RETURN;
  END IF;

  RETURN QUERY
  SELECT
    generated.local_start::TIME,
    CASE
      WHEN generated.local_start AT TIME ZONE v_settings.timezone <= pg_catalog.now()
        THEN 'past'
      WHEN EXISTS (
        SELECT 1
        FROM frigomark.reservations AS r
        WHERE r.status IN ('pending', 'confirmed')
          AND r.starts_at < (
            generated.local_start AT TIME ZONE v_settings.timezone
          ) + v_service.duration_minutes * INTERVAL '1 minute'
          AND r.ends_at > (
            generated.local_start AT TIME ZONE v_settings.timezone
          )
      )
        THEN 'busy'
      ELSE 'available'
    END
  FROM pg_catalog.generate_series(
    v_first_start,
    v_last_start,
    pg_catalog.make_interval(mins => v_settings.slot_interval_minutes)
  ) AS generated(local_start)
  WHERE (
      generated.local_start AT TIME ZONE v_settings.timezone
    ) > pg_catalog.now()
    AND (
      (generated.local_start AT TIME ZONE v_settings.timezone)
      AT TIME ZONE v_settings.timezone
    ) = generated.local_start
  ORDER BY generated.local_start;
END;
$function$;

REVOKE ALL ON FUNCTION frigomark.get_available_times(TEXT, DATE) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION frigomark.get_available_times(TEXT, DATE)
  TO anon, authenticated;

COMMIT;
