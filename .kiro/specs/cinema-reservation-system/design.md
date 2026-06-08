# Design Document — Cinema Reservation System

## Overview

The Cinema Reservation System is a full-stack application enabling customers to browse the cinema schedule, select seats, make reservations, pay for tickets, and receive digital QR-code tickets. Administrators manage the movie catalog, schedule screenings, configure pricing, and define discount policies.

The system is structured around five Bounded Contexts following Domain-Driven Design (DDD), Clean Architecture, and Hexagonal Architecture (Ports & Adapters):

1. **Booking Context** — reservations, tickets, QR codes
2. **Schedule Management Context** — movies, screenings, cinema halls, pricing
3. **Identity Context** — user registration, login, profile management, authentication tokens
4. **Payment Context** — payment creation, callbacks, status tracking, refunds (simulated Stripe)
5. **Notification Context** — in-app notifications

All source code, variable names, database schemas, APIs, and comments are written exclusively in **English**. The backend is implemented in **Java** (Spring Boot). The system is deployable via **Docker/Docker-Compose**.


## Architecture

### High-Level System Architecture

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                          CLIENT TIER                                        │
│  ┌──────────────────────────┐    ┌──────────────────────────────────────┐  │
│  │   Customer Frontend      │    │       Admin Frontend                 │  │
│  │   (React / Next.js)      │    │       (React / Next.js)              │  │
│  │   Port 3000              │    │       Port 3000 (admin routes)       │  │
│  └────────────┬─────────────┘    └──────────────────┬───────────────────┘  │
└───────────────┼──────────────────────────────────────┼─────────────────────┘
                │  HTTPS / REST (JSON)                  │
┌───────────────▼──────────────────────────────────────▼─────────────────────┐
│                       BACKEND TIER  (Spring Boot, Port 8080)                │
│                                                                             │
│  ┌─────────────────────────────────────────────────────────────────────┐   │
│  │                    API Gateway / Security Filter                    │   │
│  │              (Spring Security + JWT AuthToken validation)           │   │
│  └──────┬──────────────┬──────────────┬──────────────┬────────────────┘   │
│         │              │              │              │                      │
│  ┌──────▼──────┐ ┌─────▼──────┐ ┌────▼──────┐ ┌────▼──────┐ ┌──────────┐ │
│  │  Booking    │ │ Schedule   │ │ Identity  │ │ Payment   │ │Notif.    │ │
│  │  Context    │ │ Mgmt Ctx   │ │ Context   │ │ Context   │ │Context   │ │
│  └──────┬──────┘ └─────┬──────┘ └────┬──────┘ └────┬──────┘ └────┬─────┘ │
│         │              │              │              │              │        │
│  ┌──────▼──────────────▼──────────────▼──────────────▼──────────────▼────┐ │
│  │              Domain Event Bus (Spring ApplicationEventPublisher /      │ │
│  │                    In-process or RabbitMQ/Kafka adapter)               │ │
│  └───────────────────────────────────────────────────────────────────────┘ │
└─────────────────────────────────────────────────────────────────────────────┘
                │                              │
┌───────────────▼──────────────┐  ┌────────────▼────────────────────────────┐
│   PostgreSQL Database        │  │   External / Simulated Services         │
│   (Port 5432)                │  │   - Stripe-like Payment Gateway (mock)  │
│   - booking schema           │  │   - ZXing QR Code Generator (in-proc)   │
│   - schedule schema          │  │   - BCrypt Password Hasher (in-proc)    │
│   - identity schema          │  │   - JWT Token Provider (in-proc)        │
│   - payment schema           │  └─────────────────────────────────────────┘
│   - notification schema      │
└──────────────────────────────┘
```


### Hexagonal Architecture per Bounded Context

Each bounded context follows the same three-layer hexagonal structure:

```
┌─────────────────────────────────────────────────────────────────┐
│                    INFRASTRUCTURE / ADAPTERS                    │
│  ┌──────────────────────┐    ┌──────────────────────────────┐  │
│  │  Driving Adapters    │    │    Driven Adapters           │  │
│  │  (Input)             │    │    (Output)                  │  │
│  │  - REST Controllers  │    │    - JPA Repositories        │  │
│  │  - Event Listeners   │    │    - External Service Clients│  │
│  │  - Schedulers        │    │    - Event Publishers        │  │
│  └──────────┬───────────┘    └──────────────┬───────────────┘  │
│             │                               │                   │
│  ┌──────────▼───────────────────────────────▼───────────────┐  │
│  │                  APPLICATION LAYER                        │  │
│  │  - Application Services (Use Case implementations)       │  │
│  │  - Input Ports (Use Case interfaces)                      │  │
│  │  - Output Ports (Repository / Service interfaces)         │  │
│  │  - Commands / Queries / DTOs                              │  │
│  └──────────────────────────┬────────────────────────────────┘  │
│                             │                                   │
│  ┌──────────────────────────▼────────────────────────────────┐  │
│  │                    DOMAIN LAYER                           │  │
│  │  - Aggregates, Entities, Value Objects                    │  │
│  │  - Domain Services                                        │  │
│  │  - Domain Events                                          │  │
│  │  - Domain Exceptions                                      │  │
│  └───────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────┘
```

**Dependency rule**: Domain layer has zero external dependencies. Application layer depends only on Domain. Infrastructure depends on Application and Domain (never the reverse).


### Event-Driven Communication Between Contexts

```
BookingContext ──[ReservationCreated]──────────────────────► PaymentContext
BookingContext ──[ReservationCancelled]────────────────────► NotificationContext
BookingContext ──[ReservationExpired]──────────────────────► NotificationContext
BookingContext ──[ReservationConfirmed]────────────────────► NotificationContext
BookingContext ──[TicketGenerated]─────────────────────────► NotificationContext
BookingContext ──[TicketAvailable]─────────────────────────► NotificationContext

PaymentContext ──[PaymentCreated]──────────────────────────► (audit log)
PaymentContext ──[PaymentAccepted]─────────────────────────► BookingContext
PaymentContext ──[PaymentAccepted]─────────────────────────► NotificationContext
PaymentContext ──[PaymentRejected]─────────────────────────► NotificationContext

ScheduleManagementContext ──[ScreeningCreated]─────────────► (audit log)
ScheduleManagementContext ──[ScreeningCancelled]───────────► BookingContext

IdentityContext ──[UserRegistered]─────────────────────────► NotificationContext
IdentityContext ──[PasswordChanged]────────────────────────► NotificationContext

