ALTER TABLE orders ADD COLUMN IF NOT EXISTS sender_id UUID;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_orders_sender') THEN
    ALTER TABLE orders ADD CONSTRAINT fk_orders_sender FOREIGN KEY (sender_id) REFERENCES users(id);
  END IF;
END $$;

-- Optional: Index for performance on the new lookup pattern
CREATE INDEX IF NOT EXISTS idx_orders_sender_id ON orders(sender_id);
