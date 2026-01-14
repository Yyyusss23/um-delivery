# UM Delivery System - UI Analysis Document

## Executive Summary

This document provides a comprehensive analysis of the UM Delivery web application interface, covering page structure, user access levels, navigation flows, and component specifications.

---

## 1. User Access Levels

### 1.1 Admin/Dispatcher Access (Current Implementation)
Full access to all features:
- Dashboard overview and metrics
- Order management (create, view, cancel)
- Rider fleet management
- Dispatch operations
- Map visualization

### 1.2 Rider Access (Proposed)
Limited access for delivery riders:
| Feature | Access |
|---------|--------|
| View assigned orders | ✅ |
| Update delivery status | ✅ |
| View route/navigation | ✅ |
| View own location | ✅ |
| Create orders | ❌ |
| Cancel orders | ❌ |
| Manage other riders | ❌ |

### 1.3 Student/Customer Access (Proposed)
Self-service order portal:
| Feature | Access |
|---------|--------|
| Create new order | ✅ |
| Track own order | ✅ |
| Cancel own order | ✅ |
| View order history | ✅ |
| Access dispatch | ❌ |
| Manage riders | ❌ |

---

## 2. Page Structure & Navigation

### 2.1 Site Map

```
┌─────────────────────────────────────────────────────────────┐
│                      UM Delivery App                        │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  ┌──────────┐   ┌──────────┐   ┌──────────┐   ┌──────────┐ │
│  │Dashboard │   │  Orders  │   │  Riders  │   │ Dispatch │ │
│  │    /     │   │ /orders  │   │ /riders  │   │/dispatch │ │
│  └────┬─────┘   └────┬─────┘   └────┬─────┘   └────┬─────┘ │
│       │              │              │              │        │
│  ┌────▼─────┐   ┌────▼─────┐   ┌────▼─────┐   ┌────▼─────┐ │
│  │   Map    │   │New Order │   │Add Rider │   │  Assign  │ │
│  │  /map    │   │  Modal   │   │  Modal   │   │  Order   │ │
│  └──────────┘   └──────────┘   └──────────┘   └──────────┘ │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

### 2.2 Navigation Links

| Source Page | Link/Button | Destination | Description |
|-------------|-------------|-------------|-------------|
| Sidebar | Dashboard icon | `/` | Main dashboard |
| Sidebar | Orders icon | `/orders` | Order management |
| Sidebar | Riders icon | `/riders` | Rider fleet |
| Sidebar | Dispatch icon | `/dispatch` | Order dispatch |
| Sidebar | Map icon | `/map` | Campus map |
| Dashboard | "New Order" button | `/orders` (modal) | Create order |
| Dashboard | "Dispatch" button | `/dispatch` | Go to dispatch |
| Dashboard | "View all" link | `/orders` | See all orders |
| Orders | "New Order" button | Opens modal | Create order form |
| Orders | Order card | Opens drawer | Order details |
| Dispatch | Pending order card | Selects order | Shows rider list |
| Dispatch | Rider button | Assigns order | Triggers dispatch |

---

## 3. Page Specifications

### 3.1 Dashboard (`/`)

**Purpose:** Command center overview with real-time metrics

**Components:**
| Component | Description | Data Source |
|-----------|-------------|-------------|
| Stat Cards | Total orders, urgent pending, available riders, locations | `/api/stats` |
| Progress Bars | Order status distribution | `/api/stats` |
| Rider Status | Available/Delivering/Offline counts | `/api/stats` |
| Recent Orders | Latest 5 orders table | `/api/orders` |
| Quick Actions | New Order, Dispatch buttons | Navigation |

**User Actions:**
- View overall system status
- Navigate to create new order
- Navigate to dispatch center
- View recent order activity

---

### 3.2 Orders (`/orders`)

**Purpose:** Full order management with creation and tracking

**Components:**
| Component | Description |
|-----------|-------------|
| Status Tabs | All, Pending, Assigned, Delivering, Delivered, Cancelled |
| Search Box | Filter by order code, customer, location |
| Order Cards | Individual order details with actions |
| New Order Modal | Form to create new delivery order |

**User Actions:**
- Filter orders by status
- Search orders
- Create new order
- Cancel pending/assigned orders
- View order details

**Form Fields (New Order):**
| Field | Type | Required | Options |
|-------|------|----------|---------|
| Student Name | Text input | ✅ | - |
| Pickup Location | Dropdown | ✅ | From `/api/locations` |
| Delivery Location | Dropdown | ✅ | From `/api/locations` |
| Priority | Button group | ✅ | Urgent (1), Normal (2), Low (3) |

---

### 3.3 Riders (`/riders`)

**Purpose:** Rider fleet management and status monitoring

**Components:**
| Component | Description |
|-----------|-------------|
| Rider Cards | Rider info with status badge |
| Status Indicator | Available (green), Delivering (blue), Offline (gray) |
| Location Display | Current rider location |

**User Actions:**
- View all riders
- See rider status
- See rider location

**Proposed Additions:**
- Add new rider form
- Edit rider details
- Toggle rider status
- View rider performance metrics

---

### 3.4 Dispatch (`/dispatch`)

**Purpose:** Real-time order assignment to riders

**Layout:**
| Panel | Content |
|-------|---------|
| Left | Pending orders queue (priority sorted) |
| Right | Dispatch console with rider selection |

**Components:**
| Component | Description |
|-----------|-------------|
| Order Queue | Pending orders with priority badges |
| Order Selection | Click to select for dispatch |
| Rider List | Available riders with location |
| Success Display | Route path and distance after assignment |

**User Actions:**
- Select pending order
- View available riders
- Assign order to rider
- View calculated route

---

### 3.5 Map (`/map`)

**Purpose:** Campus visualization with delivery network

**Layout:**
| Panel | Content |
|-------|---------|
| Left Sidebar | Location search, type filters, location list |
| Main Area | Map visualization (Google Maps or force-graph) |

**Components:**
| Component | Description |
|-----------|-------------|
| Search | Filter locations by name |
| Type Filters | All, Food, Academic, Residential, Facility |
| Location List | Clickable location buttons |
| Legend | Color coding for location types |
| Map View | Interactive campus map |

**User Actions:**
- Search for locations
- Filter by location type
- Click to select location on map
- View delivery routes

---

## 4. API Endpoints Used

| Endpoint | Method | Used By | Purpose |
|----------|--------|---------|---------|
| `/api/stats` | GET | Dashboard | System metrics |
| `/api/orders` | GET | Dashboard, Orders | List orders |
| `/api/orders` | POST | Orders (New Order Modal) | Create order |
| `/api/orders/{id}/cancel` | POST | Orders | Cancel order |
| `/api/orders/{id}/assign` | POST | Dispatch | Assign to rider |
| `/api/riders` | GET | Dashboard, Riders, Dispatch | List riders |
| `/api/locations` | GET | Orders, Map | List locations |
| `/api/graph` | GET | Map | Campus connectivity |

---

## 5. Proposed Enhancements

### 5.1 Rider Mobile App
- Login with rider credentials
- View assigned orders
- Navigate to pickup/delivery
- Mark order as picked up/delivered
- Go online/offline

### 5.2 Student Portal
- Create delivery request
- Track order in real-time
- Cancel pending order
- Order history

### 5.3 Admin Enhancements
- Rider CRUD operations
- Location management
- Route configuration
- Analytics dashboard
- Order reassignment

---

## 6. Technical Notes

**Frontend Stack:**
- Next.js 14 (App Router)
- React 18
- Tailwind CSS
- Google Maps API (optional)

**API:**
- Spring Boot REST API
- PostgreSQL database

**File Locations:**
```
um-delivery/
├── web/um-delivery-web/
│   ├── src/app/
│   │   ├── page.tsx          (Dashboard)
│   │   ├── orders/page.tsx   (Orders)
│   │   ├── riders/page.tsx   (Riders)
│   │   ├── dispatch/page.tsx (Dispatch)
│   │   └── map/page.tsx      (Map)
│   └── src/components/
│       ├── orders/NewOrderModal.tsx
│       ├── map/CampusMap.tsx
│       └── shell/Sidebar.tsx
└── api/
    └── src/main/java/com/umdelivery/api/
```

---

*Document Version: 1.0*  
*Generated: January 11, 2026*
