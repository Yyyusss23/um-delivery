-- V12: Add rider_id column for WIA1002 requirements
-- This provides a student-readable lookup ID for drivers

-- Step 1: Add the rider_id column
ALTER TABLE drivers ADD COLUMN rider_id VARCHAR(10);

-- Step 2: Populate existing rows with deterministic R-XXXXX format
-- Uses row_number() ordered by created_at, id for consistency
WITH numbering AS (
  SELECT id, ROW_NUMBER() OVER (ORDER BY created_at ASC, id ASC) as rn
  FROM drivers
)
UPDATE drivers d
SET rider_id = 'R-' || LPAD(n.rn::text, 5, '0')
FROM numbering n
WHERE d.id = n.id;

-- Step 3: Add NOT NULL constraint after population
ALTER TABLE drivers ALTER COLUMN rider_id SET NOT NULL;

-- Step 4: Add uniqueness constraint
ALTER TABLE drivers ADD CONSTRAINT uk_drivers_rider_id UNIQUE (rider_id);

-- Step 5: Add format check constraint (R-XXXXX where X is digit)
ALTER TABLE drivers ADD CONSTRAINT chk_rider_id_format 
  CHECK (rider_id ~ '^R-[0-9]{5}$');

-- Step 6: Create index for fast lookups
CREATE INDEX idx_drivers_rider_id ON drivers(rider_id);
