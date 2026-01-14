# UM Delivery — Figma Designer Handoff

**Version:** 1.0 | **Date:** January 11, 2026  
**Purpose:** Everything needed to design the complete system in Figma

---

## Quick Reference

| Breakpoint | Width | Target |
|------------|-------|--------|
| Mobile | 375px | Rider, Student |
| Tablet | 768px | Optional |
| Desktop | 1440px | Admin |

| Spacing | Value |
|---------|-------|
| Base | 8px |
| Micro | 4px |
| Small | 12px |
| Medium | 16px |
| Large | 24px |
| Section | 32px |

| Border Radius | Value |
|---------------|-------|
| Buttons | 6px |
| Cards | 8px |
| Modals | 12px |
| Badges | 9999px (pill) |

---

## 1. Component Library (Build First)

### 1.1 Status Badge
**Variants:** 7 statuses × 2 sizes

| Status | Color | Hex |
|--------|-------|-----|
| Pending | Amber | `#F59E0B` |
| Assigned | Blue | `#3B82F6` |
| Picked Up | Indigo | `#6366F1` |
| Delivering | Purple | `#8B5CF6` |
| Delivered | Green | `#10B981` |
| Cancelled | Red (muted) | `#FCA5A5` |
| Failed | Red | `#EF4444` |

**Sizes:**
- Standard: 12px text, 6px/12px padding
- Compact: 11px text, 4px/8px padding

---

### 1.2 Priority Badge
| Priority | Label | Color |
|----------|-------|-------|
| 1 | URGENT | Red `#EF4444` |
| 2 | NORMAL | Slate `#64748B` |
| 3 | LOW | Light slate `#94A3B8` |

---

### 1.3 Info Chips
Small pills showing contextual data. Max 3 per card.

| Chip | Content Example | Color Logic |
|------|-----------------|-------------|
| Age | "5m", "23m", "1h+" | Yellow >10m, Red >20m |
| ETA | "~8 min" | Neutral |
| Distance | "350m" | Neutral |
| Priority | "URGENT" | Red |
| SLA | "DUE 5m" | Red pulsing |
| Late | "LATE" | Red |
| Stuck | "STUCK?" | Amber pulsing |

---

### 1.4 Order Card
**Build 3 density variants:**

| Mode | Height | Route | Timestamp | Customer |
|------|--------|-------|-----------|----------|
| Comfortable | 96px | Full names | Full | Visible |
| Compact | 72px | Truncated | Relative | Visible |
| Ultra-Compact | 56px | Codes only | Hidden | Hidden |

**Card States:**
- Default
- Hover (lift + shadow)
- Selected (indigo border)
- Aging (yellow left border 4px)
- Late (red left border 4px)
- SLA Breach (subtle red bg pulse)

**Structure:**
```
┌─────────────────────────────────────────────┐
│ [Priority]  ORD-XK7Q        [Status Badge]  │
│ Customer Name                  [Age: 12m]   │
│ 📍 Pickup → 📍 Delivery                    │
│ Rider: Ali                      [Cancel]    │
└─────────────────────────────────────────────┘
```

---

### 1.5 Rider Card
**States:** Available (green), Delivering (blue), Offline (gray)

```
┌─────────────────────────────────────────────┐
│  [Avatar]  Name                [Status]     │
│            RD-001                           │
│  📍 Current Location                       │
│  Today: 5 deliveries                        │
└─────────────────────────────────────────────┘
```

---

### 1.6 Timeline Item
```
● Status Label
│ Timestamp — Actor
│ Optional note
```

**Icon states:**
- Complete: Solid fill
- Current: Fill + ring glow
- Future: Hollow/dotted, muted

---

### 1.7 Button
**Variants:** Primary, Secondary, Destructive, Ghost  
**States:** Default, Hover, Active, Disabled, Loading

| Type | Background | Text |
|------|------------|------|
| Primary | Indigo `#4F46E5` | White |
| Secondary | Slate 100 | Slate 700 |
| Destructive | Red `#EF4444` | White |
| Ghost | Transparent | Slate 600 |

**Sizes:**
- Desktop: 14px text, 12px/16px padding
- Mobile primary: 56px height, full width

---

### 1.8 Toast Notifications
**Variants:** Success (green), Error (red), Warning (amber), Info (blue)

Position: Top-right desktop, Top-center mobile  
Auto-dismiss: 4 seconds (errors persist)

---

### 1.9 Confirm Dialog
**Variants:** Default (indigo confirm), Destructive (red confirm)

Structure:
```
┌──────────────────────────────────────┐
│  Title                               │
│                                      │
│  Message with consequences           │
│                                      │
│         [Cancel]  [Confirm Action]   │
└──────────────────────────────────────┘
```

---

## 2. Screen Inventory

### Admin Screens (Desktop 1440px)

| Screen | Required States |
|--------|-----------------|
| Dashboard | Default, Loading (skeleton), Empty (no orders) |
| Orders List | Default, Loading, Empty, Filtered (by status) |
| Order Detail | Default, Loading, Error, Delivered, Cancelled |
| Riders | Default, Loading, Empty |
| Dispatch | Default, Order Selected, Rider Selected, Assignment Success |
| Map | Default, Location Selected, Rider Following |

