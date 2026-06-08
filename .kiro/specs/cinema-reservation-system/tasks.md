# Implementation Plan: Cinema Reservation System

## Overview

Implementation follows **TDD (Red-Green-Refactor)** strictly: every implementation sub-task is preceded by a test-writing sub-task. The order respects hexagonal architecture dependency rules — shared infrastructure first, then domain layers, then application services, then adapters, then REST controllers, and finally Docker/deployment wiring.

Technology stack: Java 21, Spring Boot 3.3, Maven, PostgreSQL 16, Flyway, jqwik 1.8 (PBT), JUnit 5 + Mockito (unit), Testcontainers 1.19 (integration), ArchUnit 1.3 (architecture).

---

## Tasks

- [x] 1. Bootstrap project structure and shared infrastructure
  - Create Maven multi-module project skeleton under `backend/` with `pom.xml` declaring Java 21, Spring Boot 3.3, and all required dependencies (jqwik, JUnit 5, Mockito, Testcontainers, ArchUnit, Flyway, Spring Data JPA, Spring Security, JJWT, ZXing, Jackson, SpringDoc OpenAPI)
  - Create base package `com.cinema` with sub-packages for each bounded context: `booking`, `schedule`, `identity`, `payment`, `notification`, `shared`
  - Create `shared/domain/` with `Money` value object (BigDecimal amount + Currency), `ClockPort` interface, and `SystemClock` adapter
  - Create `shared/infrastructure/` with `SpringEventPublisher` adapter wrapping `ApplicationEventPublisher`
  - Create `shared/domain/DomainException` hierarchy: `ValidationException`, `NotFoundException`, `AuthorizationException`, `ConflictException`, `InfrastructureException` and their sub-types
  - Create global `GlobalExceptionHandler` (`@RestControllerAdvice`) mapping each exception type to the correct HTTP status and error envelope JSON
  - _Requirements: 16.1, 16.2, 17.1, 17.3, 17.4_

  - [x] 1.1 Write ArchUnit architecture tests
    - Create `src/test/java/com/cinema/shared/ArchitectureTest.java` with ArchUnit rules: domain layer has no Spring/JPA/infrastructure imports; application layer has no infrastructure imports; all port implementations reside in infrastructure packages
    - _Requirements: 16.1, 16.2_

  - [x] 1.2 Implement project skeleton and shared domain
    - Implement Maven `pom.xml`, package structure, `Money`, `ClockPort`, `SystemClock`, `DomainException` hierarchy, `GlobalExceptionHandler`
    - Verify `ArchitectureTest` passes (green)
    - _Requirements: 16.1, 16.2, 17.3, 17.4_

  - [ ]* 1.3 Write property test for Money value object
    - **Property 14 (partial): Money arithmetic preserves scale**
    - Verify that `Money` constructed from any valid `BigDecimal` always stores exactly 2 decimal places
    - _Requirements: 6.6_

- [x] 2. Database schema and Flyway migrations
  - Create Flyway migration scripts under `backend/src/main/resources/db/migration/`
  - `V1__create_identity_schema.sql` — `identity.user_accounts` table with indexes
  - `V2__create_schedule_schema.sql` — `schedule.movies`, `schedule.cinema_halls`, `schedule.seats`, `schedule.screenings`, `schedule.discount_rules` tables with indexes and constraints
  - `V3__create_booking_schema.sql` — `booking.reservations`, `booking.reserved_seats` (with partial unique index for active seat locking), `booking.tickets`, `booking.ticket_seats` tables
  - `V4__create_payment_schema.sql` — `payment.payments`, `payment.payment_transactions` tables
  - `V5__create_notification_schema.sql` — `notification.notifications`, `notification.notification_templates` tables
  - `V6__seed_discount_rules.sql` — insert default discount rules (NORMAL=0.0, STUDENT=0.2, SENIOR=0.15, CHILD=0.25)
  - Configure `application.yml` with Flyway, datasource, JPA, and Spring Security settings
  - _Requirements: 18.1, 18.3_

  - [x] 2.1 Write Flyway migration integration test
    - Create `FlywayMigrationIntegrationTest` using Testcontainers PostgreSQL 16; assert all migrations apply cleanly and all expected tables/indexes exist
    - _Requirements: 18.1_

  - [x] 2.2 Implement Flyway migration scripts and application configuration
    - Write all six migration SQL files and `application.yml`; verify `FlywayMigrationIntegrationTest` passes
    - _Requirements: 18.1, 18.3_

- [x] 3. Identity Context — domain layer
  - Implement value objects: `UserId`, `Email` (RFC 5321 validation, max 254), `PasswordHash`, `PlainPassword`, `FirstName` (non-empty, max 100), `LastName` (non-empty, max 100), `UserRole` enum, `AuthToken`
  - Implement `UserAccount` aggregate with factory method and `changePassword` / `updateProfile` domain methods
  - Implement domain services: `PasswordPolicy` (8–128 chars, uppercase, lowercase, digit, special char), `UserRegistrationPolicy`, `AuthenticationPolicy`
  - Implement domain events: `UserRegistered`, `PasswordChanged`
  - _Requirements: 1.1, 1.3, 1.4, 1.5, 2.1, 3.1, 3.3_

  - [x] 3.1 Write unit tests for Identity domain value objects and policies (RED)
    - `EmailValidationTest` — valid/invalid RFC 5321 emails, boundary lengths
    - `PasswordPolicyTest` — boundary values: 7 chars (fail), 8 chars (pass), 128 chars (pass), 129 chars (fail), missing char classes
    - `UserAccountTest` — aggregate state transitions, `changePassword` rejects wrong current password
    - _Requirements: 1.1, 1.3, 1.4, 3.3, 3.4_

  - [ ]* 3.2 Write property test for email and password validation (PBT)
    - **Property 3: Invalid email or password is always rejected**
    - Use jqwik `@ForAll` to generate arbitrary strings; assert that only RFC 5321-compliant emails ≤254 chars pass `Email` construction; assert that only passwords satisfying all four character-class rules and length bounds pass `PasswordPolicy`
    - `// Feature: cinema-reservation-system, Property 3`
    - _Requirements: 1.3, 1.4_

  - [x] 3.3 Implement Identity domain layer
    - Write all value objects, `UserAccount` aggregate, domain services, and domain events; verify all unit and property tests pass (GREEN → REFACTOR)
    - _Requirements: 1.1, 1.3, 1.4, 1.5, 2.1, 3.1, 3.3_

