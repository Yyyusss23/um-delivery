-- 01_roles.sql
-- deterministic role creation for um-delivery setup

DO
$do$
BEGIN
   IF NOT EXISTS (
      SELECT FROM pg_catalog.pg_roles
      WHERE  rolname = 'umdelivery') THEN

      CREATE ROLE umdelivery LOGIN PASSWORD 'umdelivery';
   END IF;
END
$do$;

-- Ensure database ownership (if created by POSTGRES_DB env var)
ALTER DATABASE umdelivery OWNER TO umdelivery;

-- Grant privileges (in case db already existed owned by postgres)
GRANT ALL PRIVILEGES ON DATABASE umdelivery TO umdelivery;
GRANT ALL ON SCHEMA public TO umdelivery;
