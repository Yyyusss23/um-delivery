-- 1. Flyway History (Check V8 Status)
SELECT installed_rank, version, script, checksum, success, installed_on
FROM flyway_schema_history
ORDER BY installed_rank DESC
LIMIT 20;

-- 2. V8 Specific Status
SELECT *
FROM flyway_schema_history
WHERE version = '8';

-- 3. Orphan Count (Pre/Post Migration Check)
SELECT COUNT(*) AS drivers_with_null_user_id
FROM drivers
WHERE user_id IS NULL;

-- 4. Sample Orphans (Limit 20)
-- Checks ID, Name, Created_At. 
-- Note: Email column might not exist in dirty DBs, so we attempt to select it safely or you can run 'SELECT *' interactively.
SELECT id, name, created_at 
FROM drivers 
WHERE user_id IS NULL 
LIMIT 20;
