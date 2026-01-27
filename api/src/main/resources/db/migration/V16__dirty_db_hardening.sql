-- V16: Hardening for Dirty DB States (Forward-Only Fix)
-- Purpose: Ensure schema converges to valid state even if prior migrations left partial state.

DO $$
DECLARE
    v_order_id_attnum int;
    v_rater_type_attnum int;
BEGIN
    -- 1. Hardening for V2/V5: Ensure orders_status_check exists
    -- We primarily check by name as per convention.
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'orders_status_check') THEN
        ALTER TABLE orders ADD CONSTRAINT orders_status_check 
        CHECK (status IN ('pending', 'assigned', 'picked_up', 'delivering', 'delivered', 'cancelled', 'failed'));
    END IF;

    -- 2. Hardening for V7: Ensure ratings unique constraint exists
    -- Detect by definition (columns) rather than just name, to avoid duplicates with different names.
    IF EXISTS (SELECT 1 FROM pg_tables WHERE schemaname = 'public' AND tablename = 'ratings') THEN
        
        -- Get attribute numbers for the columns
        SELECT attnum INTO v_order_id_attnum FROM pg_attribute WHERE attrelid = 'ratings'::regclass AND attname = 'order_id';
        SELECT attnum INTO v_rater_type_attnum FROM pg_attribute WHERE attrelid = 'ratings'::regclass AND attname = 'rater_type';

        -- Only proceed if BOTH columns exist (catalogue lookup returns null if not found)
        IF v_order_id_attnum IS NOT NULL AND v_rater_type_attnum IS NOT NULL THEN
            
            -- Check if ANY unique constraint covers exactly these two columns
            IF NOT EXISTS (
                SELECT 1 FROM pg_constraint 
                WHERE conrelid = 'ratings'::regclass 
                AND contype = 'u'  -- Unique constraint
                AND conkey @> ARRAY[v_order_id_attnum, v_rater_type_attnum]::smallint[] -- Contains both cols
                AND array_length(conkey, 1) = 2 -- And typically only these two (strict check might be safer)
            ) THEN
                ALTER TABLE ratings ADD CONSTRAINT ratings_order_rater_unique UNIQUE (order_id, rater_type);
            ELSE
                -- Constraint exists (possibly with a different name like ratings_order_id_rater_type_key).
                -- We accept it as valid hardening.
                NULL; 
            END IF;
        END IF;
    END IF;

    -- 3. Hardening for V15: Ensure legacy driver columns are nullable
    -- Only DROP NOT NULL if the column exists AND is currently NOT NULL (is_nullable = 'NO')
    
    -- Name
    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='drivers' AND column_name='name' AND is_nullable='NO') THEN
        ALTER TABLE drivers ALTER COLUMN name DROP NOT NULL;
    END IF;

    -- Email
    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='drivers' AND column_name='email' AND is_nullable='NO') THEN
        ALTER TABLE drivers ALTER COLUMN email DROP NOT NULL;
    END IF;

    -- Phone
    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='drivers' AND column_name='phone' AND is_nullable='NO') THEN
        ALTER TABLE drivers ALTER COLUMN phone DROP NOT NULL;
    END IF;

    -- Password
    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='drivers' AND column_name='password' AND is_nullable='NO') THEN
        ALTER TABLE drivers ALTER COLUMN password DROP NOT NULL;
    END IF;

END $$;
