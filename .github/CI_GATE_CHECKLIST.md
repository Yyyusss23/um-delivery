# CI Gate Checklist (Production Release Authorization)

> **This repository enforces a NON-NEGOTIABLE CI Gate.**  
> **Any failure blocks merge to `main`.**

---

## 🚫 BLOCKERS (Must Pass)

| # | Gate | Description | Automated |
|---|------|-------------|-----------|
| 1 | **Flyway Immutability** | Migrations are immutable once merged | ✅ |
| 2 | **No Duplicate Versions** | No duplicate Flyway version numbers | ✅ |
| 3 | **Version Ordering** | Migration versions strictly increase | ✅ |
| 4 | **Frontend Null Safety** | No unsafe string operations on nullable fields | ✅ |
| 5 | **Auth Fetch Enforcement** | No raw `fetch()` in authenticated routes | ✅ |
| 6 | **Identity Invariant** | `drivers.user_id` integrity preserved | Manual |

---

## ✅ NON-BLOCKERS

- E2E tests
- Canary deploys
- Manual DB audits
- Performance benchmarks

---

## 🔒 Branch Protection Requirements

The following branch protection rules MUST be enabled on `main`:

1. **Require status checks to pass before merging**
   - Required check: `CI Gate`

2. **Require pull request reviews before merging**
   - At least 1 approval required

3. **Do not allow bypassing the above settings**

4. **Restrict who can push to matching branches**
   - No direct pushes to `main`

---

## 🛠️ Automated Gates

### 1. Flyway Migration Immutability

**File:** `.github/scripts/check_migrations_immutable.sh`

**What it does:**
- Compares current migration checksums against locked checksums
- Fails if any locked migration has been modified

**Failure message:**
```
❌ GATE FAILED: Flyway migration modified after being locked.
   File: V8__create_users_table.sql
   Action: Create a new migration (V16+) instead of editing existing ones.
```

### 2. Flyway Version Validation

**File:** `.github/scripts/check_flyway_versions.sh`

**What it does:**
- Validates migration filename format: `V<NUMBER>__description.sql`
- Rejects duplicate version numbers
- Ensures strictly increasing versions

**Failure message:**
```
❌ GATE FAILED: Duplicate Flyway version detected.
   Version 8 appears in multiple files.
   Action: Rename to use unique, increasing version numbers.
```

### 3. Frontend Null Safety

**File:** `.github/scripts/check_frontend_null_safety.sh`

**What it does:**
- Scans for unsafe patterns: `.charAt(`, `.toUpperCase(`, `.slice(`
- Fails if not guarded by optional chaining (`?.`)

**Failure message:**
```
❌ GATE FAILED: Frontend assumes non-null legacy data.
   File: drivers/page.tsx:42
   Pattern: driver.name.charAt(0)
   Action: Add optional chaining + fallback: driver.name?.charAt(0) || '?'
```

### 4. Auth Fetch Enforcement

**File:** `.github/scripts/check_fetch_usage.sh`

**What it does:**
- Scans protected routes (`/driver`, `/sender`, `/admin`)
- Fails if raw `fetch()` is used instead of `apiClient`

**Failure message:**
```
❌ GATE FAILED: Raw fetch() used in authenticated route.
   File: AdminSidebar.tsx:46
   Action: Use apiClient.get() or apiClient.post() instead.
```

---

## 📋 Manual Gates (Pre-Release)

Before major releases, manually verify:

```sql
-- 1. No failed migrations
SELECT version, success FROM flyway_schema_history WHERE success = false;
-- Expected: 0 rows

-- 2. No orphaned drivers
SELECT COUNT(*) FROM drivers WHERE user_id IS NULL;
-- Expected: 0

-- 3. Schema alignment
SELECT column_name FROM information_schema.columns 
WHERE table_name = 'drivers' AND is_nullable = 'NO';
-- Verify against entity annotations
```

---

## 🚨 What To Do If CI Gate Fails

1. **Read the error message** — it tells you exactly what failed
2. **Do NOT force-push or bypass** — the gate exists for a reason
3. **Fix the issue** — follow the action in the error message
4. **Push again** — CI will re-run automatically

---

## 📜 History

This CI Gate was implemented after a production incident where:
- Edited Flyway migrations caused checksum mismatches
- Frontend crashed on null driver data
- Raw `fetch()` calls bypassed JWT authentication

**This gate is PERMANENT.**
