# Deployment Repair Runbook

## A. Root Cause
The deployment failure (`Migration checksum mismatch for migration version 8`) occurred because **V8__create_users_table.sql** was edited locally *after* it had already been successfully applied to the production database. Flyway treats applied migrations as immutable to ensure consistency.

## B. Decision Table

| Option | Strategy | Implementation | Pros | Cons | Recommendation |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **A** | **Repair Checksum** | Use `flyway repair` to update the DB's checksum to match your new local file. | Keeps history strict; "Fixes forward". | Risky if V8 logic changed significantly (it did). | **Not Recommended** (Too risky given V8 complexity). |
| **B** | **Revert + V13** | Revert local V8 to original state. Add new logic in V13. | **Safe**, Immutable, Standard Practice. | Adds one extra migration file. | **RECOMMENDED** |

**We have implemented Option B (Immutable Fix)** because it guarantees deployment will unblock without requiring dangerous DB admin repairs.

---

## C. Step-by-Step Fix (Immutable Approach)

### 1. Artifacts Created (Already Done)
- **Restored:** `V8__create_users_table.sql` is reverted to its original state (checksum will now match).
- **Created:** `V13__surrogate_orphan_driver_users.sql` containing the surrogate logic and hardening.
- **Created:** `scripts/DIAGNOSE_SCHEMA.sql` for verification.

### 2. Execution (Just Deploy)
Since we corrected the files, you simply need to push.

```bash
git add api/src/main/resources/db/migration/V8__create_users_table.sql
git add api/src/main/resources/db/migration/V13__surrogate_orphan_driver_users.sql
git add scripts/DIAGNOSE_SCHEMA.sql
git commit -m "fix(db): revert V8 to match prod checksum and move logic to V13"
git push
```

### 3. Verification Checklist

**Render Logs Expectation:**
- `Successfully validated 13 migrations` (V8 checksum passes)
- `Migrating schema "public" to version "13 - surrogate orphan driver users"`
- `Tomcat started on port 8080`

**SQL Verification (Run in Neon Console):**
```sql
-- Check Schema Version (Should be 13)
SELECT version, success FROM flyway_schema_history ORDER BY installed_rank DESC LIMIT 1;

-- Check Orphan Data Fix
SELECT count(*) as fixed_orphans FROM users WHERE email LIKE 'legacy-orphan-%';
```

## D. Immediate Unbrick (Option A - Emergency ONLY)
**Only use this if you refuse to revert V8.**
If you prefer to keep your modified V8 and force the DB to accept it:

1. **Install Flyway CLI**: `brew install flyway`
2. **Run Repair**:
   ```bash
   # Replace params with your actual Neon connection string
   flyway repair \
     -url="jdbc:postgresql://<HOST>:5432/<DB>?sslmode=require" \
     -user="<USER>" \
     -password="<PASS>" \
     -locations="filesystem:api/src/main/resources/db/migration"
   ```
3. **Redeploy**: Render will now accept the new checksum.

---

## E. Runtime Fix Guidance (Post-Unbrick)

**1. Frontend Auth (401s)**
- The backend **ONLY** accepts `Authorization: Bearer <token>`.
- **Check:** In Chrome extensions or browser console, verify request headers include `Authorization`.
- **Logs:** Search Render logs for `AUTH_TRACE`.
  - `AUTH_TRACE: No Bearer token present` -> Frontend config issue.
  - `AUTH_TRACE: Invalid token` -> Token expired or wrong secret.

**2. Stats SQL (500)**
- We fixed the SQL column reference (`driver_id` -> `assigned_driver_id`).
- Verify: Load `/stats/performance`. It should return 200 OK.
