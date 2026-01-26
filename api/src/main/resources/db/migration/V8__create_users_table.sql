-- Create Users Table
CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email VARCHAR(255) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    full_name VARCHAR(255) NOT NULL,
    role VARCHAR(50) NOT NULL, -- 'DRIVER', 'STUDENT', 'ADMIN'
    phone VARCHAR(50),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Add user_id to drivers table
ALTER TABLE drivers ADD COLUMN IF NOT EXISTS user_id UUID;

-- Safely add FK constraint
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'fk_drivers_user'
  ) THEN
    ALTER TABLE drivers
      ADD CONSTRAINT fk_drivers_user
      FOREIGN KEY (user_id) REFERENCES users(id);
  END IF;
END $$;

-- 1. Standard Backfill (Email-based)
-- Only runs if the email column actually exists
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

-- 2. Surrogate Backfill (Orphan Drivers)
-- runs for ANY driver that still has NULL user_id (whether due to null email or missing email column)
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

-- Enforce NOT NULL with explicit failure count
DO $$
DECLARE
  null_count INTEGER;
BEGIN
  SELECT COUNT(*) INTO null_count
  FROM drivers
  WHERE user_id IS NULL;

  IF null_count > 0 THEN
    RAISE EXCEPTION
      'Migration V8 failed: % drivers still have NULL user_id after backfill',
      null_count;
  ELSE
    ALTER TABLE drivers ALTER COLUMN user_id SET NOT NULL;
  END IF;
END $$;

-- Create index for email
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