- [x] 4. Identity Context — application layer (ports and services)
  - Define output ports: `UserRepositoryPort`, `PasswordHasherPort`, `TokenProviderPort`, `NotificationRequestPort` (identity)
  - Define input ports (use case interfaces): `RegisterUserUseCase`, `LoginUserUseCase`, `UpdateProfileUseCase`, `ChangePasswordUseCase`, `GetUserAccountUseCase`, `VerifyUserAccessUseCase`
  - Implement application services: `UserAccountApplicationService`, `AuthenticationApplicationService`
  - _Requirements: 1.1, 1.2, 1.5, 1.6, 2.1–2.6, 3.1–3.7, 16.5_

  - [x] 4.1 Write unit tests for Identity application services (RED)
    - `RegisterUserServiceTest` — happy path creates account; duplicate email rejected; hashing failure aborts creation (req 1.6); welcome notification triggered (req 1.7)
    - `LoginUserServiceTest` — valid credentials return token; unknown email returns 401; wrong password returns same 401 (req 2.2, 2.3)
    - `UpdateProfileServiceTest` — valid update persists; empty name rejected; security notification triggered (req 3.6)
    - `ChangePasswordServiceTest` — correct current password + valid new password updates hash; wrong current password rejected; new password violating policy rejected; security notification triggered (req 3.7)
    - `VerifyUserAccessServiceTest` — valid token + matching role grants access; insufficient role returns 403; expired/invalid token returns 401
    - All tests use Mockito mocks for all output ports
    - _Requirements: 1.1, 1.2, 1.5, 1.6, 1.7, 2.1–2.6, 3.1–3.7, 16.5_

  - [ ]* 4.2 Write property test for registration (PBT)
    - **Property 1: Valid registration always creates a UserAccount**
    - **Property 2: Duplicate email registration is always rejected**
    - Use jqwik to generate valid email+password pairs; assert `RegisterUserUseCase` always creates account; assert second call with same email always throws
    - `// Feature: cinema-reservation-system, Property 1`
    - `// Feature: cinema-reservation-system, Property 2`
    - _Requirements: 1.1, 1.2_

  - [x] 4.3 Implement Identity application services
    - Write `UserAccountApplicationService` and `AuthenticationApplicationService`; verify all unit and property tests pass
    - _Requirements: 1.1, 1.2, 1.5, 1.6, 1.7, 2.1–2.6, 3.1–3.7, 16.5_

- [x] 5. Identity Context — infrastructure adapters
  - Implement `UserJpaRepository` (Spring Data JPA) and `UserRepositoryAdapter` implementing `UserRepositoryPort`
  - Implement `BCryptPasswordHasherAdapter` implementing `PasswordHasherPort` using Spring Security BCrypt
  - Implement `JwtTokenProviderAdapter` implementing `TokenProviderPort` using JJWT 0.12 (sign with HS256, embed UserId + UserRole, validate expiry and signature)
  - Implement `IdentityNotificationAdapter` implementing `NotificationRequestPort` (identity) — publishes Spring application events consumed by NotificationContext
  - Create JPA entity `UserAccountJpaEntity` with mapping to/from `UserAccount` aggregate
  - _Requirements: 1.5, 2.1, 2.4, 2.5, 16.2_

  - [x] 5.1 Write integration tests for Identity infrastructure adapters (RED)
    - `UserRepositoryIntegrationTest` — save/findById/findByEmail/existsByEmail using Testcontainers PostgreSQL
    - `BCryptPasswordHasherAdapterTest` — hash is irreversible (not equal to plain text); verify returns true for correct password, false for wrong
    - `JwtTokenProviderAdapterTest` — generated token contains correct UserId and UserRole; expired token throws; tampered signature throws
    - _Requirements: 1.5, 2.1, 2.4, 2.5_

  - [x] 5.2 Implement Identity infrastructure adapters
    - Write all adapters and JPA entities; verify integration tests pass
    - _Requirements: 1.5, 2.1, 2.4, 2.5, 16.2_

  - [ ]* 5.3 Write property test for login token correctness (PBT)
    - **Property 4: Successful login always returns a valid AuthToken**
    - **Property 5: Token verification correctly enforces role-based access**
    - Use jqwik to generate valid credentials; assert token always contains correct UserId and UserRole; assert role enforcement is correct for all role combinations
    - `// Feature: cinema-reservation-system, Property 4`
    - `// Feature: cinema-reservation-system, Property 5`
    - _Requirements: 2.1, 2.4, 2.5, 2.6_

- [x] 6. Identity Context — REST controllers and Spring Security configuration
  - Configure Spring Security filter chain: JWT filter extracts and validates `Authorization: Bearer` header using `VerifyUserAccessUseCase`; public endpoints: `/api/v1/identity/register`, `/api/v1/identity/login`, `/actuator/health`
  - Implement `IdentityController` with endpoints: `POST /api/v1/identity/register`, `POST /api/v1/identity/login`, `GET /api/v1/identity/profile`, `PUT /api/v1/identity/profile`, `PUT /api/v1/identity/profile/password`
  - Create request/response DTOs with Jakarta Bean Validation annotations; configure Jackson for camelCase
  - _Requirements: 1.1–1.7, 2.1–2.6, 3.1–3.7, 17.1, 17.3, 17.4_

  - [x] 6.1 Write controller slice tests for Identity REST endpoints (RED)
    - Use `@WebMvcTest` + Mockito for use case mocks
    - `POST /register` — 201 on valid input; 422 on invalid email; 422 on weak password; 409 on duplicate email
    - `POST /login` — 200 + token on valid credentials; 401 on unknown email; 401 on wrong password
    - `PUT /profile` — 200 on valid update; 422 on empty name; 401 without token; 403 with wrong role
    - `PUT /profile/password` — 200 on valid change; 422 on policy violation; 400 on wrong current password
    - `POST /register` with malformed JSON — 400; missing required field — 422
    - _Requirements: 1.1–1.4, 2.1–2.3, 3.1–3.5, 17.3, 17.4_

  - [x] 6.2 Implement Identity REST controllers and Spring Security configuration
    - Write `IdentityController`, DTOs, `SecurityConfig`; verify all controller tests pass
    - _Requirements: 1.1–1.7, 2.1–2.6, 3.1–3.7, 17.1, 17.3, 17.4_

  - [ ]* 6.3 Write property test for profile update validation (PBT)
    - **Property 6: Valid profile update always persists changes**
    - **Property 7: Invalid profile data is always rejected**
    - Use jqwik to generate valid/invalid name strings; assert acceptance/rejection rules hold universally
    - `// Feature: cinema-reservation-system, Property 6`
    - `// Feature: cinema-reservation-system, Property 7`
    - _Requirements: 3.1, 3.2_

  - [ ]* 6.4 Write property test for password change (PBT)
    - **Property 8: Valid password change always updates the stored hash**
    - Use jqwik to generate valid new passwords; assert old hash no longer verifies after change
    - `// Feature: cinema-reservation-system, Property 8`
    - _Requirements: 3.3, 3.5_