### Rider Screens (Mobile 375px)

| Screen | Required States |
|--------|-----------------|
| Dashboard | Active Order, No Active Order, Loading |
| Orders List | Default, Empty |
| Order Detail | Pickup Phase, Delivery Phase, Completed |

### Student Screens (Mobile 375px)

| Screen | Required States |
|--------|-----------------|
| My Orders | Default, Empty, Loading |
| Create Order | Form Default, Validation Error, Confirmation Step |
| Tracking | Each status step (5), Loading, Delivered |

### Shared Screens

| Screen | Required States |
|--------|-----------------|
| Login | Admin tab, Rider tab, Student tab, Error |
| Offline Banner | Connection lost state |
| Command Palette | Open with results |
| Keyboard Shortcuts Overlay | ? key pressed |

---

## 3. Screen Wireframes

### 3.1 Admin Dashboard
```
┌─────────────────────────────────────────────────────────┐
│ [Sidebar 240px]     Dashboard              [+] [⟲]     │
├─────────────────────────────────────────────────────────┤
│ ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐    │
│ │ Orders   │ │ Urgent   │ │ Riders   │ │Locations │    │
│ │   24     │ │    3     │ │   5/8    │ │   10     │    │
│ └──────────┘ └──────────┘ └──────────┘ └──────────┘    │
│                                                         │
│ ┌────────────────────────┐ ┌──────────────────────┐    │
│ │ Order Distribution     │ │ Rider Status         │    │
│ │ [Progress bars]        │ │ [Status cards]       │    │
│ └────────────────────────┘ └──────────────────────┘    │
│                                                         │
│ ┌───────────────────────────────────────────────────┐  │
│ │ Recent Orders                     [View All →]    │  │
│ │ [Order Card] [Order Card] [Order Card]            │  │
│ └───────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────┘
```

### 3.2 Dispatch Center
```
┌─────────────────────────────────────────────────────────┐
│ [Sidebar]     Dispatch Center                   [⟲]    │
├──────────────────────────┬──────────────────────────────┤
│ Pending Queue (12)       │ Dispatch Console             │
│ ┌────────────────────┐   │ ┌──────────────────────────┐ │
│ │ [Order Card]       │   │ │ Selected Order Details   │ │
│ │ [Order Card] ←sel  │   │ └──────────────────────────┘ │
│ │ [Order Card]       │   │                              │
│ │ [Order Card]       │   │ Available Riders:            │
│ │ [Order Card]       │   │ [Rider] [Rider] [Rider←sel]  │
│ │ ...                │   │                              │
│ └────────────────────┘   │ Route: 350m, ~7 min          │
│                          │ [Mini Map]                   │
│                          │                              │
│                          │ [    Assign to Mei    ]      │
└──────────────────────────┴──────────────────────────────┘
```

### 3.3 Rider Dashboard (Mobile)
```
┌─────────────────────────────────┐
│              UM Delivery        │
├─────────────────────────────────┤
│                                 │
│ Hey, Ali!                       │
│ 5 deliveries today              │
│                                 │
│ ┌─────────────────────────────┐ │
│ │ CURRENT ORDER               │ │
│ │ ORD-XK7Q         [URGENT]   │ │
│ │ 📍 Cafeteria → Hostel A    │ │
│ │                             │ │
│ │ [  Complete Delivery  ]     │ │ ← 56px height
│ └─────────────────────────────┘ │
│                                 │
│ ┌─────────────────────────────┐ │
│ │ Next: ORD-MK2P (muted)      │ │
│ └─────────────────────────────┘ │
│                                 │
├─────────────────────────────────┤
│ [🏠] [📦] [👤]                 │ ← Bottom nav
└─────────────────────────────────┘
```

### 3.4 Student Tracking (Mobile)
```
┌─────────────────────────────────┐
│ [←]    Track Order              │
├─────────────────────────────────┤
│                                 │
│        Arriving at 2:47 PM      │
│           (in 8 min)            │
│                                 │
│ ●───●───●───◐───○               │
│ Created  Picked  Delivering     │
│                                 │
│ ┌─────────────────────────────┐ │
│ │        [Map Area]           │ │
│ │    Rider location dot       │ │
│ └─────────────────────────────┘ │
│                                 │
│ Ali is delivering your order    │
│ [📞 Call]  [💬 Message]         │
│                                 │
│ Last updated: 10s ago           │
│                                 │
├─────────────────────────────────┤
│ [🏠] [📦] [👤]                 │
└─────────────────────────────────┘
```

---

## 4. Interactions to Prototype

### Critical Flows (Must Prototype)

1. **Dispatch Assignment Flow**
   - Select order from queue (highlight)
   - Select rider (highlight, show route)
   - Click Assign
   - Success toast + order disappears from queue

2. **Rider Status Update Flow**
   - Tap "Complete Delivery"
   - Tap-and-hold (1 second countdown)
   - Release → Success animation
   - Card moves to "Completed"

3. **Order Cancellation Flow**
   - Click Cancel
   - Modal appears with order details
   - Click "Cancel Order" (red)
   - Toast + order updates

