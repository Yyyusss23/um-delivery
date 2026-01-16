-- Align database schema with Java Entity definitions
-- This handles the transition from 'riders' to 'drivers' and adds missing tables/columns

-- 1. Rename tables and columns to match Entity naming
ALTER TABLE IF EXISTS riders RENAME TO drivers;

-- Rename rider_code to driver_code if it exists
DO $$
BEGIN
  IF EXISTS(SELECT * FROM information_schema.columns WHERE table_name='drivers' AND column_name='rider_code') THEN
      ALTER TABLE drivers RENAME COLUMN rider_code TO driver_code;
  END IF;
END $$;

-- Rename assigned_rider_id to assigned_driver_id in orders
DO $$
BEGIN
  IF EXISTS(SELECT * FROM information_schema.columns WHERE table_name='orders' AND column_name='assigned_rider_id') THEN
      ALTER TABLE orders RENAME COLUMN assigned_rider_id TO assigned_driver_id;
  END IF;
END $$;

-- Rename rider_id to driver_id in dispatch_events
DO $$
BEGIN
  IF EXISTS(SELECT * FROM information_schema.columns WHERE table_name='dispatch_events' AND column_name='rider_id') THEN
      ALTER TABLE dispatch_events RENAME COLUMN rider_id TO driver_id;
  END IF;
END $$;

-- 2. Add missing columns to drivers table (from DriverEntity)
ALTER TABLE drivers 
    ADD COLUMN IF NOT EXISTS account_status TEXT DEFAULT 'pending',
    ADD COLUMN IF NOT EXISTS plate_number TEXT,
    ADD COLUMN IF NOT EXISTS vehicle_type TEXT,
    ADD COLUMN IF NOT EXISTS max_capacity INT DEFAULT 1,
    ADD COLUMN IF NOT EXISTS current_load INT DEFAULT 0,
    ADD COLUMN IF NOT EXISTS vehicle_papers TEXT,
    ADD COLUMN IF NOT EXISTS vehicle_photo_url TEXT,
    ADD COLUMN IF NOT EXISTS has_carrier_bag BOOLEAN DEFAULT false,
    ADD COLUMN IF NOT EXISTS password TEXT,
    ADD COLUMN IF NOT EXISTS pending_update_json TEXT;

-- 3. Add missing columns to locations table (from LocationEntity)
ALTER TABLE locations
    ADD COLUMN IF NOT EXISTS latitude DOUBLE PRECISION,
    ADD COLUMN IF NOT EXISTS longitude DOUBLE PRECISION;

-- 4. Create bids table (from BidEntity)
CREATE TABLE IF NOT EXISTS bids (
    id UUID PRIMARY KEY,
    order_id UUID NOT NULL REFERENCES orders(id),
    driver_id UUID NOT NULL REFERENCES drivers(id),
    amount DOUBLE PRECISION NOT NULL,
    status TEXT NOT NULL DEFAULT 'PENDING',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- 5. Add missing columns to orders if any (from OrderEntity)
ALTER TABLE orders
    ADD COLUMN IF NOT EXISTS description TEXT,
    ADD COLUMN IF NOT EXISTS requires_care BOOLEAN DEFAULT false,
    ADD COLUMN IF NOT EXISTS offer_price DOUBLE PRECISION;