- [x] 7. Checkpoint — Identity Context complete
  - Ensure all Identity tests pass (unit, PBT, integration, controller slice, ArchUnit); ask the user if questions arise.

- [x] 8. Schedule Management Context — domain layer
  - Implement value objects: `MovieId`, `ScreeningId`, `CinemaHallId`, `SeatId`, `MovieTitle` (max 255), `MovieDescription` (max 2000), `Duration` (1–600 min), `Genre` enum, `AgeCategory` enum, `ScreeningTime` (startTime + derived endTime), `BasePrice` (0.01–999,999,999.99), `ScreeningStatus` enum, `DiscountRule` (TicketType + fraction 0.0–1.0)
  - Implement aggregates: `Movie` (with `deactivate()` method), `Screening` (with `cancel()` method), `CinemaHall` with `SeatLayout`
  - Implement entities: `Seat`, `SeatLayout`
  - Implement domain services: `ScreeningCollisionPolicy` (interval overlap check), `ScheduleAvailabilityService` (filter by date/title/genre), `ScreeningPricePolicy`
  - Implement domain events: `ScreeningCreated`, `ScreeningCancelled`
  - _Requirements: 4.1, 5.1, 5.2, 6.1, 6.4, 6.6, 7.1–7.5_

  - [x] 8.1 Write unit tests for Schedule domain (RED)
    - `MovieTest` — valid construction; invalid title/description/duration/genre/ageCategory rejected; `deactivate()` sets active=false
    - `ScreeningCollisionPolicyTest` — overlapping intervals rejected; adjacent (non-overlapping) intervals accepted; same hall different time accepted; different hall same time accepted
    - `DiscountRuleTest` — fraction outside 0.0–1.0 rejected; boundary values 0.0 and 1.0 accepted
    - `ScreeningTimeDerivedEndTimeTest` — endTime = startTime + movie duration
    - _Requirements: 4.1, 4.2, 5.1, 5.2, 6.4, 6.5_

  - [ ]* 8.2 Write property test for screening collision detection (PBT)
    - **Property 12: Screening collision detection is exhaustive**
    - Use jqwik to generate pairs of time intervals for the same hall; assert overlapping pairs always rejected, non-overlapping always accepted
    - `// Feature: cinema-reservation-system, Property 12`
    - _Requirements: 5.2, 5.3_

  - [x] 8.3 Implement Schedule Management domain layer
    - Write all value objects, aggregates, entities, domain services, and domain events; verify all tests pass
    - _Requirements: 4.1, 5.1, 5.2, 6.1, 6.4, 6.6, 7.1–7.5_

- [x] 9. Schedule Management Context — application layer
  - Define output ports: `MovieRepositoryPort`, `ScreeningRepositoryPort`, `CinemaHallRepositoryPort`, `DiscountRuleRepositoryPort`, `BookingAvailabilityCheckPort`, `ClockPort` (schedule)
  - Define input ports: `AddMovieUseCase`, `EditMovieUseCase`, `RemoveMovieUseCase`, `AddScreeningUseCase`, `EditScreeningUseCase`, `RemoveScreeningUseCase`, `SetScreeningPriceUseCase`, `ConfigureDiscountUseCase`, `GetScheduleUseCase`, `GetScreeningDetailsUseCase`
  - Implement application services: `MovieApplicationService`, `ScreeningApplicationService`, `ScheduleApplicationService`, `PricingApplicationService`
  - _Requirements: 4.1–4.8, 5.1–5.8, 6.1–6.6, 7.1–7.7, 16.4_

  - [x] 9.1 Write unit tests for Schedule application services (RED)
    - `MovieApplicationServiceTest` — add valid movie persists; invalid fields rejected; edit non-existent returns 404; remove movie with future screenings rejected (req 4.7); remove non-existent returns 404
    - `ScreeningApplicationServiceTest` — add valid screening persists and emits `ScreeningCreated`; collision rejected; edit re-validates collision; remove with active reservations rejected (req 5.5); `GetScreeningDetailsUseCase` returns 404 for unknown id (req 5.8)
    - `PricingApplicationServiceTest` — set valid base price persists; price ≤0 rejected; discount fraction outside 0–1 rejected; unauthenticated request rejected (req 6.2)
    - `ScheduleApplicationServiceTest` — no filter returns all non-cancelled future screenings; date filter; title filter (case-insensitive); genre filter; combined AND filter; empty result returns empty list
    - All tests use Mockito mocks
    - _Requirements: 4.1–4.8, 5.1–5.8, 6.1–6.6, 7.1–7.7_

  - [ ]* 9.2 Write property test for schedule filtering (PBT)
    - **Property 13: Schedule filtering satisfies logical AND**
    - Use jqwik to generate sets of screenings and filter combinations; assert every returned screening satisfies ALL applied filters
    - `// Feature: cinema-reservation-system, Property 13`
    - _Requirements: 5.6, 7.1–7.5_

  - [ ]* 9.3 Write property test for PricingPolicy calculation (PBT)
    - **Property 14: PricingPolicy calculation is exact**
    - Use jqwik `@ForAll @BigRange(min="0.01", max="999999999.99")` for basePrice and `@ForAll TicketType` for ticketType; assert `FinalPrice == round(B × (1 − d), 2)` with half-up rounding for all combinations
    - `// Feature: cinema-reservation-system, Property 14`
    - _Requirements: 6.6_

  - [x] 9.4 Implement Schedule Management application services
    - Write all four application services; verify all unit and property tests pass
    - _Requirements: 4.1–4.8, 5.1–5.8, 6.1–6.6, 7.1–7.7, 16.4_

