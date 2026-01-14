# UM Delivery — UX & Product Design Specification

**Version:** 1.0  
**Date:** January 11, 2026  
**Purpose:** Design-level guidance for building a production-grade campus delivery system

---

## 1. Product Principles

### What Makes This Feel Real

A delivery product feels real when it **removes uncertainty**. Users of delivery systems are not browsing; they are *waiting*, *deciding*, or *executing*. Every screen must answer one question immediately: **"What is happening right now?"**

### Core Design Principles

1. **Speed Over Polish**
   - A dispatcher will make 50+ assignment decisions per hour. The UI must never slow them down.
   - Page loads must feel instant (<300ms perceived). Use skeleton states, not spinners.
   - Prioritize decision speed over aesthetic flourish.

2. **Clarity Over Cleverness**
   - Use explicit labels. "Picked Up" not "In Transit Phase 2."
   - Avoid icons without text for critical actions.
   - Status must be readable from 3 feet away on a monitor.

3. **Error Prevention Over Error Handling**
   - Disable impossible actions instead of showing error toasts.
   - Show consequences before confirmation: "Cancel order? Rider Ali will be notified."
   - Never allow accidental double-submissions.

4. **Trust Through Transparency**
   - Show timestamps, not just statuses.
   - Show "last updated 2 min ago" so users know data freshness.
   - Never hide the source of an action: "Assigned by Admin at 2:30 PM."

5. **Operational Efficiency**
   - The most common action should require the fewest clicks.
   - Batch operations where sensible (e.g., assign 3 orders to same rider).
   - Keyboard shortcuts for dispatchers are not optional.

---

## 2. User Goals & Pain Points

### Admin / Dispatcher

**Primary Goals:**
- Assign orders to riders as fast as possible
- Spot problems before they escalate (stuck orders, idle riders)
- Maintain system flow during peak hours

**Pain Points:**
- Information overload during rush periods
- Fear of assigning to wrong rider (no undo)
- Difficulty prioritizing when multiple urgents stack up
- Stale data leading to bad decisions

**Emotional State:** High cognitive load, time pressure, accountability stress

**Design Implications:**
- Surface problems proactively (red badges, alerts)
- Make assignment reversible within 30 seconds
- Auto-sort by priority, not creation time
- Show rider proximity to pickup, not just availability

---

### Rider

**Primary Goals:**
- Know exactly what to do next
- Complete deliveries quickly with minimal phone interaction
- Avoid mistakes that lead to complaints

**Pain Points:**
- Too many taps to update status
- Unclear pickup/delivery instructions
- Poor network causing failed updates
- Confusion about which order is current vs queued

**Emotional State:** Physically active, attention divided, often outdoors/moving

**Design Implications:**
- Single-tap status updates
- Current order ALWAYS at top, unmissable
- Offline queue for status updates
- Massive touch targets (min 48px, prefer 56px)
- No scrolling required for primary action

---

### Student / Customer

**Primary Goals:**
- Know when their order will arrive
- Feel confident their order wasn't forgotten
- Cancel or modify if needed

**Pain Points:**
- "Assigned" status feels like nothing is happening
- ETA ranges are too vague ("10-30 minutes")
- No visibility into rider's actual location
- Uncertainty about whether to wait or leave

**Emotional State:** Anticipation, impatience, distrust of vague systems

**Design Implications:**
- Show rider name and photo if possible
- Show live location once picking up
- Use specific times: "ETA 2:47 PM" not "~15 min"
- Proactive updates: push status changes, don't wait for refresh

---

## 3. Information Architecture

### Mental Models by Role

**Dispatcher Mental Model:**
```
"I have a queue of ORDERS that need RIDERS. 
My job is to match them by LOCATION and URGENCY."
```
- Primary entity: Order (orders drive the workflow)
- Secondary entity: Rider (as a resource to assign)
- Tertiary: Location (for geographic reasoning)

**Rider Mental Model:**
```
"I have a CURRENT TASK. When done, I get a NEW TASK.
I don't think about the queue; I just execute."
```
- Primary entity: Current Order (only one at a time)
- Secondary: Next Order (if pre-assigned)
- Tertiary: Everything else is noise

**Student Mental Model:**
```
"I placed an ORDER. It should ARRIVE at a TIME.
Someone is BRINGING it."
```
- Primary entity: My Order (singular, personal)
- Secondary: Rider name/location (human connection)
- Tertiary: Timestamps (for accountability)

### Information Hierarchy Rules

**Never hide behind clicks:**
- Order status
- Rider assignment status
- ETA
- Urgent orders count
- Rider current task

**Can be one click away:**
- Order history
- Rider performance metrics
- Route details
- Contact information

**Can be hidden in settings:**
- Notification preferences
- Account settings
- Historical analytics

