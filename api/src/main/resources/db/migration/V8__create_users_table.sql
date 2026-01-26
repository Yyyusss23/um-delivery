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
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_drivers_user') THEN
    ALTER TABLE drivers ADD CONSTRAINT fk_drivers_user FOREIGN KEY (user_id) REFERENCES users(id);
  END IF;
END $$;

-- Migrate existing drivers to users table (idempotent & safe if source columns missing)
DO $$
BEGIN
    -- Check if 'drivers' table has the legacy 'email' column needed for migration
    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='drivers' AND column_name='email') THEN
        
        -- 1. Insert drivers into users (Dynamic SQL to avoid compile error if column missing)
        EXECUTE '
            INSERT INTO users (id, email, password_hash, full_name, role, phone, created_at)
            SELECT 
                gen_random_uuid(), 
                email, 
                ''$2a$10$dXJ3SW6G7P50lGmMkkmwe.20cQQubK3.HZWzG3YB1tlRy.fqvM/BG'', -- password
                name, 
                ''DRIVER'', 
                phone, 
                created_at
            FROM drivers
            WHERE email IS NOT NULL
            ON CONFLICT (email) DO NOTHING
        ';

        -- 2. Link drivers back to users
        EXECUTE '
            UPDATE drivers d
            SET user_id = u.id
            FROM users u
            WHERE d.email = u.email AND d.email IS NOT NULL
        ';
        
    END IF;
END $$;

-- Enforce NOT NULL on user_id (only if valid)
DO $$
BEGIN
  -- Fail fast if data is inconsistent
  IF EXISTS (SELECT 1 FROM drivers WHERE user_id IS NULL) THEN
      RAISE EXCEPTION 'Migration V8 failed: drivers.user_id contains NULLs; cannot enforce identity unification safely';
  ELSE
      ALTER TABLE drivers ALTER COLUMN user_id SET NOT NULL;
  END IF;
END $$;

-- Create an index on email for fast lookups
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
