DO $$
BEGIN
    IF EXISTS (SELECT FROM pg_tables WHERE schemaname = 'public' AND tablename  = 'riders') THEN
        ALTER TABLE riders ADD COLUMN IF NOT EXISTS email VARCHAR(255);
        ALTER TABLE riders ADD COLUMN IF NOT EXISTS phone VARCHAR(50);
    ELSIF EXISTS (SELECT FROM pg_tables WHERE schemaname = 'public' AND tablename  = 'drivers') THEN
        ALTER TABLE drivers ADD COLUMN IF NOT EXISTS email VARCHAR(255);
        ALTER TABLE drivers ADD COLUMN IF NOT EXISTS phone VARCHAR(50);
    END IF;
END $$;
