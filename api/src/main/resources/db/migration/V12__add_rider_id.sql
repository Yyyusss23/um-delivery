-- V12: Add rider_id column for WIA1002 requirements
-- This provides a student-readable lookup ID for drivers

-- Step 1: Add the rider_id column (IF NOT EXISTS to prevent error if V1 created it)
ALTER TABLE drivers ADD COLUMN IF NOT EXISTS rider_id VARCHAR(10);

-- Step 2: Populate existing rows with deterministic R-XXXXX format
-- Uses row_number() ordered by created_at, id for consistency
WITH numbering AS (
  SELECT id, ROW_NUMBER() OVER (ORDER BY created_at ASC, id ASC) as rn
  FROM drivers
  WHERE rider_id IS NULL -- Only update NULLs (preserving V3 seeds)
)
UPDATE drivers d
SET rider_id = 'R-' || LPAD(n.rn::text, 5, '0')
FROM numbering n
WHERE d.id = n.id;

-- Step 3: Add NOT NULL constraint after population
ALTER TABLE drivers ALTER COLUMN rider_id SET NOT NULL;

-- Step 4: Add uniqueness constraint safely
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'uk_drivers_rider_id') THEN
    ALTER TABLE drivers ADD CONSTRAINT uk_drivers_rider_id UNIQUE (rider_id);
  END IF;
END $$;

-- Step 5: Add format check constraint safely
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'chk_rider_id_format') THEN
    ALTER TABLE drivers ADD CONSTRAINT chk_rider_id_format 
      CHECK (rider_id ~ '^R-[0-9]{5}$');
  END IF;
END $$;

-- Step 6: Create index for fast lookups (IF NOT EXISTS is standard)
CREATE INDEX IF NOT EXISTS idx_drivers_rider_id ON drivers(rider_id);
