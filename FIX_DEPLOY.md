# Deployment Unbrick Runbook (Final - Repair Path)

## Status: REPAIR REQUIRED
We cannot bitwise-match the `V8` checksum from git history to the Production database (`357704718`). Given the urgency and lack of local `flyway` CLI validation, we must strictly adopt **Option 2: Flyway Repair**.

This is safe because:
1. We have restored V8 to a known-safe semantic state (`98435a4`).
2. We have moved all new fix logic to `V13`.
3. running `repair` simply aligns the DB metadata to our cleaned git state.

---

## 1. Execute Repair (ONE TIME)
Run this command from your local machine to update the checksum in Neon:

```bash
# Ensure you have flyway installed (brew install flyway)
flyway repair \
  -url="jdbc:postgresql://<HOST>:5432/<DB>?sslmode=require" \
  -user="<USER>" \
  -password="<PASS>" \
  -locations="filesystem:api/src/main/resources/db/migration"
```

*Effect: The `flyway_schema_history` table will update V8's checksum to match your local file.*

## 2. Deploy
Push the current branch.

```bash
git push
```

## 3. Verification
Render Logs should show:
```text
Successfully validated 13 migrations
Migrating schema "public" to version "13 - surrogate orphan driver users"
Migrating schema "public" to version "14 - dedupe constraints"
Tomcat started on port 8080
```
