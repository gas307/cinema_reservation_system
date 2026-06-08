# Requirements Document

## Introduction

This document defines the requirements for the **Cinema Reservation Frontend** — a React single-page application (SPA) that provides the user interface for the existing Cinema Reservation System backend. The frontend enables customers to browse the cinema schedule, select seats, create reservations, pay for tickets, view digital QR-code tickets, and manage notifications. Administrators access a dedicated admin panel for managing movies, screenings, pricing, and discount configuration.

The frontend connects to all existing backend REST API endpoints under `/api/v1/` running on port 8080. The frontend itself runs on port 3000. Communication uses JSON over HTTP with JWT Bearer token authentication.

Technology stack: React 18, TypeScript, Tailwind CSS, Axios for HTTP requests, Zustand for state management.

---

## Glossary

- **Frontend**: The React SPA client application serving both Customer and Admin interfaces.
- **Customer**: A registered and authenticated user who browses the schedule and purchases tickets.
- **Administrator**: A privileged user with the ADMIN role who manages movies, screenings, and pricing.
- **AuthToken**: A JWT Bearer token stored client-side and sent in the Authorization header for authenticated requests.
- **APIClient**: The Axios-based HTTP module that communicates with the backend REST API on port 8080.
- **AuthStore**: The Zustand store managing authentication state (token, user role, profile data).
- **ProtectedRoute**: A route wrapper that redirects unauthenticated users to the login page.
- **AdminRoute**: A route wrapper that restricts access to users with the ADMIN role.
- **SeatMap**: An interactive visual grid displaying seat availability for a screening.
- **ReservationTimer**: A visible countdown timer showing remaining time before reservation expiration (15 minutes).
- **NotificationBadge**: A visual indicator showing the count of unread notifications.
- **TicketCard**: A UI component displaying ticket details including QR code, movie info, and seat information.
- **ScheduleFilter**: The set of filter controls (date, title, genre) applied when browsing screenings.
- **FormValidation**: Client-side input validation applied before submitting requests to the backend.

---

## Requirements

---

### Requirement 1: Project Setup and Architecture

**User Story:** As a developer, I want a well-structured React project with proper tooling, so that the frontend is maintainable and performant.

#### Acceptance Criteria

1. THE Frontend SHALL be bootstrapped as a React 18 application using TypeScript with strict mode enabled.
2. THE Frontend SHALL use Tailwind CSS for styling all UI components.
3. THE Frontend SHALL use Axios as the HTTP client for all backend API communication.
4. THE Frontend SHALL use Zustand for global state management (authentication, notifications).
5. THE Frontend SHALL use React Router v6 for client-side routing.
6. THE Frontend SHALL configure the APIClient with a base URL pointing to `http://localhost:8080/api/v1`.
7. THE Frontend SHALL configure the development server to run on port 3000.
8. THE APIClient SHALL automatically attach the JWT AuthToken from the AuthStore to the Authorization header of every authenticated request using an Axios request interceptor.
9. WHEN the APIClient receives an HTTP 401 response, THE AuthStore SHALL clear the stored AuthToken and redirect the user to the login page.

---

### Requirement 2: User Registration

**User Story:** As a visitor, I want to create an account through a registration form, so that I can access reservation features.

#### Acceptance Criteria

1. THE Frontend SHALL render a registration form with fields for email, password, first name, and last name.
2. THE FormValidation SHALL validate that the email field is non-empty and matches a basic email pattern before submission.
3. THE FormValidation SHALL validate that the password field contains at least 8 characters, at least one uppercase letter, one lowercase letter, one digit, and one special character before submission.
4. THE FormValidation SHALL validate that the first name and last name fields are non-empty and do not exceed 100 characters before submission.
5. WHEN the visitor submits a valid registration form, THE Frontend SHALL send a POST request to `/api/v1/identity/register` with `{email, password, firstName, lastName}`.
6. WHEN the registration API returns HTTP 201, THE Frontend SHALL display a success message and redirect to the login page.
7. WHEN the registration API returns an error (HTTP 400 or 409), THE Frontend SHALL display the error message returned by the backend without reloading the page.
8. WHILE the registration request is in progress, THE Frontend SHALL disable the submit button and display a loading indicator.

---

### Requirement 3: User Login

