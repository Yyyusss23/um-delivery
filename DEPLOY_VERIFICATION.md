# Strict Migration Verification Plan

## 1. Checksum Safety
- **V1__init.sql** & **V3__seed_data.sql**: Reverted comment changes to match historical checksums.
- **V12**: Renamed to `V12__drop_rider_id_cleanup.sql` to match its actual behavior.

## 2. Idempotency & Dirty DB Safety
- **V7 (Ratings)**: Uses `IF NOT EXISTS`.
- **V8 (Users Backfill)**: Uses `Dynamic SQL` (`EXECUTE`) inside `DO $$` block.
    - If `drivers.email` is missing (already dropped?), migration SKIPS backfill safely.
    - If `drivers.email` exists, it migrates.
    - **Fail-Fast**: If `drivers.user_id` ends up NULL after this, it RAISES EXCEPTION.
- **V9_1**: Deferred drops commented out.

## 3. Verification Commands (Local)
Run these commands to verify no SQL syntax errors and basic idempotency:

```bash
# 1. Start fresh Postgres
docker run --name verify_db -e POSTGRES_PASSWORD=password -p 5432:5432 -d postgres:15

# 2. Run Migrations (first pass)
mvn flyway:migrate -Dspring.datasource.url=jdbc:postgresql://localhost:5432/postgres -Dspring.datasource.username=postgres -Dspring.datasource.password=password

# 3. Verify Success
# (Should see "Successfully applied ...")

# 4. Run Migrations AGAIN (Idempotency check)
mvn flyway:migrate -Dspring.datasource.url=jdbc:postgresql://localhost:5432/postgres -Dspring.datasource.username=postgres -Dspring.datasource.password=password

# 5. Clean up
docker rm -f verify_db
```

## 4. Render Deployment Checklist
Check specific log lines:
- [ ] `Successfully validated 12 migrations` (match count)
- [ ] `Current version of schema "public": ...`
- [ ] `Migrating schema "public" to version "7 - add ratings table"` (If V7 failed before)
- [ ] `Migrating schema "public" to version "8 - create users table"`
- [ ] `Tomcat started on port 8080` (or dynamic port)
