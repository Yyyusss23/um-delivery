# UM Delivery — Design System & Interaction Blueprint

**Version:** 1.0  
**Date:** January 11, 2026  
**Companion to:** UX & Product Design Specification  
**Purpose:** Production-ready design system rules for Figma implementation

---

## 1. Visual Hierarchy Rules

### Attention Guidance Principles

Every screen has exactly **one primary focal point**. This is determined by the user's intent on that screen:

| Screen | Primary Focal Point |
|--------|---------------------|
| Dashboard | Urgent pending count / problem indicator |
| Orders List | Status filter tabs + first visible order |
| Order Detail | Current status badge |
| Dispatch | Selected order details |
| Rider Home | Current order card |
| Student Tracking | ETA + current status step |

### The 3-Second Rule

Without scrolling or clicking, a user must understand:
1. **What state the system is in** (busy, calm, problematic)
2. **What requires immediate action** (if anything)
3. **Where they are** in the navigation

### Size Rules

| Element Type | Desktop | Mobile (min) |
|--------------|---------|--------------|
| Primary headline (page title) | 28-32px | 24px |
| Card title / Order code | 16-18px | 16px |
| Body text | 14px | 14px |
| Secondary / Meta text | 12-13px | 12px |
| Status badges | 11-12px all caps | 11px all caps |
| Button labels | 14px medium/semibold | 14px |

### Spacing System

Use an **8px base grid**:
- Micro spacing (within components): 4px, 8px
- Component spacing (between elements): 12px, 16px, 24px
- Section spacing (between groups): 32px, 48px
- Page margins: 24px mobile, 32px desktop

### Contrast Rules

**Loud (high contrast, demands attention):**
- Status badges for urgent/active states
- Primary action buttons
- Error messages
- Pending order count when >0
- Current active order card

**Quiet (low contrast, recedes):**
- Completed order cards
- Offline riders
- Timestamps
- Secondary navigation
- Help text

### Distance Readability

The following must be readable from **3 feet away on a 24" monitor**:
- Page title
- Key metrics numbers (Total Orders: **47**)
- Status badges
- Urgent indicator

The following are acceptable at **normal reading distance only**:
- Order details
- Customer names
- Timeline entries
- Secondary metadata

---

## 2. Core Entity Design

### 2.1 Order Card

**Mandatory Information (always visible):**
- Order code (ORD-XK7Q format)
- Status badge
- Route summary (Pickup → Delivery)
- Priority indicator (if urgent)

**Secondary Information (visible but de-emphasized):**
- Customer name
- Creation time or age
- Assigned rider (if any)

**Optional / Collapsible:**
- Notes
- Full timeline
- Contact buttons

**Structural Skeleton:**
```
┌─────────────────────────────────────────────┐
│ [Priority]  CODE           [Status Badge]  │
│ Customer Name                               │
│ 📍 Pickup → 📍 Delivery                    │
│ ⏱ 12 min ago          Rider: Ali          │
└─────────────────────────────────────────────┘
```

**Role Adaptations:**

| Aspect | Admin View | Rider View | Student View |
|--------|------------|------------|--------------|
| Order code | Prominent | Visible | De-emphasized |
| Customer name | Visible | Visible | Hidden (own order) |
| Rider info | Visible | Hidden (self) | Visible |
| Cancel action | Visible | Hidden | Visible if cancellable |
| Route detail | Summary | Full navigation | Summary |

---

### 2.2 Rider Card

**Mandatory Information:**
- Rider name
- Status indicator (Available / Delivering / Offline)
- Current location (if available)

**Secondary Information:**
- Rider code
- Today's delivery count
- Current order (if delivering)

**Optional:**
- Phone number
- Rating
- Photo

**Structural Skeleton:**
```
┌─────────────────────────────────────────────┐
│  [Avatar]  Name                [Status]     │
│            RD-001                           │
│  📍 Library                                │
│  Today: 5 deliveries         [On delivery] │
└─────────────────────────────────────────────┘
```

**State Variations:**
- **Available:** Green status, no active order shown
- **Delivering:** Blue status, current order code visible
- **Offline:** Muted/grayed, no location shown

---

### 2.3 Status Badge

**Structure:**
- Pill-shaped container
- All-caps label
- Status-specific background color
- Optional icon prefix

**Size:**
- Compact: 11px text, 4px/8px padding
- Standard: 12px text, 6px/12px padding

**States:**

