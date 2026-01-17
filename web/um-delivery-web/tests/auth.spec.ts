import { test, expect } from '@playwright/test';

test('Driver Login Flow', async ({ page }) => {
    // 1. Go to Login Page
    await page.goto('/login');

    // 2. Fill Credentials (using the seeded admin/driver account)
    await page.fill('input[type="email"]', 'admin@um.edu.my');
    await page.fill('input[type="password"]', 'admin123');

    // 3. Submit
    await page.click('button[type="submit"]');

    // 4. Verify Redirect (Admin usually goes to /orders, but let's check if we can navigate to driver dashboard)
    // Since admin is also a driver (in seed), we expect success.
    await expect(page).toHaveURL(/(\/admin\/orders|\/dashboard)/); // Admin might land on /dashboard or /admin/orders

    // 5. Navigate to Driver Dashboard
    await page.goto('/driver/dashboard');
    await expect(page.getByText(/Available Orders/i)).toBeVisible();
});
