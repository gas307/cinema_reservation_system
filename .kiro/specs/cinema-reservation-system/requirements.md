# Requirements Document

## Introduction

This document defines the requirements for a **Cinema Ticket Reservation and Sales System** — a full-stack application that allows customers to browse the cinema schedule, select seats, make reservations, pay for tickets, and receive digital QR-code tickets. Administrators can manage the movie catalog, schedule screenings, configure pricing, and define discount policies.

The system is structured around five Bounded Contexts following Domain-Driven Design (DDD), Clean Architecture, and Hexagonal Architecture (Ports & Adapters):

1. **Booking Context** — reservations, tickets, QR codes
2. **Schedule Management Context** — movies, screenings, cinema halls, pricing
3. **Identity Context** — user registration, login, profile management, authentication tokens
4. **Payment Context** — payment creation, callbacks, status tracking, refunds (simulated Stripe integration)
5. **Notification Context** — in-app notifications, ticket availability, reservation status updates

All source code, variable names, database schemas, APIs, and comments must be written exclusively in **English**. The backend must be implemented in **Java**. The system must be deployable via **Docker/Docker-Compose**.

---

## Glossary

- **System**: The Cinema Ticket Reservation and Sales System as a whole.
- **Customer**: A registered and authenticated user who browses the schedule and purchases tickets.
- **Administrator**: A privileged user who manages the movie catalog, screenings, and pricing.
- **Schedule**: The collection of all planned screenings within a given period.
- **Screening**: A specific showing of a movie in a designated cinema hall at a specific date and time.
- **CinemaHall**: A physical auditorium identified by a name/number, containing a fixed layout of seats.
- **Seat**: A physical chair in a cinema hall, identified by row and number.
- **SeatLayout**: The arrangement of all seats within a CinemaHall.
- **Reservation**: A temporary hold on one or more seats for a Customer prior to payment, subject to a 15-minute timeout.
- **ReservationTimeout**: The 15-minute period after which an unpaid Reservation is automatically expired and seats are released.
- **Ticket**: A confirmed purchase record assigned to a Customer's account, containing a QR Code.
- **QRCode**: A unique graphical identifier embedded in a Ticket, generated after payment confirmation.
- **TicketType**: A category determining discount eligibility: Normal, Student, Senior, or Child.
- **BasePrice**: The standard price for a seat at a given Screening before discounts.
- **PricingPolicy**: A rule (Strategy pattern) that calculates the final price based on TicketType and BasePrice.
- **FinalPrice**: The total amount payable after applying all discounts for a given Reservation.
- **AuthToken**: A session key issued to a logged-in user.
- **InAppNotification**: A message displayed to the user inside the application (not via email).
- **DomainEvent**: A significant state change in the system (e.g., `ReservationCreated`) that triggers downstream actions.
- **Aggregate**: A cluster of domain objects treated as a single unit (e.g., Reservation with its ReservedSeats).
- **UserAccount**: A profile containing personal data, credentials, and reservation history.
- **PaymentGateway**: The simulated external payment operator (modelled after Stripe).
- **BookingContext**: The bounded context responsible for reservations and tickets.
- **ScheduleManagementContext**: The bounded context responsible for movies, screenings, and pricing.
- **IdentityContext**: The bounded context responsible for user accounts and authentication.
- **PaymentContext**: The bounded context responsible for payment processing.
- **NotificationContext**: The bounded context responsible for in-app notifications.

---

## Requirements

---

### Requirement 1: User Registration

**User Story:** As a visitor, I want to create an account, so that I can access reservation and ticket purchase features.

#### Acceptance Criteria

