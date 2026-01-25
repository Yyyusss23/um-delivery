# 📋 Project Backlog (Task Queue)

**Instructions:**
1. Pick a task from **High Priority**.
2. Add your name: `- [ ] Task Name (@YourName)`
3. Create branch `task/ID-task-name`.
4. Mark `[x]` when merged.

## 🔴 High Priority (Do these first)

### Frontend (Web)
- [x] **Task 101: Driver Profile Uploads** <!-- id: 5 --> ✅ Complete (commit 5f32883)
    - Create a page for drivers to upload "Vehicle Photo" and "License".
    - Store URL in `DriverEntity`.
- [ ] **Task 102: Order Tracking Timeline** <!-- id: 6 -->
    - Improve `sender/orders/[id]/page.tsx`.
    - Show a visual timeline (Pending -> Assigned -> Picked Up -> Delivered).
- [ ] **Task 103: Admin "Ban Driver" Button** <!-- id: 7 -->
    - In Admin Dashboard, add red button to ban a driver.
    - Connects to `DriverController` status update.

### Backend (API)
- [ ] **Task 201: Finalize Bidding System** <!-- id: 8 -->
    - `BidService.java`: Implement logic to accept best bid automatically (optional) or manual select.
    - Ensure rejecting a bid refunds/notifies the driver (if applicable).
- [ ] **Task 202: Order Pagination** <!-- id: 9 -->
    - `OrderController.java`: `getAllOrders` currently returns EVERYTHING.
    - Add `?page=0&limit=10` parameters.
    - Update `OrderRepository` to support manual pagination (since we can't use Spring Data Pageable if using custom lists, or use standard offset SQL).

## 🟡 Medium Priority

- [ ] **Task 301: Notification Stubs** <!-- id: 10 -->
    - Create `NotificationService` interface.
    - Log emails to console for now (e.g. "Sending email to student@um.edu...").
- [ ] **Task 302: Driver Earnings Calculation** <!-- id: 11 -->
    - Backend: API to sum up `offerPrice` of delivered orders for the day.
    - Frontend: Connect `EarningsSummary` component to this API.

## 🟢 Low Priority / Polish

- [ ] **Task 401: Landing Page Animations** <!-- id: 12 -->
    - Add "Hero" section animation on `home/page.tsx`.
- [ ] **Task 402: Dark Mode Support** <!-- id: 13 -->
    - Verify all Tailwind colors have `dark:` variants.
