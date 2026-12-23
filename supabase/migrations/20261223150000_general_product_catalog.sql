BEGIN;

ALTER TABLE frigomark.climate_products RENAME TO products;
ALTER TABLE frigomark.climate_product_images RENAME TO product_images;
ALTER TABLE frigomark.products RENAME COLUMN device_type TO category;

UPDATE frigomark.products
SET category = 'Klima uređaji'
WHERE category NOT IN (
  'Klima uređaji',
  'Frižideri',
  'Zamrzivači',
  'Električni šporeti',
  'Veš mašine',
  'Mašine za sudove',
  'Mali kućni aparati',
  'Ostalo'
);

ALTER TABLE frigomark.products
  ADD CONSTRAINT products_category_check
  CHECK (
    category IN (
      'Klima uređaji',
      'Frižideri',
      'Zamrzivači',
      'Električni šporeti',
      'Veš mašine',
      'Mašine za sudove',
      'Mali kućni aparati',
      'Ostalo'
    )
  );

ALTER TABLE frigomark.products
  RENAME CONSTRAINT climate_products_pkey TO products_pkey;
ALTER TABLE frigomark.products
  RENAME CONSTRAINT climate_products_device_type_check
  TO products_category_length_check;
ALTER TABLE frigomark.product_images
  RENAME CONSTRAINT climate_product_images_pkey TO product_images_pkey;

ALTER SEQUENCE frigomark.climate_products_id_seq RENAME TO products_id_seq;
ALTER SEQUENCE frigomark.climate_product_images_id_seq RENAME TO product_images_id_seq;
ALTER INDEX frigomark.climate_product_images_product_sort_idx
  RENAME TO product_images_product_sort_idx;

ALTER POLICY climate_products_public_read
  ON frigomark.products RENAME TO products_public_read;
ALTER POLICY climate_products_admin_manage
  ON frigomark.products RENAME TO products_admin_manage;
ALTER POLICY climate_product_images_public_read
  ON frigomark.product_images RENAME TO product_images_public_read;
ALTER POLICY climate_product_images_admin_manage
  ON frigomark.product_images RENAME TO product_images_admin_manage;

NOTIFY pgrst, 'reload schema';

COMMIT;
