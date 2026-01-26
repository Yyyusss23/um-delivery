-- V7: Add ratings table for bidirectional ratings (sender <-> driver)

CREATE TABLE IF NOT EXISTS ratings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_id UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    rater_type VARCHAR(10) NOT NULL CHECK (rater_type IN ('sender', 'driver')),
    rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
    comment TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(order_id, rater_type) -- One rating per role per order
);

-- Index for performance queries
CREATE INDEX IF NOT EXISTS idx_ratings_order_id ON ratings(order_id);
