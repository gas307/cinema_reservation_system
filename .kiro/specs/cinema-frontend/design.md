# Design Document — Cinema Reservation Frontend

## Overview

The Cinema Reservation Frontend is a React 18 single-page application (SPA) built with TypeScript in strict mode, styled with Tailwind CSS. It serves as the client interface for the existing Cinema Reservation System backend, providing both Customer and Administrator experiences within a single application using role-based routing.

The frontend communicates with the backend REST API (`/api/v1/`) running on port 8080. A Vite development proxy forwards `/api/v1` requests to the backend, avoiding CORS issues during development. Authentication is handled via JWT Bearer tokens stored in Zustand state and persisted to `localStorage`.

Key architectural decisions:
- **Zustand** over Redux: simpler API, no boilerplate, sufficient for this app's scope (auth + notifications)
- **Axios interceptors** for automatic JWT injection and global 401 handling
- **React Router v6** with layout routes for authenticated/admin route protection
- **qrcode.react** for client-side QR code rendering from the raw text token returned by the backend
- **html-to-image** for QR code PNG download (captures the rendered QR DOM node)

---

## Architecture

### High-Level Frontend Architecture

```
┌──────────────────────────────────────────────────────────────────────────┐
│                         BROWSER (Port 3000)                               │
│                                                                          │
│  ┌────────────────────────────────────────────────────────────────────┐  │
│  │                      React Application                             │  │
│  │                                                                    │  │
│  │  ┌──────────────┐  ┌──────────────┐  ┌─────────────────────────┐ │  │
│  │  │  Pages/Views │  │  Components  │  │  Zustand Stores         │ │  │
│  │  │  (Routes)    │  │  (Shared UI) │  │  - AuthStore            │ │  │
│  │  │              │  │              │  │  - NotificationStore    │ │  │
│  │  └──────┬───────┘  └──────┬───────┘  └────────────┬────────────┘ │  │
│  │         │                 │                        │              │  │
│  │  ┌──────▼─────────────────▼────────────────────────▼────────────┐ │  │
│  │  │                    API Layer (Axios)                          │ │  │
│  │  │  - Request interceptor (JWT injection)                       │ │  │
│  │  │  - Response interceptor (401 redirect, error normalization)  │ │  │
│  │  └──────────────────────────┬───────────────────────────────────┘ │  │
│  └─────────────────────────────┼─────────────────────────────────────┘  │
│                                │                                         │
└────────────────────────────────┼─────────────────────────────────────────┘
                                 │  Vite Proxy: /api/v1 → localhost:8080
┌────────────────────────────────▼─────────────────────────────────────────┐
│                  BACKEND (Spring Boot, Port 8080)                         │
│                  /api/v1/identity, /api/v1/schedule,                      │
│                  /api/v1/booking, /api/v1/payment,                        │
│                  /api/v1/notifications                                    │
└──────────────────────────────────────────────────────────────────────────┘
```

### Component Hierarchy

```
App
├── ErrorBoundary
│   └── BrowserRouter
│       ├── PublicLayout
│       │   ├── LoginPage
│       │   └── RegisterPage
│       ├── AuthenticatedLayout (ProtectedRoute)
│       │   ├── Navbar (with NotificationBadge)
│       │   ├── SchedulePage
│       │   ├── ScreeningDetailsPage (with SeatMap)
│       │   ├── ReservationConfirmationPage (with ReservationTimer)
│       │   ├── MyTicketsPage (with TicketCard)
│       │   ├── NotificationsPage
│       │   └── ProfilePage
│       └── AdminLayout (AdminRoute)
│           ├── AdminNavbar
│           ├── AdminDashboardPage
│           ├── MovieManagementPage
│           ├── ScreeningManagementPage
│           └── DiscountConfigPage
└── Toaster (react-hot-toast)
```

### State Management Strategy

| Store | Purpose | Persistence |
|-------|---------|-------------|
| `AuthStore` | JWT token, user role, profile data, login/logout actions | `localStorage` (token + role) |
| `NotificationStore` | Unread count, notification list cache | Memory only (refetched on mount) |

Page-level data (screenings, tickets, reservations) uses local `useState`/`useEffect` — no global store needed for transient API data.

---

## Components and Interfaces

### Project Structure (Folder Layout)

