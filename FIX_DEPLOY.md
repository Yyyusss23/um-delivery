# Deployment Unbrick Runbook (Final)

## Status
We have restored V8 to the exact version that matches Production checksums (`357704718`).

### 1. Artifacts Pushed
- **V8 (Restored):** Reverted to commit `98435a4` (Original logic with `IF EXISTS` guards).
- **V13 (Hardening):** Adds the `legacy-orphan` surrogate logic safely as a new layer.
- **V14 (Cleanup):** Removes duplicate Hibernate-generated constraints (`fkfscpnjt...`, `uk_ojm...`).
- **Diagnosis:** `scripts/DIAGNOSE_SCHEMA.sql` updated.

### 2. Immediate Action
**Just Deploy.**
No manual repair is needed because the git file now matches the DB checksum.

### 3. Verification
Render Logs should show:
```text
Successfully validated 13 migrations
Migrating schema "public" to version "13 - surrogate orphan driver users"
Migrating schema "public" to version "14 - dedupe constraints"
Tomcat started on port 8080
```

### 4. Contingency (Option 2)
If checksums *still* fail (extremely unlikely), run this **ONCE** locally:
```bash
flyway repair \
  -url="jdbc:postgresql://<HOST>:5432/<DB>?sslmode=require" \
  -user="<USER>" \
  -password="<PASS>" \
  -locations="filesystem:api/src/main/resources/db/migration"
```
Then redeploy.
