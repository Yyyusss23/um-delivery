-- ============================================
-- SEED DATA FOR UM DELIVERY DEMO
-- ============================================

-- ============================================
-- 1. CAMPUS LOCATIONS (10 locations)
-- ============================================
INSERT INTO locations (id, code, name, type) VALUES
    ('a1111111-1111-1111-1111-111111111111', 'CAF-A', 'Cafeteria A (Kolej 12)', 'food'),
    ('a2222222-2222-2222-2222-222222222222', 'CAF-B', 'Cafeteria B (Kolej 5)', 'food'),
    ('a3333333-3333-3333-3333-333333333333', 'FC', 'Faculty of Computer Science', 'academic'),
    ('a4444444-4444-4444-4444-444444444444', 'LIB', 'Main Library', 'academic'),
    ('a5555555-5555-5555-5555-555555555555', 'KK5', 'Kolej Kediaman 5', 'residential'),
    ('a6666666-6666-6666-6666-666666666666', 'KK12', 'Kolej Kediaman 12', 'residential'),
    ('a7777777-7777-7777-7777-777777777777', 'GATE', 'Main Gate', 'facility'),
    ('a8888888-8888-8888-8888-888888888888', 'SC', 'Student Center', 'facility'),
    ('a9999999-9999-9999-9999-999999999999', 'GYM', 'Sports Complex', 'facility'),
    ('aAAAAAAA-AAAA-AAAA-AAAA-AAAAAAAAAAAA', 'MAMAK', 'Mamak Corner', 'food')
ON CONFLICT (code) DO NOTHING;

-- ============================================
-- 2. ROUTES (Campus paths with distances in meters)
-- ============================================
INSERT INTO routes (id, from_location_id, to_location_id, distance_m) VALUES
    -- Main Gate connections
    ('b1111111-1111-1111-1111-111111111111', 'a7777777-7777-7777-7777-777777777777', 'a8888888-8888-8888-8888-888888888888', 200),
    ('b1111111-1111-1111-1111-111111111112', 'a7777777-7777-7777-7777-777777777777', 'aAAAAAAA-AAAA-AAAA-AAAA-AAAAAAAAAAAA', 150),
    -- Student Center hub
    ('b2222222-2222-2222-2222-222222222222', 'a8888888-8888-8888-8888-888888888888', 'a4444444-4444-4444-4444-444444444444', 300),
    ('b2222222-2222-2222-2222-222222222223', 'a8888888-8888-8888-8888-888888888888', 'a3333333-3333-3333-3333-333333333333', 250),
    ('b2222222-2222-2222-2222-222222222224', 'a8888888-8888-8888-8888-888888888888', 'a9999999-9999-9999-9999-999999999999', 400),
    -- Library connections
    ('b3333333-3333-3333-3333-333333333333', 'a4444444-4444-4444-4444-444444444444', 'a3333333-3333-3333-3333-333333333333', 200),
    ('b3333333-3333-3333-3333-333333333334', 'a4444444-4444-4444-4444-444444444444', 'a5555555-5555-5555-5555-555555555555', 350),
    -- Cafeteria A connections
    ('b4444444-4444-4444-4444-444444444444', 'a1111111-1111-1111-1111-111111111111', 'a6666666-6666-6666-6666-666666666666', 100),
    ('b4444444-4444-4444-4444-444444444445', 'a1111111-1111-1111-1111-111111111111', 'a4444444-4444-4444-4444-444444444444', 450),
    -- Cafeteria B connections
    ('b5555555-5555-5555-5555-555555555555', 'a2222222-2222-2222-2222-222222222222', 'a5555555-5555-5555-5555-555555555555', 80),
    ('b5555555-5555-5555-5555-555555555556', 'a2222222-2222-2222-2222-222222222222', 'a9999999-9999-9999-9999-999999999999', 300),
    -- Kolej connections
    ('b6666666-6666-6666-6666-666666666666', 'a5555555-5555-5555-5555-555555555555', 'a6666666-6666-6666-6666-666666666666', 500),
    ('b6666666-6666-6666-6666-666666666667', 'a5555555-5555-5555-5555-555555555555', 'a3333333-3333-3333-3333-333333333333', 400),
    -- Mamak to SC
    ('b7777777-7777-7777-7777-777777777777', 'aAAAAAAA-AAAA-AAAA-AAAA-AAAAAAAAAAAA', 'a8888888-8888-8888-8888-888888888888', 250)