- [x] 10. Schedule Management Context — infrastructure adapters and REST controllers
  - Implement JPA entities: `MovieJpaEntity`, `ScreeningJpaEntity`, `CinemaHallJpaEntity`, `SeatJpaEntity`, `DiscountRuleJpaEntity` with bidirectional mappings
  - Implement repository adapters: `MovieRepositoryAdapter`, `ScreeningRepositoryAdapter`, `CinemaHallRepositoryAdapter`, `DiscountRuleRepositoryAdapter`
  - Implement `ScheduleController` with endpoints: `GET /api/v1/schedule/screenings`, `GET /api/v1/schedule/screenings/{id}`, `POST /api/v1/schedule/admin/movies`, `PUT /api/v1/schedule/admin/movies/{id}`, `DELETE /api/v1/schedule/admin/movies/{id}`, `POST /api/v1/schedule/admin/screenings`, `PUT /api/v1/schedule/admin/screenings/{id}`, `DELETE /api/v1/schedule/admin/screenings/{id}`, `PUT /api/v1/schedule/admin/screenings/{id}/price`, `PUT /api/v1/schedule/admin/discounts/{ticketType}`
  - Create request/response DTOs with validation annotations
  - _Requirements: 4.1–4.8, 5.1–5.8, 6.1–6.6, 7.1–7.7, 16.2, 17.1_

  - [x] 10.1 Write integration tests for Schedule repository adapters (RED)
    - `MovieRepositoryIntegrationTest`, `ScreeningRepositoryIntegrationTest`, `CinemaHallRepositoryIntegrationTest` using Testcontainers; test `findByHallAndTimeRange` for collision queries; test `findActiveAfter` for schedule browsing
    - _Requirements: 5.2, 7.1_

  - [x] 10.2 Implement Schedule infrastructure adapters
    - Write JPA entities and repository adapters; verify integration tests pass
    - _Requirements: 4.1–4.8, 5.1–5.8, 6.1–6.6, 16.2_

  - [x] 10.3 Write controller slice tests for Schedule REST endpoints (RED)
    - `GET /screenings` — 200 with list; date/title/genre filters applied; empty list on no match
    - `GET /screenings/{id}` — 200 with seat layout; 404 for unknown id
    - `POST /admin/movies` — 201 on valid; 422 on invalid; 401 without token; 403 for CUSTOMER role
    - `DELETE /admin/movies/{id}` — 204 on success; 409 when future screenings exist; 404 for unknown
    - `POST /admin/screenings` — 201 on valid; 409 on collision; 422 on invalid base price
    - _Requirements: 4.1–4.8, 5.1–5.8, 6.1–6.6, 7.1–7.7_

  - [x] 10.4 Implement Schedule REST controllers
    - Write `ScheduleController` and DTOs; verify all controller tests pass
    - _Requirements: 4.1–4.8, 5.1–5.8, 6.1–6.6, 7.1–7.7, 17.1_

- [x] 11. Checkpoint — Schedule Management Context complete
  - Ensure all Schedule tests pass (unit, PBT, integration, controller slice, ArchUnit); ask the user if questions arise.

- [x] 12. Booking Context — domain layer
  - Implement value objects: `ReservationId`, `TicketId`, `ScreeningId` (booking), `UserId` (booking), `SeatId` (booking), `TicketType` enum (NORMAL, STUDENT, SENIOR, CHILD), `ReservationStatus` enum (PENDING, CONFIRMED, CANCELLED, EXPIRED), `QRCode` (data + imageBase64)
  - Implement entities: `ReservedSeat` (SeatId, TicketType, finalPrice), `TicketSeat` (SeatId, row, number, TicketType, finalPrice)
  - Implement `Reservation` aggregate: factory method validates seats available; `confirm()`, `cancel()`, `expire()` state transitions; `expiresAt = createdAt + 15 min`
  - Implement `Ticket` aggregate: created from confirmed reservation
  - Implement domain services: `SeatAvailabilityService`, `PricingPolicy` (delegates to discount rules), `ReservationExpirationPolicy`, `TicketGenerationService`
  - Implement domain events: `ReservationCreated`, `ReservationCancelled`, `ReservationExpired`, `ReservationConfirmed`, `TicketGenerated`, `TicketAvailable`
  - _Requirements: 8.1–8.7, 9.1–9.4, 10.1–10.6, 12.1–12.9, 15.1_

  - [x] 12.1 Write unit tests for Booking domain (RED)
    - `ReservationTest` — creation with available seats sets PENDING; `confirm()` transitions to CONFIRMED; `cancel()` on PENDING succeeds; `cancel()` on CONFIRMED throws `ReservationNotCancellableException`; `expire()` on PENDING succeeds; `expiresAt` = createdAt + 15 min exactly
    - `ReservationExpirationPolicyTest` — reservation past timeout identified as expired; reservation within timeout not expired
    - `SeatAvailabilityServiceTest` — all seats available passes; any occupied seat fails with list of unavailable seats
    - `TicketGenerationServiceTest` — creates Ticket from confirmed Reservation with correct fields
    - _Requirements: 8.1, 8.3, 8.4, 9.1, 9.2, 10.1, 10.3, 12.1_

  - [ ]* 12.2 Write property test for reservation timeout (PBT)
    - **Property 16: Reservation timeout is always exactly 15 minutes**
    - Use jqwik to generate arbitrary creation timestamps; assert `expiresAt` always equals `createdAt + 15 minutes` exactly; assert `ReservationExpirationPolicy` correctly identifies expired vs. non-expired reservations
    - `// Feature: cinema-reservation-system, Property 16`
    - _Requirements: 8.4, 9.1, 9.2_

  - [x] 12.3 Implement Booking domain layer
    - Write all value objects, aggregates, entities, domain services, and domain events; verify all tests pass
    - _Requirements: 8.1–8.7, 9.1–9.4, 10.1–10.6, 12.1–12.9, 15.1_

