# QA Testing Checklist

> Comprehensive testing guide for UM Delivery Frontend

---

## Pre-Testing Setup

- [ ] Fresh `npm install` completed
- [ ] `npm run build` passes without errors
- [ ] `npm run dev` starts without errors
- [ ] Chrome DevTools open (Console + Network tabs)
- [ ] Mobile device/emulator ready for responsive tests

---

## 1. Authentication & Routing

### Login Flow
| Test | Expected | Pass |
|------|----------|------|
| Load `/login` page | Shows role selector | ☐ |
| Select Admin → Login | Redirects to `/dashboard` | ☐ |
| Select Rider → Login | Redirects to `/rider/dashboard` | ☐ |
| Select Student → Login | Redirects to `/student/orders` | ☐ |
| Visit `/dashboard` without auth | Redirects to `/login` | ☐ |
| Visit `/rider/dashboard` as Admin | Shows access denied | ☐ |
| Logout | Clears session, returns to `/login` | ☐ |

### Route Protection
| Route | Allowed Roles | Test |
|-------|---------------|------|
| `/dashboard` | admin | ☐ |
| `/dispatch` | admin | ☐ |
| `/orders` | admin | ☐ |
| `/riders` | admin | ☐ |
| `/rider/dashboard` | rider | ☐ |
| `/student/orders` | student | ☐ |

---

## 2. Admin Dashboard

| Test | Expected | Pass |
|------|----------|------|
| Page loads | Shows stats cards | ☐ |
| Skeleton during load | Shows card skeletons first | ☐ |
| Stats display correctly | Numbers match mock data | ☐ |
| Freshness indicator shows | "Updated Xs ago" visible | ☐ |
| Click "New Order" | Navigates to order creation | ☐ |
| Click "Dispatch" | Navigates to dispatch | ☐ |
| Error state | Shows retry button if API fails | ☐ |

---

## 3. Dispatch Center ⭐ Critical

### UI Layout
| Test | Expected | Pass |
|------|----------|------|
| Three-panel layout | Queue / Console / (optional riders) | ☐ |
| Pending orders show | List with order cards | ☐ |
| Urgent badge (⚡) | Shows on priority 1 orders | ☐ |
| Density toggle | Three modes work | ☐ |
| Urgent Only filter | Filters to priority 1 | ☐ |

### Assignment Flow
| Test | Expected | Pass |
|------|----------|------|
| Click order | Shows in console | ☐ |
| Available riders list | Shows available riders | ☐ |
| Click rider | Highlights rider | ☐ |
| Assign button appears | With rider name | ☐ |
| Click Assign | Shows success toast | ☐ |
| Toast has Undo | Undo button visible 30s | ☐ |
| Click Undo | Reverts assignment | ☐ |
| Order moves from queue | No longer in pending list | ☐ |

### Keyboard Navigation
| Shortcut | Action | Pass |
|----------|--------|------|
| `↓` | Select next order | ☐ |
| `↑` | Select previous order | ☐ |
| `→` | Select next rider | ☐ |
| `←` | Select previous rider | ☐ |
| `Enter` | Confirm assignment | ☐ |
| `Escape` | Clear selection | ☐ |
| `U` | Toggle urgent filter | ☐ |
| `R` | Refresh data | ☐ |
| `?` | Show shortcuts overlay | ☐ |

### Audio Alerts
| Test | Expected | Pass |
|------|----------|------|
| Audio toggle button | Visible in header | ☐ |
| Enable audio | Button turns green | ☐ |
| New urgent order | Plays ping sound | ☐ |
| Disable audio | No sound plays | ☐ |

---

## 4. Orders List

| Test | Expected | Pass |
|------|----------|------|
| Page loads | Shows order table/cards | ☐ |
| Search works | Filters by code/name | ☐ |
| Click order | Navigates to detail | ☐ |
| Empty state | Shows message if no orders | ☐ |
| Error state | Shows retry button | ☐ |

---

## 5. Order Detail

| Test | Expected | Pass |
|------|----------|------|
| Large status badge | Correct color and label | ☐ |
| Timeline shows | All events visible | ☐ |
| Route info | Pickup → Delivery shown | ☐ |
| Action buttons | Present and styled | ☐ |
| Invalid action disabled | With tooltip explanation | ☐ |

---

## 6. Rider Dashboard

| Test | Expected | Pass |
|------|----------|------|
| Page loads | Shows current order if any | ☐ |
| No order state | Shows "No active delivery" | ☐ |
| Primary action button | Large and prominent | ☐ |
| Touch target size | ≥56px height | ☐ |

### Tap-Hold Complete
| Test | Expected | Pass |
|------|----------|------|
| Hold button 1s | Shows progress ring | ☐ |
| Release early | Does not complete | ☐ |
| Hold full 1s | Completes action | ☐ |

### Sync Indicator
| Test | Expected | Pass |
|------|----------|------|
| Synced state | No bar visible | ☐ |
| Pending actions | Yellow bar with count | ☐ |

---

## 7. Student Order Tracking

