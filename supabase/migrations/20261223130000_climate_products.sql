BEGIN;

CREATE TABLE frigomark.climate_products (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  device_type TEXT NOT NULL CHECK (char_length(btrim(device_type)) BETWEEN 2 AND 100),
  brand TEXT NOT NULL CHECK (char_length(btrim(brand)) BETWEEN 2 AND 100),
  description TEXT NOT NULL CHECK (char_length(btrim(description)) BETWEEN 2 AND 1000),
  price TEXT NOT NULL CHECK (char_length(btrim(price)) BETWEEN 1 AND 100),
  image_path TEXT NOT NULL CHECK (char_length(btrim(image_path)) BETWEEN 1 AND 255),
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE frigomark.climate_products ENABLE ROW LEVEL SECURITY;

CREATE POLICY climate_products_public_read
  ON frigomark.climate_products
  FOR SELECT
  TO anon, authenticated
  USING (is_active);

CREATE POLICY climate_products_admin_manage
  ON frigomark.climate_products
  FOR ALL
  TO authenticated
  USING (frigomark.is_admin())
  WITH CHECK (frigomark.is_admin());

GRANT SELECT ON frigomark.climate_products TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON frigomark.climate_products TO authenticated;
GRANT USAGE, SELECT ON SEQUENCE frigomark.climate_products_id_seq TO authenticated;

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'climate-products',
  'climate-products',
  TRUE,
  5242880,
  ARRAY['image/jpeg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO UPDATE
SET public = EXCLUDED.public,
    file_size_limit = EXCLUDED.file_size_limit,
    allowed_mime_types = EXCLUDED.allowed_mime_types;

CREATE POLICY climate_product_images_public_read
  ON storage.objects
  FOR SELECT
  TO anon, authenticated
  USING (bucket_id = 'climate-products');

CREATE POLICY climate_product_images_admin_insert
  ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'climate-products'
    AND frigomark.is_admin()
  );

CREATE POLICY climate_product_images_admin_delete
  ON storage.objects
  FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'climate-products'
    AND frigomark.is_admin()
  );

COMMIT;
