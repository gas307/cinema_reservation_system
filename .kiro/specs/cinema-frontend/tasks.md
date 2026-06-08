# Implementation Plan: Cinema Reservation Frontend

## Overview

This plan implements a React 18 + TypeScript SPA for the Cinema Reservation System. The frontend provides Customer-facing schedule browsing, seat selection, reservation, payment, ticket viewing with QR codes, and an Admin panel for managing movies, screenings, and discounts. Tasks are grouped: project setup → API layer → stores → routing → pages (auth → customer → admin) → shared components → testing.

## Tasks

- [x] 1. Project setup and configuration
  - [x] 1.1 Initialize Vite project with React-TS template and install all dependencies
    - Run `npm create vite@latest cinema-frontend -- --template react-ts` at `/Users/a123456789/projekty/kiro/kino-rezerwacje-app/`
    - Then `cd cinema-frontend` and install core deps: `npm install react-router-dom@6.28.0 axios@1.7.9 zustand@5.0.2 qrcode.react@4.2.0 html-to-image@1.11.11 react-hot-toast@2.4.1 date-fns@4.1.0`
    - Install dev deps: `npm install -D tailwindcss@3.4.17 postcss@8.4.49 autoprefixer@10.4.20 vitest@2.1.8 @testing-library/react@16.1.0 @testing-library/jest-dom@6.6.3 jsdom@25.0.1 fast-check@3.23.2`
    - Run `npx tailwindcss init -p` to generate Tailwind config
    - _Requirements: 1.1, 1.2, 1.7_

  - [x] 1.2 Configure Vite dev server with proxy, Tailwind, TypeScript strict mode, and Vitest
    - Update `vite.config.ts` with port 3000 and proxy `/api/v1` → `http://localhost:8080`
    - Configure `tailwind.config.js` with content paths `['./index.html', './src/**/*.{js,ts,jsx,tsx}']`
    - Add Tailwind directives to `src/index.css` (`@tailwind base; @tailwind components; @tailwind utilities;`)
    - Enable strict mode in `tsconfig.json` (`"strict": true`)
    - Add Vitest config in `vite.config.ts` with `test: { globals: true, environment: 'jsdom', setupFiles: './src/setupTests.ts' }`
    - Create `src/setupTests.ts` importing `@testing-library/jest-dom`
    - Create `.env` and `.env.example` with `VITE_API_BASE_URL=/api/v1`
    - _Requirements: 1.1, 1.2, 1.6, 1.7_

  - [x] 1.3 Create project folder structure and placeholder files
    - Create all directories: `src/api/`, `src/stores/`, `src/types/`, `src/pages/`, `src/pages/admin/`, `src/components/layout/`, `src/components/routing/`, `src/components/shared/`, `src/components/schedule/`, `src/components/seats/`, `src/components/booking/`, `src/components/tickets/`, `src/components/notifications/`, `src/hooks/`, `src/utils/`, `src/__tests__/utils/`, `src/__tests__/components/`, `src/__tests__/stores/`, `src/__tests__/api/`
    - _Requirements: 1.1_

- [x] 2. TypeScript type definitions
  - [x] 2.1 Create all TypeScript interfaces and types matching backend DTOs
    - Create `src/types/identity.types.ts` with LoginRequest, LoginResponse, RegisterRequest, ProfileResponse, UpdateProfileRequest, ChangePasswordRequest
    - Create `src/types/schedule.types.ts` with ScreeningSummary, ScreeningDetails, DiscountRule, ScreeningSeat, Genre, AgeCategory, TicketType
    - Create `src/types/booking.types.ts` with CreateReservationRequest, CreateReservationResponse, ReservationDetails, ReservationStatus, TicketDetails
    - Create `src/types/payment.types.ts` with CreatePaymentRequest, CreatePaymentResponse, PaymentStatusResponse, PaymentStatus
    - Create `src/types/notification.types.ts` with NotificationSummary
    - _Requirements: 1.1, 6.7, 6.8_