1. WHEN a visitor submits a registration form with a valid email address (conforming to RFC 5321 local-part + domain structure, maximum 254 characters) and a password that meets the PasswordPolicy (minimum 8 characters, maximum 128 characters, containing at least one uppercase letter, one lowercase letter, one digit, and one special character), THE IdentityContext SHALL create a new UserAccount and assign the default Customer role.
2. WHEN a visitor submits a registration form with an email address that already exists in the system, THE IdentityContext SHALL reject the request and return a descriptive error message indicating the email is already in use.
3. WHEN a visitor submits a registration form with an email address that does not conform to RFC 5321 local-part + domain structure or exceeds 254 characters, THE IdentityContext SHALL reject the request and return a descriptive validation error.
4. WHEN a visitor submits a registration form with a password shorter than 8 characters or longer than 128 characters or missing at least one uppercase letter, one lowercase letter, one digit, or one special character, THE IdentityContext SHALL reject the request and return a descriptive validation error.
5. THE IdentityContext SHALL store passwords exclusively as irreversible hashes using the PasswordHasherPort; plain-text passwords SHALL NOT be persisted at any point, including temporarily alongside the hash.
6. WHEN the PasswordHasherPort fails during registration, THE IdentityContext SHALL abort the UserAccount creation and return a descriptive error; no partial UserAccount record SHALL be persisted.
7. WHEN a new UserAccount is successfully created, THE NotificationContext SHALL register a welcome InAppNotification for the new user.

---

### Requirement 2: User Login and Authentication

**User Story:** As a registered user, I want to log in to my account, so that I can make reservations and view my tickets.

#### Acceptance Criteria

1. WHEN a user submits valid credentials (a registered email address and the matching password), THE IdentityContext SHALL verify the credentials against the stored PasswordHash using the PasswordHasherPort and issue a signed AuthToken containing the UserId and UserRole with a defined expiry time.
2. WHEN a user submits an email address that does not correspond to any UserAccount, THE IdentityContext SHALL return a generic authentication failure error (HTTP 401) without revealing whether the email exists in the system.
3. WHEN a user submits a correct email address but an incorrect password, THE IdentityContext SHALL return the same generic authentication failure error (HTTP 401) as criterion 2, with identical response body and timing characteristics.
4. WHILE a user holds a valid, non-expired AuthToken, THE System SHALL grant access to all Customer-level protected endpoints without requiring re-authentication.
5. WHEN an AuthToken has expired or its signature is invalid, THE System SHALL reject the request with HTTP 401 and return an authentication error; the protected resource SHALL NOT be returned.
6. THE IdentityContext SHALL provide a VerifyUserAccessUseCase that validates the AuthToken signature and expiry, extracts the UserId and UserRole, and confirms the user has the required role for the requested action; IF the role is insufficient, THE IdentityContext SHALL return HTTP 403.

---

### Requirement 3: User Profile Management

**User Story:** As a logged-in Customer, I want to update my personal information and change my password, so that my account details remain accurate and secure.

#### Acceptance Criteria

1. WHEN an authenticated Customer submits updated profile data containing a non-empty first name (maximum 100 characters) and a non-empty last name (maximum 100 characters), THE IdentityContext SHALL persist the changes to the UserAccount.
2. IF an authenticated Customer submits updated profile data with an empty first name or an empty last name or a value exceeding 100 characters, THEN THE IdentityContext SHALL reject the request and return a descriptive validation error; the UserAccount SHALL remain unchanged.
3. WHEN an authenticated Customer submits a password change request with the correct current password and a new password that meets the PasswordPolicy (minimum 8 characters, maximum 128 characters, at least one uppercase letter, one lowercase letter, one digit, and one special character), THE IdentityContext SHALL hash the new password using the PasswordHasherPort and persist it.
4. IF an authenticated Customer submits a password change request with an incorrect current password, THEN THE IdentityContext SHALL reject the request and return a descriptive error; the stored password hash SHALL remain unchanged.
5. IF an authenticated Customer submits a password change request with a new password that does not meet the PasswordPolicy, THEN THE IdentityContext SHALL reject the request and return a descriptive validation error; the stored password hash SHALL remain unchanged.
6. WHEN an authenticated Customer successfully changes profile data, THE NotificationContext SHALL register a security InAppNotification informing the user of the account change.
7. WHEN an authenticated Customer successfully changes their password, THE NotificationContext SHALL register a security InAppNotification confirming the password update.