ON CONFLICT DO NOTHING;

-- ============================================
-- 3. DRIVERS (5 delivery drivers)
-- ============================================

-- Defensive Block: Handle 'Dirty DB' state where future columns might already exist as NOT NULL
-- This ensures the simplified INSERT below succeeds by relying on DB-level defaults.
DO $$
BEGIN
  -- If account_status exists (from V6 or Hibernate), ensure it has a default
  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='drivers' AND column_name='account_status') THEN
      ALTER TABLE drivers ALTER COLUMN account_status SET DEFAULT 'active';
  END IF;

  -- If rider_id exists (from V12 or Hibernate), ensure it has a default for these seed rows
  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='drivers' AND column_name='rider_id') THEN
      -- We can't easily set a sequence default here, but we can set a temporary default or make it nullable if needed.
      -- Safest is to allow NULL or empty, or set a placeholder that V12 fixup will catch.
      -- However, V12 makes it NOT NULL.
      ALTER TABLE drivers ALTER COLUMN rider_id DROP NOT NULL; 
  END IF;
  
  -- If max_capacity exists
  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='drivers' AND column_name='max_capacity') THEN
      ALTER TABLE drivers ALTER COLUMN max_capacity SET DEFAULT 5;
  END IF;

    -- If current_load exists
  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='drivers' AND column_name='current_load') THEN
      ALTER TABLE drivers ALTER COLUMN current_load SET DEFAULT 0;
  END IF;
END $$;

INSERT INTO drivers (id, driver_code, name, current_location_id, status) VALUES
    ('c1111111-1111-1111-1111-111111111111', 'DR-001', 'Ali Rahman', 'a7777777-7777-7777-7777-777777777777', 'available'),
    ('c2222222-2222-2222-2222-222222222222', 'DR-002', 'Sarah Lee', 'a8888888-8888-8888-8888-888888888888', 'available'),
    ('c3333333-3333-3333-3333-333333333333', 'DR-003', 'Ahmad Faiz', 'a4444444-4444-4444-4444-444444444444', 'available'),
    ('c4444444-4444-4444-4444-444444444444', 'DR-004', 'Nurul Aina', 'a1111111-1111-1111-1111-111111111111', 'delivering'),
    ('c5555555-5555-5555-5555-555555555555', 'DR-005', 'Wei Ming', 'a2222222-2222-2222-2222-222222222222', 'offline')
ON CONFLICT (driver_code) DO NOTHING;

