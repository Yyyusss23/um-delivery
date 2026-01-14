# API Specification

> Version 1.0 | UM Delivery Platform

## Base Configuration

```typescript
const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:3001/api';
```

All endpoints return JSON. Errors use standard HTTP status codes with body:
```json
{
  "error": "Error message",
  "code": "ERROR_CODE"
}
```

---

## Authentication

### POST /api/auth/login
Authenticate user and return session token.

**Request:**
```json
{
  "email": "admin@um.edu.my",
  "password": "password123"
}
```

**Response (200):**
```json
{
  "user": {
    "id": "usr_abc123",
    "email": "admin@um.edu.my",
    "name": "Ahmad Razak",
    "role": "admin"
  },
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

### GET /api/auth/me
Get current user from token.

**Headers:** `Authorization: Bearer <token>`

**Response (200):**
```json
{
  "id": "usr_abc123",
  "email": "admin@um.edu.my",
  "name": "Ahmad Razak",
  "role": "admin"
}
```

---

## Statistics

### GET /api/stats
Get dashboard statistics.

**Response (200):**
```json
{
  "orders": {
    "total": 156,
    "pending": 12,
    "assigned": 5,
    "delivering": 8,
    "delivered": 125,
    "cancelled": 4,
    "failed": 2
  },
  "riders": {
    "total": 15,
    "available": 7,
    "delivering": 6,
    "offline": 2
  },
  "today": {
    "ordersCreated": 45,
    "ordersCompleted": 38,
    "averageDeliveryTime": 18.5,
    "urgentPending": 3
  }
}
```

---

## Orders

### GET /api/orders
List orders with optional filtering and pagination.

**Query Parameters:**
| Param | Type | Description |
|-------|------|-------------|
| status | string | Filter by status: pending, assigned, picked_up, delivering, delivered, cancelled, failed |
| priority | number | Filter by priority: 1 (urgent), 2 (normal), 3 (low) |
| riderId | string | Filter by assigned rider |
| studentId | string | Filter by student |
| search | string | Search by order code or student name |
| page | number | Page number (default: 1) |
| pageSize | number | Items per page (default: 20, max: 100) |
| sortBy | string | Sort field: orderTime, status, priority |
| sortOrder | string | asc or desc |

**Response (200):**
```json
{
  "orders": [
    {
      "id": "ord_xk7q2m",
      "orderCode": "ORD-XK7Q",
      "studentId": "stu_alice",
      "studentName": "Alice Tan",
      "studentEmail": "alice@um.edu.my",
      "studentPhone": "+60123456789",
      "pickupLocation": "Cafeteria A",
      "pickupLocationCode": "CAF-A",
      "deliveryLocation": "Kolej Kediaman 5",
      "deliveryLocationCode": "KK5",
      "status": "pending",
      "priority": 1,
      "orderTime": "2026-01-11T10:30:00Z",
      "estimatedDelivery": "2026-01-11T11:00:00Z",
      "assignedRider": null,
      "assignedRiderCode": null,
      "notes": "Please call when arriving",
      "timeline": [
        {
          "status": "pending",
          "timestamp": "2026-01-11T10:30:00Z",
          "note": "Order placed"
        }
      ]
    }
  ],
  "pagination": {
    "page": 1,
    "pageSize": 20,
    "totalPages": 8,
    "totalItems": 156
  }
}
```

### GET /api/orders/:id
Get single order by ID.

**Response (200):**
```json
{
  "id": "ord_xk7q2m",
  "orderCode": "ORD-XK7Q",
  "studentId": "stu_alice",
  "studentName": "Alice Tan",
  "studentEmail": "alice@um.edu.my",
  "studentPhone": "+60123456789",
  "pickupLocation": "Cafeteria A",
  "pickupLocationCode": "CAF-A",
  "pickupCoordinates": { "lat": 3.1234, "lng": 101.6789 },
  "deliveryLocation": "Kolej Kediaman 5",
  "deliveryLocationCode": "KK5",
  "deliveryCoordinates": { "lat": 3.1256, "lng": 101.6801 },
  "status": "delivering",
  "priority": 1,
  "orderTime": "2026-01-11T10:30:00Z",
  "estimatedDelivery": "2026-01-11T11:00:00Z",
  "actualDelivery": null,
  "assignedRider": "Ali Rahman",
  "assignedRiderCode": "RD-001",
  "assignedRiderId": "rdr_ali",
  "riderLocation": { "lat": 3.1240, "lng": 101.6795 },
  "notes": "Please call when arriving",
  "timeline": [
    { "status": "pending", "timestamp": "2026-01-11T10:30:00Z", "note": "Order placed" },
    { "status": "assigned", "timestamp": "2026-01-11T10:35:00Z", "note": "Assigned to Ali Rahman" },
    { "status": "picked_up", "timestamp": "2026-01-11T10:45:00Z", "note": "Picked up from Cafeteria A" },
    { "status": "delivering", "timestamp": "2026-01-11T10:47:00Z", "note": "On the way" }
  ]
}
```

### POST /api/orders
Create new order (Student).

**Request:**
```json
{
  "pickupLocationCode": "CAF-A",
  "deliveryLocationCode": "KK5",
  "priority": 2,
  "notes": "Please call when arriving"
}
```

**Response (201):**
```json
{
  "id": "ord_new123",
  "orderCode": "ORD-NEW1",
  "status": "pending",
  "estimatedDelivery": "2026-01-11T11:15:00Z"
}
```

### PUT /api/orders/:id/assign
Assign order to rider (Admin).

**Request:**
```json
{
  "riderId": "rdr_ali"
}
```

**Response (200):**
```json
{
  "success": true,
  "order": { "id": "ord_xk7q2m", "status": "assigned", "assignedRider": "Ali Rahman" },
  "undoToken": "undo_abc123",
  "undoExpiresAt": "2026-01-11T11:05:00Z"
}
```

### PUT /api/orders/:id/unassign
Undo assignment within 30s window (Admin).

**Request:**
```json
{
  "undoToken": "undo_abc123"
}
```

**Response (200):**
```json
{
  "success": true,
  "order": { "id": "ord_xk7q2m", "status": "pending", "assignedRider": null }
}
```

### PUT /api/orders/:id/cancel
Cancel order (Admin/Student if pending).

**Request:**
```json
{
  "reason": "Customer requested cancellation"
}
```

**Response (200):**
```json
{
  "success": true,
  "order": { "id": "ord_xk7q2m", "status": "cancelled" }
}
```

### PUT /api/orders/:id/picked-up
Mark order as picked up (Rider).

**Response (200):**
```json
{
  "success": true,
  "order": { "id": "ord_xk7q2m", "status": "picked_up" }
}
```

### PUT /api/orders/:id/delivering
Mark order as delivering (Rider).

**Response (200):**
```json
{
  "success": true,
  "order": { "id": "ord_xk7q2m", "status": "delivering" }
}
```

### PUT /api/orders/:id/delivered
Mark order as delivered (Rider).

**Response (200):**
```json
{
  "success": true,
  "order": { "id": "ord_xk7q2m", "status": "delivered", "actualDelivery": "2026-01-11T10:58:00Z" }
}
```

### PUT /api/orders/:id/failed
Mark order as failed (Rider).

**Request:**
```json
{
  "reason": "Customer not available"
}
```

**Response (200):**
```json
{
  "success": true,
  "order": { "id": "ord_xk7q2m", "status": "failed" }
}
```

---

## Riders

### GET /api/riders
List all riders.

**Query Parameters:**
| Param | Type | Description |
|-------|------|-------------|
| status | string | Filter: available, delivering, offline |

**Response (200):**
```json
[
  {
    "id": "rdr_ali",
    "riderCode": "RD-001",
    "name": "Ali Rahman",
    "phone": "+60123456789",
    "email": "ali@um.edu.my",
    "status": "available",
    "currentLocation": "Library",
    "currentLocationCode": "LIB",
    "coordinates": { "lat": 3.1234, "lng": 101.6789 },
    "todayDeliveries": 5,
    "rating": 4.8,
    "activeOrderId": null
  },
  {
    "id": "rdr_sarah",
    "riderCode": "RD-002",
    "name": "Sarah Lee",
    "phone": "+60198765432",
    "email": "sarah@um.edu.my",
    "status": "delivering",
    "currentLocation": "Near KK5",
    "currentLocationCode": null,
    "coordinates": { "lat": 3.1256, "lng": 101.6801 },
    "todayDeliveries": 8,
    "rating": 4.9,
    "activeOrderId": "ord_abc123"
  }
]
```

### GET /api/riders/:id
Get single rider details.

### PUT /api/riders/:id/location
Update rider location (Rider app, called frequently).

**Request:**
```json
{
  "lat": 3.1240,
  "lng": 101.6795,
  "heading": 45,
  "accuracy": 10
}
```

**Response (200):**
```json
{
  "success": true
}
```

### PUT /api/riders/:id/status
Update rider availability status.

**Request:**
```json
{
  "status": "available"
}
```

---

## Locations

### GET /api/locations
List all campus locations.

**Response (200):**
```json
[
  {
    "code": "CAF-A",
    "name": "Cafeteria A",
    "type": "food",
    "coordinates": { "lat": 3.1234, "lng": 101.6789 },
    "isPickupPoint": true,
    "isDeliveryPoint": false
  },
  {
    "code": "KK5",
    "name": "Kolej Kediaman 5",
    "type": "residential",
    "coordinates": { "lat": 3.1256, "lng": 101.6801 },
    "isPickupPoint": false,
    "isDeliveryPoint": true
  }
]
```

---

## TypeScript Interfaces

```typescript
// Enums
export enum OrderStatus {
  PENDING = 'pending',
  ASSIGNED = 'assigned',
  PICKED_UP = 'picked_up',
  DELIVERING = 'delivering',
  DELIVERED = 'delivered',
  CANCELLED = 'cancelled',
  FAILED = 'failed',
}