---

### Requirement 4: Movie Catalog Management (Admin)

**User Story:** As an Administrator, I want to add, edit, and remove movies from the catalog, so that the schedule reflects the current cinema offering.

#### Acceptance Criteria

1. WHEN an authenticated Administrator submits a new movie with a non-empty title (maximum 255 characters), a non-empty description (maximum 2000 characters), a duration in whole minutes between 1 and 600, a genre from the defined genre enumeration, and an age category from the defined age category enumeration, THE ScheduleManagementContext SHALL persist the movie to the catalog.
2. IF an authenticated Administrator submits a new movie with any required field missing, empty, or outside the defined bounds, THEN THE ScheduleManagementContext SHALL reject the request and return a descriptive validation error identifying the invalid field; no movie record SHALL be persisted.
3. WHEN an authenticated Administrator submits an edit for an existing movie with all fields valid per the bounds in criterion 1, THE ScheduleManagementContext SHALL update the movie's title, description, duration, genre, or age category as specified.
4. IF an authenticated Administrator submits an edit for a movie that does not exist, THEN THE ScheduleManagementContext SHALL return a descriptive not-found error; no changes SHALL be persisted.
5. IF an authenticated Administrator submits an edit with any field outside the defined bounds, THEN THE ScheduleManagementContext SHALL reject the request and return a descriptive validation error; the existing movie record SHALL remain unchanged.
6. WHEN an authenticated Administrator requests removal of a movie that has no future active Screenings, THE ScheduleManagementContext SHALL mark the movie as inactive.
7. IF an authenticated Administrator requests removal of a movie that has one or more future active Screenings, THEN THE ScheduleManagementContext SHALL reject the request and return a descriptive error indicating active screenings exist; the movie record SHALL remain unchanged.
8. IF an authenticated Administrator requests removal of a movie that does not exist, THEN THE ScheduleManagementContext SHALL return a descriptive not-found error.

---

### Requirement 5: Screening Scheduling (Admin)

**User Story:** As an Administrator, I want to schedule screenings by assigning movies to cinema halls at specific times, so that customers can browse and book seats.

#### Acceptance Criteria

1. WHEN an authenticated Administrator creates a new Screening with a movie that exists and is not inactive, a CinemaHall that exists in the repository, a start time that is in the future, and a BasePrice in the range 0.01–9999.99, THE ScheduleManagementContext SHALL persist the Screening to the schedule.
2. IF an authenticated Administrator creates a Screening whose time interval [startTime, startTime + movie duration) overlaps with an existing non-cancelled Screening in the same CinemaHall, THEN THE ScheduleManagementContext SHALL reject the request and return a descriptive collision error; no Screening SHALL be persisted.
3. WHEN an authenticated Administrator edits a Screening's date, time, or CinemaHall, THE ScheduleManagementContext SHALL re-validate the new time slot against the ScreeningCollisionPolicy before persisting the change; IF a collision is detected, THE ScheduleManagementContext SHALL reject the request and return a descriptive collision error.
4. WHEN an authenticated Administrator requests removal of a Screening that has no active Reservations or sold Tickets, THE ScheduleManagementContext SHALL mark the Screening as Cancelled.
5. IF an authenticated Administrator requests removal of a Screening that has active Reservations or sold Tickets, THEN THE ScheduleManagementContext SHALL reject the request and return a descriptive error; the Screening status SHALL remain unchanged.
6. THE ScheduleManagementContext SHALL expose a GetScheduleUseCase that returns Screenings filterable by date, movie title, and genre; multiple filters SHALL be applied as a logical AND combination.
7. THE ScheduleManagementContext SHALL expose a GetScreeningDetailsUseCase that returns the movie data, CinemaHall data, SeatLayout, and BasePrice for a given Screening.
8. IF a GetScreeningDetailsUseCase request references a ScreeningId that does not exist, THEN THE ScheduleManagementContext SHALL return a descriptive not-found error.

---

