-- Create Users Table
CREATE TABLE users (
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
ALTER TABLE drivers ADD COLUMN user_id UUID;
ALTER TABLE drivers ADD CONSTRAINT fk_drivers_user FOREIGN KEY (user_id) REFERENCES users(id);

-- Migrate existing drivers to users table
-- We will use their email as email, and a placeholder password (e.g. hash of 'password')
-- Role will be 'DRIVER'
-- For now, we assume 'password' hash is '$2a$10$wPHxOTKkC4hTdxQ.jTqJd.rR.r0/0G0/0G0/0G0' (just a dummy example, we'll need real bcrypt)
-- OR we can just migrate and set a temporary password or let them reset.
-- Let's use a known bcrypt hash for 'password': $2a$10$dXJ3SW6G7P50lGmMkkmwe.20cQQubK3.HZWzG3YB1tlRy.fqvM/BG

INSERT INTO users (id, email, password_hash, full_name, role, phone, created_at)
SELECT 
    gen_random_uuid(), 
    email, 
    '$2a$10$dXJ3SW6G7P50lGmMkkmwe.20cQQubK3.HZWzG3YB1tlRy.fqvM/BG', -- 'password'
    name, 
    'DRIVER', 
    phone, 
    created_at
FROM drivers;

-- Update drivers with their new user_id
-- This matches by email. Assumes emails are unique in drivers (which they should be)
UPDATE drivers d
SET user_id = u.id
FROM users u
WHERE d.email = u.email;

-- Now make user_id NOT NULL if we want to enforce it. 
-- However, for robustness in this migration script if there are drivers with duplicate emails or issues, 
-- we might want to be careful. But strictly, every driver SHOULD be a user.
-- Let's enforce it.
ALTER TABLE drivers ALTER COLUMN user_id SET NOT NULL;

-- Remove redundant columns from drivers if we want to normalize ONLY AFTER ensuring code is updated.
-- For this step, we will KEEP redundant columns (name, email, phone, password) in drivers 
-- to avoid breaking existing code immediately. 
-- We will mark them as deprecated in our mindset and eventually remove them.
-- NOTE: The 'password' in drivers is plain text currently? Or just a field.
-- We are moving to 'users.password_hash'.

-- Create an index on email for fast lookups
CREATE INDEX idx_users_email ON users(email);