| Status | Style Treatment |
|--------|-----------------|
| Pending | Warm/amber, pulsing optional |
| Assigned | Blue, solid |
| Picked Up | Indigo, solid |
| Delivering | Purple, solid |
| Delivered | Green, solid |
| Cancelled | Red, muted |
| Failed | Red, solid |

**Animation:**
- Status change: Brief scale pulse (1.0 → 1.05 → 1.0, 200ms)
- No constant animation except for Pending orders > 10 min old

---

### 2.4 Timeline Item

**Structure:**
```
┌───┐
│ ● │  Status Label                    
│ │ │  Timestamp — Actor (if any)
│ │ │  Optional note
└───┘
```

**Mandatory:**
- Status icon (circle, checkmark, or status-specific)
- Status label
- Timestamp

**Optional:**
- Actor (who triggered the change)
- Note (e.g., "Delayed due to traffic")

**Visual Rules:**
- Vertical line connects all items
- Complete statuses: Solid filled icon
- Current status: Filled + ring/glow
- Future statuses: Hollow/dotted icon, muted text

---

## 3. Status & Time Visualization System

### Time Display Rules

**Always show relative time for recent events:**
- < 1 min: "Just now"
- 1-59 min: "X min ago"
- 1-24 hours: "X hours ago"
- > 24 hours: "Jan 10, 2:30 PM"

**Show absolute time on hover** or in detail views.

### Aging Indicators

| Age | Visual Treatment |
|-----|------------------|
| 0-5 min | Normal |
| 5-10 min | Subtle yellow highlight on border |
| 10-20 min | Visible yellow left border (4px) |
| 20+ min | Red left border (4px) + "Aging" label |

### Staleness Indicators

| Condition | Indicator |
|-----------|-----------|
| Last update < 1 min | None |
| Last update 1-2 min | "Updated 1 min ago" (subtle) |
| Last update 2-5 min | Yellow "Connection slow" banner |
| Last update > 5 min | Red "Could not refresh" with retry |

### Long-Running State Animation

For states that persist (e.g., "Delivering" for 20 minutes):
- Subtle breathing animation on status badge (opacity 0.9 → 1.0, 2s cycle)
- Progress ring if ETA is estimable
- "Started 18 min ago" timestamp

### Progress Visualization

**When to show progress bar:**
- Student tracking view (always)
- Order detail (if delivering)

**Progress bar rules:**
- Never show false precision (no 47% complete)
- Show discrete steps: 1 of 4, 2 of 4, etc.
- Animate transitions smoothly (400ms ease)
- Never regress (if status goes backward, show warning, not regression)

---

## 4. Interaction Feel & Feedback

### Micro-Interaction Catalog

**Hover (desktop only):**
- Cards: Subtle lift (translateY -2px) + shadow increase
- Buttons: Background darken (5-10%)
- Links: Underline appears
- Timing: 150ms ease

**Press / Active:**
- Buttons: Scale down slightly (0.98) + darken
- Cards: No scale, just shadow change
- Timing: 100ms ease

**Success Confirmation:**
- Action completes → Brief checkmark animation
- Toast appears with contextual message: "Order assigned to Ali"
- Toast auto-dismisses: 4 seconds
- Toast color: Green background for success

**Error Feedback:**
- Brief shake animation on failed element (optional)
- Red-tinted toast with error message
- Toast persists until dismissed for critical errors

### Confidence After Action

After any user action, provide:
1. **Immediate visual change** (button state, status update)
2. **Contextual confirmation** (toast or inline message)
3. **Visible result** (card updates, list reorders)

"Did it work?" should never be a question.

### Reversible vs Irreversible Actions

**Reversible (light confirmation):**
- Assign order (undo available for 30s)
- Change filter/sort
- Update own status (rider)

**Treatment:** Single click + success toast with "Undo" link

**Irreversible (serious confirmation):**
- Cancel order
- Mark as failed
- Delete rider

**Treatment:**
- Dedicated modal
- Red accent on destructive button
- Explicit label: "Cancel Order" not just "Confirm"
- Show consequences: "Rider Ali will be notified"

---

## 5. Mobile vs Desktop Design Differences

### Layout Differences (Not Just Responsive)

| Aspect | Desktop | Mobile |
|--------|---------|--------|
| Navigation | Sidebar always visible | Bottom bar or hamburger |
| Order list | Cards or table, 3-4 visible | Single-column, 2-3 visible |
| Dispatch | Two-panel (queue + console) | Stacked or swipe between |
| Order detail | Full page with sidebar | Full page, stacked sections |
| Actions | Right side of cards | Full-width bottom buttons |