### Requirement 6: Base Price and Discount Configuration (Admin)

**User Story:** As an Administrator, I want to set base prices for screenings and configure discount percentages per ticket type, so that pricing reflects the cinema's commercial policy.

#### Acceptance Criteria

1. WHEN an authenticated Administrator sets a BasePrice for a Screening with a monetary amount in the range 0.01–999,999,999.99, THE ScheduleManagementContext SHALL persist the new BasePrice for that Screening.
2. WHEN an unauthenticated request attempts to set a BasePrice, THE ScheduleManagementContext SHALL reject the request with an authentication error (HTTP 401) before performing any price validation.
3. IF an authenticated Administrator sets a BasePrice with a monetary amount less than or equal to zero or greater than 999,999,999.99, THEN THE ScheduleManagementContext SHALL reject the request and return a validation error specifying the allowed range; the existing BasePrice SHALL remain unchanged.
4. WHEN an authenticated Administrator configures a discount percentage for a TicketType (Normal, Student, Senior, Child) as a decimal fraction between 0.0 and 1.0 inclusive, THE ScheduleManagementContext SHALL persist the discount rule.
5. IF an authenticated Administrator configures a discount percentage for a TicketType with a value outside the range 0.0–1.0, THEN THE ScheduleManagementContext SHALL reject the request and return a validation error specifying the allowed range; the existing discount rule SHALL remain unchanged.
6. WHEN the PricingPolicy is invoked to calculate the FinalPrice for a given Seat, THE PricingPolicy SHALL return the result of multiplying the Screening's BasePrice by (1 minus the decimal discount fraction) associated with the assigned TicketType, rounded to two decimal places.

---

### Requirement 7: Schedule Browsing (Customer)

**User Story:** As a Customer, I want to browse the cinema schedule and filter by date, title, or genre, so that I can find a screening I want to attend.

#### Acceptance Criteria

1. THE ScheduleManagementContext SHALL return a list of all Screenings whose status is not Cancelled and whose scheduled start time is after the current moment when no filter is applied.
2. WHEN a Customer applies a date filter, THE ScheduleManagementContext SHALL return only Screenings whose scheduled start time falls on the specified calendar date.
3. WHEN a Customer applies a title filter, THE ScheduleManagementContext SHALL return only Screenings for movies whose title contains the specified search string (case-insensitive).
4. WHEN a Customer applies a genre filter, THE ScheduleManagementContext SHALL return only Screenings for movies whose genre exactly matches the specified genre value.
5. WHEN a Customer applies two or more filters simultaneously, THE ScheduleManagementContext SHALL return only Screenings that satisfy all specified filters (logical AND).
6. IF no Screenings match the applied filter criteria, THEN THE ScheduleManagementContext SHALL return an empty list without an error.
7. WHEN a Customer selects a specific Screening, THE ScheduleManagementContext SHALL return the Screening details including the movie title, scheduled start time, cinema hall identifier, base price, and the SeatLayout showing each Seat's availability status (Available or Occupied).

---

### Requirement 8: Seat Selection and Reservation Creation

**User Story:** As a Customer, I want to select available seats and assign a ticket type to each seat, so that I can create a reservation for a screening.

#### Acceptance Criteria

