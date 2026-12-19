BEGIN;

CREATE OR REPLACE FUNCTION frigomark.delete_cancelled_reservation(
  p_reservation_id BIGINT
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
BEGIN
  IF NOT coalesce(frigomark.is_admin(), FALSE) THEN
    RAISE EXCEPTION 'Admin access required'
      USING ERRCODE = '42501';
  END IF;

  DELETE FROM frigomark.reservations
  WHERE id = p_reservation_id
    AND status = 'cancelled';

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Cancelled reservation not found'
      USING ERRCODE = '22023';
  END IF;

  RETURN TRUE;
END;
$function$;

REVOKE ALL ON FUNCTION frigomark.delete_cancelled_reservation(BIGINT)
  FROM PUBLIC;
GRANT EXECUTE ON FUNCTION frigomark.delete_cancelled_reservation(BIGINT)
  TO authenticated;

COMMIT;
