ALTER TABLE orders ADD COLUMN sender_id UUID;

ALTER TABLE orders 
    ADD CONSTRAINT fk_orders_sender 
    FOREIGN KEY (sender_id) 
    REFERENCES users(id);

-- Optional: Index for performance on the new lookup pattern
CREATE INDEX idx_orders_sender_id ON orders(sender_id);