- [x] 3. API layer (Axios client and service modules)
  - [x] 3.1 Create Axios client with request/response interceptors
    - Create `src/api/client.ts` with base URL `/api/v1`
    - Add request interceptor that attaches JWT from AuthStore
    - Add response interceptor: 401 → clear auth + redirect `/login`; 403 → toast; 500 → generic error toast; network error → connection failed toast
    - _Requirements: 1.6, 1.8, 1.9, 16.2, 16.3, 16.5_

  - [x] 3.2 Create identity API module
    - Create `src/api/identity.api.ts` with functions: `login(req)`, `register(req)`, `getProfile()`, `updateProfile(req)`, `changePassword(req)`
    - All functions use the Axios client from 3.1
    - _Requirements: 2.5, 3.2, 4.1, 4.4, 4.8_

  - [x] 3.3 Create schedule API module
    - Create `src/api/schedule.api.ts` with functions: `getScreenings(filters?)`, `getScreeningDetails(id)`, `getScreeningSeats(id)`
    - Also add admin functions: `getMovies()`, `addMovie(req)`, `updateMovie(id, req)`, `deleteMovie(id)`, `addScreening(req)`, `updateScreening(id, req)`, `deleteScreening(id)`, `setScreeningPrice(id, price)`, `getDiscounts()`, `updateDiscount(ticketType, fraction)`
    - _Requirements: 5.2, 5.4, 6.1, 13.3, 13.6, 13.7, 14.3, 14.6, 14.7, 15.2, 15.5_

  - [x] 3.4 Create booking API module
    - Create `src/api/booking.api.ts` with functions: `createReservation(req)`, `getReservationDetails(id)`, `cancelReservation(id)`, `getTickets()`, `getTicketQr(id)`
    - _Requirements: 7.1, 8.1, 10.1, 10.5_

  - [x] 3.5 Create payment and notifications API modules
    - Create `src/api/payment.api.ts` with functions: `createPayment(req)`, `getPaymentStatus(id)`, `cancelPayment(id)`
    - Create `src/api/notifications.api.ts` with functions: `getNotifications()`, `markAsRead(id)`
    - _Requirements: 9.1, 9.3, 9.6, 11.1, 11.3_

- [x] 4. State management (Zustand stores)
  - [x] 4.1 Implement AuthStore with persistence
    - Create `src/stores/auth.store.ts` using Zustand with `persist` middleware
    - State: token, userRole, expiresAt, profile
    - Actions: setAuth, setProfile, logout, isAuthenticated (checks token existence + expiry), isAdmin
    - Persist token + role + expiresAt to localStorage
    - On startup check if token is expired and auto-clear
    - _Requirements: 1.8, 3.3, 12.3_

  - [x] 4.2 Implement NotificationStore
    - Create `src/stores/notification.store.ts` using Zustand (no persistence)
    - State: unreadCount
    - Actions: setUnreadCount, decrementUnread
    - _Requirements: 11.4_

- [x] 5. Routing and layout components
  - [x] 5.1 Create ProtectedRoute and AdminRoute wrappers
    - Create `src/components/routing/ProtectedRoute.tsx` — checks `authStore.isAuthenticated()`, redirects to `/login` if false
    - Create `src/components/routing/AdminRoute.tsx` — extends ProtectedRoute, checks `authStore.isAdmin()`, redirects to `/forbidden` if false
    - _Requirements: 12.4, 12.5_

  - [x] 5.2 Create layout components (PublicLayout, AuthenticatedLayout, AdminLayout, Navbar)
    - Create `src/components/layout/PublicLayout.tsx` — minimal wrapper for login/register
    - Create `src/components/layout/AuthenticatedLayout.tsx` — includes Navbar + Outlet
    - Create `src/components/layout/AdminLayout.tsx` — admin navbar + Outlet
    - Create `src/components/layout/Navbar.tsx` — links to Schedule, My Tickets, Notifications, Profile, Logout; shows user name; includes NotificationBadge; shows Admin Panel link for ADMIN role
    - _Requirements: 12.1, 12.2, 12.3, 12.6, 12.7_

  - [x] 5.3 Wire up App.tsx with React Router and all routes
    - Create `src/App.tsx` with BrowserRouter, route definitions for public/authenticated/admin paths
    - Include ErrorBoundary wrapper and Toaster (react-hot-toast)
    - Set up route hierarchy: PublicLayout (login, register), AuthenticatedLayout with ProtectedRoute (schedule, screenings/:id, reservations/:id, tickets, notifications, profile), AdminLayout with AdminRoute (admin/dashboard, admin/movies, admin/screenings, admin/discounts)
    - Wildcard route → redirect to /schedule
    - _Requirements: 3.4, 3.5, 12.1, 12.4, 12.5_

