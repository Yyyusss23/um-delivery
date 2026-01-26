# FIX_DEPLOY.md (Runbook Update)
## docs: mandate Flyway Repair for V8 checksum mismatches

### Problem Signature
Your service will fail to start with a chain that looks like:

- `FlywayValidateException: Validate failed: Migrations have failed validation`
- `Migration checksum mismatch for migration version 8`
  - `Applied to database : 357704718`
  - `Resolved locally    : <different number>`
- Then Spring fails cascading:
  - `flywayInitializer` fails → `entityManagerFactory` not created
  - `userRepository` fails → `jwtAuthenticationFilter` fails
  - Tomcat fails → service exits

This is not a “Spring/JPA bug”. This is Flyway doing exactly what it should: it refuses to run when an *already-applied* migration was edited.

---

## Policy (MANDATORY)
### If a checksum mismatch occurs on an already-applied migration (e.g., V8):
1. **Do not attempt to “restore” by guessing old content.**
2. **Do not edit the applied migration further.**
3. **Mandate a one-time `flyway repair` to align schema history.**
4. All future logic changes must go into a **new versioned migration** (V13/V14/etc.).

Reason: Production has the authoritative history. If the repository cannot be proven byte-identical to the applied migration (line endings, encoding, historical edits), immutable restoration becomes trial-and-error. Repair is the operationally correct and deterministic resolution.

---

## One-Time Unbrick Procedure (REPAIR REQUIRED)
### Step 0 — Preconditions
- You have DB credentials for Neon.
- You can run commands locally (or in any trusted shell with network access to Neon).
- Install Flyway CLI:
  - macOS: `brew install flyway`
  - or download Flyway CLI zip from Flyway/Redgate and add to PATH.

### Step 1 — Verify mismatch exists (DB)
Run in Neon SQL console:

```sql
SELECT version, script, checksum, installed_on, success
FROM flyway_schema_history
WHERE version = '8';
```
*(Confirms that success=true and checksum matches the error log)*

### Step 2 — Execute Repair (THE FIX)
Run this command locally (replace placeholders with your Neon credentials):

```bash
# Ensure you are in the project root
flyway repair \
  -url="jdbc:postgresql://<HOST>:5432/<DB>?sslmode=require" \
  -user="<USER>" \
  -password="<PASS>" \
  -locations="filesystem:api/src/main/resources/db/migration"
```

**What this does:**
- It updates the `checksum` column in the `flyway_schema_history` table for version 8 (and others) to match the file currently in your filesystem.
- It does **not** re-run the SQL.
- It unblocks validation.

### Step 3 — Redeploy
Push the current branch (if not already pushed) or trigger a redeploy in Render.

```bash
git push
```

### Step 4 — Verification
Render Logs should verify the fix:
```text
Successfully validated 13 migrations
Migrating schema "public" to version "13 - surrogate orphan driver users"
Migrating schema "public" to version "14 - dedupe constraints"
Tomcat started on port 8080
```

---

## Post-Repair State
- **V8**: Checksum aligned (via repair).
- **V13**: Applied (adds surrogate orphans logic).
- **V14**: Applied (cleans up duplicate constraints).
- **Deployment**: Healthy.

**DO NOT EDIT V8 AGAIN.**
