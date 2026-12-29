BEGIN;

DELETE FROM frigomark.reservations AS r
USING frigomark.services AS s
WHERE r.service_id = s.id
  AND s.service_key IN ('cleaning', 'thermostat');

DELETE FROM frigomark.services
WHERE service_key IN ('cleaning', 'thermostat');

COMMIT;