- [ ] 6. Shared/utility components and hooks
  - [x] 6.1 Create shared UI components
    - Create `src/components/shared/LoadingSpinner.tsx` — simple spinner for button/page loading
    - Create `src/components/shared/LoadingSkeleton.tsx` — skeleton placeholder for cards
    - Create `src/components/shared/ErrorBoundary.tsx` — React error boundary with fallback UI
    - Create `src/components/shared/ConfirmDialog.tsx` — modal with title, message, confirm/cancel buttons
    - Create `src/components/shared/FormField.tsx` — reusable labeled input with inline error display
    - _Requirements: 16.1, 16.6, 8.4_

  - [x] 6.2 Create utility functions (validation, formatters, QR download)
    - Create `src/utils/validation.ts` — pure functions: `validateEmail`, `validatePassword`, `validateName`, `validateBasePrice`, `validateDiscountFraction`, `validateDuration`, `validateTitle`, `validateDescription`
    - Create `src/utils/formatters.ts` — `formatDate`, `formatTime`, `formatPrice` using date-fns
    - Create `src/utils/qr-download.ts` — `downloadQrAsPng(element, filename)` using html-to-image `toPng`
    - _Requirements: 2.2, 2.3, 2.4, 4.3, 4.7, 15.6_

  - [x] 6.3 Create custom hooks (useCountdown, usePolling)
    - Create `src/hooks/useCountdown.ts` — receives `expiresAt` string, returns remaining seconds, calls `onExpired` callback when hitting 0
    - Create `src/hooks/usePolling.ts` — generic polling hook that calls a function at an interval and stops on a condition
    - _Requirements: 7.3, 7.4, 9.3_

- [ ] 7. Checkpoint — Verify project setup builds and tests run
  - Ensure all tests pass, ask the user if questions arise.
  - User should run: `cd cinema-frontend && npm run build` and `npx vitest --run`

- [x] 8. Authentication pages (Login and Register)
  - [x] 8.1 Implement LoginPage
    - Create `src/pages/LoginPage.tsx` with email/password form
    - On submit: validate fields, call `login()` API, store token in AuthStore
    - On success: redirect CUSTOMER → `/schedule`, ADMIN → `/admin/dashboard`
    - On 401: show generic error message
    - Show loading state on submit button, link to register page
    - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 3.7, 3.8_

  - [x] 8.2 Implement RegisterPage
    - Create `src/pages/RegisterPage.tsx` with email, password, firstName, lastName form
    - Validate all fields using validation utilities before submit
    - On success (201): show success toast, redirect to `/login`
    - On error (400/409): display backend error inline
    - Show loading state on submit button
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 2.7, 2.8_

