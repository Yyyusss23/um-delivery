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

-- Backfill users and link drivers
DO $$
BEGIN
  -- Only run if legacy email column exists
  IF EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'drivers'
      AND column_name = 'email'
  ) THEN

    -- 1) Drivers WITH valid emails
    INSERT INTO users (id, email, password_hash, full_name, role, phone, created_at)
    SELECT
      gen_random_uuid(),
      d.email,
      '$2a$10$dXJ3SW6G7P50lGmMkkmwe.20cQQubK3.HZWzG3YB1tlRy.fqvM/BG',
      COALESCE(d.name, 'Legacy Driver'),
      'DRIVER',
      d.phone,
      d.created_at
    FROM drivers d
    WHERE d.email IS NOT NULL AND d.email <> ''
    ON CONFLICT (email) DO NOTHING;

    UPDATE drivers d
    SET user_id = u.id
    FROM users u
    WHERE d.user_id IS NULL
      AND d.email IS NOT NULL
      AND d.email <> ''
      AND u.email = d.email;

    -- 2) Orphan drivers (NULL / empty email)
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
      AND (d.email IS NULL OR d.email = '')
    ON CONFLICT (email) DO NOTHING;

    UPDATE drivers d
    SET user_id = u.id
    FROM users u
    WHERE d.user_id IS NULL
      AND u.email = ('legacy-orphan-' || d.id::text || '@invalid.local');

  END IF;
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

CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