---

## 4. Page-by-Page UX Requirements

### 4.1 Dashboard (Admin)

**Primary User Intent:** "What needs my attention right now?"

**Visual Hierarchy (top to bottom):**
1. Urgent pending count (if >0, this dominates)
2. Key metrics: Total orders, active deliveries, available riders
3. Order status distribution (at-a-glance health check)
4. Recent orders (last 5-10)

**Real-time Updates:**
- Pending count updates every 10 seconds
- Order cards show live status badges
- Rider availability count refreshes

**Confirmation Required:**
- None (dashboard is read-only diagnostic view)

**Common Mistakes & Prevention:**
- Mistake: Ignoring urgent orders because buried in list
- Prevention: Urgent orders appear in a separate "URGENT" section with red styling, always visible
- Mistake: Stale data leading to wrong decisions
- Prevention: Show "Updated 30s ago" with visual staleness indicator after 60s

---

### 4.2 Orders List (Admin)

**Primary User Intent:** "Find and manage specific orders"

**Secondary Actions:**
- Filter by status
- Search by order code, customer name, or location
- Cancel pending orders
- Navigate to order detail

**Visual Hierarchy:**
1. Status tabs with counts (Pending: 12, Assigned: 5...)
2. Search bar
3. Order cards with: Code, Customer, Route, Status, Priority badge

**Real-time Updates:**
- Status badges update live
- Counts in tabs update live
- New orders appear at top with subtle highlight

**Confirmation Required:**
- Cancel order (destructive action)

**Common Mistakes & Prevention:**
- Mistake: Accidentally canceling wrong order
- Prevention: Confirm dialog shows order details, not just "Are you sure?"
- Mistake: Missing urgent orders in long list
- Prevention: Urgent orders have persistent red left border, never scroll off top section

---

### 4.3 Order Detail (Admin)

**Primary User Intent:** "Understand everything about this specific order and take action"

**Secondary Actions:**
- Reassign rider
- Cancel order
- Contact customer or rider

**Visual Hierarchy:**
1. Status badge (large, colored, with icon)
2. Route visualization (pickup → delivery)
3. Timeline of events
4. Assigned rider info
5. Action buttons

**Real-time Updates:**
- Status updates live
- Timeline extends when events occur
- Rider location updates (if delivering)

**Confirmation Required:**
- Cancel order
- Reassign rider (show current rider will be notified)
- Mark as failed

**Common Mistakes & Prevention:**
- Mistake: Reassigning order that's already picked up
- Prevention: Reassign button disabled after pickup, with explanation tooltip
- Mistake: Losing context when navigating away
- Prevention: Back button preserves scroll position and filters

---

### 4.4 Dispatch Center (Admin)

**Primary User Intent:** "Assign pending orders to available riders as fast as possible"

**Visual Hierarchy:**
1. Pending orders queue (left panel, sorted by priority then age)
2. Selected order details (center focus)
3. Available riders list (right panel, sorted by proximity if possible)
4. Assign button (prominent, bottom of rider panel)

**Real-time Updates:**
- Pending queue updates every 10s
- Rider availability updates every 10s
- Newly completed orders disappear from queue

**Confirmation Required:**
- Assignment (lightweight: single click + confirm, or double-click)
- Bulk assignment (if implemented)

**Common Mistakes & Prevention:**
- Mistake: Assigning order to rider who just went offline
- Prevention: Optimistic lock — if rider status changes between selection and confirm, show warning
- Mistake: Forgetting about old orders while focusing on new ones
- Prevention: Orders older than 10 minutes get yellow aging indicator, 20+ minutes get red

**Critical UX Note:**
- Dispatch is the highest-stakes screen. Every unnecessary click costs operational time. The assignment flow must be: Select Order → Select Rider → Confirm. Three actions maximum.

---

### 4.5 Rider Orders (Mobile)

**Primary User Intent:** "What should I do RIGHT NOW?"

**Visual Hierarchy:**
1. Current active order (full-width card, impossible to miss)
2. Primary action button (Pick Up / Start Delivery / Complete)
3. Next queued order (smaller, below the fold)
4. Completed today count (small, motivational)

**Real-time Updates:**
- Current order status reflects own actions only
- New assignments appear as push notification + card insertion

**Confirmation Required:**
- Mark as picked up (lightweight tap → confirm)
- Complete delivery (tap → confirm)
- Report issue / fail delivery (must explain)

**Common Mistakes & Prevention:**
- Mistake: Updating wrong order status
- Prevention: Only show one order prominently; secondary orders are visually suppressed
- Mistake: Accidentally completing before arriving
- Prevention: "Complete" button requires tap-and-hold for 1 second, shows countdown

---