4. **Status Badge Transition**
   - Badge pulse animation on change (200ms)

5. **Toast Lifecycle**
   - Slide in → 4s visible → Slide out

---

## 5. Mobile vs Desktop Matrix

| Element | Desktop | Mobile |
|---------|---------|--------|
| Navigation | Sidebar (240px) | Bottom bar (56px) |
| Order cards | 3-4 visible | 2-3 visible, full width |
| Actions | Inline on cards | Full-width bottom bar |
| Modals | Centered dialog | Bottom sheet |
| Density toggle | Yes (3 modes) | No (Comfortable only) |
| Hover effects | Yes | No |
| Touch targets | 44px min | 56px min |
| Command palette | Yes (Cmd+K) | No |

---

## 6. Map Markers

### Order Markers
| Type | Shape | Color |
|------|-------|-------|
| Pickup | Pin | Green `#10B981` |
| Delivery | Pin | Red `#EF4444` |
| Pending | Dot | Amber `#F59E0B` |

### Rider Markers
| Status | Shape | Color |
|--------|-------|-------|
| Available | Circle + arrow | Green |
| Delivering | Circle + trail | Blue |
| Offline | Circle | Gray |

### Marker States
- Default: Standard icon
- Hover: Scale 1.1x + shadow
- Selected: Ring + info card
- Urgent: Pulsing red ring

---

## 7. Typography Quick Reference

| Element | Size | Weight |
|---------|------|--------|
| Page title | 28-32px | Bold |
| Section heading | 18px | Semibold |
| Card title | 16px | Semibold |
| Body | 14px | Regular |
| Meta/caption | 12px | Regular |
| Status badge | 11px | Semibold, ALL CAPS |

---

## 8. Color Tokens

### Status Colors
```
--status-pending: #F59E0B
--status-assigned: #3B82F6
--status-picked-up: #6366F1
--status-delivering: #8B5CF6
--status-delivered: #10B981
--status-cancelled: #FCA5A5
--status-failed: #EF4444
```

### UI Colors
```
--primary: #4F46E5 (Indigo 600)
--destructive: #EF4444 (Red 500)
--background: #FFFFFF
--card: #FFFFFF
--border: #E2E8F0 (Slate 200)
--text-primary: #0F172A (Slate 900)
--text-secondary: #64748B (Slate 500)
--text-muted: #94A3B8 (Slate 400)
```

### Escalation Colors
```
--aging-warning: #FEF3C7 (Amber 100)
--aging-border: #F59E0B (Amber 500)
--late-border: #EF4444 (Red 500)
--stuck-pulse: #F59E0B (Amber 500)
```

---

## 9. Figma File Structure

```
📁 UM Delivery
├── 📄 Cover
├── 📁 Components
│   ├── Buttons
│   ├── Badges (Status + Priority + Chips)
│   ├── Cards (Order + Rider)
│   ├── Timeline
│   ├── Inputs
│   ├── Modals
│   ├── Toasts
│   └── Map Markers
├── 📁 Admin Screens (Desktop)
│   ├── Dashboard
│   ├── Orders List
│   ├── Order Detail
│   ├── Riders
│   ├── Dispatch
│   └── Map
├── 📁 Rider Screens (Mobile)
│   ├── Dashboard
│   ├── Orders List
│   └── Order Detail
├── 📁 Student Screens (Mobile)
│   ├── My Orders
│   ├── Create Order
│   └── Tracking
├── 📁 Shared
│   ├── Login
│   ├── Offline Banner
│   ├── Command Palette
│   └── Keyboard Shortcuts
└── 📁 Prototypes
    ├── Dispatch Flow
    ├── Rider Complete Flow
    └── Cancel Order Flow
```

---

## 10. Handoff Checklist

### Components (Build First)
- [ ] Status Badge (7 statuses × 2 sizes)
- [ ] Priority Badge (3 levels)
- [ ] Info Chips (7 types)
- [ ] Order Card (3 densities × 4 states)
- [ ] Rider Card (3 states)
- [ ] Timeline Item (3 states)
- [ ] Button (4 variants × 5 states)
- [ ] Input (4 states)
- [ ] Modal (default + destructive)
- [ ] Toast (4 variants)
- [ ] Map Markers (order + rider × states)

### Screens (Required States)
- [ ] Login (3 tabs + error)
- [ ] Dashboard (default + loading + empty)
- [ ] Orders List (default + loading + empty + filtered)
- [ ] Order Detail (default + loading + each status)
- [ ] Riders (default + loading + empty)
- [ ] Dispatch (queue + selected + success)
- [ ] Map (default + selected + follow mode)
- [ ] Rider Dashboard (active + no active)
- [ ] Rider Orders (default + empty)
- [ ] Student Orders (default + empty)
- [ ] Create Order (form + validation + confirm)
- [ ] Tracking (each status step)

### Prototypes
- [ ] Dispatch assignment flow
- [ ] Rider complete flow (tap-hold)
- [ ] Cancel order flow
- [ ] Status badge transition
- [ ] Toast lifecycle

---

*Ready: Build components first, then screens, then prototype.*
