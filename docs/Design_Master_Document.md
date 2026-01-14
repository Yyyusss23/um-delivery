# UM Delivery — Design Master Document

**Version:** 1.0  
**Date:** January 11, 2026  
**Status:** Production Ready

---

## Table of Contents

1. [Executive Summary](#1-executive-summary)
2. [Personas & Top Tasks](#2-personas--top-tasks)
3. [Key Flows](#3-key-flows)
4. [Information Architecture](#4-information-architecture)
5. [Screens & States](#5-screens--states)
6. [Component Library](#6-component-library)
7. [Interaction Rules](#7-interaction-rules)
8. [Real-Time Behavior](#8-real-time-behavior)
9. [Map Behavior](#9-map-behavior)
10. [Data Contracts](#10-data-contracts)
11. [Implementation Notes](#11-implementation-notes)
12. [Quality Checklist](#12-quality-checklist)

---

## 1. Executive Summary

### What is UM Delivery?

UM Delivery is a campus logistics platform connecting students, riders, and dispatchers for on-demand delivery within University of Malaya. The system handles order creation, real-time dispatch, live tracking, and delivery completion.

### Product Goals

- **Speed:** Dispatchers make 50+ assignments/hour without UI friction
- **Clarity:** Riders complete deliveries with ≤4 taps per order
- **Trust:** Students see specific ETAs and live rider locations
- **Reliability:** System handles peak hours (30+ pending orders) without overload

### Core Design Principle

Every screen answers: **"What is happening right now?"**

---

## 2. Personas & Top Tasks

### 2.1 Admin / Dispatcher

**Context:** Desktop, high cognitive load, time pressure  
**Primary goal:** Assign orders to riders fast, spot problems before escalation

| Task | Frequency | Target Time |
|------|-----------|-------------|
| Assign pending order | 50+/hour | <5 seconds |
| Identify stuck orders | Continuous | Instant (visual alert) |
| Cancel/reassign order | 5-10/day | <10 seconds |
| View system health | Every login | 3-second glance |

**Pain points:** Information overload, stale data, fear of wrong assignment

---

### 2.2 Rider

**Context:** Mobile, physically moving, divided attention  
**Primary goal:** Know exactly what to do next, complete deliveries quickly

| Task | Frequency | Target Time |
|------|-----------|-------------|
| See current order | Every delivery | Instant |
| Mark picked up | Every delivery | 1 tap |
| Complete delivery | Every delivery | 1 tap-hold |
| Navigate to location | Every delivery | 1 tap (opens maps) |

**Pain points:** Too many taps, unclear instructions, offline failures

---

### 2.3 Student / Customer

**Context:** Mobile or desktop, waiting, anxious  
**Primary goal:** Know when order arrives, trust the system

| Task | Frequency | Target Time |
|------|-----------|-------------|
| Create order | 1-3/day | <30 seconds |
| Check ETA | Multiple times | Instant |
| Track rider location | While delivering | Real-time |
| Cancel order | Rare | <10 seconds |

**Pain points:** Vague ETAs, no rider visibility, uncertainty

---

## 3. Key Flows

### 3.1 Dispatch Assignment Flow

**Actors:** Dispatcher  
**Trigger:** Pending order in queue

| Step | Action | UI Response |
|------|--------|-------------|
| 1 | View Dispatch Center | Pending queue (left), empty console (right) |
| 2 | Click order in queue | Order highlighted, details in console, riders shown |
| 3 | Click available rider | Rider highlighted, route preview shown |
| 4 | Click "Assign" | Confirm action |
| 5 | Success | Toast "Assigned to Ali", order leaves queue |

**Edge cases:**
- Rider goes offline between selection and confirm → Show warning, block assignment
- Order cancelled while selecting → Remove from queue, show toast
- No riders available → Show "No available riders" in console

**Keyboard shortcuts:**
- `↓/↑` navigate orders
- `→/←` navigate riders
- `Enter` confirm assignment
- `P` jump to next pending

---

### 3.2 Rider Pickup → Deliver Flow

**Actors:** Rider  
**Trigger:** Order assigned to rider

| Step | Action | UI Response |
|------|--------|-------------|
| 1 | See current order card | Full-width, top of screen, unmissable |
| 2 | Tap location | Opens Google Maps with directions |
| 3 | Arrive at pickup | Tap "Picked Up" |
| 4 | Confirm | Status updates to PICKED_UP |
| 5 | Navigate to delivery | Tap delivery location |
| 6 | Arrive at delivery | Tap-hold "Complete" (1 second) |
| 7 | Success | Order moves to "Completed Today" |

**Edge cases:**
- Offline during status update → Queue locally, show "Syncing..." badge
- Cannot find recipient → Tap "Report Issue", select reason
- Wrong item → Contact admin via app

**Maximum taps:** 4

---

### 3.3 Student Order + Track Flow

**Actors:** Student  
**Trigger:** Student needs delivery

| Step | Action | UI Response |
|------|--------|-------------|
| 1 | Open "Create Order" | Form with pickup, delivery, priority |
| 2 | Select locations | Dropdown with campus locations |
| 3 | Submit | Confirmation modal with summary |
| 4 | Confirm | Redirect to tracking page |
| 5 | Track | See status stepper, ETA, rider info |
| 6 | Delivery arrives | Status updates to DELIVERED |

**Edge cases:**
- Same pickup and delivery selected → Inline error, submit disabled
- Duplicate submission → 5-second cooldown on button
- Order cancelled by admin → Push notification + status update

---

## 4. Information Architecture

### 4.1 Navigation Map

```
┌─────────────────────────────────────────────────────────────────┐
│                           UM Delivery                           │
├─────────────────┬─────────────────────┬─────────────────────────┤
│     ADMIN       │       RIDER         │        STUDENT          │
├─────────────────┼─────────────────────┼─────────────────────────┤
│ /login          │ /login              │ /login                  │
│ /dashboard      │ /rider/dashboard    │ /student/orders         │
│ /orders         │ /rider/orders       │ /student/orders/new     │
│ /orders/[id]    │ /rider/orders/[id]  │ /student/track/[id]     │
│ /riders         │                     │                         │
│ /dispatch       │                     │                         │
│ /map            │                     │                         │
└─────────────────┴─────────────────────┴─────────────────────────┘
```

### 4.2 Role Access Matrix

| Route | Admin | Rider | Student | Guest |
|-------|-------|-------|---------|-------|
| `/login` | ✅ | ✅ | ✅ | ✅ |
| `/dashboard` | ✅ | ❌ | ❌ | ❌ |
| `/orders` | ✅ | ❌ | ❌ | ❌ |
| `/orders/[id]` | ✅ | ✅* | ✅* | ❌ |
| `/riders` | ✅ | ❌ | ❌ | ❌ |
| `/dispatch` | ✅ | ❌ | ❌ | ❌ |
| `/map` | ✅ | ✅ | ❌ | ❌ |
| `/rider/dashboard` | ❌ | ✅ | ❌ | ❌ |
| `/rider/orders` | ❌ | ✅ | ❌ | ❌ |
| `/student/orders` | ❌ | ❌ | ✅ | ❌ |
| `/student/track/[id]` | ❌ | ❌ | ✅* | ❌ |

\* Own orders only

### 4.3 Order Status Enum & Transitions

```typescript
enum OrderStatus {
  PENDING = 'pending',
  ASSIGNED = 'assigned',
  PICKED_UP = 'picked_up',
  DELIVERING = 'delivering',
  DELIVERED = 'delivered',
  CANCELLED = 'cancelled',
  FAILED = 'failed'
}
```

**Transition diagram:**
```
PENDING ─────┬─────► ASSIGNED ────► PICKED_UP ────► DELIVERING ────► DELIVERED
             │            │              │               │
             │            │              │               └────► FAILED
             │            │              │
             │            └──────────────┴────► CANCELLED
             │
             └────► CANCELLED
```

### 4.4 Action Matrix by Role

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

\* Own orders/assignments only

---

## 5. Screens & States

### 5.1 Admin Screens (Desktop 1440px)

| Screen | Default | Loading | Empty | Error | Success |
|--------|---------|---------|-------|-------|---------|
| Dashboard | ✅ | Skeleton | "No orders today" | Retry | - |
| Orders List | ✅ | Skeleton | "No orders match filter" | Retry | - |
| Order Detail | ✅ | Skeleton | - | Retry | Status updated toast |
| Riders | ✅ | Skeleton | "No riders registered" | Retry | - |
| Dispatch | ✅ | Skeleton | "No pending orders" | Retry | Assignment toast |
| Map | ✅ | Skeleton | "No locations" | Retry | - |

### 5.2 Rider Screens (Mobile 375px)

| Screen | Default | Loading | Empty | Error | Success |
|--------|---------|---------|-------|-------|---------|
| Dashboard | Active order | Skeleton | "No active orders" | Retry | - |
| Orders List | ✅ | Skeleton | "All done for today" | Retry | - |
| Order Detail | Pickup/Delivery phase | Skeleton | - | Retry | Completion animation |

### 5.3 Student Screens (Mobile 375px)

| Screen | Default | Loading | Empty | Error | Success |
|--------|---------|---------|-------|-------|---------|
| My Orders | ✅ | Skeleton | "No orders yet" | Retry | - |
| Create Order | Form | Submitting | - | Validation/API error | Redirect to tracking |
| Tracking | Each status step | Skeleton | - | Retry | Delivered celebration |

### 5.4 Shared Screens

| Screen | States |
|--------|--------|
| Login | Admin tab, Rider tab, Student tab, Auth error |
| Offline Banner | Connection lost, Retrying, Reconnected |
| Command Palette | Open, With results, No results |
| Keyboard Shortcuts | Overlay visible |

---

## 6. Component Library

### 6.1 Status Badge

**Variants:** 7 statuses × 2 sizes (Standard, Compact)

| Status | Background | Text | Hex |
|--------|------------|------|-----|
| Pending | Amber | White | `#F59E0B` |
| Assigned | Blue | White | `#3B82F6` |
| Picked Up | Indigo | White | `#6366F1` |
| Delivering | Purple | White | `#8B5CF6` |
| Delivered | Green | White | `#10B981` |
| Cancelled | Red muted | Red dark | `#FCA5A5` |
| Failed | Red | White | `#EF4444` |

**Sizes:**
- Standard: 12px text, 6px/12px padding
- Compact: 11px text, 4px/8px padding

---

### 6.2 Priority Badge

| Priority | Label | Color | Hex |
|----------|-------|-------|-----|
| 1 | URGENT | Red | `#EF4444` |
| 2 | NORMAL | Slate | `#64748B` |
| 3 | LOW | Light slate | `#94A3B8` |

---

### 6.3 Info Chips

Max 3 visible per card. Overflow: `+N` indicator.

| Chip | Content | Color Logic |
|------|---------|-------------|
| Age | "5m", "23m", "1h+" | Yellow >10m, Red >20m |
| ETA | "~8 min" | Neutral (slate) |
| Distance | "350m" | Neutral (slate) |
| Priority | "URGENT" | Red |
| SLA | "DUE 5m" | Red pulsing |
| Late | "LATE" | Red |
| Stuck | "STUCK?" | Amber pulsing |
| No Signal | "NO SIGNAL" | Yellow |

**Placement:**
- Desktop: Right side of card header, inline
- Mobile: Below status badge, horizontal scroll

**ETA Stability:** Only update if change ≥1 minute or status changes

---

### 6.4 Order Card

**Density variants:**

| Mode | Height | Route | Timestamp | Customer | Actions |
|------|--------|-------|-----------|----------|---------|
| Comfortable | 96px | Full names | Full | Visible | Text + Icon |
| Compact | 72px | Truncated | Relative | Visible | Icon only |
| Ultra-Compact | 56px | Codes only | Hidden | Hidden | Hover only |

**Ultra-Compact is desktop-only.**

**States:**
- Default
- Hover (translateY -2px, shadow increase)
- Selected (indigo border)
- Aging (yellow left border 4px) — >10 min pending
- Late (red left border 4px) — >ETA + 10 min
- SLA Breach (subtle red bg pulse)

**Structure:**
```
┌─────────────────────────────────────────────┐
│ [Priority]  ORD-XK7Q        [Status Badge]  │
│ Customer Name                  [Age chip]   │
│ 📍 Pickup → 📍 Delivery                    │
│ Rider: Ali                      [Cancel]    │
└─────────────────────────────────────────────┘
```

---

### 6.5 Rider Card

**States:** Available (green), Delivering (blue), Offline (gray muted)

```
┌─────────────────────────────────────────────┐
│  [Avatar]  Name                [Status]     │
│            RD-001              [No Signal?] │
│  📍 Current Location                       │
│  Today: 5 deliveries                        │
└─────────────────────────────────────────────┘
```

**Escalation:** "No Signal" chip if no location update >5 min

---

### 6.6 Timeline Item

```
● Status Label
│ Timestamp — Actor (optional)
│ Optional note
```

**Icon states:**
- Complete: Solid fill
- Current: Fill + ring glow
- Future: Hollow/dotted, muted text

---

### 6.7 Button

**Variants:** Primary, Secondary, Destructive, Ghost  
**States:** Default, Hover, Active, Disabled, Loading

| Variant | Background | Text |
|---------|------------|------|
| Primary | Indigo `#4F46E5` | White |
| Secondary | Slate 100 | Slate 700 |
| Destructive | Red `#EF4444` | White |
| Ghost | Transparent | Slate 600 |

**Sizes:**
- Desktop: 14px text, 12px/16px padding, min 44px height
- Mobile primary: 56px height, full width

---

### 6.8 Modal / Dialog

**Variants:** Default (indigo confirm), Destructive (red confirm)

```
┌──────────────────────────────────────┐
│  Title                          [×]  │
│                                      │
│  Message with consequences           │
│                                      │
│         [Cancel]  [Confirm Action]   │
└──────────────────────────────────────┘
```

**Mobile:** Render as bottom sheet

---

### 6.9 Toast Notifications

**Variants:** Success (green), Error (red), Warning (amber), Info (blue)

**Position:** Top-right (desktop), Top-center (mobile)  
**Auto-dismiss:** 4 seconds (errors persist until dismissed)  
**Undo link:** Show for 30 seconds on reversible actions (e.g., assignment)

---

## 7. Interaction Rules

### 7.1 Animations

| Interaction | Animation | Timing |
|-------------|-----------|--------|
| Card hover | translateY -2px, shadow increase | 150ms ease |
| Button press | scale 0.98, darken | 100ms ease |
| Status badge change | scale pulse 1.0→1.05→1.0 | 200ms |
| Timeline entry | slide in from top | 300ms ease-out |
| Progress bar advance | smooth transition | 400ms ease |
| Toast appear | slide in from right | 200ms |
| Order leave queue | fade + slide out | 300ms |

---

### 7.2 Confirmations

**Light confirmation (reversible):**
- Assign order → Single click + toast with "Undo" (30s)
- Change filter → No confirmation

**Serious confirmation (irreversible):**
- Cancel order → Modal with order details, red "Cancel Order" button
- Mark failed → Modal with reason selection
- Reassign → Modal showing "Reassign from [current rider]"

---

### 7.3 Tap-Hold Actions (Mobile)

| Action | Behavior |
|--------|----------|
| Complete Delivery | Tap and hold 1 second, shows countdown circle |
| Release early | Cancelled, no action |
| Release after 1s | Success animation, order completed |

---

### 7.4 Density Modes

**Scope:** Admin screens only (Orders List, Dispatch)  
**Toggle:** Settings or quick toggle in header

| Mode | Card Height | Use Case |
|------|-------------|----------|
| Comfortable | 96px | Default, training |
| Compact | 72px | Normal operations |
| Ultra-Compact | 56px | Peak hours, 50+ pending |

Rider/Student: Always Comfortable mode.

---

### 7.5 Keyboard Shortcuts

**Global (Admin):**

| Key | Action |
|-----|--------|
| `Cmd+K` / `Ctrl+K` | Open command palette |
| `G` then `D` | Go to Dashboard |
| `G` then `O` | Go to Orders |
| `G` then `R` | Go to Riders |
| `G` then `M` | Go to Map |
| `?` | Show shortcuts overlay |

**Dispatch:**

| Key | Action |
|-----|--------|
| `↓` / `↑` | Navigate order queue |
| `→` / `←` | Navigate rider list |
| `Enter` | Confirm assignment |
| `Escape` | Deselect / close |
| `P` | Jump to next pending |
| `U` | Toggle urgent filter |
| `R` | Refresh data |

**Discoverability:** Show hints in tooltips. All shortcuts visible via `?` overlay.

---

### 7.6 Command Palette

**Trigger:** `Cmd+K` / `Ctrl+K`

**Commands:**
- `> assign` → Open dispatch with selected order
- `> order [code]` → Jump to order detail
- `> rider [name]` → Jump to rider detail
- `> pending` → Filter to pending orders
- `> urgent` → Filter to urgent only

**Behavior:** Fuzzy search, results update as you type

---

## 8. Real-Time Behavior

### 8.1 Polling Configuration

| Screen | Endpoint | Interval | On Focus |
|--------|----------|----------|----------|
| Dashboard | `/api/stats` | 30s | Immediate |
| Orders List | `/api/orders` | 15s | Immediate |
| Dispatch | `/api/orders?status=pending` | 10s | Immediate |
| Dispatch | `/api/riders?status=available` | 10s | Immediate |
| Order Detail | `/api/orders/{id}` | 5s | Immediate |
| Rider Dashboard | `/api/rider/orders` | 10s | Immediate |
| Student Tracking | `/api/orders/{id}/track` | 3s | Immediate |

### 8.2 Stale Data Indicators

| Condition | Indicator |
|-----------|-----------|
| Last update <1 min | None |
| Last update 1-2 min | "Updated 1 min ago" (subtle text) |
| Last update 2-5 min | Yellow "Connection slow" banner |
| Last update >5 min | Red "Could not refresh" with retry button |

### 8.3 Retry Configuration

```typescript
const retryConfig = {
  maxRetries: 3,
  retryDelay: [1000, 2000, 5000], // Exponential backoff
  onMaxRetries: 'show_offline_banner'
};
```

### 8.4 Offline Banner

```
┌─────────────────────────────────────────────────────────┐
│ ⚠️ Connection lost. Retrying...        [Retry Now]     │
└─────────────────────────────────────────────────────────┘
```

**Behavior:**
- Does not block UI
- Rider: Queue status updates locally, sync when reconnected
- Show sync indicator: green (synced), yellow (pending), red (failed)

---

## 9. Map Behavior

### 9.1 Markers

**Order markers:**

| Type | Shape | Color |
|------|-------|-------|
| Pickup | Pin | Green `#10B981` |
| Delivery | Pin | Red `#EF4444` |
| Pending | Dot | Amber `#F59E0B` |
| Active | Animated pulse | - |

**Rider markers:**

| Status | Shape | Color |
|--------|-------|-------|
| Available | Circle + arrow | Green |
| Delivering | Circle + motion trail | Blue |
| Offline | Circle | Gray |

**Note:** Red delivery pins = destination, NOT failure.

### 9.2 Marker States

| State | Treatment |
|-------|-----------|
| Default | Standard icon |
| Hover | Scale 1.1x, shadow |
| Selected | Ring, elevated, info card |
| Urgent | Red pulsing ring |

### 9.3 Clustering

- Cluster when zoom level <14
- Show count badge: "12 orders"
- Click cluster → Zoom to fit or show list

### 9.4 Follow Mode

- Toggle to track selected rider
- Map pans smoothly (not instant jump)
- Badge: "Following [Rider Name]"
- Exit on manual pan gesture

### 9.5 Label Visibility

Order code labels appear only when zoomed in or marker selected.

### 9.6 Rider Movement

- Smooth interpolation between points (CSS animation)
- If jump >500m, fade out and fade in at new position
- Snap to road when possible

---

## 10. Data Contracts

### 10.1 StatsResponse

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

### 10.2 Order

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
```

### 10.3 Rider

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
  lastLocationUpdate?: string; // ISO
}
```

### 10.4 Location

```typescript
interface Location {
  code: string;
  name: string;
  type: 'food' | 'academic' | 'residential' | 'facility';
  coordinates?: { lat: number; lng: number };
  isActive: boolean;
}
```

---

## 11. Implementation Notes

### 11.1 Next.js App Router Structure

```
src/app/
├── layout.tsx                 # Root layout with AuthProvider
├── page.tsx                   # Role-based redirect
├── login/page.tsx
├── (admin)/
│   ├── layout.tsx             # AdminSidebar + RoleGuard
│   ├── dashboard/page.tsx
│   ├── orders/page.tsx
│   ├── orders/[id]/page.tsx
│   ├── riders/page.tsx
│   ├── dispatch/page.tsx
│   └── map/page.tsx
├── (rider)/
│   ├── layout.tsx             # RiderNav + RoleGuard
│   └── rider/
│       ├── dashboard/page.tsx
│       └── orders/page.tsx
└── (student)/
    ├── layout.tsx             # StudentNav + RoleGuard
    └── student/
        ├── orders/page.tsx
        ├── orders/new/page.tsx
        └── track/[id]/page.tsx
```

### 11.2 Component Folder Structure

```
src/components/
├── ui/           # Button, Card, Badge, Modal, Input, Skeleton
├── layout/       # AdminSidebar, RiderNav, StudentNav
├── auth/         # AuthProvider, RoleGuard, LoginForm
├── orders/       # OrderCard, OrderTimeline, StatusBadge
├── riders/       # RiderCard, RiderList
├── dispatch/     # OrderQueue, RiderSelector, AssignmentConfirm
├── map/          # CampusMap, LocationMarker, RouteRenderer
├── tracking/     # LiveTracker, ETADisplay, DeliveryProgress
└── states/       # LoadingState, EmptyState, ErrorState
```

### 11.3 Route Guards

```typescript
function RoleGuard({ allowedRoles, children }) {
  const { user, isLoading } = useAuth();
  if (isLoading) return <LoadingState />;
  if (!user) redirect('/login');
  if (!allowedRoles.includes(user.role)) return <ForbiddenState />;
  return children;
}
```

### 11.4 Tailwind Token Mapping

```typescript
// tailwind.config.ts
theme: {
  extend: {
    colors: {
      status: {
        pending: '#F59E0B',
        assigned: '#3B82F6',
        'picked-up': '#6366F1',
        delivering: '#8B5CF6',
        delivered: '#10B981',
        cancelled: '#FCA5A5',
        failed: '#EF4444',
      },
      priority: {
        urgent: '#EF4444',
        normal: '#64748B',
        low: '#94A3B8',
      }
    }
  }
}
```

---

## 12. Quality Checklist

### 12.1 Screen Completeness

- [ ] Every screen has: Default, Loading, Empty, Error states
- [ ] Every action shows: Loading indicator, Success feedback, Error handling
- [ ] Every form has: Validation, Disabled submit until valid, Error messages

### 12.2 Interaction Quality

- [ ] Primary action obvious within 2 seconds
- [ ] Most common task completable in ≤3 clicks
- [ ] Destructive actions have meaningful confirmation
- [ ] Reversible actions have undo (30 seconds)
- [ ] Every async action has loading + success + error states

### 12.3 Real-Time Quality

- [ ] Stale data clearly indicated after 2× polling interval
- [ ] Offline banner appears after max retries
- [ ] Rider updates queue locally when offline
- [ ] ETA updates are smoothed (≥1 min change)

### 12.4 Mobile Quality

- [ ] All touch targets ≥48px (primary ≥56px)
- [ ] No hover-dependent functionality
- [ ] Bottom sheet for modals
- [ ] Fixed bottom action bar for primary actions

### 12.5 Accessibility

- [ ] Keyboard navigation for all admin screens
- [ ] Focus visible on all interactive elements
- [ ] Color not sole indicator of status (icons/labels too)
- [ ] Screen reader labels on critical actions

### 12.6 Performance

- [ ] Page loads <300ms perceived (skeleton states)
- [ ] No layout shift on data load
- [ ] Polling does not block UI
- [ ] Map markers clustered at low zoom

---

## Appendix: Figma Tokens

### Breakpoints
| Name | Width |
|------|-------|
| Mobile | 375px |
| Tablet | 768px |
| Desktop | 1440px |

### Spacing
| Token | Value |
|-------|-------|
| micro | 4px |
| base | 8px |
| small | 12px |
| medium | 16px |
| large | 24px |
| section | 32px |

### Border Radius
| Token | Value |
|-------|-------|
| button | 6px |
| card | 8px |
| modal | 12px |
| badge | 9999px |

### Typography
| Element | Size | Weight |
|---------|------|--------|
| Page title | 28-32px | Bold |
| Section heading | 18px | Semibold |
| Card title | 16px | Semibold |
| Body | 14px | Regular |
| Meta/caption | 12px | Regular |
| Badge | 11px | Semibold, ALL CAPS |

---

*End of Document*