1. WHEN an authenticated Customer selects one or more Available seats for a Screening and assigns a TicketType to each selected Seat, THE BookingContext SHALL verify that all selected Seats are Available.
2. WHEN all selected Seats are Available, THE BookingContext SHALL calculate the FinalPrice for each Seat using the PricingPolicy and return the total FinalPrice to the Customer before confirmation.
3. WHEN the Customer confirms the Reservation, THE BookingContext SHALL create a Reservation aggregate with status `Pending`, block all selected Seats, and record the creation timestamp; if any part of this operation fails, no Reservation SHALL be persisted and no Seats SHALL be blocked.
4. WHEN the Reservation is created with status `Pending`, THE BookingContext SHALL record the ReservationTimeout as the creation timestamp plus exactly 15 minutes; WHEN the current system time provided by the ClockPort exceeds the ReservationTimeout, THE BookingContext SHALL transition the Reservation to `Expired` and release all associated Seats back to Available.
5. IF any of the selected Seats is already Occupied at the moment of Reservation creation (including concurrent requests), THEN THE BookingContext SHALL reject the entire request and return a descriptive error identifying the unavailable seats; no Reservation SHALL be persisted and no Seats SHALL be blocked.
6. WHEN a Reservation is successfully created, THE BookingContext SHALL emit a `ReservationCreated` DomainEvent and return the Reservation details including the ReservationId, FinalPrice, and the data required to initiate payment.
7. WHEN an authenticated Customer requests the details of a Reservation they own, THE BookingContext SHALL return the full Reservation details including status, selected seats, TicketTypes, and FinalPrice.
8. IF an unauthenticated request attempts to create a Reservation, THEN THE BookingContext SHALL reject the request with HTTP 401 before performing any seat availability check.

---

### Requirement 9: Reservation Expiration

**User Story:** As the System, I want to automatically expire unpaid reservations after 15 minutes, so that seats are released for other customers.

#### Acceptance Criteria

1. WHEN the ExpireReservationsUseCase is invoked (at intervals not exceeding 60 seconds), THE BookingContext SHALL identify all Reservations with status `Pending` whose creation timestamp plus 15 minutes is earlier than the current system time provided by the ClockPort.
2. WHEN an expired Reservation is identified, THE BookingContext SHALL atomically change its status to `Expired` and release all associated Seats back to Available; both the status change and seat release SHALL be persisted together or not at all.
3. WHEN a Reservation is expired, THE BookingContext SHALL emit a `ReservationExpired` DomainEvent.
4. WHEN a `ReservationExpired` DomainEvent is emitted, THE NotificationContext SHALL register an InAppNotification informing the Customer that their Reservation has expired and seats have been released; a failure to register the notification SHALL NOT affect the expiration outcome.

---

### Requirement 10: Reservation Cancellation by Customer

**User Story:** As a Customer, I want to cancel my pending reservation, so that I can release the seats if I change my mind.

#### Acceptance Criteria

1. WHEN an authenticated Customer requests cancellation of their own Reservation with status `Pending`, THE BookingContext SHALL change the Reservation status to `Cancelled` and release all associated Seats back to Available.
2. IF an authenticated Customer requests cancellation of a Reservation that does not belong to them, THEN THE BookingContext SHALL reject the request and return an authorization error (HTTP 403); the Reservation status SHALL remain unchanged.
3. IF an authenticated Customer requests cancellation of a Reservation with status `Confirmed` or `Expired`, THEN THE BookingContext SHALL reject the cancellation request and return a descriptive error indicating the Reservation cannot be cancelled in its current status; the Reservation status SHALL remain unchanged.
4. IF an authenticated Customer requests cancellation of a ReservationId that does not exist, THEN THE BookingContext SHALL return a descriptive not-found error (HTTP 404).
5. WHEN a Reservation is cancelled, THE BookingContext SHALL emit a `ReservationCancelled` DomainEvent.
6. WHEN a `ReservationCancelled` DomainEvent is emitted, THE NotificationContext SHALL register an InAppNotification informing the Customer that their Reservation has been cancelled.

---

### Requirement 11: Payment Processing

**User Story:** As a Customer, I want to pay for my reservation, so that my seats are confirmed and I receive a ticket.

#### Acceptance Criteria

