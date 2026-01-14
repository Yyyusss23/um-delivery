# System Behavior Specification

> Defines order lifecycle, status transitions, and role-based permissions.

---

## Order Lifecycle

```
┌─────────┐
│ PENDING │──────────────────────┐
└────┬────┘                      │
     │ assign (Admin)           cancel
     ▼                           │
┌──────────┐                     │
│ ASSIGNED │◄────────────────────┤
└────┬─────┘                     │
     │ picked_up (Rider)         │
     ▼                           │
┌───────────┐                    │
│ PICKED_UP │◄───────────────────┤
└────┬──────┘                    │
     │ delivering (Rider)        │
     ▼                           ▼
┌────────────┐             ┌───────────┐
│ DELIVERING │────fail────►│  FAILED   │
└────┬───────┘             └───────────┘
     │ delivered (Rider)
     ▼                     ┌───────────┐
┌───────────┐              │ CANCELLED │
│ DELIVERED │              └───────────┘
└───────────┘
```

---

## Status Transitions

| From | Allowed To | Action | Actor |
|------|------------|--------|-------|
| `pending` | `assigned`, `cancelled` | assign, cancel | Admin |
| `assigned` | `picked_up`, `cancelled` | picked_up, cancel | Rider, Admin |
| `picked_up` | `delivering`, `cancelled` | delivering, cancel | Rider, Admin |
| `delivering` | `delivered`, `failed` | delivered, failed | Rider |
| `delivered` | — | *terminal* | — |
| `cancelled` | — | *terminal* | — |
| `failed` | — | *terminal* | — |

---

## Role Permissions

| Action | Admin | Rider | Student |
|--------|:-----:|:-----:|:-------:|
| View all orders | ✅ | ❌ | ❌ |
| View own orders | ✅ | ✅ | ✅ |
| Create order | ✅ | ❌ | ✅ |
| Assign rider | ✅ | ❌ | ❌ |
| Pick up | ✅ | ✅* | ❌ |
| Start delivery | ✅ | ✅* | ❌ |
| Complete delivery | ✅ | ✅* | ❌ |
| Mark failed | ✅ | ✅* | ❌ |
| Cancel order | ✅ | ❌ | ✅** |
| View riders | ✅ | ❌ | ❌ |
| Manage locations | ✅ | ❌ | ❌ |

*Only for assigned orders  
**Only for pending/assigned orders

---

## Error Codes

| Code | Meaning |
|------|---------|
| `INVALID_STATUS_TRANSITION` | Attempted forbidden status change |
| `ORDER_NOT_FOUND` | Order ID doesn't exist |
| `RIDER_NOT_FOUND` | Rider ID doesn't exist |
| `RIDER_NOT_AVAILABLE` | Rider is not in 'available' status |
| `UNAUTHORIZED` | User lacks permission |

---

## Backend Validation

All status transitions are validated server-side:

```java
// Example: picked_up requires assigned status
if (!"assigned".equals(order.getStatus())) {
    return ResponseEntity.badRequest().body(Map.of(
        "error", "Order must be in 'assigned' status to pick up",
        "code", "INVALID_STATUS_TRANSITION"));
}
```

---

## Frontend Prevention

Frontend uses `STATUS_TRANSITIONS` to hide invalid action buttons:

```typescript
const STATUS_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
    [OrderStatus.PENDING]: [OrderStatus.ASSIGNED, OrderStatus.CANCELLED],
    [OrderStatus.ASSIGNED]: [OrderStatus.PICKED_UP, OrderStatus.CANCELLED],
    [OrderStatus.PICKED_UP]: [OrderStatus.DELIVERING, OrderStatus.CANCELLED],
    [OrderStatus.DELIVERING]: [OrderStatus.DELIVERED, OrderStatus.FAILED],
    [OrderStatus.DELIVERED]: [],
    [OrderStatus.CANCELLED]: [],
    [OrderStatus.FAILED]: [],
};
```
