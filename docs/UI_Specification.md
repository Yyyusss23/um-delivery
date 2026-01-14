# UM Delivery - Complete UI Specification

## 1. Role Definitions & Access Matrix

### 1.1 Roles
| Role | Description | Auth Method |
|------|-------------|-------------|
| `admin` | Full system access | Email/password |
| `rider` | Delivery operations | Rider code/PIN |
| `student` | Order creation/tracking | Student email |

### 1.2 Route Access Matrix
| Route | Admin | Rider | Student | Guest |
|-------|-------|-------|---------|-------|
| `/login` | ✅ | ✅ | ✅ | ✅ |
| `/` (Dashboard) | ✅ | ❌ | ❌ | ❌ |
| `/orders` | ✅ | ❌ | ❌ | ❌ |
| `/orders/[id]` | ✅ | ✅* | ✅* | ❌ |
| `/riders` | ✅ | ❌ | ❌ | ❌ |
| `/dispatch` | ✅ | ❌ | ❌ | ❌ |
| `/map` | ✅ | ✅ | ❌ | ❌ |
| `/rider/dashboard` | ❌ | ✅ | ❌ | ❌ |
| `/rider/orders` | ❌ | ✅ | ❌ | ❌ |
| `/student/orders` | ❌ | ❌ | ✅ | ❌ |
| `/student/track/[id]` | ❌ | ❌ | ✅ | ❌ |

*Only own orders

---

## 2. Order Status Enum & Transitions

### 2.1 Status Enum
```typescript
enum OrderStatus {
  PENDING = 'pending',       // Created, awaiting assignment
  ASSIGNED = 'assigned',     // Rider assigned, not picked up
  PICKED_UP = 'picked_up',   // Rider has the item
  DELIVERING = 'delivering', // En route to destination
  DELIVERED = 'delivered',   // Successfully completed
  CANCELLED = 'cancelled',   // Cancelled by admin/student
  FAILED = 'failed'          // Delivery failed
}
```

### 2.2 Status Transition Matrix
```
PENDING ─────┬─────► ASSIGNED ────► PICKED_UP ────► DELIVERING ────► DELIVERED
             │            │              │               │
             │            │              │               └────► FAILED
             │            │              │
             │            └──────────────┴────► CANCELLED
             │
             └────► CANCELLED
```

### 2.3 Action Matrix by Role
| Action | Status Required | Admin | Rider | Student |
|--------|-----------------|-------|-------|---------|
| Create Order | - | ✅ | ❌ | ✅ |
| Assign Rider | PENDING | ✅ | ❌ | ❌ |
| Mark Picked Up | ASSIGNED | ❌ | ✅* | ❌ |
| Start Delivery | PICKED_UP | ❌ | ✅* | ❌ |
| Complete Delivery | DELIVERING | ❌ | ✅* | ❌ |
| Mark Failed | DELIVERING | ✅ | ✅* | ❌ |
| Cancel Order | PENDING/ASSIGNED | ✅ | ❌ | ✅* |
| Reassign Rider | ASSIGNED | ✅ | ❌ | ❌ |

*Only own orders/assignments

---

## 3. API Response Shapes

### 3.1 Stats Response (`GET /api/stats`)
```typescript
interface StatsResponse {
  orders: {
    total: number;
    pending: number;
    assigned: number;
    delivering: number;
    delivered: number;
    cancelled: number;
  };
  riders: {
    total: number;
    available: number;
    delivering: number;
    offline: number;
  };
  locations: number;
  urgentPending: number;
  todayDelivered: number;
  avgDeliveryTime: number; // minutes
}
```

### 3.2 Orders Response (`GET /api/orders`)
```typescript
interface Order {
  id: string;
  orderCode: string;
  studentName: string;
  studentEmail?: string;
  pickupLocation: string;
  pickupLocationCode: string;
  deliveryLocation: string;
  deliveryLocationCode: string;
  status: OrderStatus;
  priority: 1 | 2 | 3;
  assignedRider?: string;
  assignedRiderCode?: string;
  orderTime: string; // ISO
  assignedTime?: string;
  pickedUpTime?: string;
  deliveredTime?: string;
  estimatedDelivery?: string;
  notes?: string;
}

interface OrdersResponse {
  orders: Order[];
  total: number;
  page: number;
  pageSize: number;
}
```

### 3.3 Riders Response (`GET /api/riders`)
```typescript
interface Rider {
  id: string;
  riderCode: string;
  name: string;
  phone?: string;
  status: 'available' | 'delivering' | 'offline';
  currentLocation?: string;
  currentLocationCode?: string;
  activeOrderId?: string;
  todayDeliveries: number;
  rating?: number;
}

type RidersResponse = Rider[];
```