```
cinema-frontend/
├── index.html
├── package.json
├── tsconfig.json
├── tsconfig.node.json
├── vite.config.ts
├── tailwind.config.js
├── postcss.config.js
├── .env
├── .env.example
├── .gitignore
├── public/
│   └── favicon.ico
└── src/
    ├── main.tsx
    ├── App.tsx
    ├── vite-env.d.ts
    ├── index.css                    # Tailwind directives
    ├── api/
    │   ├── client.ts                # Axios instance + interceptors
    │   ├── identity.api.ts          # Auth/profile API functions
    │   ├── schedule.api.ts          # Schedule/screening API functions
    │   ├── booking.api.ts           # Reservation/ticket API functions
    │   ├── payment.api.ts           # Payment API functions
    │   └── notifications.api.ts     # Notification API functions
    ├── stores/
    │   ├── auth.store.ts            # Zustand AuthStore
    │   └── notification.store.ts    # Zustand NotificationStore
    ├── types/
    │   ├── identity.types.ts
    │   ├── schedule.types.ts
    │   ├── booking.types.ts
    │   ├── payment.types.ts
    │   └── notification.types.ts
    ├── pages/
    │   ├── LoginPage.tsx
    │   ├── RegisterPage.tsx
    │   ├── SchedulePage.tsx
    │   ├── ScreeningDetailsPage.tsx
    │   ├── ReservationConfirmationPage.tsx
    │   ├── MyTicketsPage.tsx
    │   ├── NotificationsPage.tsx
    │   ├── ProfilePage.tsx
    │   ├── ForbiddenPage.tsx
    │   └── admin/
    │       ├── AdminDashboardPage.tsx
    │       ├── MovieManagementPage.tsx
    │       ├── ScreeningManagementPage.tsx
    │       └── DiscountConfigPage.tsx
    ├── components/
    │   ├── layout/
    │   │   ├── Navbar.tsx
    │   │   ├── PublicLayout.tsx
    │   │   ├── AuthenticatedLayout.tsx
    │   │   └── AdminLayout.tsx
    │   ├── routing/
    │   │   ├── ProtectedRoute.tsx
    │   │   └── AdminRoute.tsx
    │   ├── shared/
    │   │   ├── LoadingSpinner.tsx
    │   │   ├── LoadingSkeleton.tsx
    │   │   ├── ErrorBoundary.tsx
    │   │   ├── ConfirmDialog.tsx
    │   │   └── FormField.tsx
    │   ├── schedule/
    │   │   ├── ScreeningCard.tsx
    │   │   └── ScheduleFilters.tsx
    │   ├── seats/
    │   │   ├── SeatMap.tsx
    │   │   ├── SeatCell.tsx
    │   │   └── SeatSelectionList.tsx
    │   ├── booking/
    │   │   ├── ReservationTimer.tsx
    │   │   └── ReservationDetails.tsx
    │   ├── tickets/
    │   │   ├── TicketCard.tsx
    │   │   └── QrCodeDownload.tsx
    │   └── notifications/
    │       ├── NotificationBadge.tsx
    │       └── NotificationItem.tsx
    ├── hooks/
    │   ├── useCountdown.ts
    │   └── usePolling.ts
    └── utils/
        ├── validation.ts            # Form validation helpers
        ├── formatters.ts            # Date/price formatting (date-fns)
        └── qr-download.ts           # html-to-image QR capture utility
```

### Vite Proxy Configuration

```typescript
// vite.config.ts
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 3000,
    proxy: {
      '/api/v1': {
        target: 'http://localhost:8080',
        changeOrigin: true,
      },
    },
  },
});
```

The proxy eliminates CORS issues during development by forwarding all `/api/v1/*` requests from port 3000 to port 8080. In production, a reverse proxy (nginx) would serve both frontend static files and API on the same domain.

### API Client Setup

```typescript
// src/api/client.ts
import axios from 'axios';
import { useAuthStore } from '../stores/auth.store';

const apiClient = axios.create({
  baseURL: '/api/v1',
  headers: { 'Content-Type': 'application/json' },
});

// Request interceptor: attach JWT
apiClient.interceptors.request.use((config) => {
  const token = useAuthStore.getState().token;
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Response interceptor: handle 401, normalize errors
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      useAuthStore.getState().logout();
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export default apiClient;
```

### Zustand Stores

#### AuthStore