**User Story:** As a registered user, I want to log in to my account, so that I can make reservations and view my tickets.

#### Acceptance Criteria

1. THE Frontend SHALL render a login form with fields for email and password.
2. WHEN the user submits valid credentials, THE Frontend SHALL send a POST request to `/api/v1/identity/login` with `{email, password}`.
3. WHEN the login API returns HTTP 200 with `{rawToken, expiresAt, userRole}`, THE AuthStore SHALL persist the token, expiry time, and user role.
4. WHEN login is successful and the user role is CUSTOMER, THE Frontend SHALL redirect to the schedule browsing page.
5. WHEN login is successful and the user role is ADMIN, THE Frontend SHALL redirect to the admin dashboard.
6. WHEN the login API returns HTTP 401, THE Frontend SHALL display a generic authentication failure message without revealing whether the email exists.
7. WHILE the login request is in progress, THE Frontend SHALL disable the submit button and display a loading indicator.
8. THE Frontend SHALL provide a visible link from the login page to the registration page.

---

### Requirement 4: User Profile Management

**User Story:** As a logged-in Customer, I want to update my personal information and change my password, so that my account details remain accurate and secure.

#### Acceptance Criteria

1. WHEN an authenticated Customer navigates to the profile page, THE Frontend SHALL send a GET request to `/api/v1/identity/profile` and display the current first name, last name, email, and role.
2. THE Frontend SHALL render an editable form for first name and last name with the current values pre-filled.
3. THE FormValidation SHALL validate that the first name and last name fields are non-empty and do not exceed 100 characters before submission.
4. WHEN the Customer submits valid profile changes, THE Frontend SHALL send a PUT request to `/api/v1/identity/profile` with `{firstName, lastName}`.
5. WHEN the profile update API returns HTTP 200, THE Frontend SHALL display a success message and update the locally displayed profile data.
6. THE Frontend SHALL render a separate password change form with fields for current password and new password.
7. THE FormValidation SHALL validate that the new password meets the PasswordPolicy (minimum 8 characters, uppercase, lowercase, digit, special character) before submission.
8. WHEN the Customer submits a valid password change, THE Frontend SHALL send a PUT request to `/api/v1/identity/profile/password` with `{currentPassword, newPassword}`.
9. WHEN the password change API returns HTTP 200, THE Frontend SHALL display a success confirmation message.
10. WHEN the profile update or password change API returns an error, THE Frontend SHALL display the backend error message without reloading the page.

---

### Requirement 5: Schedule Browsing

**User Story:** As a Customer, I want to browse the cinema schedule and filter by date, title, or genre, so that I can find a screening I want to attend.

#### Acceptance Criteria

1. THE Frontend SHALL render a schedule page displaying all future active screenings in a list or grid layout.
2. WHEN the schedule page loads, THE Frontend SHALL send a GET request to `/api/v1/schedule/screenings` and render the returned screening summaries (movie title, start time, hall name, base price).
3. THE Frontend SHALL render filter controls for date (date picker), title (text input), and genre (dropdown with values: ACTION, COMEDY, DRAMA, HORROR, THRILLER, ANIMATION, DOCUMENTARY, ROMANCE, SCI_FI, OTHER).
4. WHEN the Customer applies one or more filters, THE Frontend SHALL send a GET request to `/api/v1/schedule/screenings` with query parameters `?date={date}&title={title}&genre={genre}` including only non-empty filters.
5. WHEN the filter API returns an empty list, THE Frontend SHALL display a message indicating no screenings match the criteria.
6. WHEN the Customer selects a screening from the list, THE Frontend SHALL navigate to the screening details page.
7. WHILE the schedule data is loading, THE Frontend SHALL display a loading skeleton or spinner.

---

### Requirement 6: Screening Details and Seat Map

**User Story:** As a Customer, I want to view screening details and an interactive seat map, so that I can select seats for my reservation.

#### Acceptance Criteria

