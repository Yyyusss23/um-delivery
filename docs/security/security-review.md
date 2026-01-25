# Security Review Notes: PBAC Hardening

## Overview
Phase 3B Verification completed. The application successfully implements centralized Policy-Based Access Control (PBAC) with no known ad-hoc bypasses.

## Key Hardening Achievements
1.  **Strict List Scoping**:
    -   Implemented Native SQL queries in `OrderRepository` to enforce row-level filtering based on Actor ID.
    -   Admin: Full access (Paginated).
    -   Sender: Restricted to `o.sender_id = currentUser`. (Invisible to others).
    -   Driver: Restricted to `o.assigned_driver_id = currentDriver`. (Invisible to others).
    -   **Pattern "Fetch All & Filter" Eliminated**.

2.  **Controller Hygiene**:
    -   Refactored all controllers (`Order`, `Driver`, `Rating`, `Bid`) to delegate decisions to `AuthorizationService`.
    -   Removed manual `if (isAdmin)` permission checks (replaced with Policy or Scoping).

3.  **Adversarial Testing**:
    -   Added Negative Test cases proving Cross-User Access is blocked (403).
    -   Verified Unauthenticated access is blocked (401).
    -   Verified Privilege Escalation (Random User -> View Order) acts as expected.

4.  **Error Semantics**:
    -   Configured `HttpStatusEntryPoint` to return **401 Unauthorized** for missing/invalid tokens (was default 403).
    -   Policy Denials return **403 Forbidden**.
    -   Resource Lookup failures return **404 Not Found**.

## Residual Risk / Future Work
-   **Native Query Maintenance**: `OrderRepository` relies on Native SQL for scoping. Schema changes to `orders` table (column renames) require manual query updates.
-   **H2 vs Postgres**: Scoping logic tested on H2. Ensure Postgres behavior for `LEFT JOIN` matches H2 (Standard SQL used, low risk).

## Verification Command
Run the full security suite:
```bash
mvn test -pl api -Dtest=OrderPolicyTest,PBACIntegrationTest,PBACListEndpointScopingTest
```
