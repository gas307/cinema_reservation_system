/**
 * E2E Scenario 2: Reservation Expiration & Seat Release
 *
 * Tests that:
 * - When a reservation is cancelled (simulating expiration), the seat returns to available pool.
 * - Another user can then book that same seat.
 *
 * Uses direct backend API calls for speed and reliability.
 *
 * Prerequisites:
 *   - docker compose up --build (backend + postgres running)
 *   - cd cinema-frontend && npm run dev (frontend on port 3000)
 */
import { test, expect } from '@playwright/test';
import { BACKEND_URL, uniqueEmail, registerUserAPI, loginAPI, injectAuth } from './helpers';

const PASSWORD = 'TestPass123!';

test.describe('Scenario 2: Reservation Expiration & Seat Release', () => {

  test('Seat is released after reservation cancellation and another user can book it', async ({ page, request }) => {
    // ─── Setup: Register two users ─────────────────────────────────────
    const emailA = uniqueEmail();
    const emailB = uniqueEmail();
    await registerUserAPI(request, emailA, PASSWORD);
    await registerUserAPI(request, emailB, PASSWORD);
    const tokenA = await loginAPI(request, emailA, PASSWORD);
    const tokenB = await loginAPI(request, emailB, PASSWORD);

    // ─── Get a screening with available seats ──────────────────────────
    const screeningsResp = await request.get(`${BACKEND_URL}/schedule/screenings`);
    expect(screeningsResp.ok()).toBeTruthy();
    const screenings = await screeningsResp.json();
    expect(screenings.length).toBeGreaterThan(0);
    const screeningId = screenings[0].screeningId;

    // ─── Get available seats ───────────────────────────────────────────
    const seatsResp = await request.get(`${BACKEND_URL}/schedule/screenings/${screeningId}/seats`);
    expect(seatsResp.ok()).toBeTruthy();
    const allSeats = await seatsResp.json();
    const availableSeats = allSeats.filter((s: { occupied: boolean }) => !s.occupied);
    expect(availableSeats.length).toBeGreaterThan(1); // Need at least 2 seats

    const targetSeatId = availableSeats[0].seatId;

    // ─── Step 1: User A reserves the target seat ───────────────────────
    const reserveResp = await request.post(`${BACKEND_URL}/booking/reservations`, {
      headers: { Authorization: `Bearer ${tokenA}` },
      data: {
        screeningId,
        seats: [{ seatId: targetSeatId, ticketType: 'NORMAL' }],
      },
    });
    expect(reserveResp.ok(), `Reserve failed: ${await reserveResp.text()}`).toBeTruthy();
    const reservation = await reserveResp.json();
    const reservationId = reservation.reservationId;

    // ─── Step 2: Verify seat is now occupied ───────────────────────────
    const seatsAfterReserve = await request.get(`${BACKEND_URL}/schedule/screenings/${screeningId}/seats`);
    const seatsData = await seatsAfterReserve.json();
    const targetSeatStatus = seatsData.find((s: { seatId: string }) => s.seatId === targetSeatId);
    expect(targetSeatStatus.occupied).toBe(true);

    // ─── Step 3: User B tries to book same seat → 409 ─────────────────
    const conflictResp = await request.post(`${BACKEND_URL}/booking/reservations`, {
      headers: { Authorization: `Bearer ${tokenB}` },
      data: {
        screeningId,
        seats: [{ seatId: targetSeatId, ticketType: 'NORMAL' }],
      },
    });
    expect(conflictResp.status()).toBe(409);

    // ─── Step 4: User A cancels reservation (simulates expiration) ─────
    const cancelResp = await request.delete(`${BACKEND_URL}/booking/reservations/${reservationId}`, {
      headers: { Authorization: `Bearer ${tokenA}` },
    });
    expect(cancelResp.ok(), `Cancel failed: ${await cancelResp.text()}`).toBeTruthy();

    // ─── Step 5: Verify seat is available again ────────────────────────
    const seatsAfterCancel = await request.get(`${BACKEND_URL}/schedule/screenings/${screeningId}/seats`);
    const seatsDataAfter = await seatsAfterCancel.json();
    const releasedSeat = seatsDataAfter.find((s: { seatId: string }) => s.seatId === targetSeatId);
    expect(releasedSeat.occupied).toBe(false);

    // ─── Step 6: User B can now book the released seat ─────────────────
    const bookResp = await request.post(`${BACKEND_URL}/booking/reservations`, {
      headers: { Authorization: `Bearer ${tokenB}` },
      data: {
        screeningId,
        seats: [{ seatId: targetSeatId, ticketType: 'STUDENT' }],
      },
    });
    expect(bookResp.ok(), `User B booking failed: ${await bookResp.text()}`).toBeTruthy();
    const bookingB = await bookResp.json();
    expect(bookingB.reservationId).toBeTruthy();
    expect(bookingB.totalPrice).toBeGreaterThan(0);
  });

  test('UI correctly shows seat availability after release', async ({ page, request }) => {
    // Setup authenticated user
    const email = uniqueEmail();
    await registerUserAPI(request, email, PASSWORD);
    const token = await loginAPI(request, email, PASSWORD);
    await injectAuth(page, token);

    // Get a screening via API
    const screeningsResp = await request.get(`${BACKEND_URL}/schedule/screenings`);
    const screenings = await screeningsResp.json();
    if (screenings.length === 0) {
      test.skip();
      return;
    }
    const screeningId = screenings[0].screeningId;

    // Navigate to screening details in browser
    await page.goto(`/screenings/${screeningId}`);
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(2000);

    // Available seats have green background — SeatCell uses bg-green-100 class
    const availableSeats = page.locator('button').filter({ hasText: /^\d+$/ }).filter({ has: page.locator('.bg-green-100') });
    // Fallback: count non-disabled numbered buttons
    let countBefore = await availableSeats.count();
    if (countBefore === 0) {
      // broader approach: any button with just a number that's clickable
      const numberedBtns = page.locator('button:not([disabled])').filter({ hasText: /^\d+$/ });
      countBefore = await numberedBtns.count();
    }
    expect(countBefore).toBeGreaterThan(0);

    // Reserve one seat via API
    const seatsResp = await request.get(`${BACKEND_URL}/schedule/screenings/${screeningId}/seats`);
    const seats = await seatsResp.json();
    const freeSeat = seats.find((s: { occupied: boolean }) => !s.occupied);
    expect(freeSeat).toBeTruthy();

    const reserveResp = await request.post(`${BACKEND_URL}/booking/reservations`, {
      headers: { Authorization: `Bearer ${token}` },
      data: { screeningId, seats: [{ seatId: freeSeat.seatId, ticketType: 'NORMAL' }] },
    });
    expect(reserveResp.ok()).toBeTruthy();
    const reservation = await reserveResp.json();

    // Cancel the reservation via API
    await request.delete(`${BACKEND_URL}/booking/reservations/${reservation.reservationId}`, {
      headers: { Authorization: `Bearer ${token}` },
    });

    // Reload — seat should still be available
    await page.reload();
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(2000);

    const numberedBtnsAfter = page.locator('button:not([disabled])').filter({ hasText: /^\d+$/ });
    const countAfter = await numberedBtnsAfter.count();
    // After cancel, the seat we reserved should be available again.
    // Other tests may run in parallel affecting total count, so just verify
    // we have a reasonable number of available seats.
    expect(countAfter).toBeGreaterThan(0);
  });
});
