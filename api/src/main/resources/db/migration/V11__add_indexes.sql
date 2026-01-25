-- V11: Add indexes for query performance
-- Part of audit recommendations implementation

-- Index on order status for filtered queries
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);

-- Index on sender_id for ownership lookups
CREATE INDEX IF NOT EXISTS idx_orders_sender_id ON orders(sender_id);

-- Index on assigned_driver_id for driver queries
CREATE INDEX IF NOT EXISTS idx_orders_assigned_driver_id ON orders(assigned_driver_id);

-- Index on created_at for chronological sorting and analytics
CREATE INDEX IF NOT EXISTS idx_orders_created_at ON orders(created_at);

-- Composite index for common query pattern: status + priority ordering
CREATE INDEX IF NOT EXISTS idx_orders_status_priority ON orders(status, priority, order_time);
