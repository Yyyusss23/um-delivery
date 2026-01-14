# UM Delivery Demo Script

> Presentation guide for showcasing the platform to stakeholders

---

## Pre-Demo Checklist

- [ ] Run `npm run dev` in `/web/um-delivery-web`
- [ ] Open browser to `http://localhost:3000`
- [ ] Clear localStorage for fresh state: `localStorage.clear()`
- [ ] Have this script open on a second screen
- [ ] Test audio is enabled (for urgent order ping demo)

---

## Demo Flow (~10 minutes)

### 1. Introduction (1 min)

**Say:**
> "This is UM Delivery, a campus food delivery management system designed for University of Malaya. There are three user types: Admin dispatchers, Riders, and Students. I'll walk you through each."

**Show:**
- Open `/login` page
- Point out the role selector

---

### 2. Admin Dashboard (2 min)

**Actions:**
1. Select "Admin" role → Login
2. Land on Dashboard

**Key Points:**
- "The dashboard shows real-time stats - total orders, urgent pending, available riders"
- Point to the stat cards with gradients
- "Notice the freshness indicator shows when data was last updated"
- Click "New Order" or "Dispatch" to show quick actions

**Keyboard Demo:**
- Press `Cmd+K` → "Command palette for quick navigation"
- Press `?` → "Keyboard shortcuts overlay"
- Press `G` then `D` → "G-chord navigation to Dashboard"

---

### 3. Dispatch Center (3 min) ⭐ **Main Feature**

**Actions:**
1. Navigate to Dispatch (via sidebar or `G P`)

**Key Points:**
- "This is the dispatch center - the core of operations"
- "Left panel: pending orders sorted by priority"
- Point to urgent badge (⚡)
- "Center panel: assignment console"

**Demonstrate:**
1. Click an order in the queue
2. Show order details appear
3. Click a rider card
4. Show the "Assign to [Name]" button
5. Click Assign → Toast appears with "Undo"

**Keyboard Flow:**
- Use `↓` to navigate orders
- Use `→` to select a rider
- Press `Enter` to assign
- "All operations keyboard-accessible for speed"

**Density Modes:**
- Click the density toggle (Comfortable/Compact/Ultra-Compact)
- "For busy periods with 50+ orders, compact mode shows more at once"

**Audio Alert:**
- Point to speaker icon → "Audio alerts for new urgent orders"

---

### 4. Orders List (1 min)

**Actions:**
1. Navigate to Orders (`G O`)

**Key Points:**
- "Full order list with search and filtering"
- Use the search box
- Click on an order → navigate to detail

**Order Detail:**
- Show the timeline
- Show the large status badge
- Point out action buttons (disabled with tooltip if not applicable)

---

### 5. Rider Mobile View (2 min)

**Actions:**
1. Click profile → Switch to Rider role (or open new tab)
2. Navigate to `/rider/dashboard`

**Key Points:**
- "Rider interface is mobile-optimized"
- "Big touch targets, minimal taps"
- "Current order shown prominently at top"

**Demonstrate:**
- Show the primary action button (e.g., "Mark as Picked Up")
- "Tap-hold for 1 second to complete - prevents accidental taps"
- Show sync indicator (if simulating offline)

---

### 6. Student Tracking (1 min)

**Actions:**
1. Switch to Student role
2. Navigate to `/student/orders`
3. Click on an active order

**Key Points:**
- "Students can track their delivery in real-time"
- Point to the stepper showing order progress
- "ETA updates smoothly without jarring jumps"
- Show freshness indicator ("Updated X seconds ago")

---

### 7. Component Showcase (Optional, 1 min)

**Actions:**
1. As Admin, navigate to `/components`

**Key Points:**
- "This is our component library - all states documented"
- Scroll through: badges, cards, buttons, toasts
- Click "Toast with Undo" to demonstrate

---

### 8. Wrap Up

**Say:**
> "The system handles edge cases: loading states, errors, offline mode, and provides full keyboard accessibility. The codebase is production-ready and can be extended with a real backend API."

**Q&A Prompts:**
- "Any questions about the dispatch workflow?"
- "Would you like to see any specific component in more detail?"

---

## Key Selling Points

If pressed for time, emphasize these:

1. **Speed** - Keyboard shortcuts, command palette, no page reloads
2. **Reliability** - Loading/error/offline states everywhere
3. **Scalability** - Density modes for high-volume operations
4. **Mobile-First** - Rider app designed for one-handed use
5. **Trust** - Real-time updates build student confidence

---

## Troubleshooting

| Issue | Solution |
|-------|----------|
| Blank screen | Check console for errors, refresh |
| No data showing | Mock data should load; check API client |
| Map not loading | Google Maps API key not set (fallback shown) |
| Audio not playing | Browser may require user interaction first |

---

## Demo Data Notes

The frontend uses mock data defined in:
- `src/lib/api.ts` - `mockOrders`, `mockRiders`, `mockLocations`

To simulate different scenarios:
- **Busy period:** Add more mock orders with `pending` status
- **Urgent orders:** Set `priority: 1` on some orders
- **Offline rider:** Set rider status to `'offline'`

---

## Post-Demo Handoff

Share these resources:
1. `/docs/API_Spec.md` - For backend team
2. `/docs/Figma_Designer_Handoff.md` - For designers
3. `/docs/Design_Master_Document.md` - For product understanding
4. This script - For future demos