NotificationContext ──[NotificationRegistered]─────────────► (audit log)
```

Cross-context calls that require synchronous data (e.g., BookingContext querying seat availability from ScheduleManagementContext) use **Anti-Corruption Layer (ACL) adapters** implementing output ports, keeping contexts decoupled.


## Components and Interfaces

### 1. Booking Context

#### Domain Layer

**Aggregates:**

- `Reservation` — root aggregate; holds `ReservationId`, `UserId`, `ScreeningId`, list of `ReservedSeat`, `ReservationStatus`, `createdAt`, `expiresAt` (= createdAt + 15 min), `totalPrice: Money`
- `Ticket` — root aggregate; holds `TicketId`, `ReservationId`, `UserId`, `ScreeningId`, list of `TicketSeat`, `qrCode: QRCode`, `createdAt`

**Entities:**

- `ReservedSeat` — `SeatId`, `TicketType`, `finalPrice: Money`
- `TicketSeat` — `SeatId`, `row`, `number`, `TicketType`, `finalPrice: Money`

**Value Objects:**

- `ReservationId` (UUID)
- `TicketId` (UUID)
- `ScreeningId` (UUID)
- `UserId` (UUID)
- `SeatId` (UUID)
- `Money` (BigDecimal amount, Currency)
- `TicketType` (enum: NORMAL, STUDENT, SENIOR, CHILD)
- `ReservationStatus` (enum: PENDING, CONFIRMED, CANCELLED, EXPIRED)
- `QRCode` (String data, String imageBase64)

**Domain Services:**

- `SeatAvailabilityService` — checks if all requested seats are available for a screening
- `PricingPolicy` — calculates `FinalPrice = round(basePrice * (1 - discountFraction), 2)` per seat
- `ReservationExpirationPolicy` — determines if a reservation has exceeded the 15-minute timeout
- `TicketGenerationService` — orchestrates ticket creation from a confirmed reservation

**Domain Events:**

- `ReservationCreated(reservationId, userId, screeningId, seats, totalPrice, createdAt)`
- `ReservationCancelled(reservationId, userId, screeningId, cancelledAt)`
- `ReservationExpired(reservationId, userId, screeningId, expiredAt)`
- `ReservationConfirmed(reservationId, userId, screeningId, confirmedAt)`
- `TicketGenerated(ticketId, reservationId, userId, screeningId, qrCode, generatedAt)`
- `TicketAvailable(ticketId, reservationId, userId, generatedAt)`


#### Application Layer — Input Ports (Use Cases)

```java
interface CreateReservationUseCase {
    CreateReservationResult create(CreateReservationCommand command);
}
// Command: userId, screeningId, List<SeatSelection(seatId, ticketType)>
// Result: reservationId, totalPrice, paymentInitData, expiresAt

interface CancelReservationUseCase {
    void cancel(CancelReservationCommand command);
}
// Command: reservationId, requestingUserId

interface GetReservationDetailsUseCase {
    ReservationDetails get(ReservationId reservationId, UserId requestingUserId);
}

interface GetUserTicketsUseCase {
    List<TicketDetails> getTickets(UserId userId);
}

interface ConfirmReservationPaymentUseCase {
    void confirm(ConfirmReservationPaymentCommand command);
}
// Command: reservationId, paymentId, paidAmount

interface ExpireReservationsUseCase {
    void expireOverdue();
}
```

#### Application Layer — Output Ports

```java
interface ReservationRepositoryPort {
    void save(Reservation reservation);
    Optional<Reservation> findById(ReservationId id);
    List<Reservation> findByUserId(UserId userId);
    List<Reservation> findExpiredPending(Instant now);
    List<Reservation> findActiveByScreeningId(ScreeningId screeningId);
}

interface TicketRepositoryPort {
    void save(Ticket ticket);
    Optional<Ticket> findById(TicketId id);
    List<Ticket> findByUserId(UserId userId);
    Optional<Ticket> findByReservationId(ReservationId reservationId);
}

interface ScreeningAvailabilityPort {
    ScreeningData getScreeningData(ScreeningId screeningId);
    // Returns: basePrice, seatLayout, movieDuration, hallId
    boolean areSeatsBelongToScreening(ScreeningId screeningId, List<SeatId> seatIds);
    Set<SeatId> getOccupiedSeats(ScreeningId screeningId);
}

interface PaymentRequestPort {
    PaymentInitData initiatePayment(ReservationId reservationId, UserId userId, Money amount);
}

interface QRCodeGeneratorPort {
    QRCode generate(TicketId ticketId, ReservationId reservationId);
}

interface NotificationRequestPort {
    void notifyTicketReady(UserId userId, TicketId ticketId, ReservationId reservationId);
    void notifyReservationCancelled(UserId userId, ReservationId reservationId);
    void notifyReservationExpired(UserId userId, ReservationId reservationId);
    void notifyReservationConfirmed(UserId userId, ReservationId reservationId);
}

interface ClockPort {
    Instant now();
}
```

#### Application Services

- `ReservationApplicationService` — implements `CreateReservationUseCase`, `CancelReservationUseCase`, `GetReservationDetailsUseCase`, `ExpireReservationsUseCase`
- `BookingApplicationService` — implements `ConfirmReservationPaymentUseCase`
- `TicketApplicationService` — implements `GetUserTicketsUseCase`


### 2. Schedule Management Context

#### Domain Layer

**Aggregates:**

- `Movie` — `MovieId`, `title: MovieTitle`, `description: MovieDescription`, `duration: Duration`, `genre: Genre`, `ageCategory: AgeCategory`, `active: boolean`
- `Screening` — `ScreeningId`, `movieId: MovieId`, `cinemaHallId: CinemaHallId`, `startTime: ScreeningTime`, `basePrice: BasePrice`, `status: ScreeningStatus`
- `CinemaHall` — `CinemaHallId`, `name`, `seatLayout: SeatLayout`

**Entities:**

- `Seat` — `SeatId`, `row: String`, `number: int`, `cinemaHallId: CinemaHallId`
- `SeatLayout` — ordered collection of `Seat`

**Value Objects:**

- `MovieId`, `ScreeningId`, `CinemaHallId`, `SeatId` (UUIDs)
- `MovieTitle` (String, max 255)
- `MovieDescription` (String, max 2000)
- `Duration` (int minutes, 1–600)
- `Genre` (enum: ACTION, COMEDY, DRAMA, HORROR, THRILLER, ANIMATION, DOCUMENTARY, ROMANCE, SCI_FI, OTHER)
- `AgeCategory` (enum: G, PG, PG_13, R, NC_17)
- `ScreeningTime` (Instant startTime, Instant endTime derived from movie duration)
- `BasePrice` (BigDecimal, 0.01–999,999,999.99)
- `Money` (BigDecimal amount, Currency)
- `ScreeningStatus` (enum: SCHEDULED, CANCELLED)
- `DiscountRule` (TicketType, BigDecimal fraction 0.0–1.0)

**Domain Services:**

- `ScreeningCollisionPolicy` — checks if a new screening's time interval overlaps with existing non-cancelled screenings in the same hall
- `ScheduleAvailabilityService` — filters screenings by date, title, genre
- `ScreeningPricePolicy` — validates and applies base price and discount rules

**Domain Events:**

- `ScreeningCreated(screeningId, movieId, cinemaHallId, startTime, basePrice)`
- `ScreeningCancelled(screeningId, cancelledAt)`


#### Application Layer — Input Ports (Use Cases)

```java
interface AddMovieUseCase { MovieId add(AddMovieCommand command); }
interface EditMovieUseCase { void edit(EditMovieCommand command); }
interface RemoveMovieUseCase { void remove(MovieId movieId); }

