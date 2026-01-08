DO
$$
BEGIN
   IF NOT EXISTS (
      SELECT FROM pg_catalog.pg_roles
      WHERE rolname = 'umdelivery'
   ) THEN
      CREATE ROLE umdelivery
      LOGIN
      PASSWORD 'umdelivery';
   END IF;
END
$$;

GRANT ALL PRIVILEGES ON DATABASE umdelivery TO umdelivery;
