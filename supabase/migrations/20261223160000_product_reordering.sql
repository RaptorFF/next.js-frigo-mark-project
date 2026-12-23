BEGIN;

CREATE OR REPLACE FUNCTION frigomark.move_product(
  p_product_id BIGINT,
  p_direction SMALLINT
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
  v_product_ids BIGINT[];
  v_current_position INTEGER;
  v_adjacent_position INTEGER;
  v_temp_product_id BIGINT;
BEGIN
  IF NOT coalesce(frigomark.is_admin(), FALSE) THEN
    RAISE EXCEPTION 'Admin access required'
      USING ERRCODE = '42501';
  END IF;

  IF p_product_id IS NULL
    OR p_direction IS NULL
    OR p_direction NOT IN (-1, 1)
  THEN
    RAISE EXCEPTION 'Invalid product ordering request'
      USING ERRCODE = '22023';
  END IF;

  LOCK TABLE frigomark.products IN SHARE ROW EXCLUSIVE MODE;

  SELECT pg_catalog.array_agg(
    products.id
    ORDER BY products.sort_order, products.created_at, products.id
  )
  INTO v_product_ids
  FROM frigomark.products AS products;

  v_current_position := pg_catalog.array_position(v_product_ids, p_product_id);

  IF v_current_position IS NULL THEN
    RAISE EXCEPTION 'Product not found'
      USING ERRCODE = '22023';
  END IF;

  v_adjacent_position := v_current_position + p_direction;

  IF v_adjacent_position < 1
    OR v_adjacent_position > pg_catalog.cardinality(v_product_ids)
  THEN
    RETURN TRUE;
  END IF;

  v_temp_product_id := v_product_ids[v_current_position];
  v_product_ids[v_current_position] := v_product_ids[v_adjacent_position];
  v_product_ids[v_adjacent_position] := v_temp_product_id;

  UPDATE frigomark.products AS products
  SET sort_order = (ordered.position - 1)::INTEGER
  FROM pg_catalog.unnest(v_product_ids) WITH ORDINALITY
    AS ordered(product_id, position)
  WHERE products.id = ordered.product_id;

  RETURN TRUE;
END;
$function$;

REVOKE ALL ON FUNCTION frigomark.move_product(BIGINT, SMALLINT)
  FROM PUBLIC;
GRANT EXECUTE ON FUNCTION frigomark.move_product(BIGINT, SMALLINT)
  TO authenticated;

NOTIFY pgrst, 'reload schema';

COMMIT;
