-- V15: Make legacy driver columns nullable
-- After identity unification (V8+), name/email/phone are sourced from users table
-- These columns remain for backward compatibility but should allow NULL for new drivers

ALTER TABLE drivers ALTER COLUMN name DROP NOT NULL;
ALTER TABLE drivers ALTER COLUMN email DROP NOT NULL;
ALTER TABLE drivers ALTER COLUMN phone DROP NOT NULL;
ALTER TABLE drivers ALTER COLUMN password DROP NOT NULL;