### Patterns Forbidden on Mobile

- Side-by-side panels that scroll independently
- Hover-dependent tooltips for critical info
- Small (< 48px) touch targets for frequent actions
- Horizontal scrolling within cards
- Fixed headers > 64px tall
- Multi-column forms

### Thumb Zone Layout Rules

**Safe primary action zone:** Bottom center to bottom right (right-handed bias)

**Action button placement:**
```
┌─────────────────────────────────┐
│         Header / Title          │  ← Secondary actions OK
│                                 │
│         Content Area            │
│         (scrollable)            │
│                                 │
├─────────────────────────────────┤
│  [Secondary]    [PRIMARY BTN]   │  ← Fixed bottom bar
└─────────────────────────────────┘
```

**Swipe gestures (if implemented):**
- Swipe right on order: Quick assign (admin) or complete (rider)
- Swipe left: Cancel or report issue
- Never require swipe for critical actions—always provide button alternative

---

## 6. First-Impression Flows

### Admin: Logging In During Peak Hours

**What they see in first 5 seconds:**
1. Dashboard loads with skeleton (not blank)
2. Urgent pending count renders first (before full content)
3. Red styling if urgent > 0, calm styling if 0
4. Page title confirms location: "Dashboard"

**What they immediately understand:**
- "There are 5 urgent orders"
- "12 riders are available"
- "The system is busy"

**What they do next:**
- Click urgent count or "Dispatch" button → lands in dispatch with pre-filtered urgents

---

### Rider: Opening App Mid-Delivery

**What they see in first 3 seconds:**
1. Current order card at TOP, full width, unmissable
2. Status: "Delivering to Hostel A"
3. Primary button: "Complete Delivery"

**What they immediately understand:**
- "I'm delivering order ORD-XK7Q"
- "Next step: Complete delivery"
- "I don't need to think"

**What they do next:**
- Tap "Complete Delivery" → tap-hold confirm → done

---

### Student: Tracking an Order

**What they see in first 3 seconds:**
1. Progress stepper (current step highlighted)
2. ETA: "Arriving at 2:47 PM (8 min)"
3. Rider info: "Ali is delivering your order"

**What they immediately understand:**
- "My order is on the way"
- "It will arrive in 8 minutes"
- "A real person named Ali has it"

**What they do next:**
- Nothing (they wait with confidence)

---

## 7. Design Consistency Rules

### Must Look the Same Everywhere

- Status badge colors and shapes
- Order code format and typography
- Primary action button styling
- Icon set and sizing
- Spacing rhythm (8px grid)
- Border radius (consistent: 8px for cards, 6px for buttons, 12px for modals)
- Shadow styles (consistent depth levels)

### Can Change by Role

- Navigation structure (sidebar vs bottom bar)
- Information density (admin: dense, rider: spacious)
- Color emphasis (admin: data colors, rider: action colors)
- Typography weight (admin: more reading, rider: glanceable)

### Must NEVER Be Customized

- Status colors (pending = amber, delivered = green, etc.)
- Critical action buttons (always same red for destructive)
- Order code format
- Priority badge styling
- Error message patterns
- Toast behavior and timing

---

## 8. Handoff Checklist for Figma

### Required Frames (Per Screen)

Each screen must have:
1. **Default state** — With realistic data
2. **Loading state** — Skeleton layout
3. **Empty state** — No data + call to action
4. **Error state** — API failure with retry
5. **Success state** — Post-action confirmation (if applicable)

### Component States to Design

**Button:**
- Default
- Hover
- Active/Pressed
- Disabled
- Loading

**Input:**
- Default
- Focused
- Error
- Disabled

**Card:**
- Default
- Hover
- Selected
- Disabled/Muted (for completed/cancelled)

**Status Badge:**
- One for each status (7 total)

**Toast:**
- Success
- Error
- Warning
- Info

### Interactions to Prototype

1. **Dispatch assignment flow:** Select order → Select rider → Confirm → Success
2. **Order cancellation:** Click cancel → Modal → Confirm → Toast
3. **Rider status update:** Tap → Hold → Release → Success animation
4. **Student tracking refresh:** Auto-poll visual + ETA update animation
5. **Status change:** Badge pulse animation on update

### Mobile-Specific Frames

