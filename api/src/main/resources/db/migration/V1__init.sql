-- Enable extension for UUID generation
-- CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ============================================
-- LOCATIONS: Campus locations (graph vertices)
-- ============================================
-- ============================================
-- LOCATIONS: Campus locations (graph vertices)
-- ============================================
CREATE TABLE IF NOT EXISTS locations (
    id UUID PRIMARY KEY,
    code TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    type TEXT DEFAULT 'general',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- ============================================
-- ROUTES: Connections between locations (graph edges, undirected)
-- ============================================
CREATE TABLE IF NOT EXISTS routes (
    id UUID PRIMARY KEY,
    from_location_id UUID NOT NULL REFERENCES locations(id) ON DELETE CASCADE,
    to_location_id UUID NOT NULL REFERENCES locations(id) ON DELETE CASCADE,
    distance_m INT NOT NULL CHECK (distance_m > 0),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Unique index for undirected edges (A-B same as B-A)
-- CREATE UNIQUE INDEX routes_unique_undirected 
-- ON routes (LEAST(from_location_id, to_location_id), GREATEST(from_location_id, to_location_id));

-- ============================================
-- DRIVERS: Delivery drivers (formerly riders)
-- ============================================
CREATE TABLE IF NOT EXISTS drivers (
    id UUID PRIMARY KEY,
    driver_code TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    current_location_id UUID REFERENCES locations(id),
    status TEXT DEFAULT 'available' CHECK (status IN ('available', 'delivering', 'offline')),
    -- Additional columns to match Entity and allow seeding
    account_status TEXT DEFAULT 'pending' NOT NULL,
    plate_number TEXT,
    vehicle_type TEXT,
    max_capacity INT DEFAULT 1,
    current_load INT DEFAULT 0,
    vehicle_papers TEXT,
    vehicle_photo_url TEXT,
    has_carrier_bag BOOLEAN DEFAULT false,
    rider_id WARNING_See_V12_for_constraint TEXT, -- Placeholder to avoid V3 failure, V12 adds constraints usually but we need column here for Fresh DB V3
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- ============================================
-- ORDERS: Delivery orders
-- ============================================
CREATE TABLE IF NOT EXISTS orders (
    id UUID PRIMARY KEY,
    order_code TEXT UNIQUE NOT NULL,
    student_name TEXT NOT NULL,
    pickup_location_id UUID NOT NULL REFERENCES locations(id),
    delivery_location_id UUID NOT NULL REFERENCES locations(id),
    priority INT DEFAULT 2 CHECK (priority IN (1, 2)),
    status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'assigned', 'delivering', 'delivered', 'cancelled')),
    assigned_driver_id UUID REFERENCES drivers(id),
    order_time BIGINT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- ============================================
-- DISPATCH_EVENTS: Audit trail for order assignments
-- ============================================
CREATE TABLE IF NOT EXISTS dispatch_events (
    id UUID PRIMARY KEY,
    order_id UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    driver_id UUID NOT NULL REFERENCES drivers(id),
    event_type TEXT NOT NULL CHECK (event_type IN ('assigned', 'completed', 'cancelled')),
    path_json JSON,
    total_distance_m INT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Indexes for common queries
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);
CREATE INDEX IF NOT EXISTS idx_orders_priority ON orders(priority);
CREATE INDEX IF NOT EXISTS idx_drivers_status ON drivers(status);
CREATE INDEX IF NOT EXISTS idx_dispatch_events_order ON dispatch_events(order_id);