```typescript
// src/stores/auth.store.ts
import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface AuthState {
  token: string | null;
  userRole: 'CUSTOMER' | 'ADMIN' | null;
  expiresAt: string | null;
  profile: { firstName: string; lastName: string; email: string } | null;

  setAuth: (token: string, role: 'CUSTOMER' | 'ADMIN', expiresAt: string) => void;
  setProfile: (profile: AuthState['profile']) => void;
  logout: () => void;
  isAuthenticated: () => boolean;
  isAdmin: () => boolean;
}
```

Persisted to `localStorage` via Zustand `persist` middleware. On app startup, checks `expiresAt` — if expired, clears auth state.

#### NotificationStore

```typescript
// src/stores/notification.store.ts
import { create } from 'zustand';

interface NotificationState {
  unreadCount: number;
  setUnreadCount: (count: number) => void;
  decrementUnread: () => void;
}
```

In-memory only. `unreadCount` is fetched from the notification list API on mount and decremented locally when a notification is marked as read.

### Routing Configuration

```typescript
// All routes defined in App.tsx
const routes = [
  // Public routes
  { path: '/login',     element: <LoginPage /> },
  { path: '/register',  element: <RegisterPage /> },

  // Authenticated routes (ProtectedRoute wrapper)
  { path: '/',                    element: <Navigate to="/schedule" /> },
  { path: '/schedule',            element: <SchedulePage /> },
  { path: '/screenings/:id',      element: <ScreeningDetailsPage /> },
  { path: '/reservations/:id',    element: <ReservationConfirmationPage /> },
  { path: '/tickets',             element: <MyTicketsPage /> },
  { path: '/notifications',       element: <NotificationsPage /> },
  { path: '/profile',             element: <ProfilePage /> },

  // Admin routes (AdminRoute wrapper — requires ADMIN role)
  { path: '/admin',               element: <Navigate to="/admin/dashboard" /> },
  { path: '/admin/dashboard',     element: <AdminDashboardPage /> },
  { path: '/admin/movies',        element: <MovieManagementPage /> },
  { path: '/admin/screenings',    element: <ScreeningManagementPage /> },
  { path: '/admin/discounts',     element: <DiscountConfigPage /> },

  // Fallback
  { path: '/forbidden',           element: <ForbiddenPage /> },
  { path: '*',                    element: <Navigate to="/schedule" /> },
];
```

**ProtectedRoute**: Checks `authStore.isAuthenticated()`. If false, redirects to `/login`.

**AdminRoute**: Extends ProtectedRoute. Additionally checks `authStore.isAdmin()`. If false, redirects to `/forbidden`.

---

### Page Components

| Page | Responsibility |
|------|---------------|
| `LoginPage` | Email/password form, calls `POST /identity/login`, stores token in AuthStore, redirects by role |
| `RegisterPage` | Registration form with validation, calls `POST /identity/register`, redirects to login on success |
| `SchedulePage` | Lists screenings with date/title/genre filters, calls `GET /schedule/screenings` |
| `ScreeningDetailsPage` | Shows movie info, renders SeatMap, handles seat selection, ticket type assignment, price calculation, and "Create Reservation" action |
| `ReservationConfirmationPage` | Shows reservation details, countdown timer, "Pay Now" and "Cancel" buttons |
| `MyTicketsPage` | Lists all user tickets with QR codes, download functionality |
| `NotificationsPage` | Lists notifications, mark-as-read interaction |
| `ProfilePage` | Profile edit form + password change form |
| `ForbiddenPage` | 403 message with link back to schedule |
| `AdminDashboardPage` | Admin landing with links to management pages |
| `MovieManagementPage` | CRUD interface for movies (add/edit/remove) |
| `ScreeningManagementPage` | CRUD interface for screenings (add/edit/remove/set price) |
| `DiscountConfigPage` | View and update discount fractions per ticket type |

---

### Shared/Reusable Components

#### SeatMap

Renders the cinema hall grid based on seat layout data from `GET /schedule/screenings/{id}`. Seats are grouped by row label and ordered by seat number. Each seat is a `SeatCell` component with three visual states:
- **Available** (green/neutral) — clickable, adds to selection
- **Occupied** (red/grey) — non-clickable, cursor disabled
- **Selected** (highlighted blue) — clickable to deselect