### 3.4 Locations Response (`GET /api/locations`)
```typescript
interface Location {
  code: string;
  name: string;
  type: 'food' | 'academic' | 'residential' | 'facility';
  coordinates?: { lat: number; lng: number };
  isActive: boolean;
}

type LocationsResponse = Location[];
```

---

## 4. Route Structure

```
src/app/
├── layout.tsx                 # Root layout with auth provider
├── page.tsx                   # Redirect based on role
├── login/
│   └── page.tsx               # Login page (role selection + auth)
├── (admin)/                   # Admin route group
│   ├── layout.tsx             # Admin layout with sidebar
│   ├── dashboard/
│   │   └── page.tsx           # Admin dashboard (/)
│   ├── orders/
│   │   ├── page.tsx           # Orders list
│   │   └── [id]/
│   │       └── page.tsx       # Order detail
│   ├── riders/
│   │   └── page.tsx           # Rider management
│   ├── dispatch/
│   │   └── page.tsx           # Dispatch center
│   └── map/
│       └── page.tsx           # Campus map
├── (rider)/                   # Rider route group
│   ├── layout.tsx             # Rider mobile-optimized layout
│   ├── dashboard/
│   │   └── page.tsx           # Rider home
│   └── orders/
│       ├── page.tsx           # Assigned orders
│       └── [id]/
│           └── page.tsx       # Order detail with actions
└── (student)/                 # Student route group
    ├── layout.tsx             # Student layout
    ├── orders/
    │   ├── page.tsx           # My orders
    │   └── new/
    │       └── page.tsx       # Create order
    └── track/
        └── [id]/
            └── page.tsx       # Live tracking
```

---

## 5. Component Structure

```
src/components/
├── ui/                        # Base UI components
│   ├── Button.tsx
│   ├── Card.tsx
│   ├── Badge.tsx
│   ├── Modal.tsx
│   ├── Tabs.tsx
│   ├── Input.tsx
│   ├── Select.tsx
│   └── Skeleton.tsx
├── layout/
│   ├── AdminSidebar.tsx
│   ├── RiderNav.tsx
│   ├── StudentNav.tsx
│   └── Header.tsx
├── auth/
│   ├── LoginForm.tsx
│   ├── RoleGuard.tsx
│   └── AuthProvider.tsx
├── orders/
│   ├── OrderCard.tsx
│   ├── OrderTable.tsx
│   ├── OrderTimeline.tsx
│   ├── OrderActions.tsx
│   ├── NewOrderModal.tsx
│   ├── OrderFilters.tsx
│   └── StatusBadge.tsx
├── riders/
│   ├── RiderCard.tsx
│   ├── RiderList.tsx
│   ├── RiderForm.tsx
│   └── RiderStatusToggle.tsx
├── dispatch/
│   ├── OrderQueue.tsx
│   ├── RiderSelector.tsx
│   ├── RoutePreview.tsx
│   └── AssignmentConfirm.tsx
├── map/
│   ├── CampusMap.tsx
│   ├── LocationMarker.tsx
│   ├── RouteRenderer.tsx
│   ├── MapFilters.tsx
│   └── LocationSidebar.tsx
├── tracking/
│   ├── LiveTracker.tsx
│   ├── ETADisplay.tsx
│   └── DeliveryProgress.tsx
└── states/
    ├── LoadingState.tsx
    ├── EmptyState.tsx
    ├── ErrorState.tsx
    └── ForbiddenState.tsx
```

---

## 6. Page Specifications

### 6.1 Login (`/login`)
```
┌─────────────────────────────────────┐
│           UM Delivery               │
│                                     │
│   ┌─────────────────────────────┐   │
│   │   [Admin]  [Rider]  [Student]│   │  ← Role tabs
│   └─────────────────────────────┘   │
│                                     │
│   ┌─────────────────────────────┐   │
│   │  Email / Code               │   │
│   └─────────────────────────────┘   │
│   ┌─────────────────────────────┐   │
│   │  Password / PIN             │   │
│   └─────────────────────────────┘   │
│   ┌─────────────────────────────┐   │
│   │         Sign In             │   │
│   └─────────────────────────────┘   │
└─────────────────────────────────────┘
```