1. WHEN the Customer navigates to a screening details page, THE Frontend SHALL send a GET request to `/api/v1/schedule/screenings/{id}` and display the movie title, description, duration, genre, age category, start time, end time, hall name, and base price.
2. THE Frontend SHALL render a SeatMap component showing all seats in the cinema hall arranged by row and number.
3. THE Frontend SHALL visually distinguish Available seats (clickable, green or neutral color) from Occupied seats (non-clickable, red or greyed out) on the SeatMap.
4. THE Frontend SHALL determine seat occupation status by cross-referencing the hall seat layout from the screening details with occupied seats data.
5. WHEN the Customer clicks an Available seat on the SeatMap, THE Frontend SHALL mark the seat as Selected (highlighted color) and add it to the current seat selection list.
6. WHEN the Customer clicks a Selected seat on the SeatMap, THE Frontend SHALL deselect the seat (return to Available appearance) and remove it from the selection list.
7. THE Frontend SHALL display the current seat selection list with the ability to assign a TicketType (NORMAL, STUDENT, SENIOR, CHILD) to each selected seat via a dropdown.
8. THE Frontend SHALL display discount rules (from the screening details response) so the Customer can see the discount percentage for each TicketType.
9. THE Frontend SHALL calculate and display the estimated total price based on the base price, assigned TicketTypes, and discount fractions in real time as the selection changes.
10. THE Frontend SHALL display a "Create Reservation" button that is enabled only when at least one seat is selected with a TicketType assigned.

---

### Requirement 7: Reservation Creation

**User Story:** As a Customer, I want to create a reservation for my selected seats, so that the seats are held while I complete payment.

#### Acceptance Criteria

1. WHEN the Customer clicks "Create Reservation" with valid seat selections, THE Frontend SHALL send a POST request to `/api/v1/booking/reservations` with `{screeningId, seats: [{seatId, ticketType}]}`.
2. WHEN the reservation API returns HTTP 201 with `{reservationId, totalPrice, expiresAt, paymentLink}`, THE Frontend SHALL navigate to a reservation confirmation page displaying the reservation details, total price, and a countdown ReservationTimer showing time remaining until expiration.
3. THE ReservationTimer SHALL count down from the creation moment to the `expiresAt` timestamp and update every second.
4. WHEN the ReservationTimer reaches zero, THE Frontend SHALL display a message indicating the reservation has expired and disable the payment button.
5. THE Frontend SHALL display a "Pay Now" button that redirects the Customer to initiate payment (using the paymentLink or payment creation flow).
6. THE Frontend SHALL display a "Cancel Reservation" button on the confirmation page.
7. WHEN the reservation API returns an error (HTTP 409 for seat conflict or HTTP 400), THE Frontend SHALL display the error message identifying unavailable seats and remain on the screening details page.
8. WHILE the reservation creation request is in progress, THE Frontend SHALL disable the "Create Reservation" button and display a loading indicator.

---

### Requirement 8: Reservation Cancellation

**User Story:** As a Customer, I want to cancel my pending reservation, so that I can release the seats if I change my mind.

#### Acceptance Criteria

1. WHEN an authenticated Customer clicks "Cancel Reservation" on a pending reservation, THE Frontend SHALL send a DELETE request to `/api/v1/booking/reservations/{id}`.
2. WHEN the cancellation API returns HTTP 204, THE Frontend SHALL display a success message and navigate the Customer back to the schedule page.
3. WHEN the cancellation API returns an error (HTTP 403, 404, or 400), THE Frontend SHALL display the backend error message without navigating away.
4. THE Frontend SHALL display a confirmation dialog before executing the cancellation to prevent accidental cancellation.

---

### Requirement 9: Payment Flow

**User Story:** As a Customer, I want to pay for my reservation, so that my seats are confirmed and I receive a ticket.

#### Acceptance Criteria

1. WHEN the Customer clicks "Pay Now" on a pending reservation, THE Frontend SHALL send a POST request to `/api/v1/payment/payments` with `{reservationId, amount}`.
2. WHEN the payment creation API returns HTTP 201 with `{paymentId, paymentLink}`, THE Frontend SHALL redirect the Customer to the payment link URL or display a simulated payment interface.
3. THE Frontend SHALL provide a payment status polling mechanism that sends GET requests to `/api/v1/payment/payments/{id}/status` to check the current payment status.
4. WHEN the payment status is `ACCEPTED`, THE Frontend SHALL display a success message and navigate to the My Tickets page.
5. WHEN the payment status is `REJECTED`, THE Frontend SHALL display a failure message with an option to retry payment.
6. THE Frontend SHALL provide a "Cancel Payment" option that sends a DELETE request to `/api/v1/payment/payments/{id}` while the payment status is `PENDING`.
7. WHEN a payment is successfully cancelled, THE Frontend SHALL display a cancellation confirmation and navigate back to the reservation details.