- [x] 13. Booking Context — application layer
  - Define output ports: `ReservationRepositoryPort`, `TicketRepositoryPort`, `ScreeningAvailabilityPort`, `PaymentRequestPort`, `QRCodeGeneratorPort`, `NotificationRequestPort` (booking), `ClockPort` (booking)
  - Define input ports: `CreateReservationUseCase`, `CancelReservationUseCase`, `GetReservationDetailsUseCase`, `GetUserTicketsUseCase`, `ConfirmReservationPaymentUseCase`, `ExpireReservationsUseCase`
  - Implement application services: `ReservationApplicationService`, `BookingApplicationService`, `TicketApplicationService`
  - _Requirements: 8.1–8.8, 9.1–9.4, 10.1–10.6, 12.1–12.9, 13.1, 16.3_

  - [x] 13.1 Write unit tests for Booking application services (RED)
    - `CreateReservationServiceTest` — happy path creates reservation, emits `ReservationCreated`, returns totalPrice and paymentInitData; occupied seat rejects entire request (req 8.5); unauthenticated request rejected (req 8.8); atomic failure: if save fails no seats blocked
    - `CancelReservationServiceTest` — PENDING reservation cancelled, seats released, `ReservationCancelled` emitted; wrong owner returns 403 (req 10.2); CONFIRMED reservation cancellation rejected (req 10.3); unknown id returns 404 (req 10.4)
    - `ExpireReservationsServiceTest` — expired PENDING reservations transitioned to EXPIRED, seats released, `ReservationExpired` emitted; non-expired reservations untouched; uses mocked `ClockPort`
    - `ConfirmReservationPaymentServiceTest` — on payment accepted: reservation confirmed, ticket created, QR generated, `TicketGenerated` + `TicketAvailable` emitted; QR failure: reservation stays CONFIRMED, no ticket persisted, no events emitted (req 12.5)
    - `GetUserTicketsServiceTest` — returns all tickets for user ordered by screening date desc; empty list when no tickets (req 12.7, 13.1)
    - All tests use Mockito mocks
    - _Requirements: 8.1–8.8, 9.1–9.4, 10.1–10.6, 12.1–12.9, 13.1_

  - [ ]* 13.2 Write property test for seat blocking atomicity (PBT)
    - **Property 15: Reservation creation blocks all selected seats atomically**
    - Use jqwik to generate sets of seat selections with varying availability; assert that if any seat is occupied the entire reservation is rejected and no seats are blocked
    - `// Feature: cinema-reservation-system, Property 15`
    - _Requirements: 8.1, 8.3, 8.5_

  - [ ]* 13.3 Write property test for reservation expiration (PBT)
    - **Property 17: Reservation expiration releases seats and emits event**
    - Use jqwik to generate PENDING reservations with varying timeout states; assert atomicity of status change + seat release + event emission
    - `// Feature: cinema-reservation-system, Property 17`
    - _Requirements: 9.2, 9.3_

  - [ ]* 13.4 Write property test for reservation cancellation (PBT)
    - **Property 18: Reservation cancellation releases seats and emits event**
    - Use jqwik to generate PENDING reservations owned by requesting user; assert status → CANCELLED, seats released, event emitted
    - `// Feature: cinema-reservation-system, Property 18`
    - _Requirements: 10.1, 10.5_

  - [x] 13.5 Implement Booking application services
    - Write `ReservationApplicationService`, `BookingApplicationService`, `TicketApplicationService`; verify all unit and property tests pass
    - _Requirements: 8.1–8.8, 9.1–9.4, 10.1–10.6, 12.1–12.9, 13.1, 16.3_

- [x] 14. Booking Context — infrastructure adapters
  - Implement JPA entities: `ReservationJpaEntity`, `ReservedSeatJpaEntity`, `TicketJpaEntity`, `TicketSeatJpaEntity`
  - Implement `ReservationRepositoryAdapter` and `TicketRepositoryAdapter` with `SELECT FOR UPDATE` on seat rows for concurrent booking prevention
  - Implement `ZXingQRCodeGeneratorAdapter` implementing `QRCodeGeneratorPort` using ZXing 3.5 (generate PNG byte array, encode as base64)
  - Implement `ScheduleAvailabilityAdapter` implementing `ScreeningAvailabilityPort` — calls ScheduleManagementContext via ACL (in-process Spring bean call)
  - Implement `PaymentRequestAdapter` implementing `PaymentRequestPort` — publishes `ReservationCreated` event consumed by PaymentContext
  - Implement `BookingNotificationAdapter` implementing `NotificationRequestPort` (booking) — publishes Spring events
  - Implement `ReservationExpirationScheduler` (`@Scheduled(fixedDelay = 30_000)`) invoking `ExpireReservationsUseCase`
  - _Requirements: 8.3, 8.5, 9.1, 12.2, 16.2, 16.8_

  - [x] 14.1 Write integration tests for Booking repository adapters (RED)
    - `ReservationRepositoryIntegrationTest` — save/findById/findByUserId/findExpiredPending/findActiveByScreeningId using Testcontainers; test partial unique index prevents double-booking at DB level
    - `TicketRepositoryIntegrationTest` — save/findById/findByUserId/findByReservationId
    - `ZXingQRCodeGeneratorAdapterTest` — generated QR code data is non-null and non-empty; base64 image is valid PNG header
    - _Requirements: 8.3, 8.5, 12.2_

  - [x] 14.2 Implement Booking infrastructure adapters
    - Write all adapters, JPA entities, and the expiration scheduler; verify integration tests pass
    - _Requirements: 8.3, 8.5, 9.1, 12.2, 16.2, 16.8_

  - [x] 14.3 Write controller slice tests for Booking REST endpoints (RED)
    - `POST /reservations` — 201 on valid; 409 on occupied seat; 401 without token; 403 for ADMIN role
    - `GET /reservations/{id}` — 200 with details; 403 for wrong owner; 404 for unknown
    - `DELETE /reservations/{id}` — 204 on PENDING cancellation; 409 on CONFIRMED; 403 for wrong owner; 404 for unknown
    - `GET /tickets` — 200 with list including QR data; empty list when none
    - `GET /tickets/{id}/qr` — 200 with PNG content-type; 404 for unknown
    - _Requirements: 8.1–8.8, 10.1–10.6, 12.7, 13.1–13.4_

  - [x] 14.4 Implement Booking REST controllers
    - Implement `BookingController` and `TicketController` with DTOs; verify all controller tests pass
    - _Requirements: 8.1–8.8, 10.1–10.6, 12.7, 13.1–13.4, 17.1_

  - [ ]* 14.5 Write property test for ticket retrieval (PBT)
    - **Property 22: GetUserTicketsUseCase returns all tickets with QR data**
    - Use jqwik to generate sets of tickets for a user; assert all are returned with QR data, ordered by screening date descending
    - `// Feature: cinema-reservation-system, Property 22`
    - _Requirements: 12.7, 13.1_

- [x] 15. Checkpoint — Booking Context complete
  - Ensure all Booking tests pass (unit, PBT, integration, controller slice, ArchUnit); ask the user if questions arise.

