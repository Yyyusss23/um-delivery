# Deployment Unbrick Runbook (Final - REPAIRED)

## Status: REPAIRED
We have successfully executed `flyway repair` via Maven to align the schema history checksums.

The DB now accepts our local V8 as valid.

### 1. Actions Completed
- **V8 Restored:** Valid SQL logic restored.
- **V13 Added:** Surrogate/orphan hardening logic added safely.
- **V14 Added:** Duplicate constraint cleanup added.
- **Checksums Fixed:** Flyway Repair executed successfully (via Maven plugin).

### 2. Next Steps
**Just Deploy.**
The checksum mismatch error is gone.
Tomcat should start normally.

### 3. Verification
Render Logs expectation:
```text
Successfully repaired schema history table (already done)
Migrating schema "public" to version "13 - surrogate orphan driver users"
Migrating schema "public" to version "14 - dedupe constraints"
Tomcat started on port 8080
```

**DO NOT EDIT V8 AGAIN.**
