import { test, expect } from '@playwright/test';

test('has login page content', async ({ page }) => {
    await page.goto('/login');

    // Assert Title and Subtitle
    await expect(page.getByRole('heading', { name: 'UM Delivery' })).toBeVisible();
    await expect(page.getByText('Campus Delivery System')).toBeVisible();

    // Assert Role Tabs exist (Admin, Driver, Sender)
    await expect(page.getByRole('button', { name: 'Admin' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Driver' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Sender' })).toBeVisible();

    // Assert Login Form
    await expect(page.getByPlaceholder('admin@um.edu.my')).toBeVisible(); // Default is admin tab
    await expect(page.getByRole('button', { name: 'Sign In' })).toBeVisible();
});