- [x] 16. Payment Context — domain layer
  - Implement value objects: `PaymentId`, `ReservationId` (payment), `UserId` (payment), `Money` (payment), `PaymentStatus` enum (PENDING, ACCEPTED, REJECTED, CANCELLED, REFUNDED), `PaymentProviderTransactionId`, `PaymentMethod` enum
  - Implement `Payment` aggregate with `accept()`, `reject()`, `cancel()`, `refund()` state transitions enforced by `PaymentStatusPolicy`
  - Implement entity `PaymentTransaction` (CHARGE/REFUND)
  - Implement domain services: `PaymentVerificationPolicy` (validates callback ReservationId match), `PaymentStatusPolicy` (valid transitions), `RefundPolicy` (only ACCEPTED payments eligible)
  - Implement domain events: `PaymentCreated`, `PaymentAccepted`, `PaymentRejected`
  - _Requirements: 11.1–11.11, 15.2_

  - [x] 16.1 Write unit tests for Payment domain (RED)
    - `PaymentTest` — `accept()` on PENDING succeeds; `accept()` on REJECTED throws; `cancel()` on PENDING succeeds; `cancel()` on ACCEPTED throws `PaymentNotCancellableException`; `refund()` on ACCEPTED succeeds; `refund()` on PENDING throws
    - `PaymentVerificationPolicyTest` — callback with matching ReservationId passes; mismatched ReservationId rejected (req 11.3)
    - `RefundPolicyTest` — only ACCEPTED payment eligible for refund
    - _Requirements: 11.1–11.9_

  - [ ]* 16.2 Write property test for payment status transitions (PBT)
    - **Property 20: Payment callback correctly transitions payment status**
    - Use jqwik to generate success/failure callbacks; assert ACCEPTED on success + `PaymentAccepted` emitted; REJECTED on failure + `PaymentRejected` emitted
    - `// Feature: cinema-reservation-system, Property 20`
    - _Requirements: 11.2, 11.4_

  - [x] 16.3 Implement Payment domain layer
    - Write all value objects, `Payment` aggregate, `PaymentTransaction`, domain services, and domain events; verify all tests pass
    - _Requirements: 11.1–11.11, 15.2_

- [x] 17. Payment Context — application layer and infrastructure
  - Define output ports: `PaymentRepositoryPort`, `PaymentGatewayPort`, `BookingConfirmationPort`, `NotificationRequestPort` (payment), `ClockPort` (payment)
  - Define input ports: `CreatePaymentUseCase`, `HandlePaymentCallbackUseCase`, `GetPaymentStatusUseCase`, `CancelPaymentUseCase`, `RefundPaymentUseCase`
  - Implement application services: `PaymentApplicationService`, `PaymentCallbackApplicationService`
  - Implement JPA entity `PaymentJpaEntity`, `PaymentTransactionJpaEntity` and `PaymentRepositoryAdapter`
  - Implement `MockPaymentGatewayAdapter` implementing `PaymentGatewayPort` (simulated Stripe: generates payment link, processes refunds)
  - Implement `BookingConfirmationAdapter` implementing `BookingConfirmationPort` — calls `ConfirmReservationPaymentUseCase` in BookingContext
  - Implement `PaymentNotificationAdapter` implementing `NotificationRequestPort` (payment)
  - Implement `PaymentController` with endpoints: `POST /api/v1/payment/payments`, `GET /api/v1/payment/payments/{id}/status`, `DELETE /api/v1/payment/payments/{id}`, `POST /api/v1/payment/payments/{id}/refund`, `POST /api/v1/payment/callbacks/stripe`
  - _Requirements: 11.1–11.11, 15.2, 16.6_

  - [x] 17.1 Write unit tests for Payment application services (RED)
    - `CreatePaymentServiceTest` — creates PENDING payment, calls gateway, returns payment link; emits `PaymentCreated`
    - `HandlePaymentCallbackServiceTest` — success callback: ACCEPTED + `PaymentAccepted` + booking confirmation; failure callback: REJECTED + `PaymentRejected`; unknown ReservationId rejected (req 11.3); idempotency: duplicate providerTransactionId ignored
    - `CancelPaymentServiceTest` — PENDING → CANCELLED; non-PENDING rejected (req 11.7)
    - `RefundPaymentServiceTest` — ACCEPTED + gateway success → REFUNDED; gateway failure leaves status unchanged (req 11.9)
    - All tests use Mockito mocks
    - _Requirements: 11.1–11.11_

  - [x] 17.2 Write integration tests for Payment repository adapter (RED)
    - `PaymentRepositoryIntegrationTest` — save/findById/findByReservationId using Testcontainers
    - _Requirements: 11.1_

  - [x] 17.3 Implement Payment application services and infrastructure
    - Write all services, adapters, JPA entities, and `PaymentController`; verify all tests pass
    - _Requirements: 11.1–11.11, 15.2, 16.6_

  - [x] 17.4 Write controller slice tests for Payment REST endpoints (RED)
    - `POST /payments` — 201 on valid; 401 without token
    - `GET /payments/{id}/status` — 200 with status; 404 for unknown
    - `DELETE /payments/{id}` — 204 on PENDING; 409 on non-PENDING
    - `POST /payments/{id}/refund` — 200 on ACCEPTED; 409 on non-ACCEPTED; 500 on gateway failure
    - `POST /callbacks/stripe` — 200 on valid success callback; 200 on valid failure callback; 404 on unknown ReservationId
    - _Requirements: 11.1–11.11_

  - [x] 17.5 Implement Payment REST controllers
    - Write `PaymentController` and DTOs; verify all controller tests pass
    - _Requirements: 11.1–11.11, 17.1_

  - [ ]* 17.6 Write property test for payment creation (PBT)
    - **Property 19: Payment creation always produces a Pending payment with a payment link**
    - Use jqwik to generate valid PENDING reservations; assert payment always created with PENDING status and non-null payment link
    - `// Feature: cinema-reservation-system, Property 19`
    - _Requirements: 11.1_

  - [ ]* 17.7 Write property test for ticket generation after payment (PBT)
    - **Property 21: Ticket generation always produces a QR code and emits events**
    - Use jqwik to generate PaymentAccepted confirmations; assert Ticket created with unique QRCode, persisted, `TicketGenerated` + `TicketAvailable` emitted, Reservation status = CONFIRMED
    - `// Feature: cinema-reservation-system, Property 21`
    - _Requirements: 12.1, 12.2, 12.3, 12.9_

- [x] 18. Checkpoint — Payment Context complete
  - Ensure all Payment tests pass (unit, PBT, integration, controller slice, ArchUnit); ask the user if questions arise.

