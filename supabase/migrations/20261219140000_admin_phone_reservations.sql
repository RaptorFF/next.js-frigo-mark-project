BEGIN;

ALTER TABLE frigomark.reservations
  ALTER COLUMN email DROP NOT NULL;

ALTER TABLE frigomark.reservations
  DROP CONSTRAINT IF EXISTS reservations_email_check;

ALTER TABLE frigomark.reservations
  ADD CONSTRAINT reservations_email_valid
  CHECK (
    email IS NULL
    OR (
      char_length(btrim(email)) BETWEEN 3 AND 254
      AND btrim(email) ~ '^[^@[:space:]]+@[^@[:space:]]+[.][^@[:space:]]+$'
    )
  );

CREATE OR REPLACE FUNCTION frigomark.create_reservation(
  p_service_key TEXT,
  p_date DATE,
  p_time TIME,
  p_name TEXT,
  p_email TEXT,
  p_phone TEXT,
  p_address TEXT,
  p_notes TEXT DEFAULT ''
)
RETURNS BIGINT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
  v_service frigomark.services%ROWTYPE;
  v_settings frigomark.booking_settings%ROWTYPE;
  v_business_hours frigomark.business_hours%ROWTYPE;
  v_local_start TIMESTAMP WITHOUT TIME ZONE;
  v_local_end TIMESTAMP WITHOUT TIME ZONE;
  v_starts_at TIMESTAMPTZ;
  v_reservation_id BIGINT;
BEGIN
  IF p_date IS NULL OR p_time IS NULL THEN
    RAISE EXCEPTION 'A date and time are required'
      USING ERRCODE = '22023';
  END IF;

  IF p_name IS NULL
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

  INSERT INTO frigomark.reservations (
    service_id,
    service_name,
    starts_at,
    duration_minutes,
    name,
    email,
    phone,
    address,
    notes
  )
  VALUES (
    v_service.id,
    v_service.name,
    v_starts_at,
    v_service.duration_minutes,
    btrim(p_name),
    CASE WHEN p_email IS NULL THEN NULL ELSE lower(btrim(p_email)) END,
    btrim(p_phone),
    btrim(p_address),
    coalesce(btrim(p_notes), '')
  )
  RETURNING id INTO v_reservation_id;

  RETURN v_reservation_id;
END;
$function$;

REVOKE ALL ON FUNCTION frigomark.create_reservation(
  TEXT, DATE, TIME, TEXT, TEXT, TEXT, TEXT, TEXT
) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION frigomark.create_reservation(
  TEXT, DATE, TIME, TEXT, TEXT, TEXT, TEXT, TEXT
) TO anon, authenticated;

COMMIT;
