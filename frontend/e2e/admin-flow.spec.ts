import { test, expect } from '@playwright/test';

const ADMIN = {
  email: 'admin@edumind.demo',
  password: 'demo-admin-48',
};

test.describe('Admin flow', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/login');
    await page.fill('input[type="email"]', ADMIN.email);
    await page.fill('input[type="password"]', ADMIN.password);
    await page.click('button[type="submit"]');
    await page.waitForURL('**/admin');
  });

  test('rooms page renders live room data', async ({ page }) => {
    await page.goto('/admin/rooms');
    await expect(page.locator('app-admin-rooms h1')).toContainText('Salles et disponibilité');
    await expect(page.locator('app-admin-rooms table tbody tr')).toHaveCount(12);
    await expect(page.locator('app-admin-rooms table')).toContainText('AMPHI-A');
  });

  test('exams page renders live exam data', async ({ page }) => {
    await page.goto('/admin/exams');
    await expect(page.locator('app-admin-exams h1')).toContainText('Examens et affectations');
    const rowCount = await page.locator('app-admin-exams table tbody tr').count();
    expect(rowCount).toBeGreaterThan(0);
  });

  test('rooms filter by building works', async ({ page }) => {
    await page.goto('/admin/rooms');
    await page.fill('input[formcontrolname="building"]', 'Lettres');
    await page.click('button[type="submit"]');
    await expect(page.locator('table tbody tr')).toHaveCount(5);
  });
});