interface AddScreeningUseCase { ScreeningId add(AddScreeningCommand command); }
interface EditScreeningUseCase { void edit(EditScreeningCommand command); }
interface RemoveScreeningUseCase { void remove(ScreeningId screeningId); }

interface SetScreeningPriceUseCase { void setPrice(ScreeningId screeningId, BasePrice price); }
interface ConfigureDiscountUseCase { void configure(TicketType type, BigDecimal fraction); }

interface GetScheduleUseCase {
    List<ScreeningSummary> getSchedule(ScheduleFilter filter);
    // Filter: Optional<LocalDate> date, Optional<String> titleContains, Optional<Genre> genre
}

interface GetScreeningDetailsUseCase {
    ScreeningDetails getDetails(ScreeningId screeningId);
    // Returns: movie data, hall data, seatLayout, basePrice, discountRules
}
```

#### Application Layer — Output Ports

```java
interface MovieRepositoryPort {
    void save(Movie movie);
    Optional<Movie> findById(MovieId id);
    List<Movie> findAll();
    List<Movie> findByTitleContaining(String title);
    List<Movie> findByGenre(Genre genre);
    boolean hasFutureActiveScreenings(MovieId movieId);
}

interface ScreeningRepositoryPort {
    void save(Screening screening);
    Optional<Screening> findById(ScreeningId id);
    List<Screening> findByHallAndTimeRange(CinemaHallId hallId, Instant from, Instant to);
    List<Screening> findActiveAfter(Instant now);
    List<Screening> findByMovieId(MovieId movieId);
}

interface CinemaHallRepositoryPort {
    void save(CinemaHall hall);
    Optional<CinemaHall> findById(CinemaHallId id);
    List<CinemaHall> findAll();
}

interface DiscountRuleRepositoryPort {
    void save(DiscountRule rule);
    Optional<DiscountRule> findByTicketType(TicketType type);
    List<DiscountRule> findAll();
}

interface BookingAvailabilityCheckPort {
    boolean hasActiveReservationsOrTickets(ScreeningId screeningId);
}

interface ClockPort { Instant now(); }
```

#### Application Services

- `MovieApplicationService` — implements `AddMovieUseCase`, `EditMovieUseCase`, `RemoveMovieUseCase`
- `ScreeningApplicationService` — implements `AddScreeningUseCase`, `EditScreeningUseCase`, `RemoveScreeningUseCase`, `GetScreeningDetailsUseCase`
- `ScheduleApplicationService` — implements `GetScheduleUseCase`
- `PricingApplicationService` — implements `SetScreeningPriceUseCase`, `ConfigureDiscountUseCase`


### 3. Identity Context

#### Domain Layer

**Aggregates:**

- `UserAccount` — `UserId`, `email: Email`, `passwordHash: PasswordHash`, `firstName: FirstName`, `lastName: LastName`, `role: UserRole`, `createdAt: Instant`

**Value Objects:**

- `UserId` (UUID)
- `Email` (String, RFC 5321, max 254)
- `PasswordHash` (String, bcrypt hash)
- `PlainPassword` (String, transient — never persisted)
- `FirstName` (String, non-empty, max 100)
- `LastName` (String, non-empty, max 100)
- `UserRole` (enum: CUSTOMER, ADMIN)
- `AuthToken` (String JWT, UserId, UserRole, expiresAt)

**Domain Services:**

- `UserRegistrationPolicy` — validates email uniqueness and password policy
- `PasswordPolicy` — validates password: 8–128 chars, uppercase, lowercase, digit, special char
- `AuthenticationPolicy` — verifies credentials and issues AuthToken

**Domain Events:**

- `UserRegistered(userId, email, registeredAt)`
- `PasswordChanged(userId, changedAt)`

#### Application Layer — Input Ports (Use Cases)

```java
interface RegisterUserUseCase { UserId register(RegisterUserCommand command); }
// Command: email, plainPassword

interface LoginUserUseCase { AuthToken login(LoginCommand command); }
// Command: email, plainPassword

interface UpdateProfileUseCase { void update(UpdateProfileCommand command); }
// Command: userId, firstName, lastName

interface ChangePasswordUseCase { void change(ChangePasswordCommand command); }
// Command: userId, currentPassword, newPassword

interface GetUserAccountUseCase { UserAccountData get(UserId userId); }

interface VerifyUserAccessUseCase {
    UserAccessData verify(String rawToken, UserRole requiredRole);
    // Returns: userId, userRole — throws 401/403 on failure
}
```

#### Application Layer — Output Ports

```java
interface UserRepositoryPort {
    void save(UserAccount account);
    Optional<UserAccount> findById(UserId id);
    Optional<UserAccount> findByEmail(Email email);
    boolean existsByEmail(Email email);
}

interface PasswordHasherPort {
    PasswordHash hash(PlainPassword password);
    boolean verify(PlainPassword password, PasswordHash hash);
}

interface TokenProviderPort {
    AuthToken generate(UserId userId, UserRole role);
    UserAccessData validate(String rawToken);
    // Throws on expired or invalid signature
}

interface NotificationRequestPort {
    void notifyWelcome(UserId userId);
    void notifyPasswordChanged(UserId userId);
    void notifyProfileChanged(UserId userId);
}
```

#### Application Services

- `UserAccountApplicationService` — implements `RegisterUserUseCase`, `UpdateProfileUseCase`, `ChangePasswordUseCase`, `GetUserAccountUseCase`
- `AuthenticationApplicationService` — implements `LoginUserUseCase`, `VerifyUserAccessUseCase`


### 4. Payment Context

#### Domain Layer

**Aggregates:**

- `Payment` — `PaymentId`, `reservationId: ReservationId`, `userId: UserId`, `amount: Money`, `status: PaymentStatus`, `providerTransactionId: PaymentProviderTransactionId`, `createdAt`, `updatedAt`

**Entities:**

- `PaymentTransaction` — `transactionId`, `paymentId`, `type` (CHARGE/REFUND), `amount`, `timestamp`, `providerResponse`

**Value Objects:**

- `PaymentId` (UUID)
- `ReservationId` (UUID)
- `UserId` (UUID)
- `Money` (BigDecimal, Currency)
- `PaymentStatus` (enum: PENDING, ACCEPTED, REJECTED, CANCELLED, REFUNDED)
- `PaymentProviderTransactionId` (String)
- `PaymentMethod` (enum: CARD, BLIK — simulated)

**Domain Services:**

- `PaymentVerificationPolicy` — validates callback authenticity and ReservationId match
- `PaymentStatusPolicy` — enforces valid status transitions
- `RefundPolicy` — validates refund eligibility (only ACCEPTED payments)

**Domain Events:**

- `PaymentCreated(paymentId, reservationId, userId, amount, createdAt)`
- `PaymentAccepted(paymentId, reservationId, userId, amount, acceptedAt)`
- `PaymentRejected(paymentId, reservationId, userId, rejectedAt)`

#### Application Layer — Input Ports (Use Cases)

```java
interface CreatePaymentUseCase {
    PaymentInitData create(CreatePaymentCommand command);
}
// Command: reservationId, userId, amount