| Test | Expected | Pass |
|------|----------|------|
| Orders list loads | Shows student's orders | ☐ |
| Click active order | Shows tracking page | ☐ |
| Stepper visible | Shows order progress | ☐ |
| Current step highlighted | Correct status marked | ☐ |
| ETA display | Shows estimated time | ☐ |
| Freshness indicator | Shows last update time | ☐ |

---

## 8. Component Showcase `/components`

| Component | All States Visible | Pass |
|-----------|-------------------|------|
| StatusBadge | 7 statuses × 2 sizes | ☐ |
| PriorityBadge | 3 levels | ☐ |
| InfoChip | All 7 types | ☐ |
| OrderCard | 3 densities | ☐ |
| RiderCard | 3 states | ☐ |
| Button | 5 variants × states | ☐ |
| DensityToggle | Clickable | ☐ |
| FreshnessIndicator | All states | ☐ |
| SyncIndicator | 3 states | ☐ |
| Toast (all types) | 4 types | ☐ |
| Toast with Undo | Undo button works | ☐ |
| ConfirmDialog | Opens and closes | ☐ |

---

## 9. Global UI Features

### Command Palette
| Test | Expected | Pass |
|------|----------|------|
| `Cmd+K` opens | Palette visible | ☐ |
| Type to search | Filters commands | ☐ |
| Arrow keys navigate | Selection moves | ☐ |
| Enter selects | Executes command | ☐ |
| Escape closes | Palette disappears | ☐ |

### G-Chord Navigation
| Sequence | Destination | Pass |
|----------|-------------|------|
| `G` → `D` | Dashboard | ☐ |
| `G` → `O` | Orders | ☐ |
| `G` → `P` | Dispatch | ☐ |
| `G` → `R` | Riders | ☐ |
| `G` → `M` | Map | ☐ |
| `G` → `C` | Components | ☐ |

### Toasts
| Test | Expected | Pass |
|------|----------|------|
| Success toast | Green, disappears after 3s | ☐ |
| Error toast | Red, stays longer | ☐ |
| Warning toast | Amber color | ☐ |
| Undo toast | 30s duration, button works | ☐ |

### Modal/Dialog
| Test | Expected | Pass |
|------|----------|------|
| Opens centered | Backdrop visible | ☐ |
| Click backdrop | Closes modal | ☐ |
| Escape key | Closes modal | ☐ |
| Focus trapped | Tab stays in modal | ☐ |

---

## 10. Accessibility

### Keyboard Navigation
| Test | Expected | Pass |
|------|----------|------|
| Tab through page | All interactive elements reachable | ☐ |
| Focus visible | Outline on focused elements | ☐ |
| Skip to content | Link works from start | ☐ |

### Screen Reader
| Test | Expected | Pass |
|------|----------|------|
| Page has h1 | Each page has heading | ☐ |
| Images have alt | Decorative use `alt=""` | ☐ |
| Buttons have labels | aria-label on icon buttons | ☐ |
| Status announced | Live regions for updates | ☐ |

### Reduced Motion
| Test | Expected | Pass |
|------|----------|------|
| Enable prefers-reduced-motion | Animations reduced/stopped | ☐ |

---

## 11. Responsive Design

### Desktop (1440px)
| Test | Expected | Pass |
|------|----------|------|
| Admin sidebar visible | Fixed left | ☐ |
| Dispatch three-panel | All panels visible | ☐ |
| Tables readable | No horizontal scroll | ☐ |

### Tablet (768px)
| Test | Expected | Pass |
|------|----------|------|
| Sidebar collapses | Hamburger or overlay | ☐ |
| Cards stack | Single column on small | ☐ |

### Mobile (375px)
| Test | Expected | Pass |
|------|----------|------|
| Touch targets | ≥48px minimum | ☐ |
| Primary actions | ≥56px height | ☐ |
| No horizontal scroll | Content fits | ☐ |
| Bottom nav for Rider | Fixed bottom | ☐ |

---

## 12. Error Handling

| Scenario | Expected | Pass |
|----------|----------|------|
| API timeout | Error state with retry | ☐ |
| API 500 error | Error state with message | ☐ |
| Network offline | Offline banner | ☐ |
| Invalid route | 404 page | ☐ |

---

## 13. Performance

| Test | Expected | Pass |
|------|----------|------|
| No layout shift | CLS score < 0.1 | ☐ |
| Skeletons show | No blank screens | ☐ |
| Fast initial load | FCP < 1.5s | ☐ |
| Smooth animations | 60fps | ☐ |

---

## 14. Build & Deploy

| Test | Expected | Pass |
|------|----------|------|
| `npm run build` | No errors | ☐ |
| `npm run lint` | No errors | ☐ |
| TypeScript strict | No type errors | ☐ |
| Static export works | If applicable | ☐ |

---

## Sign-Off

| Tester | Date | Notes |
|--------|------|-------|
| | | |

---

## Known Issues / Waivers

Document any known issues that are accepted for this release:

| Issue | Severity | Reason for Waiver |
|-------|----------|-------------------|
| Map requires API key | Low | Instructions provided in fallback |
| | | |