1. WHEN the BookingContext initiates payment for a Reservation with status `Pending`, THE PaymentContext SHALL create a Payment aggregate with status `Pending`, transmit the ReservationId, UserId, and FinalPrice to the PaymentGatewayPort, and return a payment link or transaction identifier to the caller.
2. WHEN the PaymentGateway sends a callback containing a matching ReservationId and a status of `success`, THE PaymentContext SHALL change the Payment status to `Accepted`, emit a `PaymentAccepted` DomainEvent, and notify the BookingContext via the BookingConfirmationPort.
3. IF the PaymentGateway sends a callback with a ReservationId that does not match any existing Payment, THEN THE PaymentContext SHALL reject the callback and return an error without changing any Payment status.
4. WHEN the PaymentGateway sends a failure callback, THE PaymentContext SHALL change the Payment status to `Rejected`, emit a `PaymentRejected` DomainEvent, and notify the NotificationContext of the payment failure.
5. WHEN a Customer requests the current status of a Payment, THE PaymentContext SHALL return one of the following statuses: `Pending`, `Accepted`, `Rejected`, or `Cancelled`.
6. WHEN a Customer requests cancellation of a Payment with status `Pending`, THE PaymentContext SHALL change the Payment status to `Cancelled`.
7. IF a Customer requests cancellation of a Payment whose status is not `Pending`, THEN THE PaymentContext SHALL reject the request and return a descriptive error indicating the Payment cannot be cancelled in its current status.
8. WHEN a Customer requests a refund for a Payment with status `Accepted` and the PaymentGatewayPort confirms successful refund processing, THE PaymentContext SHALL record the refund information and change the Payment status to `Refunded`.
9. IF the PaymentGatewayPort returns a failure response to a refund request, THEN THE PaymentContext SHALL return a descriptive error and leave the Payment status unchanged.
10. WHEN a `PaymentAccepted` DomainEvent is emitted, THE NotificationContext SHALL register an InAppNotification confirming the successful payment to the Customer.
11. WHEN a `PaymentRejected` DomainEvent is emitted, THE NotificationContext SHALL register an InAppNotification informing the Customer of the payment failure.

---

### Requirement 12: Ticket Generation and QR Code

**User Story:** As a Customer, I want to receive a digital ticket with a QR code after successful payment, so that I can present it at the cinema entrance.

#### Acceptance Criteria

1. WHEN the BookingContext receives confirmation of an `Accepted` payment via the BookingConfirmationPort, THE BookingContext SHALL change the Reservation status to `Confirmed` and create a Ticket aggregate.
2. WHEN the Ticket aggregate is created, THE BookingContext SHALL invoke the QRCodeGeneratorPort to generate a unique QRCode linked to the TicketId and ReservationId.
3. WHEN the Ticket and QRCode are generated successfully, THE BookingContext SHALL persist the Ticket via the TicketRepositoryPort and emit a `TicketGenerated` DomainEvent.
4. IF Ticket persistence fails, THE BookingContext SHALL NOT emit a `TicketGenerated` DomainEvent; the Reservation SHALL remain in `Confirmed` status.
5. IF the QRCodeGeneratorPort fails to generate a QRCode, THE BookingContext SHALL NOT emit a `TicketGenerated` DomainEvent; the Reservation SHALL remain in `Confirmed` status and the failure SHALL be logged for retry.
6. WHEN a `TicketGenerated` DomainEvent is emitted, THE NotificationContext SHALL register an InAppNotification informing the Customer that their Ticket is ready and available in the "My Tickets" panel.
7. THE BookingContext SHALL expose a GetUserTicketsUseCase that returns all Tickets associated with the authenticated Customer's UserId, including the QRCode data for each Ticket; WHEN a Customer has no Tickets, THE BookingContext SHALL return an empty list.
8. THE System SHALL allow the Customer to download the Ticket as a PNG image file containing the QRCode from the "My Tickets" panel.
9. WHEN a `TicketGenerated` DomainEvent is emitted and the Ticket is persisted and accessible, THE BookingContext SHALL emit a `TicketAvailable` DomainEvent.

---

### Requirement 13: My Tickets Panel

**User Story:** As a Customer, I want a central panel showing all my tickets and reservation history, so that I can access my purchases at any time.

#### Acceptance Criteria

