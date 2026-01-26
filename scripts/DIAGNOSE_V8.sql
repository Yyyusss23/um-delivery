-- Flyway history
SELECT installed_rank, version, script, checksum, success, installed_on
FROM flyway_schema_history
ORDER BY installed_rank DESC
LIMIT 20;

-- V8 status
SELECT *
FROM flyway_schema_history
WHERE version = '8'
ORDER BY installed_rank DESC;

-- Null user_id check
SELECT COUNT(*) AS drivers_with_null_user_id
FROM drivers
WHERE user_id IS NULL;

-- Optional orphan inspection (run manually if needed)
-- SELECT id, name, email FROM drivers WHERE user_id IS NULL;