- All rider screens in 375px width (iPhone SE)
- Bottom sheet variants for modals
- Fixed-bottom action bars
- Full-width buttons

### Annotation Requirements

Each frame should note:
- Touch target sizes (min 48px)
- Spacing values (8px grid)
- Animation timings
- Polling intervals (for real-time screens)
- Conditional visibility rules

---

## Summary

This blueprint extends the UX specification with the concrete rules needed to design consistently and confidently. Combined with the UX document, a designer should be able to:

1. Open Figma with clear component structures
2. Know exactly what states to design
3. Understand how information flows by role
4. Build interactions that feel polished
5. Avoid common pitfalls in delivery UI design

**Next steps:**
1. Create component library in Figma (Badge, Card, Button, Timeline)
2. Build frame templates for each screen
3. Prototype 3 critical flows (Dispatch, Rider Complete, Student Track)
4. Test on device sizes before handoff

---

*This document is ready for design execution. Pair it with the UX Specification for complete context.*

---

## Appendix — Ops-Grade Patterns

### A.1 Density Modes

Support three density modes for Admin dispatch and orders screens. User toggleable via settings or quick toggle. **Ultra-Compact is desktop-only; no hover-dependent actions on mobile.**

| Mode | Card Height | Row Spacing | Font Size | Use Case |
|------|-------------|-------------|-----------|----------|
| **Comfortable** | 96px | 16px | 14px body | Default, training, low volume |
| **Compact** | 72px | 12px | 13px body | Normal operations |
| **Ultra-Compact** | 56px | 8px | 12px body | Peak hours, 50+ pending |

**What changes per mode:**

| Element | Comfortable | Compact | Ultra-Compact |
|---------|-------------|---------|---------------|
| Customer name | Visible | Visible | Hidden |
| Route | Full names | Truncated | Codes only |
| Timestamp | Full | Relative only | Hidden |
| Priority badge | Standard | Small | Icon only |
| Status badge | Standard | Small | Small |
| Action buttons | Text + Icon | Icon only | Hidden until hover |

**Rider/Student:** Always Comfortable mode (no toggle).

---

### A.2 Command Surface & Keyboard Shortcuts

**Command Palette (Cmd+K / Ctrl+K):**

Opens a modal fuzzy-search interface with commands:
- `> assign` → Opens dispatch with selected order
- `> order [code]` → Jumps to order detail
- `> rider [name]` → Jumps to rider detail
- `> pending` → Filters to pending orders
- `> urgent` → Filters to urgent only

**Dispatch Keyboard Shortcuts:**

| Key | Action |
|-----|--------|
| `↓` / `↑` | Navigate order queue |
| `→` / `←` | Navigate rider list (when order selected) |
| `Enter` | Confirm assignment |
| `Escape` | Deselect / close modal |
| `P` | Jump to next pending order |
| `U` | Filter urgent only (toggle) |
| `R` | Refresh data |
| `?` | Show shortcuts overlay |

**Global Shortcuts:**

| Key | Action |
|-----|--------|
| `G` then `D` | Go to Dashboard |
| `G` then `O` | Go to Orders |
| `G` then `R` | Go to Riders |
| `G` then `M` | Go to Map |
| `Cmd+K` | Open command palette |

**Discoverability Rules:**
- Show shortcut hints in tooltips on hover (desktop)
- **All shortcuts must be visible via the `?` overlay** (no hidden-only shortcuts)

---

### A.3 Order Info Chips System

Each order card displays contextual chips. Max 3 chips visible; overflow hidden with `+N` indicator.

**Chip Types:**

| Chip | Content | Color | Threshold |
|------|---------|-------|-----------|
| **Age** | "5m" / "23m" / "1h+" | Yellow at 10m, Red at 20m | Always show on pending |
| **ETA** | "~8 min" | Neutral | Show when delivering |
| **Distance** | "350m" | Neutral | Show in dispatch |
| **Priority** | "URGENT" / "LOW" | Red / Gray | Show if not Normal |
| **SLA** | "DUE 5m" | Red pulse | Show if SLA breach imminent |

**Placement:**
- Desktop: Right side of card header, inline
- Mobile: Below status badge, horizontal scroll if overflow

**Truncation Rules:**
- Location names: 15 chars max, then ellipsis
- Customer names: 20 chars max
- Chip values: No truncation (keep short)

**ETA Stability Rule:**
- **ETA updates are smoothed**: only update displayed ETA if change ≥ 1 minute or status changes

