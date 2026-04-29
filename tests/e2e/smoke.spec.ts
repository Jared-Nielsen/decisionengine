import { test, expect } from '@playwright/test';

test('portal home renders project list and compressor PdM tile', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Projects' })).toBeVisible();
  await expect(page.getByText('Compressor PdM')).toBeVisible();
});

test('top-bar dropdown lists projects and navigates into one', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /Projects/i }).click();
  await page.getByRole('menuitem', { name: /Compressor PdM/i }).click();
  await expect(page).toHaveURL(/\/p\/compressor-pdm\/dashboard/);
  await expect(page.getByRole('heading', { name: /North Ridge Station|South Loop Station/ })).toBeVisible();
});

test('monitoring page renders charts', async ({ page }) => {
  await page.goto('/p/compressor-pdm/monitoring');
  await expect(page.getByRole('heading', { name: 'Monitoring' })).toBeVisible();
  await expect(page.locator('svg[role="img"]').first()).toBeVisible();
});