- [x] 19. Notification Context — domain layer, application layer, and infrastructure
  - Implement value objects: `NotificationId`, `UserId` (notification), `Subject`, `MessageBody`, `NotificationStatus` enum (UNREAD, READ), `NotificationType` enum (WELCOME, SECURITY_PROFILE_CHANGE, SECURITY_PASSWORD_CHANGE, RESERVATION_CANCELLED, RESERVATION_EXPIRED, RESERVATION_CONFIRMED, PAYMENT_ACCEPTED, PAYMENT_REJECTED, TICKET_READY)
  - Implement `Notification` aggregate with `markRead()` method enforced by `NotificationStatusPolicy`
  - Implement entities: `AppMessage`, `NotificationTemplate`
  - Implement domain services: `NotificationTemplateService` (renders subject/body templates with context variables), `AppMessageFactory`, `NotificationStatusPolicy`
  - Implement domain event: `NotificationRegistered`
  - Define output ports: `NotificationRepositoryPort`, `InAppNotificationPort`, `TemplateRepositoryPort`, `ClockPort` (notification)
  - Define input ports: `NotifyTicketReadyUseCase`, `RegisterPaymentConfirmationUseCase`, `NotifyReservationCancelledUseCase`, `NotifyReservationExpiredUseCase`, `GetNotificationHistoryUseCase`, `MarkNotificationReadUseCase`
  - Implement application services: `NotificationApplicationService`, `NotificationHistoryApplicationService`
  - Implement JPA entities and `NotificationRepositoryAdapter`
  - Implement `InAppNotificationAdapter` (REST polling endpoint)
  - Implement Spring event listeners consuming domain events from other contexts and invoking notification use cases
  - Implement `NotificationController` with endpoints: `GET /api/v1/notifications/`, `PUT /api/v1/notifications/{id}/read`
  - _Requirements: 1.7, 3.6, 3.7, 9.4, 10.6, 11.10, 11.11, 12.6, 14.1–14.4, 15.5_

  - [x] 19.1 Write unit tests for Notification domain and application services (RED)
    - `NotificationTest` — new notification has UNREAD status; `markRead()` transitions to READ; `markRead()` on already-READ is idempotent
    - `NotificationStatusPolicyTest` — only UNREAD → READ transition allowed; system cannot auto-change status (req 14.3)
    - `NotificationApplicationServiceTest` — each notify use case creates Notification with correct type and UNREAD status; emits `NotificationRegistered`
    - `GetNotificationHistoryServiceTest` — returns up to 100 notifications ordered by createdAt desc; empty list when none (req 14.1)
    - `MarkNotificationReadServiceTest` — marks own notification as READ; wrong owner returns 403 (req 14.4)
    - All tests use Mockito mocks
    - _Requirements: 14.1–14.4_

  - [ ]* 19.2 Write property test for notification history ordering and cap (PBT)
    - **Property 23: Notification history is ordered and capped**
    - Use jqwik to generate sets of notifications (0–200) for a user; assert result always ≤100, always ordered by createdAt desc, all belong to requesting user
    - `// Feature: cinema-reservation-system, Property 23`
    - _Requirements: 14.1_

  - [ ]* 19.3 Write property test for new notification status (PBT)
    - **Property 24: New notifications always have UNREAD status**
    - Use jqwik to generate notification creation requests; assert initial status is always UNREAD; assert status only changes to READ via explicit `markRead()` call
    - `// Feature: cinema-reservation-system, Property 24`
    - _Requirements: 14.2, 14.3_

  - [x] 19.4 Write integration tests for Notification repository adapter (RED)
    - `NotificationRepositoryIntegrationTest` — save/findById/findByUserId with limit using Testcontainers; verify ordering by createdAt desc
    - _Requirements: 14.1_

  - [x] 19.5 Implement Notification Context (domain, application, infrastructure, controllers)
    - Write all domain objects, application services, adapters, event listeners, and `NotificationController`; verify all tests pass
    - _Requirements: 1.7, 3.6, 3.7, 9.4, 10.6, 11.10, 11.11, 12.6, 14.1–14.4, 15.5_

  - [x] 19.6 Write controller slice tests for Notification REST endpoints (RED)
    - `GET /notifications/` — 200 with list ≤100 ordered desc; empty list when none; 401 without token
    - `PUT /notifications/{id}/read` — 200 on own notification; 403 for wrong owner; 404 for unknown
    - _Requirements: 14.1–14.4_

  - [x] 19.7 Implement Notification REST controllers
    - Write `NotificationController` and DTOs; verify all controller tests pass
    - _Requirements: 14.1–14.4, 17.1_

- [x] 20. Checkpoint — Notification Context complete
  - Ensure all Notification tests pass (unit, PBT, integration, controller slice, ArchUnit); ask the user if questions arise.

- [x] 21. Cross-context event-driven integration and dead-letter handling
  - Implement Spring `ApplicationEventPublisher`-based event bus wiring: register all event listeners across contexts (BookingContext → PaymentContext, PaymentContext → BookingContext, PaymentContext → NotificationContext, IdentityContext → NotificationContext, BookingContext → NotificationContext, ScheduleManagementContext → BookingContext)
  - Implement dead-letter store: create `dead_letter_events` table (migration `V7__create_dead_letter_schema.sql`), implement `DeadLetterEventRepository`, implement retry decorator (3 retries with exponential backoff) wrapping all event listeners
  - Implement `ScreeningCancelledEventListener` in BookingContext: when `ScreeningCancelled` received, cancel all active reservations for that screening
  - _Requirements: 15.1–15.8_

  - [x] 21.1 Write unit tests for event listener retry and dead-letter logic (RED)
    - `EventDeliveryRetryTest` — listener that fails 3 times stores event in dead-letter store; listener that fails then succeeds does not store in dead-letter; original event payload preserved without modification (req 15.8)
    - `ScreeningCancelledListenerTest` — all active reservations for cancelled screening are cancelled
    - _Requirements: 15.6, 15.7, 15.8_

  - [x] 21.2 Implement event bus wiring, retry decorator, and dead-letter store
    - Write all event listeners, retry logic, dead-letter migration and repository; verify unit tests pass
    - _Requirements: 15.1–15.8_

  - [ ]* 21.3 Write integration test for cross-context event delivery
    - `CrossContextEventIntegrationTest` — full flow using Testcontainers: register user → welcome notification created; create reservation → payment initiated; payment accepted → reservation confirmed + ticket generated + notification sent; reservation expired → notification sent
    - _Requirements: 15.1–15.7_

