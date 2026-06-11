# ARCHITECTURE.md — Przewodnik Techniczny Aplikacji Kino-Rezerwacje

---

## 1. Przegląd Architektury

System to klasyczny **SPA + REST API + baza danych**:

```
┌─────────────────┐        ┌─────────────────────┐        ┌──────────────┐
│  React (SPA)    │  HTTP  │  Spring Boot (API)   │  JDBC  │  PostgreSQL  │
│  port 3000      │ ─────► │  port 8080           │ ─────► │  port 5432   │
│  Vite + TS      │ ◄───── │  Java 21             │ ◄───── │  5 schematów │
└─────────────────┘        └─────────────────────┘        └──────────────┘
```

- **Frontend**: React 18, TypeScript, Tailwind CSS, Zustand (state), React Router v6, Axios.
- **Backend**: Spring Boot 3.3, Java 21, architektura heksagonalna (porty i adaptery), 5 bounded contextów.
- **Baza**: PostgreSQL z 5 schematami (identity, schedule, booking, payment, notification). Migracje przez Flyway.
- **Konteneryzacja**: Docker Compose — kontener `backend` (Spring Boot JAR) + kontener `db` (PostgreSQL).
- **Komunikacja**: Frontend ↔ Backend przez REST (JSON). Vite proxy: `/api/v1` → `localhost:8080`.

---

## 2. Mapa Backendowa

### 2.1 Struktura katalogów

```
backend/src/main/java/com/cinema/
├── CinemaApplication.java          ← punkt startowy (@SpringBootApplication)
├── identity/                        ← Bounded Context: Użytkownicy & Auth
│   ├── application/
│   │   ├── port/in/                 ← interfejsy USE CASE (co system umie robić)
│   │   ├── port/out/                ← interfejsy PORTÓW (czego system potrzebuje)
│   │   └── service/                 ← IMPLEMENTACJA use case'ów (logika biznesowa)
│   ├── domain/                      ← encje domenowe, value objects, polityki
│   └── infrastructure/
│       ├── config/                  ← @Configuration (wiązanie beanów)
│       ├── persistence/             ← JPA entities, repozytoria Spring Data
│       └── web/                     ← REST kontrolery + DTO requestów/odpowiedzi
├── schedule/                        ← Bounded Context: Filmy, Sale, Seanse
├── booking/                         ← Bounded Context: Rezerwacje, Bilety
├── payment/                         ← Bounded Context: Płatności
├── notification/                    ← Bounded Context: Powiadomienia
└── shared/                          ← Wspólne klasy (wyjątki, security, jackson)
```

### 2.2 Warstwy w każdym kontekście

| Warstwa | Folder | Co tam leży | Przykład |
|---------|--------|-------------|----------|
| **Domain** | `domain/` | Czysta logika biznesowa. Klasy POJO bez Spring. | `Reservation.java`, `Payment.java` |
| **Application** | `application/service/` | Use case'y — orkiestracja domeny. | `ReservationApplicationService.java` |
| **Ports IN** | `application/port/in/` | Interfejsy definiujące CO system umie (wywoływane przez kontrolery). | `CreateReservationUseCase.java` |
| **Ports OUT** | `application/port/out/` | Interfejsy definiujące CZEGO system potrzebuje (implementowane przez infrastrukturę). | `ReservationRepositoryPort.java` |
| **Infrastructure** | `infrastructure/` | Adaptery — implementacja portów OUT + kontrolery REST. | `ReservationRepositoryAdapter.java` |

### 2.3 DTO vs Encja — łopatologicznie

| | **DTO (Data Transfer Object)** | **JPA Entity** |
|---|---|---|
| **Gdzie żyje** | W kontrolerach (`web/`) | W persistence (`infrastructure/persistence/`) |
| **Po co** | Kształtuje JSONa wysyłanego do/z frontendu | Mapuje się na tabelę w bazie danych |
| **Adnotacje** | `record` z `@NotNull`, `@Valid` | `@Entity`, `@Table`, `@Column` |
| **Zależność** | Zna tylko typy prymitywne (UUID, String, BigDecimal) | Zna Hibernate, JPA |
| **Przykład** | `CreatePaymentRequest(UUID reservationId, BigDecimal amount)` | `PaymentJpaEntity` z 9 kolumnami |