- [x] 9. Customer pages
  - [x] 9.1 Implement SchedulePage with filters
    - Create `src/pages/SchedulePage.tsx`
    - On mount: fetch screenings via `getScreenings()`
    - Render ScreeningCard components for each screening (title, time, hall, price)
    - Create `src/components/schedule/ScreeningCard.tsx` and `src/components/schedule/ScheduleFilters.tsx`
    - Implement filters: date picker, title text input, genre dropdown
    - On filter change: re-fetch with query params
    - Show loading skeleton while fetching, "no results" message for empty list
    - Click screening → navigate to `/screenings/:id`
    - _Requirements: 5.1, 5.2, 5.3, 5.4, 5.5, 5.6, 5.7_

  - [x] 9.2 Implement ScreeningDetailsPage with SeatMap
    - Create `src/pages/ScreeningDetailsPage.tsx`
    - Fetch screening details and seats on mount
    - Display movie info (title, description, duration, genre, age category, times, hall, base price)
    - Create `src/components/seats/SeatMap.tsx` — renders seat grid by row/number
    - Create `src/components/seats/SeatCell.tsx` — individual seat with 3 states (available/occupied/selected)
    - Create `src/components/seats/SeatSelectionList.tsx` — selected seats list with TicketType dropdown per seat
    - Implement seat toggle logic (click available → select, click selected → deselect)
    - Show discount rules from screening details
    - Calculate and display total price in real time (basePrice × (1 − discountFraction) per seat)
    - "Create Reservation" button enabled only when ≥1 seat selected with TicketType
    - _Requirements: 6.1, 6.2, 6.3, 6.4, 6.5, 6.6, 6.7, 6.8, 6.9, 6.10_

  - [x] 9.3 Implement ReservationConfirmationPage with timer
    - Create `src/pages/ReservationConfirmationPage.tsx`
    - Fetch reservation details on mount via `getReservationDetails(id)`
    - Create `src/components/booking/ReservationTimer.tsx` — uses `useCountdown` hook, shows MM:SS
    - Create `src/components/booking/ReservationDetails.tsx` — displays seats, types, prices, total
    - Show "Pay Now" and "Cancel Reservation" buttons
    - On timer expiry: disable Pay button, show expiration message
    - "Cancel" → show ConfirmDialog → call `cancelReservation(id)` → on success redirect to `/schedule`
    - Handle creation errors (409 seat conflict) — show error, stay on screening page
    - _Requirements: 7.1, 7.2, 7.3, 7.4, 7.5, 7.6, 7.7, 7.8, 8.1, 8.2, 8.3, 8.4_

  - [x] 9.4 Implement payment flow in ReservationConfirmationPage
    - On "Pay Now": call `createPayment({ reservationId, amount })`
    - On success: redirect to paymentLink or start polling payment status via `usePolling`
    - On ACCEPTED status: toast success, navigate to `/tickets`
    - On REJECTED: show failure message with retry option
    - "Cancel Payment" while PENDING: call `cancelPayment(id)`, navigate back to reservation
    - _Requirements: 9.1, 9.2, 9.3, 9.4, 9.5, 9.6, 9.7_

  - [x] 9.5 Implement MyTicketsPage with QR code download
    - Create `src/pages/MyTicketsPage.tsx`
    - Fetch tickets via `getTickets()` on mount
    - Create `src/components/tickets/TicketCard.tsx` — renders movie title, date/time (formatted), hall, seat, type, price, QR code via `<QRCodeSVG value={qrCodeData} />`
    - Create `src/components/tickets/QrCodeDownload.tsx` — wraps QR in ref'd div, "Download QR" button calls `downloadQrAsPng`
    - Show loading skeletons while fetching
    - Show "no tickets" message + link to schedule when empty
    - Handle load errors gracefully
    - _Requirements: 10.1, 10.2, 10.3, 10.4, 10.5, 10.6, 10.7_

  - [x] 9.6 Implement NotificationsPage and NotificationBadge
    - Create `src/pages/NotificationsPage.tsx`
    - Fetch notifications via `getNotifications()` on mount
    - Create `src/components/notifications/NotificationItem.tsx` — shows type, subject, status, timestamp
    - Visually distinguish unread (bold) from read
    - On click unread → call `markAsRead(id)` → update local state + decrement NotificationStore
    - Create `src/components/notifications/NotificationBadge.tsx` — shows unread count in Navbar, hidden when 0
    - Show "no notifications" when empty
    - _Requirements: 11.1, 11.2, 11.3, 11.4, 11.5, 11.6_

  - [x] 9.7 Implement ProfilePage
    - Create `src/pages/ProfilePage.tsx`
    - Fetch profile on mount via `getProfile()`
    - Render edit form (firstName, lastName) pre-filled with current values
    - Validate with `validateName`, submit via `updateProfile()`
    - Render separate password change form (currentPassword, newPassword)
    - Validate new password with `validatePassword`, submit via `changePassword()`
    - Show success/error toasts, display backend errors inline
    - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 4.7, 4.8, 4.9, 4.10_

- [ ] 10. Checkpoint — Verify customer flows render correctly
  - Ensure all tests pass, ask the user if questions arise.
  - User should run: `cd cinema-frontend && npm run build` and `npx vitest --run`