The SeatMap receives:
- `seats: Seat[]` — full hall seat layout (row, number, id)
- `occupiedSeatIds: Set<string>` — seats already reserved
- `selectedSeatIds: Set<string>` — currently selected by user
- `onToggleSeat: (seatId: string) => void`

**Note**: The current backend `GET /schedule/screenings/{id}` returns only `seatCount` in `HallInfo`. The frontend design assumes the backend will be extended with a `GET /api/v1/schedule/screenings/{id}/seats` endpoint returning the full seat layout with occupancy status, OR the existing endpoint will be enhanced to include seat details. The response shape expected:

```typescript
interface ScreeningSeatsResponse {
  seats: Array<{
    seatId: string;
    row: string;
    number: number;
    occupied: boolean;
  }>;
}
```

#### TicketCard

Displays a single ticket with:
- Movie title, screening date/time (formatted via `date-fns`)
- Hall name, seat row + number, ticket type, final price
- QR code rendered via `qrcode.react` using `qrCodeData` string from the ticket response
- "Download QR" button

#### ReservationTimer

A countdown component using the `useCountdown` hook:
- Receives `expiresAt: string` (ISO timestamp)
- Displays `MM:SS` format
- When reaching 0, fires an `onExpired` callback
- Updates every second via `setInterval`

#### NotificationBadge

Small badge in the Navbar showing `unreadCount` from `NotificationStore`. Hidden when count is 0.

#### ConfirmDialog

Modal dialog for destructive actions (cancel reservation, delete movie/screening). Receives `title`, `message`, `onConfirm`, `onCancel` props.

---

### QR Code Generation and Download Mechanism

The backend returns `qrCodeData` as a raw text string (a token/hash) in the `GET /api/v1/booking/tickets` response. The frontend:

1. **Renders** the QR code visually using `qrcode.react`'s `<QRCodeSVG>` component with the `qrCodeData` string as the `value` prop.
2. **Downloads** as PNG using `html-to-image`:
   - The QR code is wrapped in a `ref`'d container `<div>`
   - On "Download QR" click, `toPng(containerRef.current)` captures the DOM node as a PNG data URL
   - A programmatic `<a>` element with `download` attribute triggers the browser download

```typescript
// src/utils/qr-download.ts
import { toPng } from 'html-to-image';

export async function downloadQrAsPng(
  element: HTMLElement,
  filename: string
): Promise<void> {
  const dataUrl = await toPng(element, { quality: 1.0, pixelRatio: 2 });
  const link = document.createElement('a');
  link.download = filename;
  link.href = dataUrl;
  link.click();
}
```

---

### Form Validation Approach

Client-side validation is implemented via a `validation.ts` utility module with pure validation functions. Each form component calls validators on submit and displays inline error messages per field.

**Validation rules:**

| Field | Rule |
|-------|------|
| Email | Non-empty, matches `/^[^\s@]+@[^\s@]+\.[^\s@]+$/` |
| Password | 8+ chars, ≥1 uppercase, ≥1 lowercase, ≥1 digit, ≥1 special char (`!@#$%^&*...`) |
| First/Last Name | Non-empty, ≤100 chars |
| Base Price | Numeric, > 0, ≤ 999999999.99 |
| Discount Fraction | Numeric, 0.0 ≤ value ≤ 1.0 |
| Duration (minutes) | Integer, 1–600 |
| Title | Non-empty, ≤255 chars |
| Description | Non-empty, ≤2000 chars |

Validation functions are pure (input → error message | null), making them independently testable.

---

## Data Models

### TypeScript Interfaces (matching backend DTOs)