**Przepływ**: Kontroler przyjmuje **DTO** → mapuje na komendy domenowe → serwis aplikacyjny przetwarza → adapter repozytorium konwertuje domenę na **JPA Entity** → Hibernate wrzuca do bazy.

### 2.4 Bounded Contexty — co robi który

| Context | Schema DB | Odpowiedzialność |
|---------|-----------|-------------------|
| **Identity** | `identity` | Rejestracja, logowanie, JWT, role (ADMIN/CUSTOMER) |
| **Schedule** | `schedule` | Filmy, sale kinowe (z fotelami), seanse, ceny, zniżki |
| **Booking** | `booking` | Rezerwacje foteli, wygaszanie rezerwacji, bilety, kody QR |
| **Payment** | `payment` | Tworzenie płatności, callback z bramki, statusy, refundy |
| **Notification** | `notification` | Powiadomienia użytkownika (na razie log-only) |

---

## 3. Mapa Frontendowa

### 3.1 Struktura katalogów

```
cinema-frontend/src/
├── api/                    ← Funkcje Axios (jedno wywołanie = jedna funkcja)
│   ├── client.ts           ← Instancja Axios + interceptory (JWT, 401 logout)
│   ├── booking.api.ts      ← createReservation, getTickets, cancelReservation...
│   ├── payment.api.ts      ← createPayment, getPaymentStatus, cancelPayment
│   ├── schedule.api.ts     ← getScreenings, getScreeningDetails, addScreening...
│   └── identity.api.ts     ← login, register, getProfile...
├── components/             ← Reużywalne kawałki UI
│   ├── booking/            ← ReservationTimer, ReservationDetails
│   ├── layout/             ← Navbar, AdminLayout, ProtectedRoute
│   ├── seats/              ← SeatMap, SeatSelectionList
│   └── shared/             ← ConfirmDialog, LoadingSkeleton, FormField
├── hooks/                  ← Custom hooks (usePolling, useAuth)
├── pages/                  ← Strony routowane (1 plik = 1 widok w przeglądarce)
│   ├── admin/              ← MovieManagementPage, ScreeningManagementPage...
│   ├── LoginPage.tsx
│   ├── RegisterPage.tsx
│   ├── SchedulePage.tsx    ← Lista seansów (publiczna)
│   ├── ScreeningDetailsPage.tsx ← Wybór foteli + tworzenie rezerwacji
│   ├── ReservationConfirmationPage.tsx ← Timer + "Pay Now"
│   └── TicketsPage.tsx     ← Moje bilety z QR
├── stores/                 ← Zustand (zarządzanie stanem globalnym)
│   └── authStore.ts        ← token JWT, user, login/logout
├── types/                  ← Interfejsy TypeScript (typy requestów/response)
├── utils/                  ← Formattery (ceny, daty), walidacja
└── App.tsx                 ← Router — definicja ścieżek
```

### 3.2 Jak działa JWT i wylogowanie

```
┌────────────────────────────────────────────────────────────────┐
│  client.ts — Axios Interceptory                                 │
├────────────────────────────────────────────────────────────────┤
│                                                                  │
│  REQUEST interceptor:                                            │
│    const token = localStorage.getItem('cinema-auth-token')       │
│    if (token) config.headers.Authorization = `Bearer ${token}`   │
│                                                                  │
│  RESPONSE interceptor:                                           │
│    if (status === 401) {                                         │
│      localStorage.removeItem('cinema-auth-token')  ← CZYŚCI JWT │
│      window.location.href = '/login'               ← WYLOGUJE   │
│    }                                                             │
│    if (status === 403) toast("Brak uprawnień")                   │
│    if (status >= 500) toast("Błąd serwera")                     │
│                                                                  │
└────────────────────────────────────────────────────────────────┘
```

**Kluczowe**: Każdy HTTP 401 z backendu powoduje natychmiastowe wylogowanie. Jeśli backend zwróci 401 podczas pollingu płatności — sesja ginie.

### 3.3 Zustand AuthStore

```typescript
// stores/authStore.ts
{
  token: string | null,       // JWT przechowywany w localStorage
  user: { id, email, role },  // dane z dekodowanego tokenu
  login(email, password),     // POST /identity/login → zapisuje token
  logout(),                   // czyści token + redirect /login
  isAdmin(),                  // user.role === 'ADMIN'
}
```

