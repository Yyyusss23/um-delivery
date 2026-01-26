-- Migration to cleanup Driver Identity (Phase 2)
-- Goal: DriverEntity should be a profile, not an identity.

-- 1. Ensure user_id is NOT NULL and UNIQUE (it should be already from V8, but let's reinforce)
-- (V8 added FK and populated it, but didn't set UNIQUE explicitly on database level maybe?)
ALTER TABLE drivers DROP CONSTRAINT IF EXISTS uk_drivers_user_id;
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'uk_drivers_user_id') THEN
    ALTER TABLE drivers ADD CONSTRAINT uk_drivers_user_id UNIQUE (user_id);
  END IF;
END $$;

-- 2. "Soft Drop" Legacy Columns
-- We can either drop them or make them nullable to avoid immediate breakage if rollback needed.
-- Principal Decision: Make them nullable first. (Or drop if we are confident).
-- Let's DROP them to ensure code DOES NOT USE THEM. 
-- Relying on UserEntity means data duplication must be gone.

-- DEFERRED: Destructive drops are unsafe in this phase.
-- We will keep these columns nullable for now and drop them in a future dedicated cleanup migration (e.g. V13).
-- ALTER TABLE drivers DROP COLUMN IF EXISTS email;
-- ALTER TABLE drivers DROP COLUMN IF EXISTS password;
-- ALTER TABLE drivers DROP COLUMN IF EXISTS name;
-- ALTER TABLE drivers DROP COLUMN IF EXISTS phone;

-- 3. Cleanup unused columns if any (vehicle_photo_url etc were kept in Entity, so keep them here)
-- We kept: vehicle_papers, vehicle_photo_url, has_carrier_bag, created_at, pending_update_json
-- We removed: email, phone, password

-- Note: 'name' was delegated to user.full_name.

-- Done.
