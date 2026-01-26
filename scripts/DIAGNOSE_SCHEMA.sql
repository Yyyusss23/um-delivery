-- 1. Check Schema History State
SELECT version, script, checksum, installed_on, success 
FROM flyway_schema_history 
ORDER BY installed_rank DESC 
LIMIT 10;

-- 2. Check Data Integrity (Users & Drivers)
SELECT 
    (SELECT COUNT(*) FROM users) as user_count,
    (SELECT COUNT(*) FROM drivers) as driver_count,
    (SELECT COUNT(*) FROM drivers WHERE user_id IS NULL) as unlinked_drivers,
    (SELECT COUNT(*) FROM users WHERE email LIKE 'legacy-orphan-%') as orphan_surrogates;

-- 3. Verify Table Constraints
SELECT conname, contype 
FROM pg_constraint 
WHERE conrelid = 'drivers'::regclass;