---

## 4. Przepływ Danych — 3 Scenariusze

### Scenariusz A: Logowanie użytkownika

```
FRONTEND                           BACKEND                              BAZA
────────                           ───────                              ────
1. LoginPage.tsx                   
   user wpisuje email + hasło      
   klik "Login"                    
        │                          
2. authStore.login(email, pass)    
        │                          
3. identity.api.ts                 
   POST /api/v1/identity/login     
   body: {email, password}         
        │                          
        ▼                          
4.                                 IdentityController.login()
                                        │
5.                                 AuthenticationApplicationService.login()
                                   - szuka usera po email w bazie ───────► identity.user_accounts
                                   - BCrypt.verify(password, hash)          (email, password_hash, role)
                                   - jeśli OK → tokenProvider.generate()
                                   - zwraca AuthToken (JWT string)
                                        │
        ◄───────────────────────────────┘
6. Response: { token: "eyJ..." }   
        │
7. localStorage.setItem('cinema-auth-token', token)
   authStore.user = dekodowany payload
   navigate('/schedule')
```

**Skąd bierze się rola ADMIN?**
- Kolumna `role` w tabeli `identity.user_accounts` (wartość: `ADMIN` lub `CUSTOMER`).
- Wpisywana ręcznie w bazie lub ustawiana przy rejestracji (domyślnie CUSTOMER).
- Aby zrobić się adminem: `UPDATE identity.user_accounts SET role = 'ADMIN' WHERE email = 'twoj@mail.com';`

---

### Scenariusz B: Tworzenie rezerwacji i płatność

```
FRONTEND                           BACKEND                              BAZA
────────                           ───────                              ────
1. ScreeningDetailsPage.tsx
   user klika fotel na mapie
   wybiera typ biletu (NORMAL/STUDENT)
   klika "Reserve"
        │
2. booking.api.ts
   POST /api/v1/booking/reservations
   body: {screeningId, seats: [{seatId, ticketType}]}
        │
        ▼
3.                                 BookingController.createReservation()
                                   @AuthenticationPrincipal → userId z JWT
                                        │
4.                                 ReservationApplicationService.create()
                                   a) screeningAvailability.getOccupiedSeats()
                                      → sprawdza jakie fotele są PENDING/CONFIRMED
                                      → jeśli kolizja → 409 "Seats already occupied"
                                   b) pricingPolicy.calculateTotal()
                                      → cena = basePrice × (1 - discountFraction)
                                   c) Reservation.create(userId, seats, totalPrice)
                                      → status = PENDING, expiresAt = now + 15 min
                                   d) reservationRepository.save() ─────────────────► booking.reservations
                                                                                      booking.reserved_seats
                                        │
        ◄───────────────────────────────┘
5. Response: {reservationId, totalPrice, expiresAt}
   navigate(`/reservations/${reservationId}`)
        │
6. ReservationConfirmationPage.tsx
   pokazuje timer 15 min + przycisk "Pay Now"
   user klika "Pay Now"
        │
7. payment.api.ts
   POST /api/v1/payment/payments
   body: {reservationId, amount}
        │
        ▼
8.                                 PaymentController.createPayment()
                                   stripBearer(authHeader) → verify JWT
                                        │
9.                                 PaymentApplicationService.create()
                                   a) sprawdza czy już istnieje payment dla tej rezerwacji
                                      → jeśli PENDING: re-triggeruje gateway i zwraca istniejący
                                   b) Payment.create() → status PENDING
                                   c) paymentRepository.save() ─────────────────────► payment.payments
                                   d) mockGateway.createCharge()
                                      → scheduler: za 3 sek wyślij POST na /callbacks/stripe
                                        │
        ◄───────────────────────────────┘
10. Response: {paymentId, paymentLink}
    Frontend zaczyna polling co 2 sek:
    GET /api/v1/payment/payments/{id}/status
         │
         │  (po ~3 sekundach mock gateway POST /callbacks/stripe)
         │
11.                                PaymentController.handleCallback()
                                   → PaymentCallbackApplicationService.handle()
                                   → payment.accept() → status = ACCEPTED ──────────► UPDATE payments
                                   → bookingConfirmation.confirmReservation()
                                     → reservation.confirm() → status = CONFIRMED ──► UPDATE reservations
                                     → generuje bilet + kod QR ─────────────────────► booking.tickets
         │
12. Polling dostaje status "ACCEPTED"
    toast("Payment accepted!")
    navigate('/tickets')
```