interface HandlePaymentCallbackUseCase {
    void handle(PaymentCallbackCommand command);
}
// Command: providerTransactionId, reservationId, status (SUCCESS/FAILURE), amount

interface GetPaymentStatusUseCase {
    PaymentStatus getStatus(PaymentId paymentId);
}

interface CancelPaymentUseCase {
    void cancel(PaymentId paymentId, UserId requestingUserId);
}

interface RefundPaymentUseCase {
    void refund(PaymentId paymentId, UserId requestingUserId);
}
```

#### Application Layer — Output Ports

```java
interface PaymentRepositoryPort {
    void save(Payment payment);
    Optional<Payment> findById(PaymentId id);
    Optional<Payment> findByReservationId(ReservationId reservationId);
}

interface PaymentGatewayPort {
    PaymentInitData createCharge(ReservationId reservationId, Money amount, String callbackUrl);
    RefundResult refund(PaymentProviderTransactionId transactionId, Money amount);
}

interface BookingConfirmationPort {
    void confirmReservation(ReservationId reservationId, PaymentId paymentId, Money paidAmount);
}

interface NotificationRequestPort {
    void notifyPaymentAccepted(UserId userId, PaymentId paymentId, ReservationId reservationId);
    void notifyPaymentRejected(UserId userId, PaymentId paymentId, ReservationId reservationId);
    void notifyPaymentRefunded(UserId userId, PaymentId paymentId);
}

interface ClockPort { Instant now(); }
```

#### Application Services

- `PaymentApplicationService` — implements `CreatePaymentUseCase`, `GetPaymentStatusUseCase`, `CancelPaymentUseCase`, `RefundPaymentUseCase`
- `PaymentCallbackApplicationService` — implements `HandlePaymentCallbackUseCase`


### 5. Notification Context

#### Domain Layer

**Aggregates:**

- `Notification` — `NotificationId`, `userId: UserId`, `type: NotificationType`, `subject: Subject`, `messageBody: MessageBody`, `status: NotificationStatus`, `createdAt`, `readAt`

**Entities:**

- `AppMessage` — rendered message with subject and body
- `NotificationTemplate` — `templateId`, `type: NotificationType`, `subjectTemplate`, `bodyTemplate`

**Value Objects:**

- `NotificationId` (UUID)
- `UserId` (UUID)
- `Subject` (String)
- `MessageBody` (String)
- `NotificationStatus` (enum: UNREAD, READ)
- `NotificationType` (enum: WELCOME, SECURITY_PROFILE_CHANGE, SECURITY_PASSWORD_CHANGE, RESERVATION_CANCELLED, RESERVATION_EXPIRED, RESERVATION_CONFIRMED, PAYMENT_ACCEPTED, PAYMENT_REJECTED, TICKET_READY)
- `QrCodeData` (String)

**Domain Services:**

- `NotificationTemplateService` — renders templates with context variables
- `AppMessageFactory` — creates `AppMessage` from template and context
- `NotificationStatusPolicy` — enforces read/unread transitions

**Domain Events:**

- `NotificationRegistered(notificationId, userId, type, createdAt)`

#### Application Layer — Input Ports (Use Cases)

```java
interface NotifyTicketReadyUseCase {
    void notify(UserId userId, TicketId ticketId, ReservationId reservationId);
}

interface RegisterPaymentConfirmationUseCase {
    void register(UserId userId, PaymentId paymentId, ReservationId reservationId);
}

interface NotifyReservationCancelledUseCase {
    void notify(UserId userId, ReservationId reservationId);
}

interface NotifyReservationExpiredUseCase {
    void notify(UserId userId, ReservationId reservationId);
}

interface GetNotificationHistoryUseCase {
    List<NotificationSummary> getHistory(UserId userId);
    // Returns up to 100, ordered by createdAt desc
}

interface MarkNotificationReadUseCase {
    void markRead(NotificationId notificationId, UserId requestingUserId);
}
```

#### Application Layer — Output Ports

```java
interface NotificationRepositoryPort {
    void save(Notification notification);
    Optional<Notification> findById(NotificationId id);
    List<Notification> findByUserId(UserId userId, int limit);
}

interface InAppNotificationPort {
    void deliver(Notification notification);
    // Adapter: REST polling endpoint or WebSocket push
}

interface TemplateRepositoryPort {
    Optional<NotificationTemplate> findByType(NotificationType type);
}

