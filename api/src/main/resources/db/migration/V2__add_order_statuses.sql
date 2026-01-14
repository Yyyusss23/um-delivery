-- Add 'picked_up' and 'failed' statuses to orders table
-- This aligns with the API specification for full order lifecycle

-- Drop and recreate the status constraint to add new values
ALTER TABLE orders DROP CONSTRAINT IF EXISTS orders_status_check;

ALTER TABLE orders ADD CONSTRAINT orders_status_check 
    CHECK (status IN ('pending', 'assigned', 'picked_up', 'delivering', 'delivered', 'cancelled', 'failed'));