### 4.6 Rider Order Detail (Mobile)

**Primary User Intent:** "Get all the info I need to complete this delivery"

**Visual Hierarchy:**
1. Current status and next action button (top, fixed)
2. Pickup location (name, address, any notes)
3. Delivery location (name, address, any notes)
4. Customer name
5. Call/message buttons

**Real-time Updates:**
- None needed (rider controls status)

**Confirmation Required:**
- Same as Rider Orders for status changes

**Common Mistakes & Prevention:**
- Mistake: Going to wrong location (pickup vs delivery confusion)
- Prevention: Current phase highlighted with strong visual differentiation. "GO TO PICKUP: Cafeteria" not just "Cafeteria"

---

### 4.7 Student Create Order (Web/Mobile)

**Primary User Intent:** "Send something from A to B, fast"

**Visual Hierarchy:**
1. Pickup location selector
2. Delivery location selector
3. Priority choice (Urgent costs more? Takes priority?)
4. Submit button
5. Notes (optional, de-emphasized)

**Real-time Updates:**
- None during creation

**Confirmation Required:**
- Submit order (show summary: "Cafeteria → Hostel A, Normal priority")

**Common Mistakes & Prevention:**
- Mistake: Selecting same pickup and delivery
- Prevention: Disable submit if same; show inline error immediately on second selection
- Mistake: Submitting duplicate orders
- Prevention: After submit, button becomes "Order Placed ✓" for 5 seconds, unclickable
- Mistake: Forgetting to check order status
- Prevention: Redirect to tracking page after creation

---

### 4.8 Student Tracking (Web/Mobile)

**Primary User Intent:** "Where is my order and when will it arrive?"

**Visual Hierarchy:**
1. Current status (large, central)
2. ETA (specific time, prominently displayed)
3. Progress stepper (visual timeline)
4. Rider info (name, photo if available)
5. Live map (if delivering)

**Real-time Updates:**
- Status updates every 3-5 seconds
- ETA recalculates on status change
- Rider location updates every 5 seconds

**Confirmation Required:**
- Cancel order (if still possible)

**Common Mistakes & Prevention:**
- Mistake: Obsessive refresh
- Prevention: Auto-polling with visible "last updated" timestamp. No manual refresh button needed.
- Mistake: Uncertainty about ETA
- Prevention: Show both progress bar AND specific time. "Arriving at 2:47 PM (in 8 min)"

---

## 5. Interaction Design Rules

### Status Change Animations

- **Status badge updates:** Brief pulse/glow animation (200ms), then settle
- **Timeline new entry:** Slide in from top, push others down
- **Progress bar advancement:** Smooth 400ms transition, not instant jump
- **Order disappearing from queue:** Fade + slide out (300ms)

### Urgency Visual Communication

- **High priority:** Red accent color, "URGENT" label, persistent badge
- **Aging orders:** Yellow border at 10 min, red border at 20 min
- **Stuck orders:** Pulsing indicator if no status change for 15+ min after assignment
- **Sound:** Optional audio ping for new urgent orders in Dispatch

### Reassignment / Cancellation Feel

- **Cancellation:** Red-tinted confirmation dialog, requires explicit "Cancel Order" button click
- **Reassignment:** Shows current rider name ("Reassign from Ali to..."), implies human impact
- **Undo:** For first 30 seconds after assignment, show "Undo" link in success toast

### Failure Communication

- **API errors:** Toast with "Something went wrong. Retrying..." + auto-retry. Not panic-inducing.
- **Delivery failures:** Requires reason selection (refused, unreachable, etc.). Logged to timeline.
- **Connection lost:** Yellow offline banner, does not block UI, queues actions
- **Order failed:** Admin sees full context. Student sees "Delivery couldn't be completed. We'll follow up."

---

## 6. Real-Time UX Behavior

### Polling Strategy

| Screen | Interval | On Focus |
|--------|----------|----------|
| Dashboard | 30s | Immediate refetch |
| Orders List | 15s | Immediate refetch |
| Dispatch Center | 10s | Immediate refetch |
| Order Detail | 5s | Immediate refetch |
| Rider Orders | 10s | Immediate refetch |
| Student Tracking | 3s | Immediate refetch |

### Stale Data Indication

- After 2x the polling interval without successful update: Show "Updated X ago"
- After 60 seconds without update: Yellow "Connection may be slow" indicator
- After 120 seconds: Red "Could not refresh. [Retry]" with manual retry

### Rider Movement Without Jitter

- Smooth interpolation between location points (CSS animation on marker position)
- If location jumps >500m, fade out and fade in at new position (assumed GPS jump)
- Never show raw GPS coordinates; always snap to road if possible

### Dispatcher Overload Prevention