interface ClockPort { Instant now(); }
```

#### Application Services

- `NotificationApplicationService` — implements `NotifyTicketReadyUseCase`, `RegisterPaymentConfirmationUseCase`, `NotifyReservationCancelledUseCase`, `NotifyReservationExpiredUseCase`, `MarkNotificationReadUseCase`
- `NotificationHistoryApplicationService` — implements `GetNotificationHistoryUseCase`


## Data Models

### Database Schema

All contexts share a single PostgreSQL instance with separate schemas for isolation.

#### Identity Schema (`identity`)

```sql
CREATE TABLE identity.user_accounts (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email           VARCHAR(254) NOT NULL UNIQUE,
    password_hash   VARCHAR(255) NOT NULL,
    first_name      VARCHAR(100),
    last_name       VARCHAR(100),
    role            VARCHAR(20) NOT NULL DEFAULT 'CUSTOMER',
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_user_accounts_email ON identity.user_accounts(email);
```

#### Schedule Management Schema (`schedule`)

```sql
CREATE TABLE schedule.movies (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title           VARCHAR(255) NOT NULL,
    description     TEXT NOT NULL,
    duration_min    INT NOT NULL CHECK (duration_min BETWEEN 1 AND 600),
    genre           VARCHAR(50) NOT NULL,
    age_category    VARCHAR(10) NOT NULL,
    active          BOOLEAN NOT NULL DEFAULT TRUE,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE schedule.cinema_halls (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name            VARCHAR(100) NOT NULL UNIQUE,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE schedule.seats (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    cinema_hall_id  UUID NOT NULL REFERENCES schedule.cinema_halls(id),
    row_label       VARCHAR(10) NOT NULL,
    seat_number     INT NOT NULL,
    UNIQUE (cinema_hall_id, row_label, seat_number)
);
CREATE INDEX idx_seats_hall ON schedule.seats(cinema_hall_id);

CREATE TABLE schedule.screenings (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    movie_id        UUID NOT NULL REFERENCES schedule.movies(id),
    cinema_hall_id  UUID NOT NULL REFERENCES schedule.cinema_halls(id),
    start_time      TIMESTAMPTZ NOT NULL,
    end_time        TIMESTAMPTZ NOT NULL,
    base_price      NUMERIC(15,2) NOT NULL CHECK (base_price > 0),
    status          VARCHAR(20) NOT NULL DEFAULT 'SCHEDULED',
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_screenings_hall_time ON schedule.screenings(cinema_hall_id, start_time, end_time);
CREATE INDEX idx_screenings_movie ON schedule.screenings(movie_id);
CREATE INDEX idx_screenings_start ON schedule.screenings(start_time);

CREATE TABLE schedule.discount_rules (
    ticket_type     VARCHAR(20) PRIMARY KEY,
    discount_fraction NUMERIC(4,3) NOT NULL CHECK (discount_fraction BETWEEN 0.0 AND 1.0),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);
```


#### Booking Schema (`booking`)

```sql
CREATE TABLE booking.reservations (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id         UUID NOT NULL,
    screening_id    UUID NOT NULL,
    status          VARCHAR(20) NOT NULL DEFAULT 'PENDING',
    total_price     NUMERIC(15,2) NOT NULL,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    expires_at      TIMESTAMPTZ NOT NULL,
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_reservations_user ON booking.reservations(user_id);
CREATE INDEX idx_reservations_screening ON booking.reservations(screening_id);
CREATE INDEX idx_reservations_status_expires ON booking.reservations(status, expires_at)
    WHERE status = 'PENDING';

CREATE TABLE booking.reserved_seats (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    reservation_id  UUID NOT NULL REFERENCES booking.reservations(id),
    seat_id         UUID NOT NULL,
    ticket_type     VARCHAR(20) NOT NULL,
    final_price     NUMERIC(15,2) NOT NULL,
    UNIQUE (reservation_id, seat_id)
);
CREATE INDEX idx_reserved_seats_reservation ON booking.reserved_seats(reservation_id);
-- Unique constraint to prevent double-booking:
CREATE UNIQUE INDEX idx_reserved_seats_active_seat
    ON booking.reserved_seats(seat_id)
    WHERE reservation_id IN (
        SELECT id FROM booking.reservations WHERE status IN ('PENDING','CONFIRMED')
    );

CREATE TABLE booking.tickets (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    reservation_id  UUID NOT NULL UNIQUE REFERENCES booking.reservations(id),
    user_id         UUID NOT NULL,
    screening_id    UUID NOT NULL,
    qr_code_data    TEXT NOT NULL,
    qr_code_image   TEXT,  -- base64 PNG
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_tickets_user ON booking.tickets(user_id);
CREATE INDEX idx_tickets_reservation ON booking.tickets(reservation_id);

CREATE TABLE booking.ticket_seats (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    ticket_id       UUID NOT NULL REFERENCES booking.tickets(id),
    seat_id         UUID NOT NULL,
    row_label       VARCHAR(10) NOT NULL,
    seat_number     INT NOT NULL,
    ticket_type     VARCHAR(20) NOT NULL,
    final_price     NUMERIC(15,2) NOT NULL
);
CREATE INDEX idx_ticket_seats_ticket ON booking.ticket_seats(ticket_id);
```

#### Payment Schema (`payment`)

```sql
CREATE TABLE payment.payments (
    id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    reservation_id          UUID NOT NULL UNIQUE,
    user_id                 UUID NOT NULL,
    amount                  NUMERIC(15,2) NOT NULL,
    status                  VARCHAR(20) NOT NULL DEFAULT 'PENDING',
    provider_transaction_id VARCHAR(255),
    payment_link            TEXT,
    created_at              TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at              TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_payments_reservation ON payment.payments(reservation_id);
CREATE INDEX idx_payments_user ON payment.payments(user_id);

CREATE TABLE payment.payment_transactions (
    id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    payment_id              UUID NOT NULL REFERENCES payment.payments(id),
    type                    VARCHAR(20) NOT NULL,  -- CHARGE, REFUND
    amount                  NUMERIC(15,2) NOT NULL,
    provider_response       JSONB,
    created_at              TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_payment_transactions_payment ON payment.payment_transactions(payment_id);
```

#### Notification Schema (`notification`)

```sql
CREATE TABLE notification.notifications (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id         UUID NOT NULL,
    type            VARCHAR(50) NOT NULL,
    subject         VARCHAR(255) NOT NULL,
    message_body    TEXT NOT NULL,
    status          VARCHAR(10) NOT NULL DEFAULT 'UNREAD',
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    read_at         TIMESTAMPTZ
);
CREATE INDEX idx_notifications_user_created ON notification.notifications(user_id, created_at DESC);

CREATE TABLE notification.notification_templates (
    type            VARCHAR(50) PRIMARY KEY,
    subject_tpl     VARCHAR(255) NOT NULL,
    body_tpl        TEXT NOT NULL,
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);
```


## REST API Endpoints

All endpoints return JSON. Authentication via `Authorization: Bearer <jwt>` header.

### Identity Context — `/api/v1/identity`

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | `/register` | None | Register new user |
| POST | `/login` | None | Login, returns AuthToken |
| GET | `/profile` | CUSTOMER | Get own profile |
| PUT | `/profile` | CUSTOMER | Update first/last name |
| PUT | `/profile/password` | CUSTOMER | Change password |

**POST /register** request:
```json
{ "email": "user@example.com", "password": "P@ssw0rd!" }
```
Response 201: `{ "userId": "uuid" }`

**POST /login** response 200:
```json
{ "token": "eyJ...", "expiresAt": "2025-01-01T12:00:00Z", "role": "CUSTOMER" }
```

### Schedule Management Context — `/api/v1/schedule`

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/screenings` | None | Browse schedule (filters: date, title, genre) |
| GET | `/screenings/{id}` | None | Screening details with seat layout |
| POST | `/admin/movies` | ADMIN | Add movie |
| PUT | `/admin/movies/{id}` | ADMIN | Edit movie |
| DELETE | `/admin/movies/{id}` | ADMIN | Remove movie |
| POST | `/admin/screenings` | ADMIN | Add screening |
| PUT | `/admin/screenings/{id}` | ADMIN | Edit screening |
| DELETE | `/admin/screenings/{id}` | ADMIN | Remove screening |
| PUT | `/admin/screenings/{id}/price` | ADMIN | Set base price |
| PUT | `/admin/discounts/{ticketType}` | ADMIN | Configure discount |

**GET /screenings** query params: `date=2025-06-01`, `title=inception`, `genre=THRILLER`

**GET /screenings/{id}** response 200:
```json
{
  "screeningId": "uuid",
  "movie": { "title": "...", "duration": 120, "genre": "THRILLER", "ageCategory": "PG_13" },
  "cinemaHall": { "id": "uuid", "name": "Hall 1" },
  "startTime": "2025-06-01T19:00:00Z",
  "basePrice": 15.00,
  "seatLayout": [
    { "seatId": "uuid", "row": "A", "number": 1, "status": "AVAILABLE" },
    { "seatId": "uuid", "row": "A", "number": 2, "status": "OCCUPIED" }
  ]
}
```

### Booking Context — `/api/v1/booking`

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | `/reservations` | CUSTOMER | Create reservation |
| GET | `/reservations/{id}` | CUSTOMER | Get reservation details |
| DELETE | `/reservations/{id}` | CUSTOMER | Cancel reservation |
| GET | `/tickets` | CUSTOMER | Get all my tickets |
| GET | `/tickets/{id}/qr` | CUSTOMER | Download QR as PNG |

**POST /reservations** request:
```json
{
  "screeningId": "uuid",
  "seats": [
    { "seatId": "uuid", "ticketType": "NORMAL" },
    { "seatId": "uuid", "ticketType": "STUDENT" }
  ]
}
```
Response 201:
```json
{
  "reservationId": "uuid",
  "totalPrice": 27.50,
  "expiresAt": "2025-06-01T19:15:00Z",
  "paymentInitData": { "paymentLink": "https://pay.example.com/..." }
}
```

### Payment Context — `/api/v1/payment`

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | `/payments` | CUSTOMER | Initiate payment for reservation |
| GET | `/payments/{id}/status` | CUSTOMER | Get payment status |
| DELETE | `/payments/{id}` | CUSTOMER | Cancel pending payment |
| POST | `/payments/{id}/refund` | CUSTOMER | Request refund |
| POST | `/callbacks/stripe` | None (HMAC) | Payment gateway webhook |

### Notification Context — `/api/v1/notifications`

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/` | CUSTOMER | Get notification history (up to 100) |
| PUT | `/{id}/read` | CUSTOMER | Mark notification as read |

### System

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/actuator/health` | None | Health check for Docker |


## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Valid registration always creates a UserAccount

*For any* valid email address (RFC 5321 compliant, ≤254 characters) and valid password (8–128 characters, containing at least one uppercase letter, one lowercase letter, one digit, and one special character), submitting a registration request SHALL result in a new UserAccount being created with the CUSTOMER role.

**Validates: Requirements 1.1**

---

### Property 2: Duplicate email registration is always rejected

*For any* email address that has already been registered, a subsequent registration attempt with the same email SHALL be rejected with a descriptive error, regardless of the password provided.

**Validates: Requirements 1.2**

---

### Property 3: Invalid email or password is always rejected

*For any* string that does not conform to RFC 5321 email format or exceeds 254 characters, or any password that violates the PasswordPolicy (too short, too long, missing required character classes), the registration request SHALL be rejected with a descriptive validation error and no UserAccount SHALL be created.

**Validates: Requirements 1.3, 1.4**

---

### Property 4: Successful login always returns a valid AuthToken

*For any* registered UserAccount, submitting the correct email and password SHALL return an AuthToken containing the correct UserId and UserRole with a defined expiry time in the future.

**Validates: Requirements 2.1**

---

### Property 5: Token verification correctly enforces role-based access

*For any* AuthToken with a given UserRole, verifying it against a required role SHALL grant access (HTTP 200) when the token's role satisfies the requirement, and SHALL deny access (HTTP 403) when it does not; an expired or invalid token SHALL always return HTTP 401.

**Validates: Requirements 2.4, 2.5, 2.6**

---

### Property 6: Valid profile update always persists changes

*For any* authenticated Customer and any valid first name and last name (non-empty, ≤100 characters each), submitting a profile update SHALL persist the new values to the UserAccount.

**Validates: Requirements 3.1**

---

### Property 7: Invalid profile data is always rejected

*For any* profile update where the first name or last name is empty or exceeds 100 characters, the request SHALL be rejected and the UserAccount SHALL remain unchanged.

**Validates: Requirements 3.2**

---

### Property 8: Valid password change always updates the stored hash

*For any* authenticated Customer, providing the correct current password and a new password that satisfies the PasswordPolicy SHALL result in the new password hash being stored; the old hash SHALL no longer verify against the old password.

**Validates: Requirements 3.3, 3.5**

---

### Property 9: Profile and password changes always trigger security notifications

*For any* successful profile data change or password change, the NotificationContext SHALL register a security InAppNotification for the affected user.

**Validates: Requirements 3.6, 3.7**

---

### Property 10: Valid movie data is always persisted to the catalog

*For any* movie with a non-empty title (≤255 chars), non-empty description (≤2000 chars), duration between 1 and 600 minutes, a valid genre, and a valid age category, submitting an add-movie request SHALL persist the movie to the catalog.

**Validates: Requirements 4.1**

---

### Property 11: Invalid movie data is always rejected

*For any* movie submission where any required field is missing, empty, or outside the defined bounds, the request SHALL be rejected with a descriptive validation error and no movie record SHALL be persisted.

**Validates: Requirements 4.2, 4.5**

---

### Property 12: Screening collision detection is exhaustive

*For any* two screenings assigned to the same cinema hall whose time intervals [startTime, endTime) overlap, the second screening creation SHALL be rejected with a collision error; non-overlapping screenings in the same hall SHALL always be accepted.

**Validates: Requirements 5.2, 5.3**

---

### Property 13: Schedule filtering satisfies logical AND

*For any* combination of date, title, and genre filters applied to GetScheduleUseCase, every returned screening SHALL satisfy ALL applied filter criteria simultaneously; no screening failing any single filter SHALL appear in the results.

**Validates: Requirements 5.6, 7.1–7.5**

---

### Property 14: PricingPolicy calculation is exact

*For any* BasePrice B and TicketType with discount fraction d (0.0 ≤ d ≤ 1.0), the FinalPrice SHALL equal `round(B × (1 − d), 2)` using half-up rounding; this property holds for all valid combinations of BasePrice and TicketType.

**Validates: Requirements 6.6**

---

### Property 15: Reservation creation blocks all selected seats atomically

*For any* set of available seats for a screening, creating a reservation SHALL atomically block all selected seats and set the reservation status to PENDING; if any seat is already occupied at the moment of creation, the entire reservation SHALL be rejected and no seats SHALL be blocked.

**Validates: Requirements 8.1, 8.3, 8.5**

---

### Property 16: Reservation timeout is always exactly 15 minutes

*For any* reservation creation timestamp T, the ReservationTimeout SHALL equal T + 15 minutes exactly, as measured by the ClockPort; the ExpireReservationsUseCase SHALL transition any PENDING reservation to EXPIRED when the current time exceeds its timeout.

**Validates: Requirements 8.4, 9.1, 9.2**

---

### Property 17: Reservation expiration releases seats and emits event

*For any* PENDING reservation whose timeout has been exceeded, the expiration process SHALL atomically change its status to EXPIRED, release all associated seats back to AVAILABLE, and emit a ReservationExpired DomainEvent; both the status change and seat release SHALL be persisted together or not at all.

**Validates: Requirements 9.2, 9.3**

---

### Property 18: Reservation cancellation releases seats and emits event

*For any* PENDING reservation owned by the requesting Customer, cancellation SHALL change the status to CANCELLED, release all associated seats back to AVAILABLE, and emit a ReservationCancelled DomainEvent.

**Validates: Requirements 10.1, 10.5**

---

### Property 19: Payment creation always produces a Pending payment with a payment link

*For any* PENDING reservation, initiating payment SHALL create a Payment aggregate with status PENDING and return a payment link or transaction identifier to the caller.

**Validates: Requirements 11.1**

---

### Property 20: Payment callback correctly transitions payment status

*For any* success callback with a matching ReservationId, the Payment status SHALL transition to ACCEPTED and a PaymentAccepted event SHALL be emitted; for any failure callback, the status SHALL transition to REJECTED and a PaymentRejected event SHALL be emitted.

**Validates: Requirements 11.2, 11.4**

---

### Property 21: Ticket generation always produces a QR code and emits events

*For any* PaymentAccepted confirmation, the BookingContext SHALL create a Ticket with a unique QRCode, persist it, and emit both TicketGenerated and TicketAvailable DomainEvents; the Reservation status SHALL be CONFIRMED.

**Validates: Requirements 12.1, 12.2, 12.3, 12.9**

---

### Property 22: GetUserTicketsUseCase returns all tickets with QR data

*For any* authenticated Customer, GetUserTicketsUseCase SHALL return all Tickets associated with that Customer's UserId, each including the QRCode data; the result SHALL be ordered by screening date descending.

**Validates: Requirements 12.7, 13.1**

---

### Property 23: Notification history is ordered and capped

*For any* authenticated Customer, GetNotificationHistoryUseCase SHALL return at most 100 InAppNotifications associated with that Customer's UserId, ordered by creation date descending; all returned notifications SHALL belong to the requesting user.

**Validates: Requirements 14.1**

---

### Property 24: New notifications always have UNREAD status

*For any* newly registered InAppNotification, its initial status SHALL be UNREAD; the status SHALL only change to READ when the Customer explicitly marks it as read.

**Validates: Requirements 14.2, 14.3**

---

### Property 25: DTO serialization round-trip preserves all fields

*For any* valid DTO or domain Value Object, serializing it to JSON and then deserializing it back to the same type SHALL produce an object whose fields are all equal to the original (all non-null fields have identical values, all null fields remain null).

**Validates: Requirements 17.2, 17.5, 17.6**


## Error Handling

### HTTP Status Code Conventions

| Scenario | HTTP Status |
|----------|-------------|
| Successful creation | 201 Created |
| Successful read/update | 200 OK |
| Successful delete/cancel | 204 No Content |
| Validation error (field bounds, format) | 422 Unprocessable Entity |
| Malformed JSON | 400 Bad Request |
| Authentication failure (missing/invalid/expired token) | 401 Unauthorized |
| Authorization failure (insufficient role, wrong owner) | 403 Forbidden |
| Resource not found | 404 Not Found |
| Business rule violation (collision, wrong status) | 409 Conflict |
| Internal server error | 500 Internal Server Error |

### Error Response Format

All error responses use a consistent JSON envelope:

```json
{
  "timestamp": "2025-06-01T19:00:00Z",
  "status": 422,
  "error": "Validation Failed",
  "message": "Request validation failed",
  "violations": [
    { "field": "password", "message": "must contain at least one uppercase letter" },
    { "field": "email", "message": "must be a valid RFC 5321 email address" }
  ],
  "path": "/api/v1/identity/register"
}
```

### Domain Exception Hierarchy

```
DomainException (base)
├── ValidationException — field-level validation failures (→ 422)
├── NotFoundException — aggregate not found (→ 404)
├── AuthorizationException — ownership violation (→ 403)
├── ConflictException — business rule violation (→ 409)
│   ├── SeatAlreadyOccupiedException
│   ├── ScreeningCollisionException
│   ├── ReservationNotCancellableException
│   └── PaymentNotCancellableException
└── InfrastructureException — external service failure (→ 500)
    ├── QRCodeGenerationException
    └── PaymentGatewayException
```

### Transactional Guarantees

- Reservation creation (seat blocking + reservation record) is a single database transaction with `SELECT FOR UPDATE` on seat rows to prevent concurrent double-booking.
- Reservation expiration (status change + seat release) is a single atomic transaction.
- Ticket creation (reservation confirmation + ticket record + QR generation) uses a saga pattern: if QR generation fails, the reservation remains CONFIRMED and the failure is logged for retry; no partial ticket record is persisted.
- Payment callback handling uses idempotency keys (providerTransactionId) to prevent duplicate processing.


## Testing Strategy

### Dual Testing Approach

The system uses a complementary combination of unit tests, property-based tests, and integration tests.

**Unit tests** cover:
- Specific examples and edge cases for domain logic
- Error conditions and boundary values
- Application service orchestration with mocked ports

**Property-based tests** cover:
- Universal properties that hold across all valid inputs (see Correctness Properties section)
- Input validation logic (email, password, price, discount)
- PricingPolicy calculation correctness
- Serialization round-trips for all DTOs and Value Objects
- Reservation timeout calculation
- Schedule filter AND-logic

**Integration tests** cover:
- Full HTTP request/response cycles via Spring Boot test slices
- Database persistence via Testcontainers (PostgreSQL)
- Event delivery between contexts
- Payment gateway callback handling
- Docker Compose startup smoke test

### Property-Based Testing Library

The system uses **[jqwik](https://jqwik.net/)** (Java property-based testing library) for all property tests.

- Minimum **100 iterations** per property test (configured via `@Property(tries = 100)`)
- Each property test is tagged with a comment referencing the design property:
  ```java
  // Feature: cinema-reservation-system, Property 14: PricingPolicy calculation is exact
  @Property(tries = 200)
  void pricingPolicyCalculationIsExact(
      @ForAll @BigRange(min = "0.01", max = "999999999.99") BigDecimal basePrice,
      @ForAll TicketType ticketType
  ) { ... }
  ```

### Test Structure per Context

```
src/test/java/
├── booking/
│   ├── domain/
│   │   ├── ReservationTest.java              (unit)
│   │   ├── PricingPolicyPropertyTest.java    (PBT — Property 14)
│   │   └── ReservationTimeoutPropertyTest.java (PBT — Property 16)
│   ├── application/
│   │   ├── CreateReservationServiceTest.java (unit, mocked ports)
│   │   └── ExpireReservationsServiceTest.java (unit, mocked ClockPort)
│   └── infrastructure/
│       └── ReservationRepositoryIntegrationTest.java (Testcontainers)
├── schedule/
│   ├── domain/
│   │   ├── ScreeningCollisionPropertyTest.java (PBT — Property 12)
│   │   └── ScheduleFilterPropertyTest.java    (PBT — Property 13)
│   └── ...
├── identity/
│   ├── domain/
│   │   ├── PasswordPolicyPropertyTest.java   (PBT — Property 3)
│   │   └── EmailValidationPropertyTest.java  (PBT — Property 3)
│   └── ...
├── payment/
│   ├── domain/
│   │   └── PaymentStatusTransitionTest.java  (unit)
│   └── ...
├── notification/
│   └── ...
└── shared/
    ├── DtoSerializationRoundTripPropertyTest.java (PBT — Property 25)
    └── ArchitectureTest.java (ArchUnit — hexagonal dependency rules)
```

### Architecture Tests

[ArchUnit](https://www.archunit.org/) tests enforce hexagonal architecture constraints at compile time:

```java
// No domain class may import from infrastructure or Spring framework
// No application class may import from infrastructure
// All port implementations must reside in the infrastructure package
```

### TDD Approach

All production code is written test-first following the Red-Green-Refactor cycle:
1. Write a failing test (unit or property) that specifies the desired behavior
2. Write the minimal production code to make it pass
3. Refactor while keeping tests green


## Technology Stack

### Backend

| Component | Technology | Rationale |
|-----------|-----------|-----------|
| Language | Java 21 (LTS) | Mandatory per spec; virtual threads (Project Loom) for concurrency |
| Framework | Spring Boot 3.3 | Industry standard; excellent hexagonal arch support via constructor injection |
| Build tool | Maven 3.9 | Mature, reproducible builds |
| Database access | Spring Data JPA + Hibernate 6 | Repository pattern maps cleanly to output ports |
| Database | PostgreSQL 16 | ACID transactions; `SELECT FOR UPDATE` for seat locking; JSONB for provider responses |
| Migrations | Flyway | Version-controlled schema migrations |
| Authentication | Spring Security + JJWT 0.12 | JWT AuthToken generation and validation |
| Password hashing | Spring Security BCrypt | Irreversible hash; configurable strength |
| QR code generation | ZXing 3.5 (Google) | Mature Java QR library; generates PNG byte arrays |
| Scheduling | Spring `@Scheduled` | Drives `ExpireReservationsUseCase` every 30 seconds |
| Event bus | Spring `ApplicationEventPublisher` | In-process events; can be swapped for RabbitMQ adapter |
| Validation | Jakarta Bean Validation (Hibernate Validator) | Declarative field validation in DTOs |
| Serialization | Jackson 2.17 | JSON with camelCase naming; custom serializers for Value Objects |
| API docs | SpringDoc OpenAPI 3 | Auto-generated Swagger UI at `/swagger-ui.html` |
| Architecture tests | ArchUnit 1.3 | Enforces hexagonal dependency rules |
| Property tests | jqwik 1.8 | Property-based testing for Java |
| Unit tests | JUnit 5 + Mockito | Standard Java testing stack |
| Integration tests | Testcontainers 1.19 | Real PostgreSQL in Docker for integration tests |

### Frontend

| Component | Technology |
|-----------|-----------|
| Framework | React 18 + Next.js 14 |
| Language | TypeScript |
| Styling | Tailwind CSS |
| HTTP client | Axios |
| State management | Zustand |
| QR display | react-qr-code |

### Infrastructure

| Component | Technology |
|-----------|-----------|
| Containerization | Docker + Docker Compose v2 |
| Database | PostgreSQL 16 (official Docker image) |
| Reverse proxy | Nginx (optional, for production) |
| Environment config | `.env` file + Docker Compose env_file |


## Docker Compose Structure

### Project Layout

```
kino-rezerwacje-app/
├── docker-compose.yml
├── .env.example
├── .env                          # gitignored
├── backend/
│   ├── Dockerfile
│   ├── pom.xml
│   └── src/
│       └── main/java/com/cinema/
│           ├── booking/
│           │   ├── domain/
│           │   ├── application/
│           │   └── infrastructure/
│           ├── schedule/
│           │   ├── domain/
│           │   ├── application/
│           │   └── infrastructure/
│           ├── identity/
│           │   ├── domain/
│           │   ├── application/
│           │   └── infrastructure/
│           ├── payment/
│           │   ├── domain/
│           │   ├── application/
│           │   └── infrastructure/
│           ├── notification/
│           │   ├── domain/
│           │   ├── application/
│           │   └── infrastructure/
│           └── shared/
│               ├── domain/       # shared Value Objects (Money, ClockPort)
│               └── infrastructure/
└── frontend/
    ├── Dockerfile
    ├── package.json
    └── src/
```

### docker-compose.yml

```yaml
version: "3.9"

services:
  db:
    image: postgres:16-alpine
    restart: unless-stopped
    environment:
      POSTGRES_DB: ${DB_NAME}
      POSTGRES_USER: ${DB_USERNAME}
      POSTGRES_PASSWORD: ${DB_PASSWORD}
    ports:
      - "${DB_PORT:-5432}:5432"
    volumes:
      - postgres_data:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U ${DB_USERNAME} -d ${DB_NAME}"]
      interval: 10s
      timeout: 5s
      retries: 5

  backend:
    build:
      context: ./backend
      dockerfile: Dockerfile
    restart: unless-stopped
    depends_on:
      db:
        condition: service_healthy
    environment:
      SPRING_DATASOURCE_URL: jdbc:postgresql://db:5432/${DB_NAME}
      SPRING_DATASOURCE_USERNAME: ${DB_USERNAME}
      SPRING_DATASOURCE_PASSWORD: ${DB_PASSWORD}
      JWT_SECRET: ${JWT_SECRET}
      JWT_EXPIRY_SECONDS: ${JWT_EXPIRY_SECONDS:-3600}
      PAYMENT_GATEWAY_API_KEY: ${PAYMENT_GATEWAY_API_KEY}
      PAYMENT_GATEWAY_BASE_URL: ${PAYMENT_GATEWAY_BASE_URL}
      SERVER_PORT: ${BACKEND_PORT:-8080}
    ports:
      - "${BACKEND_PORT:-8080}:8080"
    healthcheck:
      test: ["CMD-SHELL", "curl -f http://localhost:8080/actuator/health || exit 1"]
      interval: 15s
      timeout: 5s
      retries: 8
      start_period: 30s

  frontend:
    build:
      context: ./frontend
      dockerfile: Dockerfile
    restart: unless-stopped
    depends_on:
      backend:
        condition: service_healthy
    environment:
      NEXT_PUBLIC_API_URL: http://localhost:${BACKEND_PORT:-8080}/api/v1
      PORT: ${FRONTEND_PORT:-3000}
    ports:
      - "${FRONTEND_PORT:-3000}:3000"

volumes:
  postgres_data:
```

### .env.example

```dotenv
# Database
DB_HOST=db
DB_PORT=5432
DB_NAME=cinema_db
DB_USERNAME=cinema_user
DB_PASSWORD=change_me_in_production

# Backend
BACKEND_PORT=8080
JWT_SECRET=change_me_to_a_256_bit_random_secret
JWT_EXPIRY_SECONDS=3600

# Payment Gateway (simulated Stripe)
PAYMENT_GATEWAY_API_KEY=sk_test_placeholder
PAYMENT_GATEWAY_BASE_URL=https://api.stripe.com/v1

# Frontend
FRONTEND_PORT=3000
```

### Backend Dockerfile

```dockerfile
FROM maven:3.9-eclipse-temurin-21 AS build
WORKDIR /app
COPY pom.xml .
RUN mvn dependency:go-offline -q
COPY src ./src
RUN mvn package -DskipTests -q

FROM eclipse-temurin:21-jre-alpine
WORKDIR /app
COPY --from=build /app/target/*.jar app.jar
EXPOSE 8080
ENTRYPOINT ["java", "-jar", "app.jar"]
```

### Frontend Dockerfile

```dockerfile
FROM node:20-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci --quiet
COPY . .
RUN npm run build

FROM node:20-alpine
WORKDIR /app
COPY --from=build /app/.next/standalone ./
COPY --from=build /app/.next/static ./.next/static
COPY --from=build /app/public ./public
EXPOSE 3000
CMD ["node", "server.js"]
```