- [x] 11. Admin pages
  - [x] 11.1 Implement AdminDashboardPage
    - Create `src/pages/admin/AdminDashboardPage.tsx`
    - Render links/cards to: Movies Management, Screenings Management, Discount Configuration
    - _Requirements: 12.2_

  - [x] 11.2 Implement MovieManagementPage (CRUD)
    - Create `src/pages/admin/MovieManagementPage.tsx`
    - Fetch and display movie list on mount
    - "Add Movie" form: title, description, durationMin, genre dropdown, ageCategory dropdown
    - Validate all fields (title ≤255, description ≤2000, duration 1–600)
    - Submit → `addMovie()` → refresh list on success
    - "Edit Movie" form: pre-filled, submit → `updateMovie(id, data)`
    - "Delete Movie" → ConfirmDialog → `deleteMovie(id)` → remove from list
    - Display backend errors inline (e.g., "active screenings exist")
    - _Requirements: 13.1, 13.2, 13.3, 13.4, 13.5, 13.6, 13.7, 13.8, 13.9_

  - [x] 11.3 Implement ScreeningManagementPage (CRUD)
    - Create `src/pages/admin/ScreeningManagementPage.tsx`
    - Fetch and display screening list (movie title, hall, start time, status)
    - "Add Screening" form: movie dropdown, hall dropdown, startTime, endTime, basePrice
    - Validate basePrice > 0 and ≤ 999999999.99
    - Submit → `addScreening()` → refresh on success
    - "Edit Screening" → pre-filled form → `updateScreening(id, data)`
    - "Delete Screening" → ConfirmDialog → `deleteScreening(id)`
    - "Set Price" inline → `setScreeningPrice(id, price)` → update displayed price
    - Handle collision errors clearly
    - _Requirements: 14.1, 14.2, 14.3, 14.4, 14.5, 14.6, 14.7, 14.8, 14.9, 15.1, 15.2, 15.3_

  - [x] 11.4 Implement DiscountConfigPage
    - Create `src/pages/admin/DiscountConfigPage.tsx`
    - Fetch current discounts via `getDiscounts()`
    - Display table of TicketTypes (NORMAL, STUDENT, SENIOR, CHILD) with current fractions
    - Edit inline with `validateDiscountFraction` (0.0–1.0)
    - Submit → `updateDiscount(ticketType, fraction)` → show success, update display
    - Display backend validation errors
    - _Requirements: 15.4, 15.5, 15.6, 15.7, 15.8_

  - [x] 11.5 Create ForbiddenPage
    - Create `src/pages/ForbiddenPage.tsx` — 403 message with link back to `/schedule`
    - _Requirements: 12.5_

- [ ] 12. Checkpoint — Full build and integration check
  - Ensure all tests pass, ask the user if questions arise.
  - User should run: `cd cinema-frontend && npm run build` and `npx vitest --run`