---

### A.4 Escalation Logic Visuals

**Note:** Aging and staleness thresholds must stay consistent with Section 3 (Status & Time Visualization System).

| Condition | Trigger | Visual Treatment |
|-----------|---------|------------------|
| **Aging** | Pending > 10 min | Yellow left border (4px) |
| **Stuck** | No status change > 15 min after assignment | Pulsing amber badge, "Stuck?" tooltip |
| **Late** | Delivery > ETA + 10 min | Red left border + "Late" chip |
| **SLA Breach** | Time > SLA threshold | Red pulsing card background (subtle), alert icon |
| **Unresponsive Rider** | No location update > 5 min | Yellow "No Signal" chip on rider card |

**Escalation Hierarchy (visual weight):**
1. SLA Breach (highest urgency)
2. Stuck
3. Late
4. Aging
5. Normal (lowest)

**Admin Notification Rules:**
- SLA Breach: System toast + optional sound ping
- Stuck orders: Badge count in sidebar navigation
- Late deliveries: Count visible in dashboard "Issues" widget

---

### A.5 Map Interaction Rules

**Important:** Red delivery pins indicate destination, **not** failure or cancellation. Status semantics remain in badges and chips.

**Order Markers:**
- Pickup: Green pin, labeled with order code
- Delivery: Red pin, labeled with order code
- Pending: Amber dot (no label until zoom)
- Active delivery: Animated pulse

**Rider Markers:**
- Available: Green circle with direction arrow
- Delivering: Blue circle with motion trail
- Offline: Gray circle, no arrow

**Selection Behavior:**
- Click order marker → Highlight order card in sidebar, show route
- Click rider marker → Show rider info card, highlight assigned orders
- Selected state: Ring + shadow, elevated z-index

**Follow Mode:**
- Toggle to track selected rider automatically
- Map pans smoothly (no instant jumps)
- Indicator: "Following [Rider Name]" badge in corner
- Exits follow mode on manual pan gesture

**Clustering Rules:**
- Cluster orders when zoom level < 14
- Cluster shows count badge (e.g. "12 orders")
- Click cluster → Zoom to fit or show list if same location

**Label Visibility Rule:**
- Order code labels appear only when zoomed in or selected

**Marker States:**

| State | Treatment |
|-------|-----------|
| Default | Standard icon |
| Hover | Scale 1.1x with shadow |
| Selected | Ring, elevated, info card open |
| Urgent | Red pulsing ring |

---

### A.6 Form Patterns — New Order

**Default Values:**
- Priority: Normal (pre-selected)
- Pickup: None (required)
- Delivery: None (required)
- Notes: Optional, empty by default

**Validation Rules:**

| Field | Validation | Error Message |
|-------|------------|---------------|
| Pickup | Required | "Select a pickup location" |
| Delivery | Required | "Select a delivery location" |
| Same location | Prevented | "Pickup and delivery must be different" |
| Priority | Required | (Pre-selected, cannot fail) |

**Inline Validation:**
- Validate on blur
- Clear error immediately on valid input
- Disable submit until all fields valid

**Summary Confirmation Step:**
```
┌──────────────────────────────────────┐
│  Confirm Your Order                  │
│                                      │
│  📍 Cafeteria → Hostel A             │
│  ⚡ Normal Priority                  │
│                                      │
│         [Cancel]  [Confirm Order]    │
└──────────────────────────────────────┘
```

**Post-Submit Behavior:**
- Button shows "Placing Order..." and disables
- On success: Redirect to tracking page
- On error: Re-enable button, show error toast
- Duplicate prevention: 5-second cooldown after success

---

## What to Update in Figma

- [ ] Add density mode variants (Comfortable, Compact, Ultra-Compact) to Order Card
- [ ] Design Command Palette modal with fuzzy search
- [ ] Create keyboard shortcuts overlay (`?`)
- [ ] Design reusable chip components (Age, ETA, Distance, Priority, SLA)
- [ ] Add escalation states to Order Cards (Aging, Stuck, Late, SLA Breach)
- [ ] Design map marker variants for orders and riders
- [ ] Create hover/selected/urgent marker states
- [ ] Design "Following [Rider]" map badge
- [ ] Design clustered marker with count badge
- [ ] Add New Order form with inline validation states
- [ ] Create order confirmation modal
- [ ] Add "Stuck?" and "Late" tooltip components