### 6.2 Admin Dashboard (`/`)
```
┌─────────────────────────────────────────────────────────┐
│ [Sidebar]  Dashboard                    [+ Order] [⟲]   │
├─────────────────────────────────────────────────────────┤
│                                                         │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐  │
│  │ Orders   │ │ Urgent   │ │ Riders   │ │Locations │  │
│  │   24     │ │    3     │ │   5/8    │ │   10     │  │
│  └──────────┘ └──────────┘ └──────────┘ └──────────┘  │
│                                                         │
│  ┌─────────────────────────┐ ┌─────────────────────┐   │
│  │ Order Distribution      │ │ Rider Status        │   │
│  │ ■■■■■□□ Pending: 12    │ │ ● Available: 5      │   │
│  │ ■■□□□□□ Assigned: 5    │ │ ● Delivering: 2     │   │
│  │ ■■■□□□□ Delivering: 4  │ │ ○ Offline: 1        │   │
│  └─────────────────────────┘ └─────────────────────┘   │
│                                                         │
│  ┌─────────────────────────────────────────────────┐   │
│  │ Recent Orders                      [View All →] │   │
│  │ ──────────────────────────────────────────────  │   │
│  │ ORD-001  John    Cafe→Hostel A   PENDING  ⚡   │   │
│  │ ORD-002  Sarah   Library→Eng     ASSIGNED      │   │
│  └─────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────┘
```

### 6.3 Orders (`/orders`)
```
┌─────────────────────────────────────────────────────────┐
│ [Sidebar]  Orders (24)                  [+ Order] [⟲]   │
├─────────────────────────────────────────────────────────┤
│                                                         │
│  ┌─────────────────────────────────────────────────┐   │
│  │ 🔍 Search orders, customers...                  │   │
│  ├─────────────────────────────────────────────────┤   │
│  │ [All 24] [Pending 12] [Assigned 5] [Delivering] │   │
│  └─────────────────────────────────────────────────┘   │
│                                                         │
│  ┌─────────────────────────────────────────────────┐   │
│  │ ORD-XK7Q  ⚡URGENT              PENDING         │   │
│  │ John Doe                                        │   │
│  │ 📍 Cafeteria → Hostel A                        │   │
│  │ 🕐 10 Jan 2026, 2:30 PM            [Cancel]    │   │
│  └─────────────────────────────────────────────────┘   │
│  ┌─────────────────────────────────────────────────┐   │
│  │ ORD-MK2P  NORMAL                 ASSIGNED       │   │
│  │ Sarah Lee                        Rider: Ali     │   │
│  │ 📍 Library → Engineering Block                 │   │
│  │ 🕐 10 Jan 2026, 2:15 PM                        │   │
│  └─────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────┘
```

### 6.4 Order Detail (`/orders/[id]`)
```
┌─────────────────────────────────────────────────────────┐
│ [←Back]  ORD-XK7Q                              [⚙️]    │
├─────────────────────────────────────────────────────────┤
│                                                         │
│  Customer: John Doe           Priority: ⚡ URGENT       │
│  Status: DELIVERING           Rider: Ali (RD-003)      │
│                                                         │
│  ┌─────────────────────────────────────────────────┐   │
│  │               Route Map                          │   │
│  │        [Interactive Google Map]                  │   │
│  │     📍A ─────────────────────► 📍B              │   │
│  │   Cafeteria      350m      Hostel A             │   │
│  └─────────────────────────────────────────────────┘   │
│                                                         │
│  ┌─────────────────────────────────────────────────┐   │
│  │ Timeline                                         │   │
│  │ ● Created     10:30 AM                          │   │
│  │ ● Assigned    10:35 AM  → Ali                   │   │
│  │ ● Picked Up   10:42 AM                          │   │
│  │ ◐ Delivering  10:45 AM  ETA: 10:52 AM          │   │
│  │ ○ Delivered   -                                 │   │
│  └─────────────────────────────────────────────────┘   │
│                                                         │
│  ┌────────────┐ ┌────────────┐ ┌────────────────┐     │
│  │  Reassign  │ │   Cancel   │ │ Mark Complete  │     │
│  └────────────┘ └────────────┘ └────────────────┘     │
└─────────────────────────────────────────────────────────┘
```

