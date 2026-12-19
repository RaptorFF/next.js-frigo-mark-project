BEGIN;

UPDATE frigomark.services
SET duration_minutes = CASE
  WHEN service_key = 'installation' THEN 180
  ELSE 60
END
WHERE service_key IN (
  'installation',
  'maintenance',
  'repair',
  'heatPump',
  'cleaning',
  'thermostat',
  'emergency'
);

UPDATE frigomark.reservations AS r
SET duration_minutes = s.duration_minutes
FROM frigomark.services AS s
WHERE r.service_id = s.id
  AND r.status IN ('pending', 'confirmed')
  AND r.starts_at > pg_catalog.now();

COMMIT;
