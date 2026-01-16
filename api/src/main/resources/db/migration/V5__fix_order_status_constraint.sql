-- Fix order status constraint to ensure 'picked_up' is allowed
-- This handles the case where V2 might have been overridden or failed to apply correctly

ALTER TABLE orders DROP CONSTRAINT IF EXISTS orders_status_check;

ALTER TABLE orders ADD CONSTRAINT orders_status_check 
    CHECK (status IN ('pending', 'assigned', 'picked_up', 'delivering', 'delivered', 'cancelled', 'failed'));