```typescript
// types/identity.types.ts
interface LoginRequest { email: string; password: string; }
interface LoginResponse { rawToken: string; expiresAt: string; userRole: 'CUSTOMER' | 'ADMIN'; }
interface RegisterRequest { email: string; password: string; firstName: string; lastName: string; }
interface ProfileResponse { id: string; email: string; firstName: string; lastName: string; role: string; }
interface UpdateProfileRequest { firstName: string; lastName: string; }
interface ChangePasswordRequest { currentPassword: string; newPassword: string; }

// types/schedule.types.ts
interface ScreeningSummary { screeningId: string; movieTitle: string; startTime: string; hallName: string; basePrice: number; }
interface ScreeningDetails {
  screeningId: string;
  movie: { id: string; title: string; description: string; durationMin: number; genre: Genre; ageCategory: AgeCategory; };
  hall: { id: string; name: string; seatCount: number; };
  startTime: string;
  endTime: string;
  basePrice: number;
  discountRules: DiscountRule[];
}
interface DiscountRule { ticketType: TicketType; fraction: number; }
interface ScreeningSeat { seatId: string; row: string; number: number; occupied: boolean; }
type Genre = 'ACTION' | 'COMEDY' | 'DRAMA' | 'HORROR' | 'THRILLER' | 'ANIMATION' | 'DOCUMENTARY' | 'ROMANCE' | 'SCI_FI' | 'OTHER';
type AgeCategory = 'G' | 'PG' | 'PG_13' | 'R' | 'NC_17';
type TicketType = 'NORMAL' | 'STUDENT' | 'SENIOR' | 'CHILD';

// types/booking.types.ts
interface CreateReservationRequest { screeningId: string; seats: Array<{ seatId: string; ticketType: TicketType }>; }
interface CreateReservationResponse { reservationId: string; totalPrice: number; expiresAt: string; paymentLink: string; }
interface ReservationDetails {
  reservationId: string; screeningId: string; status: ReservationStatus;
  totalPrice: number; expiresAt: string;
  seats: Array<{ seatId: string; ticketType: string; finalPrice: number }>;
}
type ReservationStatus = 'PENDING' | 'CONFIRMED' | 'CANCELLED' | 'EXPIRED';
interface TicketDetails {
  ticketId: string; reservationId: string; screeningId: string;
  seats: Array<{ seatId: string; rowLabel: string; seatNumber: number; ticketType: string; finalPrice: number }>;
  qrCodeData: string; createdAt: string;
}

// types/payment.types.ts
interface CreatePaymentRequest { reservationId: string; amount: number; }
interface CreatePaymentResponse { paymentId: string; paymentLink: string; }
interface PaymentStatusResponse { paymentId: string; status: PaymentStatus; }
type PaymentStatus = 'PENDING' | 'ACCEPTED' | 'REJECTED' | 'CANCELLED' | 'REFUNDED';

// types/notification.types.ts
interface NotificationSummary {
  notificationId: string; type: string; subject: string; status: 'UNREAD' | 'READ'; createdAt: string;
}
```

---

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Email validation accepts valid emails and rejects invalid ones

*For any* string, the email validation function returns null (valid) if and only if the string matches the pattern `^[^\s@]+@[^\s@]+\.[^\s@]+$` and is non-empty.

**Validates: Requirements 2.2**

### Property 2: Password validation enforces policy

*For any* string, the password validation function returns null (valid) if and only if the string has ≥8 characters AND contains at least one uppercase letter AND one lowercase letter AND one digit AND one special character.

**Validates: Requirements 2.3, 4.7**

### Property 3: Name validation enforces length constraints

*For any* string, the name validation function returns null (valid) if and only if the string is non-empty after trimming and has length ≤ 100 characters.

**Validates: Requirements 2.4, 4.3**

### Property 4: Discount fraction validation enforces range

*For any* numeric value, the discount fraction validation function returns null (valid) if and only if the value is ≥ 0.0 and ≤ 1.0.

**Validates: Requirements 15.6**

### Property 5: Total price calculation correctness

*For any* set of seat selections with assigned ticket types, and a given base price with discount rules, the calculated total price equals the sum of `round(basePrice × (1 − discountFraction), 2)` for each seat's ticket type.

**Validates: Requirements 6.9**

### Property 6: Seat selection toggle is its own inverse

*For any* seat that is currently available (not occupied), toggling it twice returns the selection state to its original value.

**Validates: Requirements 6.5, 6.6**

### Property 7: Countdown timer displays correct remaining time

*For any* `expiresAt` timestamp in the future, the countdown value equals the difference between `expiresAt` and the current time, rounded down to whole seconds.

**Validates: Requirements 7.3**

---

## Error Handling

### Global Error Strategy