### 6.5 Dispatch (`/dispatch`)
```
┌─────────────────────────────────────────────────────────┐
│ [Sidebar]  Dispatch Center                      [⟲]    │
├──────────────────────────┬──────────────────────────────┤
│ Pending Queue (12)       │ Dispatch Console             │
├──────────────────────────┼──────────────────────────────┤
│                          │                              │
│ ┌────────────────────┐   │ Selected: ORD-XK7Q           │
│ │▶ORD-XK7Q ⚡URGENT │   │ John Doe                     │
│ │  Cafe → Hostel A   │   │ Cafeteria → Hostel A         │
│ └────────────────────┘   │                              │
│ ┌────────────────────┐   │ ┌──────────────────────────┐ │
│ │ ORD-MK2P NORMAL   │   │ │ Available Riders         │ │
│ │  Lib → Eng Block   │   │ ├──────────────────────────┤ │
│ └────────────────────┘   │ │ 🚴 Ali      @ Main Gate  │ │
│ ┌────────────────────┐   │ │ 🚴 Ahmad    @ Library    │ │
│ │ ORD-JP9L LOW      │   │ │ 🚴 Mei      @ Cafeteria ★│ │
│ │  Sports → Hostel B │   │ └──────────────────────────┘ │
│ └────────────────────┘   │                              │
│                          │ 💡 Suggested: Mei (closest)  │
│                          │                              │
│                          │ Route Preview: 350m, ~7min   │
│                          │ ┌──────────────────────────┐ │
│                          │ │      [Mini Map]          │ │
│                          │ └──────────────────────────┘ │
│                          │                              │
│                          │ [      Assign Rider      ]   │
└──────────────────────────┴──────────────────────────────┘
```

---

## 7. Real-time Update Strategy

### 7.1 Polling Configuration
| Page | Endpoint | Interval | On Focus |
|------|----------|----------|----------|
| Dashboard | `/api/stats` | 30s | Immediate |
| Orders | `/api/orders` | 15s | Immediate |
| Dispatch | `/api/orders?status=pending` | 10s | Immediate |
| Dispatch | `/api/riders?status=available` | 10s | Immediate |
| Order Detail | `/api/orders/{id}` | 5s | Immediate |
| Rider Dashboard | `/api/rider/orders` | 10s | Immediate |
| Live Tracking | `/api/orders/{id}/track` | 3s | Immediate |

### 7.2 Error Handling & Retry
```typescript
const retryConfig = {
  maxRetries: 3,
  retryDelay: [1000, 2000, 5000], // Exponential backoff
  onMaxRetries: 'show_offline_banner'
};
```

### 7.3 Offline Banner
```tsx
<OfflineBanner>
  Connection lost. Retrying... [Retry Now]
</OfflineBanner>
```

---

## 8. UI States

### 8.1 Loading State
```tsx
<LoadingState>
  <Skeleton className="h-32 w-full" />
  <Skeleton className="h-24 w-full" />
</LoadingState>
```

### 8.2 Empty State
```tsx
<EmptyState
  icon={<PackageOpen />}
  title="No orders yet"
  description="Create your first order to get started"
  action={<Button>Create Order</Button>}
/>
```

### 8.3 Error State
```tsx
<ErrorState
  icon={<AlertTriangle />}
  title="Something went wrong"
  description="Unable to load orders. Please try again."
  action={<Button onClick={retry}>Retry</Button>}
/>
```

### 8.4 Forbidden State
```tsx
<ForbiddenState
  icon={<Lock />}
  title="Access Denied"
  description="You don't have permission to view this page."
  action={<Button href="/login">Switch Account</Button>}
/>
```

---

## 9. Route Guards Implementation

```typescript
// src/components/auth/RoleGuard.tsx
interface RoleGuardProps {
  allowedRoles: ('admin' | 'rider' | 'student')[];
  children: React.ReactNode;
  fallback?: React.ReactNode;
}

export function RoleGuard({ allowedRoles, children, fallback }: RoleGuardProps) {
  const { user, isLoading } = useAuth();
  
  if (isLoading) return <LoadingState />;
  if (!user) redirect('/login');
  if (!allowedRoles.includes(user.role)) {
    return fallback ?? <ForbiddenState />;
  }
  
  return <>{children}</>;
}
```

### Usage in layout:
```typescript
// src/app/(admin)/layout.tsx
export default function AdminLayout({ children }) {
  return (
    <RoleGuard allowedRoles={['admin']}>
      <AdminSidebar />
      <main>{children}</main>
    </RoleGuard>
  );
}
```

---

## 10. Tailwind Theme Extensions

```typescript
// tailwind.config.ts
export default {
  theme: {
    extend: {
      colors: {
        status: {
          pending: '#f59e0b',
          assigned: '#3b82f6',
          delivering: '#6366f1',
          delivered: '#10b981',
          cancelled: '#ef4444',
          failed: '#dc2626',
        },
        priority: {
          urgent: '#ef4444',
          normal: '#64748b',
          low: '#94a3b8',
        }
      },
      animation: {
        'pulse-slow': 'pulse 3s infinite',
        'slide-in': 'slideIn 0.3s ease-out',
      }
    }
  }
}
```

---

*Specification Version: 2.0*  
*Last Updated: January 11, 2026*