- [x] 22. DTO serialization, OpenAPI documentation, and health endpoint
  - Configure Jackson globally: camelCase naming strategy, `JavaTimeModule` for `Instant`/`LocalDate`, custom serializers for `Money` and UUID-based value objects
  - Add `GET /actuator/health` endpoint via Spring Boot Actuator
  - Configure SpringDoc OpenAPI 3 to generate Swagger UI at `/swagger-ui.html` with all five context controllers documented
  - Create `ErrorResponse` DTO matching the error envelope JSON format
  - _Requirements: 17.1–17.6, 18.5_

  - [x] 22.1 Write unit tests for DTO serialization (RED)
    - `ErrorResponseSerializationTest` — serialize/deserialize `ErrorResponse`; assert all fields preserved
    - `MoneySerializationTest` — `Money` serializes to `{"amount": 15.00, "currency": "PLN"}`; deserializes back to equivalent object
    - `ReservationDtoRoundTripTest` — serialize/deserialize `CreateReservationResponse`; all fields equal
    - _Requirements: 17.2, 17.5_

  - [ ]* 22.2 Write property test for DTO serialization round-trip (PBT)
    - **Property 25: DTO serialization round-trip preserves all fields**
    - Use jqwik to generate valid instances of all major DTOs and value objects; assert serialize → deserialize produces object with all fields equal to original
    - `// Feature: cinema-reservation-system, Property 25`
    - _Requirements: 17.2, 17.5, 17.6_

  - [x] 22.3 Implement Jackson configuration, Actuator health endpoint, and OpenAPI setup
    - Write `JacksonConfig`, `ActuatorConfig`, `OpenApiConfig`; verify serialization tests pass
    - _Requirements: 17.1–17.6, 18.5_

- [x] 23. Docker Compose, Dockerfile, and environment configuration
  - Create `backend/Dockerfile` (multi-stage: Maven 3.9 + Eclipse Temurin 21 build stage; Eclipse Temurin 21 JRE Alpine runtime stage)
  - Create `frontend/Dockerfile` (multi-stage: Node 20 Alpine build + standalone Next.js runtime)
  - Create `docker-compose.yml` with services: `db` (postgres:16-alpine with healthcheck), `backend` (depends_on db healthy, healthcheck via `/actuator/health`), `frontend` (depends_on backend healthy)
  - Create `.env.example` listing all required environment variables with placeholder values and descriptions: `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USERNAME`, `DB_PASSWORD`, `BACKEND_PORT`, `JWT_SECRET`, `JWT_EXPIRY_SECONDS`, `PAYMENT_GATEWAY_API_KEY`, `PAYMENT_GATEWAY_BASE_URL`, `FRONTEND_PORT`
  - Ensure no secrets are hard-coded in any source file or `docker-compose.yml`; all configurable parameters use environment variables
  - _Requirements: 18.1–18.6_

  - [x] 23.1 Write Docker Compose smoke test (RED)
    - `DockerComposeSmokeTest` — using Testcontainers Compose module, start all services from `docker-compose.yml` with test `.env`; assert backend `/actuator/health` returns 200 within 120 seconds; assert frontend port 3000 responds within 120 seconds
    - _Requirements: 18.1, 18.2, 18.5_

  - [x] 23.2 Implement Dockerfiles, docker-compose.yml, and .env.example
    - Write all Docker files and configuration; verify `DockerComposeSmokeTest` passes
    - _Requirements: 18.1–18.6_

- [x] 24. Final checkpoint — full system integration
  - Run complete test suite: `mvn verify` (unit + PBT + integration + controller slice + ArchUnit + Docker smoke test)
  - Verify ArchUnit rules pass: no domain/application layer imports from infrastructure or Spring framework
  - Ensure all tests pass, ask the user if questions arise.


---

## Notes

- Tasks marked with `*` are optional and can be skipped for a faster MVP; all non-starred sub-tasks are mandatory
- TDD is strictly enforced: every implementation sub-task is preceded by a test-writing sub-task (RED before GREEN)
- Each task references specific requirements for full traceability
- Property-based tests use jqwik with `@Property(tries = 100)` minimum; increase to 200 for pricing and serialization properties
- Integration tests use Testcontainers with PostgreSQL 16 — Docker must be available in the test environment
- ArchUnit tests run as part of the standard `mvn test` phase and enforce hexagonal dependency rules at compile time
- The `ClockPort` abstraction in every context enables deterministic time control in all tests
- Concurrent seat booking is prevented at the database level via `SELECT FOR UPDATE` and the partial unique index on `booking.reserved_seats`
- The dead-letter store (task 21) ensures event delivery failures are observable and recoverable without data loss

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1", "1.2"] },
    { "id": 1, "tasks": ["1.3", "2.1"] },
    { "id": 2, "tasks": ["2.2"] },
    { "id": 3, "tasks": ["3.1", "8.1"] },
    { "id": 4, "tasks": ["3.2", "3.3"] },
    { "id": 5, "tasks": ["4.1", "8.2", "8.3"] },
    { "id": 6, "tasks": ["4.2", "4.3"] },
    { "id": 7, "tasks": ["5.1", "9.1"] },
    { "id": 8, "tasks": ["5.2", "9.2", "9.3"] },
    { "id": 9, "tasks": ["5.3", "9.4", "10.1"] },
    { "id": 10, "tasks": ["6.1", "10.2", "12.1"] },
    { "id": 11, "tasks": ["6.2", "10.3", "12.2", "12.3"] },
    { "id": 12, "tasks": ["6.3", "6.4", "10.4", "13.1"] },
    { "id": 13, "tasks": ["13.2", "13.3", "13.4"] },
    { "id": 14, "tasks": ["13.5", "16.1"] },
    { "id": 15, "tasks": ["14.1", "16.2", "16.3"] },
    { "id": 16, "tasks": ["14.2", "17.1"] },
    { "id": 17, "tasks": ["14.3", "17.2"] },
    { "id": 18, "tasks": ["14.4", "17.3"] },
    { "id": 19, "tasks": ["14.5", "17.4", "19.1"] },
    { "id": 20, "tasks": ["17.5", "17.6", "17.7", "19.2", "19.3"] },
    { "id": 21, "tasks": ["19.4", "19.5"] },
    { "id": 22, "tasks": ["19.6"] },
    { "id": 23, "tasks": ["19.7", "21.1"] },
    { "id": 24, "tasks": ["21.2", "22.1"] },
    { "id": 25, "tasks": ["21.3", "22.2", "22.3"] },
    { "id": 26, "tasks": ["23.1"] },
    { "id": 27, "tasks": ["23.2"] }
  ]
}
```