---

### Requirement 10: My Tickets Panel

**User Story:** As a Customer, I want a central panel showing all my tickets, so that I can access my purchases and QR codes at any time.

#### Acceptance Criteria

1. WHEN an authenticated Customer navigates to the My Tickets page, THE Frontend SHALL send a GET request to `/api/v1/booking/tickets` and render the returned tickets.
2. THE Frontend SHALL render each ticket as a TicketCard displaying: movie title (derived from screening context), screening date and time, cinema hall, seat row and number, TicketType, final price, and the QR code.
3. WHEN a Customer has no tickets, THE Frontend SHALL display a message indicating no tickets are available with a link to browse the schedule.
4. THE Frontend SHALL display a "Download QR" button on each TicketCard.
5. WHEN the Customer clicks "Download QR", THE Frontend SHALL send a GET request to `/api/v1/booking/tickets/{id}/qr` and trigger a download of the returned PNG image file.
6. WHILE ticket data is loading, THE Frontend SHALL display loading skeletons for the ticket cards.
7. IF the ticket data fails to load, THE Frontend SHALL display a descriptive error message without crashing the panel.

---

### Requirement 11: Notification History

**User Story:** As a Customer, I want to view my notification history, so that I can review past system messages.

#### Acceptance Criteria

1. WHEN an authenticated Customer navigates to the notifications page, THE Frontend SHALL send a GET request to `/api/v1/notifications` and render the notification list ordered by creation date descending.
2. THE Frontend SHALL visually distinguish unread notifications from read notifications (bold text or visual badge for unread items).
3. WHEN a Customer clicks on an unread notification, THE Frontend SHALL send a PUT request to `/api/v1/notifications/{id}/read` and update the local notification status to Read.
4. THE Frontend SHALL display a NotificationBadge in the navigation bar showing the count of unread notifications.
5. WHEN a Customer has no notifications, THE Frontend SHALL display a message indicating no notifications are available.
6. THE Frontend SHALL display each notification with its type, subject, status, and creation timestamp.

---

### Requirement 12: Navigation and Layout

**User Story:** As a user, I want intuitive navigation, so that I can easily access all features of the application.

#### Acceptance Criteria

1. THE Frontend SHALL render a persistent navigation bar on all authenticated pages containing links to: Schedule, My Tickets, Notifications, Profile, and a Logout button.
2. WHILE the user is an Administrator, THE Frontend SHALL render an additional "Admin Panel" link in the navigation bar.
3. WHEN the user clicks Logout, THE AuthStore SHALL clear the stored AuthToken and redirect to the login page.
4. THE Frontend SHALL implement ProtectedRoute wrappers that redirect unauthenticated users (no valid token) to the login page.
5. THE Frontend SHALL implement AdminRoute wrappers that redirect non-ADMIN users to a 403 Forbidden page or the schedule page.
6. THE Frontend SHALL display the current user's name or email in the navigation bar when authenticated.
7. THE Frontend SHALL be responsive and usable on screen widths from 375px (mobile) to 1920px (desktop).

---

### Requirement 13: Admin — Movie Management

**User Story:** As an Administrator, I want to add, edit, and remove movies from the catalog, so that the schedule reflects the current cinema offering.

#### Acceptance Criteria

1. WHEN an authenticated Administrator navigates to the Movies management page, THE Frontend SHALL display a list of all movies in the catalog.
2. THE Frontend SHALL render an "Add Movie" form with fields: title (max 255 characters), description (max 2000 characters), duration in minutes (1–600), genre (dropdown), and age category (dropdown with G, PG, PG_13, R, NC_17).
3. WHEN the Administrator submits a valid new movie, THE Frontend SHALL send a POST request to `/api/v1/schedule/admin/movies` with `{title, description, durationMin, genre, ageCategory}`.
4. WHEN the add movie API returns HTTP 201, THE Frontend SHALL display a success message and refresh the movie list.
5. THE Frontend SHALL render an "Edit Movie" form pre-filled with the selected movie's current data.
6. WHEN the Administrator submits valid movie edits, THE Frontend SHALL send a PUT request to `/api/v1/schedule/admin/movies/{id}` with the updated fields.
7. WHEN the Administrator requests movie removal, THE Frontend SHALL display a confirmation dialog, then send a DELETE request to `/api/v1/schedule/admin/movies/{id}`.
8. WHEN the delete API returns HTTP 204, THE Frontend SHALL remove the movie from the displayed list.
9. WHEN any admin movie API returns an error, THE Frontend SHALL display the backend error message (e.g., "active screenings exist") without navigating away.

