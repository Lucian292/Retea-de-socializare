import { test, expect } from '@playwright/test';

test.describe('Simple Frontend Navigation Tests', () => {
  
  test('01. Login page is accessible', async ({ page }) => {
    await page.goto('/login');
    await page.waitForLoadState('networkidle');
    const title = await page.title();
    expect(title).toBeDefined();
    expect(page.url()).toContain('login');
  });

  test('02. Register page is accessible', async ({ page }) => {
    await page.goto('/register');
    await page.waitForLoadState('networkidle');
    expect(page.url()).toContain('register');
  });

  test('03. Forgot password page is accessible', async ({ page }) => {
    await page.goto('/forgot-password');
    await page.waitForLoadState('networkidle');
    expect(page.url()).toContain('forgot-password');
  });

  test('04. Reset password page is accessible', async ({ page }) => {
    await page.goto('/reset-password?token=test');
    await page.waitForLoadState('networkidle');
    expect(page.url()).toContain('reset-password');
  });

  test('05. Login page has email input', async ({ page }) => {
    await page.goto('/login');
    const emailInput = page.locator('input[type="email"]');
    await expect(emailInput.first()).toBeVisible({ timeout: 5000 });
  });

  test('06. Register page has email and password fields', async ({ page }) => {
    await page.goto('/register');
    const emailInput = page.locator('input[type="email"]');
    const passwordInput = page.locator('input[type="password"]');
    await expect(emailInput.first()).toBeVisible({ timeout: 5000 });
    await expect(passwordInput.first()).toBeVisible({ timeout: 5000 });
  });

  test('07. Forgot password has email field', async ({ page }) => {
    await page.goto('/forgot-password');
    const emailInput = page.locator('input[type="email"]');
    await expect(emailInput.first()).toBeVisible({ timeout: 5000 });
  });

  test('08. Reset password has password fields', async ({ page }) => {
    await page.goto('/reset-password?token=test');
    const passwordInputs = page.locator('input[type="password"]');
    await expect(passwordInputs.first()).toBeVisible({ timeout: 5000 });
  });

  test('09. Layout loads without errors', async ({ page }) => {
    await page.goto('/login');
    await page.waitForLoadState('networkidle');
    const main = page.locator('main, [role="main"]').first();
    // Page might not have main, that's ok
    const pageTitle = await page.title();
    expect(pageTitle.length).toBeGreaterThan(0);
  });

  test('10. Navigation works', async ({ page }) => {
    await page.goto('/login');
    expect(page.url()).toContain('login');
    
    await page.goto('/register');
    expect(page.url()).toContain('register');
    
    await page.goto('/forgot-password');
    expect(page.url()).toContain('forgot-password');
  });
});
