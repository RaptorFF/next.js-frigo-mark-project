BEGIN;

CREATE TABLE frigomark.climate_product_images (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  product_id BIGINT NOT NULL
    REFERENCES frigomark.climate_products (id) ON DELETE CASCADE,
  image_path TEXT NOT NULL UNIQUE
    CHECK (char_length(btrim(image_path)) BETWEEN 1 AND 255),
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

INSERT INTO frigomark.climate_product_images (product_id, image_path, sort_order)
SELECT id, image_path, 0
FROM frigomark.climate_products;

ALTER TABLE frigomark.climate_products
  DROP COLUMN image_path;

CREATE INDEX climate_product_images_product_sort_idx
  ON frigomark.climate_product_images (product_id, sort_order);

ALTER TABLE frigomark.climate_product_images ENABLE ROW LEVEL SECURITY;

CREATE POLICY climate_product_images_public_read
  ON frigomark.climate_product_images
  FOR SELECT
  TO anon, authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM frigomark.climate_products AS products
      WHERE products.id = climate_product_images.product_id
        AND products.is_active
    )
  );

CREATE POLICY climate_product_images_admin_manage
  ON frigomark.climate_product_images
  FOR ALL
  TO authenticated
  USING (frigomark.is_admin())
  WITH CHECK (frigomark.is_admin());

GRANT SELECT ON frigomark.climate_product_images TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON frigomark.climate_product_images TO authenticated;
GRANT USAGE, SELECT
  ON SEQUENCE frigomark.climate_product_images_id_seq
  TO authenticated;

NOTIFY pgrst, 'reload schema';

COMMIT;