---

### Requirement 14: Admin — Screening Management

**User Story:** As an Administrator, I want to schedule, edit, and remove screenings, so that customers can browse and book seats.

#### Acceptance Criteria

1. WHEN an authenticated Administrator navigates to the Screenings management page, THE Frontend SHALL display a list of all screenings with their movie title, hall, start time, and status.
2. THE Frontend SHALL render an "Add Screening" form with fields: movie (dropdown from catalog), cinema hall (dropdown), start time (datetime picker), end time (datetime picker), and base price.
3. WHEN the Administrator submits a valid new screening, THE Frontend SHALL send a POST request to `/api/v1/schedule/admin/screenings` with `{movieId, cinemaHallId, startTime, endTime, basePrice}`.
4. WHEN the add screening API returns HTTP 201, THE Frontend SHALL display a success message and refresh the screening list.
5. THE Frontend SHALL render an "Edit Screening" form pre-filled with the selected screening's data.
6. WHEN the Administrator submits valid screening edits, THE Frontend SHALL send a PUT request to `/api/v1/schedule/admin/screenings/{id}` with the updated fields.
7. WHEN the Administrator requests screening removal, THE Frontend SHALL display a confirmation dialog, then send a DELETE request to `/api/v1/schedule/admin/screenings/{id}`.
8. WHEN any screening operation returns a collision error, THE Frontend SHALL display the collision error message clearly indicating the time conflict.
9. WHEN the delete API returns HTTP 204, THE Frontend SHALL remove the screening from the displayed list.

---

### Requirement 15: Admin — Pricing and Discount Configuration

**User Story:** As an Administrator, I want to configure base prices for screenings and discount percentages per ticket type, so that pricing reflects the cinema's commercial policy.

#### Acceptance Criteria

1. THE Frontend SHALL render a "Set Price" interface accessible from each screening in the admin screening list.
2. WHEN the Administrator submits a new base price for a screening, THE Frontend SHALL send a PUT request to `/api/v1/schedule/admin/screenings/{id}/price` with `{basePrice}`.
3. WHEN the price update API returns HTTP 200, THE Frontend SHALL display a success message and update the displayed price.
4. THE Frontend SHALL render a Discount Configuration page listing all TicketTypes (NORMAL, STUDENT, SENIOR, CHILD) with their current discount fractions.
5. WHEN the Administrator updates a discount fraction for a TicketType, THE Frontend SHALL send a PUT request to `/api/v1/schedule/admin/discounts/{ticketType}` with `{fraction}`.
6. THE FormValidation SHALL validate that the discount fraction is a decimal value between 0.0 and 1.0 before submission.
7. WHEN the discount update API returns HTTP 200, THE Frontend SHALL display a success message and update the displayed discount value.
8. WHEN any pricing or discount API returns a validation error, THE Frontend SHALL display the backend error message indicating the allowed range.

---

### Requirement 16: Error Handling and Loading States

**User Story:** As a user, I want consistent feedback about loading states and errors, so that I understand the application state at all times.

#### Acceptance Criteria

1. WHILE any API request is in progress, THE Frontend SHALL display a loading indicator appropriate to the context (spinner, skeleton, or disabled button).
2. WHEN any API request fails with a network error (no response), THE Frontend SHALL display a generic "Connection failed. Please try again." message.
3. WHEN any API request returns HTTP 500, THE Frontend SHALL display a generic "An unexpected error occurred. Please try again later." message.
4. WHEN any API request returns HTTP 400 or 422 with a body containing an error message, THE Frontend SHALL display the specific error message from the backend response.
5. WHEN any API request returns HTTP 403, THE Frontend SHALL display a "You do not have permission to perform this action" message.
6. THE Frontend SHALL implement a global error boundary that catches unhandled JavaScript errors and displays a fallback UI instead of a blank screen.
