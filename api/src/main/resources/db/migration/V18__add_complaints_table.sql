-- V18: Complaint tickets (Module 5, UC5.3)
-- A sender or the assigned driver can file a complaint about an order.
-- An admin moves it through OPEN -> IN_REVIEW -> RESOLVED / REJECTED.

CREATE TABLE IF NOT EXISTS complaints (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_id UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    filed_by UUID NOT NULL REFERENCES users(id),
    category VARCHAR(30) NOT NULL
        CHECK (category IN ('LATE_DELIVERY', 'DAMAGED_ITEM', 'RUDE_BEHAVIOUR', 'WRONG_ITEM', 'OTHER')),
    description TEXT NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'OPEN'
        CHECK (status IN ('OPEN', 'IN_REVIEW', 'RESOLVED', 'REJECTED')),
    priority VARCHAR(10) NOT NULL
        CHECK (priority IN ('LOW', 'MEDIUM', 'HIGH')),
    resolution_note TEXT,
    resolved_by UUID REFERENCES users(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    resolved_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_complaints_order_id ON complaints(order_id);
CREATE INDEX IF NOT EXISTS idx_complaints_filed_by ON complaints(filed_by);
CREATE INDEX IF NOT EXISTS idx_complaints_status ON complaints(status);
