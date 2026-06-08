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
