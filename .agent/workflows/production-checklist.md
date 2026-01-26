---
description: Production stabilization checklist for UM Delivery
---

# UM DELIVERY — PRODUCTION STABILIZATION CHECKLIST

## Ground Rules (Non-Negotiable)
- ❌ Never edit an already-applied Flyway migration
- ✅ Frontend must treat backend strings as nullable
- ✅ DB constraints, Java DTOs, and frontend types must align
- ❌ Never assume production data is clean

## 1️⃣ PRE-DEPLOY CHECKLIST

### 1.1 Flyway Safety Check
```sql
SELECT version, success FROM flyway_schema_history WHERE success = false;
```
Expected: ZERO rows

### 1.2 Schema ↔ Entity Alignment
```sql
SELECT column_name FROM information_schema.columns 
WHERE table_name = 'drivers' AND is_nullable = 'NO';
```

### 1.3 Frontend Null Safety Scan
```bash
grep -R "\.charAt(" web/
```
Every occurrence must be guarded with optional chaining.

### 1.4 Auth Consistency
All authenticated API calls must use `apiClient`, no raw `fetch()`.

## 2️⃣ DEPLOY
- Push to main
- Wait for Flyway validation + "Tomcat started"

## 3️⃣ POST-DEPLOY SMOKE TESTS

### 3.1 Backend Health
```bash
curl https://um-delivery.onrender.com/health
```

### 3.2 Auth Verification
- Login as Sender/Admin
- Confirm no 401/403 in console

### 3.3 Critical UI Paths
- `/` → Redirects correctly
- `/login` → Renders
- `/drivers` → Loads, no crash
- `/register/driver` → SUCCESS

### 3.4 Database Sanity
```sql
SELECT COUNT(*) FROM drivers WHERE user_id IS NULL;
```
Expected: 0

## 4️⃣ RED FLAGS (STOP IMMEDIATELY)
- 🚨 Flyway checksum mismatch
- 🚨 .charAt() crash
- 🚨 NOT NULL violation
- 🚨 401 on stats

## 5️⃣ RECOVERY PLAYBOOK
- **Flyway checksum:** `flyway repair` (ONE-TIME), then new migration
- **Frontend crash:** Add null guards, don't rollback backend
- **Backend rejects input:** Fix via NEW migration only