export type Priority = 1 | 2 | 3; // 1=urgent, 2=normal, 3=low
export type RiderStatus = 'available' | 'delivering' | 'offline';
export type LocationType = 'food' | 'academic' | 'residential' | 'facility';

// Core Types
export interface Order {
  id: string;
  orderCode: string;
  studentId: string;
  studentName: string;
  studentEmail: string;
  studentPhone?: string;
  pickupLocation: string;
  pickupLocationCode: string;
  pickupCoordinates?: Coordinates;
  deliveryLocation: string;
  deliveryLocationCode: string;
  deliveryCoordinates?: Coordinates;
  status: OrderStatus;
  priority: Priority;
  orderTime: string;
  estimatedDelivery?: string;
  actualDelivery?: string;
  assignedRider?: string;
  assignedRiderCode?: string;
  assignedRiderId?: string;
  riderLocation?: Coordinates;
  notes?: string;
  timeline: TimelineEvent[];
}

export interface TimelineEvent {
  status: OrderStatus;
  timestamp: string;
  note?: string;
}

export interface Rider {
  id: string;
  riderCode: string;
  name: string;
  phone: string;
  email?: string;
  status: RiderStatus;
  currentLocation?: string;
  currentLocationCode?: string;
  coordinates?: Coordinates;
  todayDeliveries: number;
  rating: number;
  activeOrderId?: string;
}