```
┌────────────────────────────────────────────────────────────┐
│                    Error Handling Layers                    │
├────────────────────────────────────────────────────────────┤
│  Layer 1: ErrorBoundary (React)                           │
│  - Catches unhandled JS exceptions in component tree      │
│  - Renders fallback UI with "Something went wrong"        │
│  - Prevents blank white screen                            │
├────────────────────────────────────────────────────────────┤
│  Layer 2: Axios Response Interceptor                      │
│  - 401 → clear auth, redirect to /login                   │
│  - 403 → toast "Permission denied"                        │
│  - 500 → toast "Unexpected error. Try again later."       │
│  - Network error → toast "Connection failed."             │
├────────────────────────────────────────────────────────────┤
│  Layer 3: Page-Level Error Handling                       │
│  - 400/409/422 → display specific backend error message   │
│  - Shows inline error near the form/action that failed    │
│  - Does NOT reload the page                               │
├────────────────────────────────────────────────────────────┤
│  Layer 4: Toast Notifications (react-hot-toast)           │
│  - Success messages (green) for completed actions         │
│  - Error messages (red) for failed operations             │
│  - Auto-dismiss after 4 seconds                           │
└────────────────────────────────────────────────────────────┘
```

### Error Response Normalization

The Axios interceptor extracts error messages from backend responses:

```typescript
function extractErrorMessage(error: AxiosError): string {
  if (!error.response) return 'Connection failed. Please try again.';
  const status = error.response.status;
  const data = error.response.data as { message?: string; error?: string };
  if (status === 500) return 'An unexpected error occurred. Please try again later.';
  if (status === 403) return 'You do not have permission to perform this action.';
  return data?.message || data?.error || 'An error occurred.';
}
```

---

## Testing Strategy

### Approach

The frontend uses a **dual testing approach**:

1. **Unit tests** (Vitest + React Testing Library): Test individual components, hooks, and utility functions with specific examples and edge cases.
2. **Property-based tests** (fast-check + Vitest): Verify universal correctness properties of pure validation and calculation functions.

### Property-Based Testing Configuration

- Library: **fast-check** (TypeScript-native PBT library)
- Runner: **Vitest**
- Minimum iterations: **100 per property**
- Tag format: `Feature: cinema-frontend, Property {N}: {description}`

Properties target the pure logic layer:
- `src/utils/validation.ts` — email, password, name, price validators
- Price calculation logic (seat selection → total price)
- Countdown calculation logic
- Seat toggle state logic

### Unit Test Coverage

- Component rendering (React Testing Library)
- Form submission flows (mock API calls)
- Routing guards (ProtectedRoute, AdminRoute behavior)
- Zustand store actions (login, logout, token management)
- Axios interceptor behavior (mock responses)

### Test File Location

```
cinema-frontend/
└── src/
    └── __tests__/
        ├── utils/
        │   ├── validation.test.ts          # Unit tests
        │   └── validation.property.test.ts # Property-based tests
        ├── components/
        │   ├── SeatMap.test.tsx
        │   ├── ReservationTimer.test.tsx
        │   └── TicketCard.test.tsx
        ├── stores/
        │   └── auth.store.test.ts
        └── api/
            └── client.test.ts
```

---

## Environment Configuration

### .env file

```env
VITE_API_BASE_URL=/api/v1
```

### .env.example

```env
VITE_API_BASE_URL=/api/v1
```

The Vite proxy handles routing to `localhost:8080` in development. The `VITE_API_BASE_URL` variable provides flexibility for production deployments where the API might be at a different path.

---

## NPM Packages — Complete Install Commands

### Project Initialization

```bash
npm create vite@latest cinema-frontend -- --template react-ts
cd cinema-frontend
```

### Core Dependencies

```bash
npm install react@18.3.1 react-dom@18.3.1
npm install react-router-dom@6.28.0
npm install axios@1.7.9
npm install zustand@5.0.2
npm install qrcode.react@4.2.0
npm install html-to-image@1.11.11
npm install react-hot-toast@2.4.1
npm install date-fns@4.1.0
```

### Dev Dependencies

```bash
npm install -D typescript@5.6.3
npm install -D @types/react@18.3.12 @types/react-dom@18.3.1
npm install -D vite@6.0.5 @vitejs/plugin-react@4.3.4
npm install -D tailwindcss@3.4.17 postcss@8.4.49 autoprefixer@10.4.20
npm install -D vitest@2.1.8 @testing-library/react@16.1.0 @testing-library/jest-dom@6.6.3
npm install -D jsdom@25.0.1
npm install -D fast-check@3.23.2
```

### Tailwind Initialization

```bash
npx tailwindcss init -p
```