**Jak ominęliśmy zbugowaną bramkę płatności:**

Frontend NIE używa `usePolling` hooka (miał problem ze stale closure w React). Zamiast tego `handlePayNow` robi prosty `for` loop:
```typescript
for (let i = 0; i < 15; i++) {
  await sleep(2000);
  const status = await getPaymentStatus(paymentId);
  if (status === 'ACCEPTED') { navigate('/tickets'); return; }
}
// po 30 sek: pokaż komunikat "trwa dłużej niż zwykle"
```

**Mock bramka** (`MockPaymentGatewayAdapter.java`) działa tak:
- Po `createCharge()` odpala `ScheduledExecutorService` z 3-sekundowym opóźnieniem.
- Po 3 sekundach robi `RestTemplate.postForEntity("http://localhost:8080/api/v1/payment/callbacks/stripe", ...)`.
- To trafia do normalnego endpointu HTTP (z pełnym Spring MVC, transakcją, itp.).
- Endpoint jest `permitAll()` w SecurityConfig (nie wymaga JWT — tak jak prawdziwy webhook Stripe'a).

---

### Scenariusz C: Admin dodaje seans (z walidacją kolizji)

```
FRONTEND                           BACKEND                              BAZA
────────                           ───────                              ────
1. ScreeningManagementPage.tsx
   Admin wypełnia formularz:
   - Film: "Interstellar"
   - Sala: "Main Hall"
   - Start: 2026-06-09 17:30
   - End:   2026-06-09 19:30
   - Cena:  25 PLN
   klika "Add Screening"
        │
2. schedule.api.ts
   POST /api/v1/schedule/admin/screenings
   headers: Authorization: Bearer <JWT>
   body: {movieId, cinemaHallId, startTime, endTime, basePrice}
        │
        ▼
3.                                 ScheduleController.addScreening()
                                   @PreAuthorize("hasRole('ADMIN')")
                                        │
4.                                 ScreeningApplicationService.add()
                                   a) Walidacja — film istnieje?
                                   b) Walidacja — sala istnieje?
                                   c) ★ WALIDACJA KOLIZJI ★
                                        │
                                        ▼
5.                                 screeningRepository.findByHallAndTimeRange(hallId, start, end)
                                   ↓ (w adapterze)
                                   ScreeningJpaRepository.findOverlapping(hallId, newStart, newEnd)
                                   
                                   QUERY SQL:
                                   SELECT s FROM screenings s
                                   WHERE s.cinema_hall_id = :hallId
                                     AND s.start_time < :newEnd      ← istniejący ZACZYNA się PRZED końcem nowego
                                     AND s.end_time > :newStart      ← istniejący KOŃCZY się PO początku nowego
                                   
                                   → Zwraca: [Screening A (16:00-18:00)]   ← KOLIZJA!
                                        │
6.                                 collisionPolicy.hasCollision(newTime, existingTimes)
                                   → TRUE (bo 17:30 < 18:00)
                                        │
7.                                 throw ConflictException(
                                     "The selected cinema hall is already occupied during this time window.")
                                        │
        ◄───────────────────────────────┘
8. HTTP 409 Conflict
   body: {status: 409, error: "Conflict", message: "The selected cinema hall..."}
        │
9. ScreeningManagementPage.tsx → catch block:
   const status = extractStatus(err);  // 409
   if (status === 409 || msg.includes('occupied') || msg.includes('conflict'))
     setBackendError("Collision detected: This hall is already booked...")
        │
10. Renderuje się czerwony box:
    ┌─────────────────────────────────────────────────────────────┐
    │ ⚠️ Collision detected: This hall is already booked for      │
    │    another movie at this time.                               │
    └─────────────────────────────────────────────────────────────┘
```

**Matematyka kolizji** (plik: `ScreeningApplicationService.java`, linia ~70):

```
Dwa przedziały czasowe [A_start, A_end] i [B_start, B_end] NAKŁADAJĄ SIĘ gdy:
    A_start < B_end  ORAZ  A_end > B_start

Przykład:
    Istniejący seans: 16:00 ─────── 18:00
    Nowy seans:              17:30 ─────── 19:30
    
    16:00 < 19:30? TAK ✓
    18:00 > 17:30? TAK ✓  → KOLIZJA!
```

---

## 5. Najważniejsze Pliki — Ściągawka

### Backend — "Gdzie to leży?"

| Chcesz znaleźć... | Szukaj w... |
|---|---|
| Endpoint REST | `*/infrastructure/web/*Controller.java` |
| Logikę biznesową | `*/application/service/*ApplicationService.java` |
| Encję bazodanową | `*/infrastructure/persistence/*JpaEntity.java` |
| Repozytorium (query SQL) | `*/infrastructure/persistence/*JpaRepository.java` |
| Konfigurację beanów | `*/infrastructure/config/*Config.java` |
| Security (JWT, CORS, role) | `shared/infrastructure/security/SecurityConfig.java` |
| Obsługę błędów (wyjątek→HTTP) | `shared/infrastructure/GlobalExceptionHandler.java` |
| Migracje Flyway (struktura DB) | `src/main/resources/db/migration/V*.sql` |
| Mock bramki płatności | `payment/infrastructure/MockPaymentGatewayAdapter.java` |
| Scheduler wygaszania rezerwacji | `booking/infrastructure/ReservationExpirationScheduler.java` |

### Frontend — "Gdzie to leży?"

| Chcesz znaleźć... | Szukaj w... |
|---|---|
| Routing (jakie URL-e istnieją) | `src/App.tsx` |
| Wywołania HTTP | `src/api/*.api.ts` |
| Konfigurację Axios + interceptory | `src/api/client.ts` |
| Globalny stan (auth) | `src/stores/authStore.ts` |
| Stronę z formularzem | `src/pages/admin/*.tsx` lub `src/pages/*.tsx` |
| Mapę foteli | `src/components/seats/SeatMap.tsx` |
| Timer rezerwacji | `src/components/booking/ReservationTimer.tsx` |
| Typy TypeScript | `src/types/*.types.ts` |

---

## 6. Komendy Do Zapamiętania

```bash
# Uruchomienie całości (PostgreSQL + Backend)
docker compose up --build

# Tylko frontend (dev server z hot reload)
cd cinema-frontend && npm run dev

# Testy backendowe (H2 in-memory, bez Dockera)
cd backend && mvn test

# Build frontendu (sprawdzenie TypeScript + Vite bundle)
cd cinema-frontend && npm run build

# Zrobienie się adminem (w psql lub pgAdmin)
docker compose exec db psql -U cinema -d cinema -c \
  "UPDATE identity.user_accounts SET role = 'ADMIN' WHERE email = 'twoj@email.com';"

# Podgląd logów backendu w Dockerze
docker compose logs -f backend

# Reset bazy (nuke & rebuild)
docker compose down -v && docker compose up --build
```

---

## 7. Znane Obejścia i Hacki

| Problem | Obejście | Plik |
|---------|----------|------|
| Mock bramka płatności nie miała transakcji na wątku | Zamiast bezpośredniego wywołania serwisu, MockGateway robi HTTP POST do `/callbacks/stripe` (jak prawdziwy Stripe) | `MockPaymentGatewayAdapter.java` |
| Duplikat klucza w `reserved_seats` przy aktualizacji rezerwacji | `@Modifying @Query("DELETE...")` + `.flush()` przed ponownym insertem | `ReservedSeatJpaRepository.java`, `ReservationRepositoryAdapter.java` |
| Polling płatności blokował się na React stale closure | Zamieniony na prostą pętlę `for` wewnątrz `handlePayNow` (max 30 sek) | `ReservationConfirmationPage.tsx` |
| Kontroler płatności wylogowywał usera (401) | `PaymentController` nie usuwał prefixu "Bearer " przed walidacją JWT → dodano `stripBearer()` | `PaymentController.java` |
| Rezerwacje nie wygasały (fotele zablokowane na zawsze) | Dodano `@Scheduled` co 30 sek → `expireOverdue()` | `ReservationExpirationScheduler.java` |
| Walidacja kolizji seansów nie działała | Query `findByCinemaHallIdAndStartTimeBetween` zamienione na `findOverlapping` z prawidłowym warunkiem nakładania | `ScreeningJpaRepository.java` |
