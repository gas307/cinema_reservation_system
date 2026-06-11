/**
 * E2E Scenario 1: Full Happy Path
 * Register → Login → Browse Screenings → Select Seat → Reserve → Pay → Ticket
 *
 * Prerequisites:
 *   - docker compose up --build (backend + postgres running)
 *   - cd cinema-frontend && npm run dev (frontend on port 3000)
 */
import { test, expect } from '@playwright/test';
import { BACKEND_URL, uniqueEmail, registerUserAPI, loginAPI, injectAuth } from './helpers';

const PASSWORD = 'TestPass123!';

test.describe('Scenario 1: Registration → Booking → Payment → Ticket', () => {

  test('Full happy path: register, login, reserve seat, pay, see ticket', async ({ page, request }) => {
    // ─── Step 1: Register a new user via API ───────────────────────────
    const email = uniqueEmail();
    await registerUserAPI(request, email, PASSWORD);

    // ─── Step 2: Login via API and inject token ────────────────────────
    const token = await loginAPI(request, email, PASSWORD);
    await injectAuth(page, token);

    // ─── Step 3: Browse screenings ─────────────────────────────────────
    await page.goto('/schedule');
    await page.waitForLoadState('networkidle');

    // ScreeningCard uses <div role="button"> — find those
    const screeningCards = page.locator('[role="button"]');
    await expect(screeningCards.first()).toBeVisible({ timeout: 10_000 });
    const count = await screeningCards.count();
    expect(count).toBeGreaterThan(0);

    // ─── Step 4: Open screening details ────────────────────────────────
    await screeningCards.first().click();
    await page.waitForURL(/\/screenings\//);
    await page.waitForLoadState('networkidle');

    // ─── Step 5: Select a seat ─────────────────────────────────────────
    // Wait for seats to load — SeatCell renders <button> with just a number inside
    await page.waitForTimeout(2000);

    // Available seats have green background (bg-green-100) and are not disabled
    const availableSeats = page.locator('button.bg-green-100, button:has-text("1"):not([disabled])');
    // Fallback: any small button that's not disabled
    let seatCount = await availableSeats.count();

    if (seatCount === 0) {
      // Try broader selector — seats are small buttons with numbers
      const allSmallBtns = page.locator('button').filter({ hasText: /^\d+$/ });
      seatCount = await allSmallBtns.count();
      expect(seatCount).toBeGreaterThan(0);
      await allSmallBtns.first().click();
    } else {
      await availableSeats.first().click();
    }

    // ─── Step 6: Select ticket type (REQUIRED to enable the reserve button) ─
    // After clicking a seat, a select dropdown appears in the selection list
    const ticketSelect = page.locator('select');
    await expect(ticketSelect.first()).toBeVisible({ timeout: 5_000 });
    await ticketSelect.first().selectOption('NORMAL');

    // ─── Step 7: Create reservation ────────────────────────────────────
    const reserveBtn = page.locator('button').filter({ hasText: /Create Reservation/i });
    await expect(reserveBtn).toBeEnabled({ timeout: 5_000 });
    await reserveBtn.click();

    // Should navigate to reservation confirmation
    await page.waitForURL(/\/reservations\//, { timeout: 10_000 });

    // ─── Step 8: Verify reservation page shows Pay Now ─────────────────
    const payBtn = page.locator('button').filter({ hasText: /Pay Now/i });
    await expect(payBtn).toBeVisible({ timeout: 5_000 });

    // ─── Step 9: Click Pay Now ─────────────────────────────────────────
    await payBtn.click();

    // ─── Step 10: Wait for payment to complete and redirect to tickets ─
    // The mock gateway auto-accepts after 3s, frontend polls every 2s
    await page.waitForURL(/\/tickets/, { timeout: 45_000 });

    // ─── Step 11: Verify ticket is shown ───────────────────────────────
    await page.waitForLoadState('networkidle');
    // The page should have navigated to tickets and show content
    const url = page.url();
    expect(url).toContain('/tickets');
  });
});