1. WHEN an authenticated Customer accesses the "My Tickets" panel, THE BookingContext SHALL return all Tickets with status `Confirmed` associated with the Customer's UserId, ordered by Screening date descending; WHEN a Customer has no Confirmed Tickets, THE BookingContext SHALL return an empty list.
2. WHEN an authenticated Customer views a Ticket in the panel, THE System SHALL display the movie title, Screening date and time, CinemaHall name, seat row and number, TicketType, FinalPrice, and the QRCode.
3. WHEN an authenticated Customer requests to download a Ticket, THE System SHALL provide the QRCode as a PNG image file directly from the Ticket view.
4. IF the Ticket data fails to load, THE System SHALL display a descriptive error message to the Customer without crashing the panel.

---

### Requirement 14: In-App Notification History

**User Story:** As a Customer, I want to view my notification history inside the application, so that I can review past system messages.

#### Acceptance Criteria

1. WHEN an authenticated Customer requests their notification history, THE NotificationContext SHALL return up to 100 InAppNotifications associated with the Customer's UserId, ordered by creation date descending; WHEN a Customer has no notifications, THE NotificationContext SHALL return an empty list.
2. THE NotificationContext SHALL assign every new InAppNotification an initial status of `Unread` and track the read/unread status of each InAppNotification per Customer.
3. WHEN a Customer explicitly marks an InAppNotification as read, THE NotificationContext SHALL update the notification status to `Read`; the read status SHALL NOT be changed automatically by the system.
4. IF a Customer attempts to mark an InAppNotification as read that does not belong to them, THEN THE NotificationContext SHALL reject the request and return an authorization error (HTTP 403); the notification status SHALL remain unchanged.

---

### Requirement 15: Domain Events and Event-Driven Communication

**User Story:** As the System, I want all significant state changes to be communicated via domain events, so that bounded contexts remain decoupled and reactive.

#### Acceptance Criteria

1. THE BookingContext SHALL emit the following DomainEvents: `ReservationCreated`, `ReservationCancelled`, `ReservationExpired`, `ReservationConfirmed`, `TicketGenerated`, `TicketAvailable`.
2. THE PaymentContext SHALL emit the following DomainEvents: `PaymentCreated`, `PaymentAccepted`, `PaymentRejected`.
3. THE ScheduleManagementContext SHALL emit the following DomainEvents: `ScreeningCreated`, `ScreeningCancelled`.
4. THE IdentityContext SHALL emit the following DomainEvents: `UserRegistered`, `PasswordChanged`.
5. THE NotificationContext SHALL emit the following DomainEvents: `NotificationRegistered`.
6. THE System SHALL maintain an always-active event delivery infrastructure so that bounded contexts remain decoupled regardless of current event activity.
7. WHEN a DomainEvent is emitted by one bounded context, THE System SHALL deliver it to all subscribing bounded contexts without requiring direct coupling between the emitting and receiving contexts.
8. IF delivery of a DomainEvent to a subscribing bounded context fails, THEN THE System SHALL retry delivery at least 3 times before moving the undeliverable event to a dead-letter store, and SHALL preserve the original event payload in the dead-letter store without modification.

---

### Requirement 16: Hexagonal Architecture and Clean Architecture Constraints

**User Story:** As a developer, I want the system to strictly follow Hexagonal Architecture and Clean Architecture, so that domain logic is isolated from infrastructure concerns.

#### Acceptance Criteria