-- ============================================
-- 4. SAMPLE ORDERS (various statuses for demo)
-- ============================================
INSERT INTO orders (id, order_code, student_name, pickup_location_id, delivery_location_id, priority, status, assigned_driver_id, order_time) VALUES
    -- Pending orders (ready to dispatch)
    ('d1111111-1111-1111-1111-111111111111', 'ORD-001', 'Alice Tan', 'a1111111-1111-1111-1111-111111111111', 'a5555555-5555-5555-5555-555555555555', 1, 'pending', NULL, EXTRACT(EPOCH FROM NOW() - INTERVAL '15 minutes') * 1000),
    ('d2222222-2222-2222-2222-222222222222', 'ORD-002', 'Bob Chen', 'a2222222-2222-2222-2222-222222222222', 'a6666666-6666-6666-6666-666666666666', 2, 'pending', NULL, EXTRACT(EPOCH FROM NOW() - INTERVAL '10 minutes') * 1000),
    ('d3333333-3333-3333-3333-333333333333', 'ORD-003', 'Charlie Wong', 'aAAAAAAA-AAAA-AAAA-AAAA-AAAAAAAAAAAA', 'a3333333-3333-3333-3333-333333333333', 1, 'pending', NULL, EXTRACT(EPOCH FROM NOW() - INTERVAL '5 minutes') * 1000),
    -- Assigned order (driver on the way to pickup)
    ('d4444444-4444-4444-4444-444444444444', 'ORD-004', 'Diana Lim', 'a1111111-1111-1111-1111-111111111111', 'a4444444-4444-4444-4444-444444444444', 2, 'assigned', 'c4444444-4444-4444-4444-444444444444', EXTRACT(EPOCH FROM NOW() - INTERVAL '20 minutes') * 1000),
    -- Delivering order (in transit)
    ('d5555555-5555-5555-5555-555555555555', 'ORD-005', 'Edward Ng', 'a2222222-2222-2222-2222-222222222222', 'a9999999-9999-9999-9999-999999999999', 2, 'delivering', 'c4444444-4444-4444-4444-444444444444', EXTRACT(EPOCH FROM NOW() - INTERVAL '30 minutes') * 1000),
    -- Delivered orders (completed today)
    ('d6666666-6666-6666-6666-666666666666', 'ORD-006', 'Fiona Koh', 'aAAAAAAA-AAAA-AAAA-AAAA-AAAAAAAAAAAA', 'a5555555-5555-5555-5555-555555555555', 2, 'delivered', 'c1111111-1111-1111-1111-111111111111', EXTRACT(EPOCH FROM NOW() - INTERVAL '2 hours') * 1000),
    ('d7777777-7777-7777-7777-777777777777', 'ORD-007', 'George Tan', 'a1111111-1111-1111-1111-111111111111', 'a3333333-3333-3333-3333-333333333333', 1, 'delivered', 'c2222222-2222-2222-2222-222222222222', EXTRACT(EPOCH FROM NOW() - INTERVAL '3 hours') * 1000),
    ('d8888888-8888-8888-8888-888888888888', 'ORD-008', 'Hannah Lee', 'a2222222-2222-2222-2222-222222222222', 'a6666666-6666-6666-6666-666666666666', 2, 'delivered', 'c3333333-3333-3333-3333-333333333333', EXTRACT(EPOCH FROM NOW() - INTERVAL '4 hours') * 1000),
    -- Cancelled order
    ('d9999999-9999-9999-9999-999999999999', 'ORD-009', 'Ivan Chong', 'a1111111-1111-1111-1111-111111111111', 'a4444444-4444-4444-4444-444444444444', 2, 'cancelled', NULL, EXTRACT(EPOCH FROM NOW() - INTERVAL '1 hour') * 1000)
ON CONFLICT (order_code) DO NOTHING;

-- ============================================
-- 5. DISPATCH EVENTS (for completed orders)
-- ============================================
INSERT INTO dispatch_events (id, order_id, driver_id, event_type, path_json, total_distance_m) VALUES
    ('e1111111-1111-1111-1111-111111111111', 'd6666666-6666-6666-6666-666666666666', 'c1111111-1111-1111-1111-111111111111', 'completed', '["MAMAK","SC","LIB","KK5"]', 900),
    ('e2222222-2222-2222-2222-222222222222', 'd7777777-7777-7777-7777-777777777777', 'c2222222-2222-2222-2222-222222222222', 'completed', '["CAF-A","LIB","FC"]', 650),
    ('e3333333-3333-3333-3333-333333333333', 'd8888888-8888-8888-8888-888888888888', 'c3333333-3333-3333-3333-333333333333', 'completed', '["CAF-B","KK5","KK12"]', 580)
ON CONFLICT DO NOTHING;
