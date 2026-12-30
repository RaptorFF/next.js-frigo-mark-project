BEGIN;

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
  IF NOT coalesce(frigomark.is_admin(), FALSE) THEN
    RAISE EXCEPTION 'Admin access required'
      USING ERRCODE = '42501';
  END IF;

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

REVOKE ALL ON FUNCTION frigomark.get_busy_times(TIMESTAMPTZ, TIMESTAMPTZ)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION frigomark.get_busy_times(TIMESTAMPTZ, TIMESTAMPTZ)
  TO authenticated;

COMMIT;
