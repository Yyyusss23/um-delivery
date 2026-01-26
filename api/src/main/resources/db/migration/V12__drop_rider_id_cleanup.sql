-- V12: Cleanup legacy rider_id column
-- This column is no longer used in the domain model.

ALTER TABLE drivers DROP COLUMN IF EXISTS rider_id CASCADE;