1. THE System's domain and application layers SHALL reference only Port interfaces (not concrete Adapter implementations); no import of framework, database, or external service classes SHALL appear in any domain or application layer class.
2. THE System SHALL implement all external integrations as Adapters that implement the corresponding Port interfaces, including: database access (all RepositoryPort implementations), payment gateway (PaymentGatewayPort), QR code generation (QRCodeGeneratorPort), notification delivery (InAppNotificationPort), password hashing (PasswordHasherPort), token management (TokenProviderPort), and system time (ClockPort).
3. THE BookingContext SHALL expose the following input Ports: `CreateReservationUseCase`, `CancelReservationUseCase`, `GetReservationDetailsUseCase`, `GetUserTicketsUseCase`, `ConfirmReservationPaymentUseCase`, `ExpireReservationsUseCase`.
4. THE ScheduleManagementContext SHALL expose the following input Ports: `AddMovieUseCase`, `EditMovieUseCase`, `RemoveMovieUseCase`, `AddScreeningUseCase`, `EditScreeningUseCase`, `RemoveScreeningUseCase`, `SetScreeningPriceUseCase`, `GetScheduleUseCase`, `GetScreeningDetailsUseCase`.
5. THE IdentityContext SHALL expose the following input Ports: `RegisterUserUseCase`, `LoginUserUseCase`, `UpdateProfileUseCase`, `ChangePasswordUseCase`, `GetUserAccountUseCase`, `VerifyUserAccessUseCase`.
6. THE PaymentContext SHALL expose the following input Ports: `CreatePaymentUseCase`, `HandlePaymentCallbackUseCase`, `GetPaymentStatusUseCase`, `CancelPaymentUseCase`, `RefundPaymentUseCase`.
7. THE NotificationContext SHALL expose the following input Ports: `NotifyTicketReadyUseCase`, `RegisterPaymentConfirmationUseCase`, `NotifyReservationCancelledUseCase`, `NotifyReservationExpiredUseCase`, `GetNotificationHistoryUseCase`.
8. THE BookingContext, ScheduleManagementContext, PaymentContext, and NotificationContext SHALL each implement a `ClockPort` that provides the current system time, so that system time can be injected and controlled during testing.
9. THE System SHALL define output Ports for each bounded context covering all repository and external service interactions; no bounded context SHALL directly instantiate or call a concrete infrastructure class from within the domain or application layer.

---

### Requirement 17: Data Serialization and Parsing

**User Story:** As a developer, I want all data transferred between layers and contexts to be serialized and deserialized reliably, so that no data is lost or corrupted in transit.

#### Acceptance Criteria

1. THE System SHALL use JSON as the canonical serialization format for all inter-context communication DTOs and API responses.
2. WHEN a DTO is serialized to JSON and then deserialized back to the same DTO type, THE System SHALL produce an object whose fields are equal to the original (round-trip property); equality is defined as all non-null fields having identical values and all null fields remaining null.
3. WHEN an invalid or malformed JSON payload (i.e., not parseable as JSON) is received at any API endpoint, THE System SHALL return a parse error with HTTP status 400 and a body identifying the location of the parse failure.
4. WHEN a syntactically valid JSON payload that does not conform to the expected schema (e.g., missing required fields, wrong field types) is received at any API endpoint, THE System SHALL return a validation error with HTTP status 422 and a body listing all schema violations.
5. WHEN a domain Value Object is serialized to JSON, THE System SHALL produce a human-readable representation using a consistent field naming convention (camelCase); WHEN that JSON is deserialized back to the same Value Object type, THE System SHALL produce an object equivalent to the original.
6. FOR ALL valid domain Value Objects, serializing then deserializing SHALL produce an equivalent object (round-trip property).

---

### Requirement 18: Deployment and Infrastructure

**User Story:** As a developer, I want the entire system to be runnable via Docker Compose, so that the development and testing environment is reproducible and self-contained.

#### Acceptance Criteria

1. THE System SHALL provide a `docker-compose.yml` file that starts all required services: the Java backend, the frontend application, and the database.
2. WHEN `docker-compose up` is executed, THE System SHALL start all services in dependency order (database before backend, backend before frontend) and make the application accessible within 120 seconds without manual configuration steps.
3. THE System SHALL use environment variables for all configurable parameters including at minimum: database host, database port, database name, database username, database password, payment gateway API key, JWT secret, backend port, and frontend port; no secrets SHALL be hard-coded in source files or the docker-compose.yml.
4. THE System SHALL expose the Java backend REST API on port 8080 (configurable via environment variable) and the frontend application on port 3000 (configurable via environment variable).
5. THE System SHALL define health check endpoints for the backend service so that Docker Compose can verify service readiness before dependent services start.
6. THE System SHALL include a `.env.example` file listing all required environment variables with placeholder values and descriptions.
