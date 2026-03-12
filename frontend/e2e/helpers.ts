import { Page, expect } from '@playwright/test';

export async function generateUniqueEmail() {
  return `testuser_${Date.now()}@test.com`;
}

export async function generateUsername() {
  return `testuser_${Date.now()}`;
}

export async function navigateToHome(page: Page) {
  await page.goto('/feed');
  await page.waitForLoadState('networkidle');
}

export async function authenticateUser(page: Page, email: string, password: string) {
  await page.goto('/login');
  await page.fill('input[type="email"]', email);
  await page.fill('input[type="password"]', password);
  await page.click('button:has-text("Sign in")');
  await page.waitForLoadState('networkidle');
  // Check if redirected to feed
  await expect(page).toHaveURL(/.*\/feed/);
}

export async function logout(page: Page) {
  await page.click('button:has-text("LogOut")');
  await page.waitForLoadState('networkidle');
}

export async function expectToast(page: Page, message: string) {
  await expect(page.locator('text=' + message)).toBeVisible({ timeout: 5000 });
}

export async function waitForElement(page: Page, selector: string, timeout = 5000) {
  await page.waitForSelector(selector, { timeout });
}
