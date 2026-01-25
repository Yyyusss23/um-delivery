# PBAC Test Coverage

## 1. Unit Tests (`OrderPolicyTest`)
Validated granular policy logic in isolation.
- **Admin**: `adminCanDoEverything` (PASS) - Admin role bypasses checks.
- **Sender**: `senderCanViewOwnOrder` (PASS) - User owning order logic.
- **Random**: `randomUserCannotViewOrder` (PASS) - Negative case.
- **Driver**: `assignedDriverCanViewAndTrack` (PASS) - Assignment logic.
- **State**: `senderCannotCancelDeliveringOrder` (PASS) - State machine rules.

## 2. Integration Tests (`PBACIntegrationTest`)
End-to-end verification of Controller + Service + Policy stack.
- **Admin View**: `shouldAllowAdminToViewAnyOrder` (PASS) - 200 OK.
- **Sender View**: `shouldAllowSenderToViewOwnOrder` (PASS) - 200 OK.
- **Driver View**: `shouldAllowAssignedDriverToViewOrder` (PASS) - 200 OK.
- **Unassigned Driver**: `shouldRejectUnassignedDriverViewingOrder` (PASS) - 403 Forbidden. Isolate assignment.
- **Random User**: `shouldRejectRandomUserViewingOrder` (PASS) - 403 Forbidden.
- **Unauthenticated**: `shouldRejectUnauthenticatedRequest` (PASS) - 401 Unauthorized. (Verified strict security).
- **Cross-Sender**: `shouldRejectSenderAccessingAnotherSenderOrder` (PASS) - 403 Forbidden.
- **Cross-Driver**: `shouldRejectDriverAccessingAnotherDriverOrder` (PASS) - 403 Forbidden.

## 3. List Scoping Tests (`PBACListEndpointScopingTest`)
Verified data isolation in List Endpoints (`/orders`).
- **Admin**: Sees ALL orders.
- **Sender**: Sees ONLY own orders (Created by self).
- **Driver**: Sees ONLY assigned orders.
- **Proof**: 
    - Admin count: 4 (Total)
    - Sender A count: 2 (Owned)
    - Sender B count: 2 (Owned)
    - Driver A count: 1 (Assigned)

## 4. Error Semantics
- **401**: Missing/Invalid Token.
- **403**: Authenticated but Denied (Policy Fail).
- **404**: Resource Not Found (or hidden owner).
- **500**: System Error (Data constraints etc, caught during dev).
