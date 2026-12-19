BEGIN;

CREATE TABLE frigomark.service_price_categories (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL CHECK (char_length(btrim(title)) BETWEEN 2 AND 150),
  subtitle TEXT NOT NULL DEFAULT '' CHECK (char_length(subtitle) <= 1000),
  sort_order INTEGER NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE frigomark.service_prices (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  category_id BIGINT NOT NULL
    REFERENCES frigomark.service_price_categories (id) ON DELETE CASCADE,
  item_key TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL CHECK (char_length(btrim(name)) BETWEEN 2 AND 200),
  note TEXT NOT NULL DEFAULT '' CHECK (char_length(note) <= 500),
  price TEXT NOT NULL CHECK (char_length(btrim(price)) BETWEEN 1 AND 100),
  sort_order INTEGER NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

INSERT INTO frigomark.service_price_categories (slug, title, subtitle, sort_order)
VALUES
  ('ac-installation', 'Montaža klima uređaja', 'Cena uključuje standardnu instalaciju; doplata za svaki dodatni dužni metar cevi', 1),
  ('inverter-installation', 'Montaža inverter klime', 'Cenovnik za standardnu i dodatnu montažu inverter klima uređaja', 2),
  ('ac-service', 'Servis klima uređaja', 'Redovan godišnji servis — čišćenje, dezinfekcija, provera sistema', 3),
  ('dismantling-relocation', 'Demontaža i premeštanje', 'Profesionalno skidanje i premeštanje unutrašnje ili spoljne jedinice', 4),
  ('repairs-parts', 'Popravke i zamena delova', 'Cene popravki zavise od dijagnoze; konačna cena se dogovara na licu mesta', 5),
  ('other-services', 'Ostale usluge', 'Građevinski radovi i materijal koji prate montažu ili servis', 6),
  ('appliance-repairs', 'Popravke električnih uređaja', 'Servis i popravka veš mašina, električnih šporeta i drugih kućnih aparata', 7)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO frigomark.service_prices (
  category_id,
  item_key,
  name,
  note,
  price,
  sort_order
)
SELECT categories.id, prices.item_key, prices.name, prices.note, prices.price, prices.sort_order
FROM (
  VALUES
    ('ac-installation', 'ac-installation-01', 'Montaža klime 9 i 12 BTU', 'doplata po dužnom metru cevi 2.500 RSD', '15.000 RSD', 1),
    ('ac-installation', 'ac-installation-02', 'Montaža klime 18 BTU', 'doplata po dužnom metru cevi 3.000 RSD', '20.000 RSD', 2),
    ('ac-installation', 'ac-installation-03', 'Montaža klime 24 BTU', 'doplata po dužnom metru cevi 3.500 RSD', '25.000 RSD', 3),

    ('inverter-installation', 'inverter-installation-01', 'Standardna montaža do 3,5 kW', 'uključuje do 3m cevi, jedan zidni prolaz, vakumiranje i puštanje u rad', '17.000 RSD', 1),
    ('inverter-installation', 'inverter-installation-02', 'Standardna montaža 3,5–5 kW', 'uključuje do 3m cevi, jedan zidni prolaz, vakumiranje i puštanje u rad', '22.000 RSD', 2),
    ('inverter-installation', 'inverter-installation-03', 'Standardna montaža 5–7 kW', 'uključuje do 3m cevi, jedan zidni prolaz, vakumiranje i puštanje u rad', '27.000 RSD', 3),
    ('inverter-installation', 'inverter-installation-04', 'Dodatni metar bakarne cevi', 'za svaki metar preko standarda', '2.500 RSD', 4),

    ('ac-service', 'ac-service-01', 'Servis klime 9 i 12 BTU', 'redovan godišnji servis', 'od 2.500 RSD', 1),
    ('ac-service', 'ac-service-02', 'Servis klime 18 BTU', 'redovan godišnji servis', 'od 3.500 RSD', 2),
    ('ac-service', 'ac-service-03', 'Servis klime 24 BTU', 'redovan godišnji servis', 'od 4.500 RSD', 3),

    ('dismantling-relocation', 'dismantling-relocation-01', 'Demontaža klima uređaja 9–18 BTU', '', '4.500 RSD', 1),
    ('dismantling-relocation', 'dismantling-relocation-02', 'Demontaža klima uređaja 24 BTU', '', '6.000 RSD', 2),
    ('dismantling-relocation', 'dismantling-relocation-03', 'Premeštanje spoljne jedinice', '', '8.000 – 12.000 RSD', 3),
    ('dismantling-relocation', 'dismantling-relocation-04', 'Premeštanje unutrašnje jedinice', '', '8.000 – 12.000 RSD', 4),

    ('repairs-parts', 'repairs-parts-01', 'Zamena kondenzatora', '', '5.000 – 7.000 RSD', 1),
    ('repairs-parts', 'repairs-parts-02', 'Punjenje prazne klime', 'cena bez rashladnog sredstva', 'od 8.000 RSD', 2),
    ('repairs-parts', 'repairs-parts-03', 'Zamena senzora temperature', '', '5.000 – 7.000 RSD', 3),
    ('repairs-parts', 'repairs-parts-04', 'Zamena starter kompresora', '', '5.000 – 7.000 RSD', 4),
    ('repairs-parts', 'repairs-parts-05', 'Zamena holendera', '', '1.500 RSD', 5),
    ('repairs-parts', 'repairs-parts-06', 'Popravka elektronike', '', 'po dogovoru', 6),

    ('other-services', 'other-services-01', 'Bušenje rupe u betonu', '', '2.000 RSD', 1),
    ('other-services', 'other-services-02', 'Štemovanje zida (cigla/blok)', 'naplata po dužnom metru', '1.800 RSD / m', 2),
    ('other-services', 'other-services-03', 'Kondenz crevo', 'naplata po započetom metru', '700 RSD / m', 3),
    ('other-services', 'other-services-04', 'Zamena izolacije na bakarnim cevima', 'naplata po dužnom metru', '700 RSD / m', 4),
    ('other-services', 'other-services-05', 'Napojni kabl 3×1,5', 'naplata po započetom metru', '700 RSD / m', 5),
    ('other-services', 'other-services-06', 'Postavljanje lule i kondenz creva na spoljnoj jedinici', '', '3.500 RSD', 6),

    ('appliance-repairs', 'appliance-repairs-01', 'Dijagnostika kvara (veš mašina/šporet)', 'izlazak na teren i utvrđivanje kvara', '2.500 RSD', 1),
    ('appliance-repairs', 'appliance-repairs-02', 'Zamena grejača na veš mašini', 'cena bez dela, uključuje rad', 'od 5.000 RSD', 2),
    ('appliance-repairs', 'appliance-repairs-03', 'Zamena pumpe za vodu (veš mašina)', 'cena bez dela, uključuje rad', 'od 5.000 RSD', 3),
    ('appliance-repairs', 'appliance-repairs-04', 'Popravka električnog šporeta', 'zamena ringle, termostata, prekidača i sl.', 'od 3.500 RSD', 4),
    ('appliance-repairs', 'appliance-repairs-05', 'Zamena programatora (veš mašina)', 'cena bez dela, uključuje rad', 'od 6.000 RSD', 5),
    ('appliance-repairs', 'appliance-repairs-06', 'Ostale popravke električnih uređaja', 'cena zavisi od vrste kvara', 'po dogovoru', 6)
) AS prices(category_slug, item_key, name, note, price, sort_order)
JOIN frigomark.service_price_categories AS categories
  ON categories.slug = prices.category_slug
ON CONFLICT (item_key) DO NOTHING;

ALTER TABLE frigomark.service_price_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE frigomark.service_prices ENABLE ROW LEVEL SECURITY;

CREATE POLICY service_price_categories_public_read
  ON frigomark.service_price_categories
  FOR SELECT
  TO anon, authenticated
  USING (is_active);

CREATE POLICY service_price_categories_admin_manage
  ON frigomark.service_price_categories
  FOR ALL
  TO authenticated
  USING (frigomark.is_admin())
  WITH CHECK (frigomark.is_admin());

CREATE POLICY service_prices_public_read
  ON frigomark.service_prices
  FOR SELECT
  TO anon, authenticated
  USING (
    is_active
    AND EXISTS (
      SELECT 1
      FROM frigomark.service_price_categories AS categories
      WHERE categories.id = service_prices.category_id
        AND categories.is_active
    )
  );

CREATE POLICY service_prices_admin_manage
  ON frigomark.service_prices
  FOR ALL
  TO authenticated
  USING (frigomark.is_admin())
  WITH CHECK (frigomark.is_admin());

GRANT SELECT
  ON frigomark.service_price_categories, frigomark.service_prices
  TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE
  ON frigomark.service_price_categories, frigomark.service_prices
  TO authenticated;
GRANT USAGE, SELECT
  ON ALL SEQUENCES IN SCHEMA frigomark
  TO authenticated;

CREATE OR REPLACE FUNCTION frigomark.save_price_category(
  p_category_id BIGINT,
  p_title TEXT,
  p_subtitle TEXT,
  p_items JSONB
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
  v_item JSONB;
  v_item_id BIGINT;
BEGIN
  IF NOT coalesce(frigomark.is_admin(), FALSE) THEN
    RAISE EXCEPTION 'Admin access required'
      USING ERRCODE = '42501';
  END IF;

  IF p_category_id IS NULL
    OR p_title IS NULL
    OR char_length(btrim(p_title)) NOT BETWEEN 2 AND 150
    OR char_length(coalesce(p_subtitle, '')) > 1000
    OR p_items IS NULL
    OR pg_catalog.jsonb_typeof(p_items) <> 'array'
  THEN
    RAISE EXCEPTION 'Invalid pricing details'
      USING ERRCODE = '22023';
  END IF;

  IF pg_catalog.jsonb_array_length(p_items) > 100 THEN
    RAISE EXCEPTION 'Too many pricing items'
      USING ERRCODE = '22023';
  END IF;

  UPDATE frigomark.service_price_categories
  SET title = btrim(p_title),
      subtitle = btrim(coalesce(p_subtitle, ''))
  WHERE id = p_category_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Pricing category not found'
      USING ERRCODE = '22023';
  END IF;

  FOR v_item IN
    SELECT value
    FROM pg_catalog.jsonb_array_elements(p_items)
  LOOP
    IF pg_catalog.jsonb_typeof(v_item) <> 'object'
      OR coalesce(v_item->>'id', '') !~ '^[0-9]+$'
      OR char_length(btrim(coalesce(v_item->>'name', ''))) NOT BETWEEN 2 AND 200
      OR char_length(coalesce(v_item->>'note', '')) > 500
      OR char_length(btrim(coalesce(v_item->>'price', ''))) NOT BETWEEN 1 AND 100
    THEN
      RAISE EXCEPTION 'Invalid pricing item'
        USING ERRCODE = '22023';
    END IF;

    v_item_id := (v_item->>'id')::BIGINT;

    UPDATE frigomark.service_prices
    SET name = btrim(v_item->>'name'),
        note = btrim(coalesce(v_item->>'note', '')),
        price = btrim(v_item->>'price')
    WHERE id = v_item_id
      AND category_id = p_category_id;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Pricing item not found in category'
        USING ERRCODE = '22023';
    END IF;
  END LOOP;

  RETURN TRUE;
END;
$function$;

REVOKE ALL ON FUNCTION frigomark.save_price_category(BIGINT, TEXT, TEXT, JSONB)
  FROM PUBLIC;
GRANT EXECUTE ON FUNCTION frigomark.save_price_category(BIGINT, TEXT, TEXT, JSONB)
  TO authenticated;

COMMIT;
