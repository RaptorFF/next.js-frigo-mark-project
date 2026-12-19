BEGIN;

CREATE SCHEMA IF NOT EXISTS frigomark;

CREATE TABLE IF NOT EXISTS frigomark.services (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  service_key TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  duration_minutes INTEGER NOT NULL DEFAULT 60
    CHECK (duration_minutes BETWEEN 15 AND 1440),
  is_active BOOLEAN NOT NULL DEFAULT FALSE,
  display_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

INSERT INTO frigomark.services (
  service_key,
  name,
  duration_minutes,
  display_order,
  is_active
)
VALUES
  ('installation', 'Instalacija klima uređaja', 60, 1, FALSE),
  ('maintenance', 'Održavanje HVAC sistema', 60, 2, FALSE),
  ('repair', 'Popravka električnih aparata', 60, 3, FALSE),
  ('heatPump', 'Instalacija i servis toplotnih pumpi', 60, 4, FALSE),
  ('cleaning', 'Čišćenje kanala', 60, 5, FALSE),
  ('thermostat', 'Instalacija termostata', 60, 6, FALSE),
  ('emergency', 'Hitna usluga', 60, 7, FALSE)
ON CONFLICT (service_key) DO NOTHING;

CREATE TABLE IF NOT EXISTS frigomark.booking_settings (
  id BOOLEAN PRIMARY KEY DEFAULT TRUE CHECK (id),
  timezone TEXT NOT NULL DEFAULT 'Europe/Belgrade',
  slot_interval_minutes SMALLINT NOT NULL DEFAULT 30
    CHECK (slot_interval_minutes BETWEEN 5 AND 240),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

INSERT INTO frigomark.booking_settings (id)
VALUES (TRUE)
ON CONFLICT (id) DO NOTHING;

CREATE TABLE IF NOT EXISTS frigomark.business_hours (
  weekday SMALLINT PRIMARY KEY CHECK (weekday BETWEEN 1 AND 7),
  opens_at TIME NOT NULL,
  closes_at TIME NOT NULL,
  CHECK (opens_at < closes_at)
);

CREATE TABLE IF NOT EXISTS frigomark.admin_users (
  user_id UUID PRIMARY KEY REFERENCES auth.users (id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS frigomark.reservations (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  service_id UUID NOT NULL REFERENCES frigomark.services (id) ON DELETE RESTRICT,
  service_name TEXT NOT NULL,
  starts_at TIMESTAMPTZ NOT NULL,
  duration_minutes INTEGER NOT NULL
    CHECK (duration_minutes BETWEEN 15 AND 1440),
  ends_at TIMESTAMPTZ NOT NULL,
  name TEXT NOT NULL CHECK (char_length(btrim(name)) BETWEEN 2 AND 255),
  email TEXT NOT NULL CHECK (char_length(btrim(email)) BETWEEN 3 AND 254),
  phone TEXT NOT NULL CHECK (char_length(btrim(phone)) BETWEEN 3 AND 50),
  address TEXT NOT NULL CHECK (char_length(btrim(address)) BETWEEN 3 AND 500),
  notes TEXT NOT NULL DEFAULT '' CHECK (char_length(notes) <= 2000),
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'confirmed', 'completed', 'cancelled')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT reservations_no_active_overlap
    EXCLUDE USING gist (
      tstzrange(starts_at, ends_at, '[)') WITH &&
    )
    WHERE (status IN ('pending', 'confirmed'))
);

CREATE INDEX IF NOT EXISTS reservations_starts_at_idx
  ON frigomark.reservations (starts_at);

CREATE INDEX IF NOT EXISTS reservations_status_idx
  ON frigomark.reservations (status);

CREATE OR REPLACE FUNCTION frigomark.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = ''
AS $function$
BEGIN
  NEW.updated_at := pg_catalog.now();
  RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION frigomark.set_reservation_end()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = ''
AS $function$
BEGIN
  NEW.ends_at := NEW.starts_at + NEW.duration_minutes * INTERVAL '1 minute';
  RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION frigomark.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $function$
  SELECT EXISTS (
    SELECT 1
    FROM frigomark.admin_users
    WHERE user_id = auth.uid()
  );
$function$;

CREATE OR REPLACE FUNCTION frigomark.get_busy_times(
  p_from TIMESTAMPTZ,
  p_to TIMESTAMPTZ
)
RETURNS TABLE (starts_at TIMESTAMPTZ, ends_at TIMESTAMPTZ)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $function$
BEGIN
  IF p_from IS NULL
    OR p_to IS NULL
    OR p_to <= p_from
    OR p_to - p_from > INTERVAL '31 days'
  THEN
    RAISE EXCEPTION 'Invalid availability range'
      USING ERRCODE = '22023';
  END IF;

  RETURN QUERY
  SELECT r.starts_at, r.ends_at
  FROM frigomark.reservations AS r
  WHERE r.status IN ('pending', 'confirmed')
    AND r.starts_at < p_to
    AND r.ends_at > p_from
  ORDER BY r.starts_at;
END;
$function$;

CREATE OR REPLACE FUNCTION frigomark.create_reservation(
  p_service_key TEXT,
  p_starts_at TIMESTAMPTZ,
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
  v_reservation_id BIGINT;
BEGIN
  IF p_starts_at IS NULL OR p_starts_at <= pg_catalog.now() THEN
    RAISE EXCEPTION 'The selected time must be in the future'
      USING ERRCODE = '22023';
  END IF;

  IF p_name IS NULL
    OR char_length(btrim(p_name)) NOT BETWEEN 2 AND 255
    OR p_email IS NULL
    OR char_length(btrim(p_email)) NOT BETWEEN 3 AND 254
    OR btrim(p_email) !~ '^[^@[:space:]]+@[^@[:space:]]+[.][^@[:space:]]+$'
    OR p_phone IS NULL
    OR char_length(btrim(p_phone)) NOT BETWEEN 3 AND 50
    OR p_address IS NULL
    OR char_length(btrim(p_address)) NOT BETWEEN 3 AND 500
    OR char_length(coalesce(p_notes, '')) > 2000
  THEN
    RAISE EXCEPTION 'Invalid reservation details'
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

  SELECT bs.*
  INTO v_settings
  FROM frigomark.booking_settings AS bs
  WHERE bs.id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Booking settings are not configured'
      USING ERRCODE = '22023';
  END IF;

  v_local_start := p_starts_at AT TIME ZONE v_settings.timezone;
  v_local_end := (
    p_starts_at + v_service.duration_minutes * INTERVAL '1 minute'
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
    p_starts_at,
    v_service.duration_minutes,
    btrim(p_name),
    lower(btrim(p_email)),
    btrim(p_phone),
    btrim(p_address),
    coalesce(btrim(p_notes), '')
  )
  RETURNING id INTO v_reservation_id;

  RETURN v_reservation_id;
END;
$function$;

CREATE TRIGGER services_set_updated_at
  BEFORE UPDATE ON frigomark.services
  FOR EACH ROW EXECUTE FUNCTION frigomark.set_updated_at();

CREATE TRIGGER reservations_set_ends_at
  BEFORE INSERT OR UPDATE ON frigomark.reservations
  FOR EACH ROW EXECUTE FUNCTION frigomark.set_reservation_end();

CREATE TRIGGER reservations_set_updated_at
  BEFORE UPDATE ON frigomark.reservations
  FOR EACH ROW EXECUTE FUNCTION frigomark.set_updated_at();

ALTER TABLE frigomark.services ENABLE ROW LEVEL SECURITY;
ALTER TABLE frigomark.booking_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE frigomark.business_hours ENABLE ROW LEVEL SECURITY;
ALTER TABLE frigomark.admin_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE frigomark.reservations ENABLE ROW LEVEL SECURITY;

CREATE POLICY services_public_read_active
  ON frigomark.services
  FOR SELECT
  TO anon, authenticated
  USING (is_active);

CREATE POLICY services_admin_manage
  ON frigomark.services
  FOR ALL
  TO authenticated
  USING (frigomark.is_admin())
  WITH CHECK (frigomark.is_admin());

CREATE POLICY booking_settings_public_read
  ON frigomark.booking_settings
  FOR SELECT
  TO anon, authenticated
  USING (TRUE);

CREATE POLICY booking_settings_admin_manage
  ON frigomark.booking_settings
  FOR ALL
  TO authenticated
  USING (frigomark.is_admin())
  WITH CHECK (frigomark.is_admin());

CREATE POLICY business_hours_public_read
  ON frigomark.business_hours
  FOR SELECT
  TO anon, authenticated
  USING (TRUE);

CREATE POLICY business_hours_admin_manage
  ON frigomark.business_hours
  FOR ALL
  TO authenticated
  USING (frigomark.is_admin())
  WITH CHECK (frigomark.is_admin());

CREATE POLICY reservations_admin_manage
  ON frigomark.reservations
  FOR ALL
  TO authenticated
  USING (frigomark.is_admin())
  WITH CHECK (frigomark.is_admin());

REVOKE ALL ON SCHEMA frigomark FROM PUBLIC;
GRANT USAGE ON SCHEMA frigomark TO anon, authenticated, service_role;

GRANT SELECT ON frigomark.services TO anon, authenticated;
GRANT SELECT ON frigomark.booking_settings, frigomark.business_hours
  TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE
  ON frigomark.services,
     frigomark.booking_settings,
     frigomark.business_hours,
     frigomark.reservations
  TO authenticated;

REVOKE ALL ON TABLE frigomark.admin_users FROM anon, authenticated;

REVOKE ALL ON FUNCTION frigomark.is_admin() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION frigomark.is_admin() TO authenticated;

REVOKE ALL ON FUNCTION frigomark.get_busy_times(TIMESTAMPTZ, TIMESTAMPTZ) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION frigomark.get_busy_times(TIMESTAMPTZ, TIMESTAMPTZ)
  TO anon, authenticated;

REVOKE ALL ON FUNCTION frigomark.create_reservation(
  TEXT, TIMESTAMPTZ, TEXT, TEXT, TEXT, TEXT, TEXT
) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION frigomark.create_reservation(
  TEXT, TIMESTAMPTZ, TEXT, TEXT, TEXT, TEXT, TEXT
) TO anon, authenticated;

COMMIT;
