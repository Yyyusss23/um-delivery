## 1. Response Codes Strategy
- **401 Unauthorized**: Missing/Invalid Token (Authentication Failure).
- **403 Forbidden**: Authenticated but Role/Identity mismatch (Authorization Failure).
- **409 Conflict**: Action not allowed in current resource state (Business Logic Failure).
- **404 Not Found**: Resource ID invalid or hidden by strict scoping.

## 2. Endpoint Matrix

### Order Endpoints (`/orders`)

| Endpoint | Method | Operation | Allowed Roles | Ownership/Assignment Rule | State Constraints | Fail Code |
|:---|:---|:---|:---|:---|:---|:---|
| `/orders` | GET | List Orders | ADMIN, SENDER, DRIVER | **Scope**: Admin sees all. Sender sees own. Driver sees assigned. | None | 200 (Empty list if none) |
| `/orders/{id}` | GET | View Order | ADMIN, SENDER, DRIVER | Admin, Sender (Owner), Assigned Driver | None | 403 / 404 |
| `/orders` | POST | Create Order | SENDER | Sets Sender = Current User | None | 403 |
| `/orders/{id}/assign` | POST | Assign Driver | ADMIN | Explicit Admin action | Order must be pending/assigned | 409 (State) |
| `/orders/{id}/cancel` | POST | Cancel Order | ADMIN, SENDER | Admin, Sender (Owner) | Must be `pending` or `assigned` | 409 (State) |
| `/orders/{id}/picked-up` | POST | Status: Picked Up | DRIVER | Assigned Driver Only | Must be `assigned` | 409 (State) |
| `/orders/{id}/delivering` | POST | Status: Delivering | DRIVER | Assigned Driver Only | Must be `picked_up` | 409 (State) |
| `/orders/{id}/delivered` | POST | Status: Delivered | DRIVER | Assigned Driver Only | Must be `delivering` | 409 (State) |
| `/orders/{id}/failed` | POST | Status: Failed | DRIVER | Assigned Driver Only | From active state | 409 (State) |
| `/orders/{id}/unassign` | POST | Unassign Driver | ADMIN | Admin Only | Must be `assigned` | 409 (State) |
| `/orders/{id}/complete` | POST | Complete Order | ADMIN | Admin (Manual workaround) | None | 403 |

### Driver Endpoints (`/drivers`)

| Endpoint | Method | Operation | Allowed Roles | Ownership/Assignment Rule | State Constraints | Fail Code |
|:---|:---|:---|:---|:---|:---|:---|
| `/drivers` | GET | List Drivers | ADMIN | Admin Only | None | 403 |
| `/drivers/{id}` | GET | View Driver | ADMIN, DRIVER | Admin, Self (Driver) | None | 403 |
| `/drivers/{id}` | PATCH | Update Profile | ADMIN, DRIVER | Admin, Self (Driver) | None | 403 |
| `/drivers/{id}/request-update` | POST | Request Update | DRIVER | Self Only | None | 403 |
| `/drivers/{id}/resolve-update` | POST | Approve Update | ADMIN | Admin Only | Pending update exists | 409 (State) |

### Rating Endpoints (`/orders/{id}/ratings`)

| Endpoint | Method | Operation | Allowed Roles | Ownership/Assignment Rule | State Constraints | Fail Code |
|:---|:---|:---|:---|:---|:---|:---|
| `/orders/{id}/rate` | POST | Rate Order | SENDER | Sender (Owner) Only | Order must be `delivered` | 409 (State) |
| `/orders/{id}/ratings` | GET | View Ratings | ADMIN, SENDER, DRIVER | Admin, Sender, Assigned Driver | None | 403 |

### Bid Endpoints (`/bids`)

| Endpoint | Method | Operation | Allowed Roles | Ownership/Assignment Rule | State Constraints | Fail Code |
|:---|:---|:---|:---|:---|:---|:---|
| `/bids/order/{orderId}` | GET | View Bids | ADMIN, SENDER | Admin, Sender (Owner) | None | 403 |
| `/bids` | POST | Place Bid | DRIVER | Driver Profile Exists | Order in bid-able state | 409 (State) |
| `/bids/{id}/accept` | POST | Accept Bid | SENDER | Sender (Owner) of Order | Bid Pending | 409 (State) |
| `/bids/{id}/reject` | POST | Reject Bid | SENDER | Sender (Owner) of Order | Bid Pending | 409 (State) |