export interface Location {
  code: string;
  name: string;
  type: LocationType;
  coordinates?: Coordinates;
  isPickupPoint: boolean;
  isDeliveryPoint: boolean;
}

export interface Coordinates {
  lat: number;
  lng: number;
}

export interface StatsResponse {
  orders: {
    total: number;
    pending: number;
    assigned: number;
    delivering: number;
    delivered: number;
    cancelled: number;
    failed: number;
  };
  riders: {
    total: number;
    available: number;
    delivering: number;
    offline: number;
  };
  today: {
    ordersCreated: number;
    ordersCompleted: number;
    averageDeliveryTime: number;
    urgentPending: number;
  };
}

export interface PaginatedResponse<T> {
  items: T[];
  pagination: {
    page: number;
    pageSize: number;
    totalPages: number;
    totalItems: number;
  };
}
```

---

## Error Codes

| Code | HTTP | Description |
|------|------|-------------|
| AUTH_REQUIRED | 401 | Missing or invalid token |
| FORBIDDEN | 403 | User lacks permission |
| NOT_FOUND | 404 | Resource not found |
| INVALID_STATUS_TRANSITION | 400 | Cannot transition from current status |
| RIDER_BUSY | 400 | Rider already has active order |
| UNDO_EXPIRED | 400 | Undo window has expired |
| VALIDATION_ERROR | 400 | Invalid request body |

---

## Polling Intervals

| Endpoint | Interval | Notes |
|----------|----------|-------|
| GET /api/stats | 30s | Dashboard |
| GET /api/orders | 10s | Dispatch center |
| GET /api/orders/:id | 3s | Student tracking |
| GET /api/riders | 10s | Dispatch center |
