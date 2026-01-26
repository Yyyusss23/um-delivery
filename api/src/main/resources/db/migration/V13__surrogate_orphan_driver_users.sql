-- V13: Hardening/Fix user backfill for dirty data (Re-applies improved logic from V8 edit)

-- 1. Standard Backfill (Email-based) - Retry for any missed
DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'drivers'
      AND column_name = 'email'
  ) THEN
    -- Insert users for drivers with valid email
    EXECUTE '
      INSERT INTO users (id, email, password_hash, full_name, role, phone, created_at)
      SELECT
        gen_random_uuid(),
        d.email,
        ''$2a$10$dXJ3SW6G7P50lGmMkkmwe.20cQQubK3.HZWzG3YB1tlRy.fqvM/BG'', -- password
        COALESCE(d.name, ''Legacy Driver''),
        ''DRIVER'',
        d.phone,
        d.created_at
      FROM drivers d
      WHERE d.email IS NOT NULL AND d.email <> ''''
      ON CONFLICT (email) DO NOTHING
    ';

    -- Link drivers to users by email
    EXECUTE '
      UPDATE drivers d
      SET user_id = u.id
      FROM users u
      WHERE d.user_id IS NULL
        AND d.email IS NOT NULL
        AND d.email <> ''''
        AND u.email = d.email
    ';
  END IF;
END $$;

-- 2. Surrogate Backfill (Orphan Drivers - NULL/Empty Email)
-- This logic was originally edited into V8 but caused checksum mismatch.
-- Now applied as V13 to safely handle dirty data.
DO $$
BEGIN
  -- Insert surrogate users for orphans
  INSERT INTO users (id, email, password_hash, full_name, role, phone, created_at)
  SELECT
    gen_random_uuid(),
    'legacy-orphan-' || d.id::text || '@invalid.local',
    '$2a$10$dXJ3SW6G7P50lGmMkkmwe.20cQQubK3.HZWzG3YB1tlRy.fqvM/BG',
    COALESCE(d.name, 'Legacy Driver'),
    'DRIVER',
    d.phone,
    d.created_at
  FROM drivers d
  WHERE d.user_id IS NULL
  ON CONFLICT (email) DO NOTHING;

  -- Link orphans to surrogate users
  UPDATE drivers d
  SET user_id = u.id
  FROM users u
  WHERE d.user_id IS NULL
    AND u.email = ('legacy-orphan-' || d.id::text || '@invalid.local');
END $$;

-- 3. Enforce NOT NULL (Final Check)
DO $$
DECLARE
  null_count INTEGER;
BEGIN
  SELECT COUNT(*) INTO null_count
  FROM drivers
  WHERE user_id IS NULL;

  IF null_count > 0 THEN
    RAISE EXCEPTION
      'Migration V13 failed: % drivers still have NULL user_id after comprehensive backfill',
      null_count;
  ELSE
    -- Re-apply NOT NULL just in case V8 skipped it due to error or partial failure
    ALTER TABLE drivers ALTER COLUMN user_id SET NOT NULL;
  END IF;
END $$;