- [ ] 13. Testing
  - [ ]* 13.1 Write property test for email validation
    - **Property 1: Email validation accepts valid emails and rejects invalid ones**
    - **Validates: Requirements 2.2**
    - Create `src/__tests__/utils/validation.property.test.ts`
    - Use fast-check to generate arbitrary strings, verify `validateEmail` returns null iff string matches `^[^\s@]+@[^\s@]+\.[^\s@]+$` and is non-empty

  - [ ]* 13.2 Write property test for password validation
    - **Property 2: Password validation enforces policy**
    - **Validates: Requirements 2.3, 4.7**
    - Use fast-check to verify `validatePassword` returns null iff string has ≥8 chars AND ≥1 uppercase AND ≥1 lowercase AND ≥1 digit AND ≥1 special char

  - [ ]* 13.3 Write property test for name validation
    - **Property 3: Name validation enforces length constraints**
    - **Validates: Requirements 2.4, 4.3**
    - Use fast-check to verify `validateName` returns null iff string is non-empty after trimming and ≤100 chars

  - [ ]* 13.4 Write property test for discount fraction validation
    - **Property 4: Discount fraction validation enforces range**
    - **Validates: Requirements 15.6**
    - Use fast-check to verify `validateDiscountFraction` returns null iff value ≥0.0 and ≤1.0

  - [ ]* 13.5 Write property test for total price calculation
    - **Property 5: Total price calculation correctness**
    - **Validates: Requirements 6.9**
    - Use fast-check to generate seat selections with ticket types, base price, and discount rules
    - Verify calculated total equals sum of `round(basePrice × (1 − discountFraction), 2)` for each seat

  - [ ]* 13.6 Write property test for seat selection toggle
    - **Property 6: Seat selection toggle is its own inverse**
    - **Validates: Requirements 6.5, 6.6**
    - Use fast-check to verify toggling a non-occupied seat twice returns selection to original state

  - [ ]* 13.7 Write property test for countdown timer
    - **Property 7: Countdown timer displays correct remaining time**
    - **Validates: Requirements 7.3**
    - Use fast-check to generate future timestamps, verify countdown value equals floor(expiresAt − now) in seconds

  - [ ]* 13.8 Write unit tests for validation utilities
    - Create `src/__tests__/utils/validation.test.ts`
    - Test specific examples and edge cases for all validators
    - _Requirements: 2.2, 2.3, 2.4, 15.6_

  - [ ]* 13.9 Write unit tests for AuthStore
    - Create `src/__tests__/stores/auth.store.test.ts`
    - Test setAuth, logout, isAuthenticated (with expiry), isAdmin
    - _Requirements: 1.8, 1.9, 3.3_

  - [ ]* 13.10 Write unit tests for SeatMap component
    - Create `src/__tests__/components/SeatMap.test.tsx`
    - Test rendering seats, click available → select, click occupied → no action, click selected → deselect
    - _Requirements: 6.3, 6.5, 6.6_

  - [ ]* 13.11 Write unit tests for ReservationTimer component
    - Create `src/__tests__/components/ReservationTimer.test.tsx`
    - Test countdown display, expiry callback
    - _Requirements: 7.3, 7.4_

  - [ ]* 13.12 Write unit tests for Axios client interceptors
    - Create `src/__tests__/api/client.test.ts`
    - Test JWT injection on requests, 401 → logout + redirect, error message extraction
    - _Requirements: 1.8, 1.9, 16.2, 16.3_

- [ ] 14. Final checkpoint — All tests pass, build succeeds
  - Ensure all tests pass, ask the user if questions arise.
  - User should run: `cd cinema-frontend && npm run build` and `npx vitest --run`

## Notes

- Tasks marked with `*` are optional and can be skipped for faster MVP
- Each task references specific requirements for traceability
- Checkpoints ensure incremental validation
- Property tests validate universal correctness properties from the design document
- Unit tests validate specific examples and edge cases
- User must manually run npm commands — exact commands are provided in task descriptions
- Frontend runs on port 3000, backend on port 8080
- QR code rendering uses `qrcode.react` (QRCodeSVG), download uses `html-to-image` (toPng)
- The backend must be running on port 8080 for integration testing with real API calls

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1"] },
    { "id": 1, "tasks": ["1.2"] },
    { "id": 2, "tasks": ["1.3", "2.1"] },
    { "id": 3, "tasks": ["3.1"] },
    { "id": 4, "tasks": ["3.2", "3.3", "3.4", "3.5", "4.1", "4.2"] },
    { "id": 5, "tasks": ["5.1", "5.2", "6.1", "6.2", "6.3"] },
    { "id": 6, "tasks": ["5.3"] },
    { "id": 7, "tasks": ["8.1", "8.2"] },
    { "id": 8, "tasks": ["9.1", "9.5", "9.6", "9.7"] },
    { "id": 9, "tasks": ["9.2"] },
    { "id": 10, "tasks": ["9.3"] },
    { "id": 11, "tasks": ["9.4"] },
    { "id": 12, "tasks": ["11.1", "11.2", "11.3", "11.4", "11.5"] },
    { "id": 13, "tasks": ["13.1", "13.2", "13.3", "13.4", "13.5", "13.6", "13.7", "13.8", "13.9", "13.10", "13.11", "13.12"] }
  ]
}
```