- Cap visible pending orders at 20 on initial load; "Show all X orders" link below
- During peak (>30 pending), show warning: "High volume — prioritize urgent orders"
- Keyboard shortcuts: P for next pending, A for assign, Esc to deselect

---

## 7. Mobile-First Rider UX Guidelines

### Touch Targets

- Primary action buttons: 56px minimum height
- Secondary buttons: 48px minimum height
- List items: 56px row height minimum for tappable rows
- Spacing between tappable elements: 12px minimum

### Action Placement (Thumb Reach)

- Primary action: Bottom center or bottom right (right-thumb dominant)
- Secondary actions: Top of screen or behind a "more" menu
- Navigation: Bottom bar or easily reachable hamburger
- Never put critical actions in top corners

### Offline / Poor Network Handling

- All status updates queue locally if network fails
- Show "Update queued" with checkmark, not error
- When reconnected, flush queue silently
- Never block rider from continuing work due to network
- Show sync indicator: green = synced, yellow = pending, red = failed (with retry)

### Actions That Must Be Blocked While Riding

- Typing custom notes (require stop to type)
- Scrolling through long lists (keep current order front and center)
- Any action requiring more than 2 taps

### Recommended Rider Action Flow

```
1. See current order → 1 tap
2. Navigate to location → Opens maps app
3. Arrive → 1 tap "Picked Up"
4. Navigate to delivery → Opens maps app
5. Deliver → 1 tap-hold "Complete"
```
**Maximum taps per delivery: 4**

---

## 8. Trust & Transparency

### How Students Trust ETAs

- Show calculation basis: "Based on rider location and traffic"
- Update ETA dynamically as rider moves
- When ETA slips, acknowledge it: "Rider delayed. New ETA: 2:55 PM"
- Never show an ETA you can't justify; better to show "Waiting for rider" than fake precision

### How Admins Trust Rider Status

- Show location timestamp: "Last seen at Library, 2 min ago"
- Show order age: "Assigned 15 min ago" — if too old, something is wrong
- History of state changes: "Was available, assigned at 2:30, picked up at 2:35"
- Allow admins to ping riders (in-app or SMS)

### How Riders Trust Task Completion

- Immediate visual confirmation: "Order Completed ✓"
- Show order move to "Completed Today" list
- Daily count updates: "5 deliveries completed"
- If failed sync, explicit feedback: "Completion saved offline. Will sync when connected."

---

## 9. Design Anti-Patterns to Avoid

### Common Delivery Dashboard Mistakes

1. **Information overload on landing page**
   - Anti-pattern: Showing 50 orders in a single table with no hierarchy
   - Solution: Segment by status, highlight urgent, collapse completed

2. **Generic CRUD admin panel styling**
   - Anti-pattern: Gray tables, tiny text, no visual status indicators
   - Solution: Color-coded statuses, large touch targets, priority theming

3. **Hiding status behind clicks**
   - Anti-pattern: "Click order to see status"
   - Solution: Status visible on every order card without clicking

4. **Treating mobile as afterthought**
   - Anti-pattern: Desktop design responsive-squeezed onto phone
   - Solution: Rider interface designed mobile-first, completely different layout

5. **No sense of time**
   - Anti-pattern: Only showing "Pending" without age
   - Solution: Show "Pending for 12 min" — time creates urgency context

6. **Confirmation fatigue**
   - Anti-pattern: Confirming every action equally
   - Solution: Lightweight confirm for reversible, serious confirm for destructive

7. **Optimistic UI without feedback**
   - Anti-pattern: Action happens instantly with no confirmation
   - Solution: Brief animation + toast "Order assigned to Ali"

8. **Ignoring error states**
   - Anti-pattern: Silent failures
   - Solution: Every async action has loading, success, and error states

9. **Map as decoration**
   - Anti-pattern: Map exists but isn't actionable
   - Solution: Map shows rider position, clickable locations, route visualization

10. **No empty states**
    - Anti-pattern: Blank screen when no orders
    - Solution: "No pending orders" with illustration + "All caught up!"

---

## 10. Summary Checklist for Designers

Before finalizing any screen, verify:

- [ ] Is the primary action obvious within 2 seconds?
- [ ] Can a user complete the most common task in 3 clicks or fewer?
- [ ] Is stale data clearly indicated?
- [ ] Are destructive actions protected by meaningful confirmation?
- [ ] Is urgency visually communicated without being overwhelming?
- [ ] Does the mobile version work with one thumb?
- [ ] Is there feedback for every user action?
- [ ] Are error states designed, not just defaulted?
- [ ] Is there a clear empty state?
- [ ] Does the screen answer: "What is happening right now?"

---

*This document should be used to guide wireframing, Figma design work, and frontend implementation. It is not a specification for code—it is a specification for product experience.*
