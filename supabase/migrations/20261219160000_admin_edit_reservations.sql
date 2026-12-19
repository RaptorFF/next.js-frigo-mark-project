BEGIN;

DROP FUNCTION frigomark.get_available_times(TEXT, DATE);

CREATE FUNCTION frigomark.get_available_times(
  p_service_key TEXT,
  p_date DATE,
  p_exclude_reservation_id BIGINT DEFAULT NULL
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
  v_existing_status TEXT;
  v_first_start TIMESTAMP WITHOUT TIME ZONE;
  v_last_start TIMESTAMP WITHOUT TIME ZONE;
BEGIN
  IF p_date IS NULL THEN
    RAISE EXCEPTION 'A date is required'
      USING ERRCODE = '22023';
  END IF;

  IF p_exclude_reservation_id IS NOT NULL THEN
    IF NOT coalesce(frigomark.is_admin(), FALSE) THEN
      RAISE EXCEPTION 'Admin access required'
        USING ERRCODE = '42501';
    END IF;

    SELECT r.status
    INTO v_existing_status
    FROM frigomark.reservations AS r
    WHERE r.id = p_exclude_reservation_id;

    IF NOT FOUND OR v_existing_status NOT IN ('pending', 'confirmed') THEN
      RAISE EXCEPTION 'Active reservation not found'
        USING ERRCODE = '22023';
    END IF;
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
          AND (
            p_exclude_reservation_id IS NULL
            OR r.id <> p_exclude_reservation_id
          )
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

REVOKE ALL ON FUNCTION frigomark.get_available_times(TEXT, DATE, BIGINT)
  FROM PUBLIC;
GRANT EXECUTE ON FUNCTION frigomark.get_available_times(TEXT, DATE, BIGINT)
  TO anon, authenticated;

CREATE OR REPLACE FUNCTION frigomark.update_reservation(
  p_reservation_id BIGINT,
  p_service_key TEXT,
  p_date DATE,
  p_time TIME,
  p_name TEXT,
  p_email TEXT,
  p_phone TEXT,
  p_address TEXT,
  p_notes TEXT DEFAULT ''
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
  v_existing_status TEXT;
  v_service frigomark.services%ROWTYPE;
  v_settings frigomark.booking_settings%ROWTYPE;
  v_business_hours frigomark.business_hours%ROWTYPE;
  v_local_start TIMESTAMP WITHOUT TIME ZONE;
  v_local_end TIMESTAMP WITHOUT TIME ZONE;
  v_starts_at TIMESTAMPTZ;
BEGIN
  IF NOT coalesce(frigomark.is_admin(), FALSE) THEN
    RAISE EXCEPTION 'Admin access required'
      USING ERRCODE = '42501';
  END IF;

  SELECT r.status
  INTO v_existing_status
  FROM frigomark.reservations AS r
  WHERE r.id = p_reservation_id
  FOR UPDATE;

  IF NOT FOUND OR v_existing_status NOT IN ('pending', 'confirmed') THEN
    RAISE EXCEPTION 'Only active reservations can be edited'
      USING ERRCODE = '22023';
  END IF;

  IF p_date IS NULL OR p_time IS NULL
    OR p_name IS NULL
    OR char_length(btrim(p_name)) NOT BETWEEN 2 AND 255
    OR (
      p_email IS NOT NULL
      AND (
        char_length(btrim(p_email)) NOT BETWEEN 3 AND 254
        OR btrim(p_email) !~ '^[^@[:space:]]+@[^@[:space:]]+[.][^@[:space:]]+$'
      )
    )
    OR p_phone IS NULL
    OR char_length(btrim(p_phone)) NOT BETWEEN 3 AND 50
    OR p_address IS NULL
    OR char_length(btrim(p_address)) NOT BETWEEN 3 AND 500
    OR char_length(coalesce(p_notes, '')) > 2000
  THEN
    RAISE EXCEPTION 'Invalid reservation details'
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

  v_local_start := p_date + p_time;
  v_starts_at := pg_catalog.make_timestamptz(
    EXTRACT(YEAR FROM p_date)::INTEGER,
    EXTRACT(MONTH FROM p_date)::INTEGER,
    EXTRACT(DAY FROM p_date)::INTEGER,
    EXTRACT(HOUR FROM p_time)::INTEGER,
    EXTRACT(MINUTE FROM p_time)::INTEGER,
    EXTRACT(SECOND FROM p_time)::DOUBLE PRECISION,
    v_settings.timezone
  );

  IF v_starts_at <= pg_catalog.now()
    OR v_starts_at AT TIME ZONE v_settings.timezone <> v_local_start
  THEN
    RAISE EXCEPTION 'The selected time is invalid or in the past'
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

  v_local_end := (
    v_starts_at + v_service.duration_minutes * INTERVAL '1 minute'
  ) AT TIME ZONE v_settings.timezone;

  IF v_local_start::date <> v_local_end::date THEN
    RAISE EXCEPTION 'The reservation must fit within one business day'
      USING ERRCODE = '22023';
  END IF;

  SELECT bh.*
  INTO v_business_hours
  FROM frigomark.business_hours AS bh
  WHERE bh.weekday = EXTRACT(ISODOW FROM v_local_start)::SMALLINT;

  IF NOT FOUND
    OR v_local_start::time < v_business_hours.opens_at
    OR v_local_end::time > v_business_hours.closes_at
    OR MOD(
      EXTRACT(EPOCH FROM (v_local_start::time - v_business_hours.opens_at))::INTEGER,
      v_settings.slot_interval_minutes * 60
    ) <> 0
  THEN
    RAISE EXCEPTION 'The selected time is outside business hours'
      USING ERRCODE = '22023';
  END IF;

  UPDATE frigomark.reservations
  SET service_id = v_service.id,
      service_name = v_service.name,
      starts_at = v_starts_at,
      duration_minutes = v_service.duration_minutes,
      name = btrim(p_name),
      email = CASE WHEN p_email IS NULL THEN NULL ELSE lower(btrim(p_email)) END,
      phone = btrim(p_phone),
      address = btrim(p_address),
      notes = coalesce(btrim(p_notes), '')
  WHERE id = p_reservation_id;

  RETURN TRUE;
END;
$function$;

REVOKE ALL ON FUNCTION frigomark.update_reservation(
  BIGINT, TEXT, DATE, TIME, TEXT, TEXT, TEXT, TEXT, TEXT
) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION frigomark.update_reservation(
  BIGINT, TEXT, DATE, TIME, TEXT, TEXT, TEXT, TEXT, TEXT
) TO authenticated;

COMMIT;
