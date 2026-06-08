## System Architecture and Implementation Constraints

This section defines the mandatory architectural styles, design methodologies, and programming constraints that must be strictly followed during the development process.

### Core Architectural Guidelines
*   **Clean Architecture & Hexagonal Architecture:** The backend core must strictly implement Hexagonal Architecture (Ports and Adapters pattern) to isolate the domain logic from external infrastructures (frameworks, databases, UI).
*   **Service-Oriented / Microservices:** The system must be designed using either Service-Oriented Architecture (SOA) or Microservices Architecture (MSA).
*   **Design Principles:** Every component must adhere to **SOLID** principles, utilizing appropriate design and analytical patterns where necessary.

### Development Methodologies (Mandatory)
*   **Domain-Driven Design (DDD):** Implementation must follow DDD practices. Code must maintain absolute consistency with the domain model, utilizing Aggregates, Entities, Value Objects, and Repositories.
*   **Model-Driven Development (MDD):** The system behavior and structure should map directly to the defined system models and domain-specific language concepts.
*   **Event-Driven Architecture (EDA):** The components should communicate and react asynchronously based on system events.
*   **Test-Driven Development (TDD):** Code implementation must be driven by automated tests, ensuring high test coverage from the ground up.

### Technology Stack and Implementation Language
*   **Backend Core:** Must be implemented in **Java**.
*   **Language Standards:** All source code, variable names, database schemas, APIs, and comments must be written exclusively in **English**.
*   **Other Components:** Frontend and infrastructure layers can use appropriate technologies relevant to their operational requirements (e.g., Flutter, Node.js).
*   **Integration & Deployment:** All components, including the user interface, data repositories, and infrastructure adapters, must be fully integrated and runnable in a unified development/deployment environment (e.g., Docker/Docker-Compose).
# Strategia

**System rezerwacji w kinie**  
**Wizja dziedziny**  
	Celem systemu jest umożliwienie klientowi zakupu biletu na konkretny seans                      w sposób intuicyjny, przy jednoczesnym zapewnieniu pracownikom kina narzędzi do zarządzania repertuarem. Kluczowym wyzwaniem jest zapewnienie spójności (brak możliwości zarezerwowania tego samego miejsca dwa razy) oraz obsługa czasu (rezerwacje wygasają, jeśli nie zostaną opłacone).

**Określenie dziedziny**  
**Dziedzina: Rezerwacja i sprzedaż biletów do kina**

Dziedzina obejmuje:

* Wybór filmu  
* Wybór seansu (sala, dzień i godzina)  
* Wybór miejsca na sali  
* Zakup biletu i rezerwacja miejsca  
* Obsługa płatności za bilet  
* Przypisanie biletu do użytkownika  
* Zarządzanie repertuarem kina

**Określenie poddziedzin**

**Poddziedzina: Zarządzanie repertuarem**

Poddziedzina obejmuje:

* Dodawanie filmów i seansów  
* Usuwanie filmów i seansów  
* Przypisanie sal do seansu  
* Zarządzanie cennikiem seansów

**Poddziedzina: Zarządzanie kontami użytkowników**

Poddziedzina obejmuje:

* Rejestracja do systemu  
* Logowanie do systemu  
* Podgląd aktualnych biletów

**Poddziedzina: Komunikacja z użytkownikiem**

Poddziedzina obejmuje:

* Zarządzanie powiadomieniami wewnątrz aplikacji  
* Generowanie widoku biletu  
     
  ***Poddziedzina: System płatności (dziedzina generyczna)***

Poddziedzina obejmuje:

*  Użycie gotowego serwisu do płatności np. Przelewy24, Stripe

**Konteksty ograniczone (Bounded Contexts)**

System został podzielony na konteksty ograniczone zgodnie z podejściem Domain-Driven Design. Każdy kontekst odpowiada za określony fragment logiki biznesowej oraz posiada własny model dziedziny. W taki sposób powstało pięć kontekstów ograniczonych: **Booking Context, Schedule Management Context, Identify Context, Notification Context, Payment Context.**

![][image1]

 Rys. 1: Diagram Bounded Contexts (Konteksty ograniczone)

 

**Język wszechobecny**

| Pojęcie (PL) | Pojęcie (EN) | Definicja |
| :---- | :---- | :---- |
| Repertuar | Schedule | Zbiór wszystkich zaplanowanych seansów w danym okresie |
| Seans | Screening | Konkretne wyświetlenie filmu w określonej sali i czasie |
| Miejsce | Seat | Fizyczny fotel w sali kinowej (zidentyfikowany przez rząd i numer) |
| Użytkownik | User | Zarejestrowana osoba posiadająca konto, jedyny podmiot uprawniony do rejestracji |
| Konto użytkownika | User Account | Profil zawierający dane osobowe, poświadczenia i historię rezerwacji. |
| Rezerwacja | Reservation | Czasowe zablokowanie miejsca dla klienta przed zakupem.  |
| Bilet | Ticket | Potwierdzenie zakupu dostępne w panelu użytkownika, zawierające kod QR  |
| Kod QR | QR Code | Unikalny identyfikator graficzny biletu, generowany i dostępny w aplikacji. |
| Miejsce zajęte | Occupied | Status miejsca, na które istnieje już ważna rezerwacja lub bilet.  |
| Miejsce wolne | Available | Status miejsca, które można zarezerwować.  |
| Typ Biletu | Ticket Type | Kategoria określająca uprawnienia do zniżki (Normal, Student, Senior, Child).  |
| Cena Bazowa | Base Price | Standardowa cena za miejsce na dany Seans, przed nałożeniem zniżek.  |
| Polityka Cenowa | Pricing Policy | Reguła (wzorzec Strategy), która oblicza cenę końcową na podstawie Typu Biletu i Ceny Bazowej.  |
| Cena Końcowa | Final Price | Kwota do zapłaty po uwzględnieniu wszystkich zniżek dla danej Rezerwacji.  |
| Limit czasu | Reservation Timeout | Czas (15 min), po którym nieopłacona rezerwacja jest automatycznie usuwana. |
| Zdarzenie dziedziny | Domain Event | Istotna zmiana w systemie (np. `ReservationConfirmed`), wyzwalająca inne akcje.  |
| Agregat  | Aggregate  | Spójny zbiór obiektów domenowych traktowany jako całość (np. Rezerwacja z Miejscami).  |
| Token Dostępu  Powiadomienie In-App  | **Auth Token**  In-App Notification  | Klucz sesji zalogowanego użytkownika. Komunikat wyświetlany użytkownikowi wewnątrz aplikacji (zamiast e-maila).  |

**Wymagania funkcjonalne**  
*Perspektywa Klienta:*

1. Rejestracja i Logowanie: Dostęp do funkcji rezerwacyjnych wyłącznie dla  
   zarejestrowanych i zalogowanych użytkowników (brak możliwości zakupu jako gość). Zapewnia to spójność danych i bezpieczeństwo transakcji.  
2. Zarządzanie Profilem: Możliwość samodzielnej edycji danych osobowych (imię,  
   nazwisko) oraz bezpiecznej zmiany hasła dostępu.  
3. Panel "Moje Bilety": Centralne repozytorium na koncie użytkownika, przechowujące historię wszystkich rezerwacji.  
4. Przeglądanie Repertuaru: Możliwość filtrowania filmów po dacie, tytule lub gatunku.  
5. Wybór Miejsca: Interaktywny podgląd sali z rozróżnieniem miejsc wolnych i zajętych.  
6. Tworzenie Rezerwacji: Wybranie miejsc na dany seans i przypisanie ich do konta użytkownika.  
7. Opłacenie Rezerwacji: Integracja (symulowana) z systemem płatności (np. Stripe), która zmienia status rezerwacji na "Confirmed" i generuje bilet.  
8. Anulowanie Rezerwacji: Możliwość rezygnacji przez klienta lub automatyczne zwolnienie miejsc po 15 minutach braku wpłaty.  
9. Wybór taryfy: Podczas wybierania miejsca, Klient musi przypisać do każdego wybranego Miejsca (Seat) konkretny Typ Biletu (Ticket Type) (np.Normalny, Studencki, Senior)  
10. Podsumowanie kosztów: System musi dynamicznie obliczyć i wyświetlić Cenę Końcową przed sfinalizowaniem Rezerwacji.  
    Obsługa Biletów QR:  
11. Generowanie: Automatyczne tworzenie unikalnego kodu QR po potwierdzeniu płatności.  
12. Dostępność: Wyświetlanie biletu bezpośrednio w aplikacji po zakupie oraz stały  
    dostęp w panelu użytkownika.  
13. Pobieranie: Funkcja zapisu biletu z kodem QR jako pliku graficznego w pamięci urządzenia.  
    

*Perspektywa Administratora:*

1. Zarządzanie Katalogiem Filmów: Dodawanie, edycja i usuwanie opisów filmów, czasów trwania i kategorii wiekowych.  
2. Planowanie Seansów: Przypisywanie filmów do konkretnych sal w danym czasie (system musi pilnować, by seanse w jednej sali na siebie nie nachodziły).  
3. Konfiguracja zniżek: Administrator może zdefiniować wysokość zniżek (procentowo) dla poszczególnych Typów Biletów.  
4. Zarządzanie cennikiem seansów: Możliwość ustawienia różnych Cen Bazowych (np. bilety na seans wieczorny w weekend są droższe niż we wtorek rano).

**Określenie usług dziedziny**

Dokumentacja PU1:   
● numer: PU1  
● nazwa: **Rezerwacja biletu**  
● cel: Klient rezerwuje wybrane miejsce na seans.  
● warunki wstępne:

- [ ] Wybrane miejsca są dostępne.

● warunki końcowe:

- [ ] Miejsce zostało zarezerwowane.  
- [ ] Klient może przejść do płatności.

● scenariusz:

1. Klient wybiera film.  
2. System wyświetla dostępne seanse.  
3. Klient wybiera seans.  
4. System wyświetla plan sali kinowej.  
5. Klient wybiera miejsce.  
6. System sprawdza dostępność miejsc.  
7. System blokuje wybrane miejsce na określony limit czasowy.  
8. Klient potwierdza rezerwację.  
9. System zapisuje rezerwację.  
10. System przekierowuje klienta do płatności.

Dokumentacja PU2:   
● numer: PU2  
● nazwa: **Zakup biletu**  
● cel: Klient (Aktor) dokonuje zakupu biletu.  
● warunki wstępne: 

- [ ] Istnieje aktywna rezerwacja. 

● warunki końcowe: 

- [ ] Płatność została zaakceptowana.  
- [ ] Bilet został przypisany do użytkownika.  
- [ ] Klient otrzymał potwierdzenie zakupu.

● scenariusz:   
1\.  Klient wybiera zakup biletu.  
2\.  System przekazuje dane do operatora płatności.   
3\.  Operator płatności autoryzuje transakcję.   
4\.  System odbiera wynik płatności.   
5\.  System zmienia status rezerwacji na „Confirmed”.   
6\.  System generuje bilet.   
7\.  System udostępnia bilet w panelu użytkownika .   
8\.  Klient otrzymuje potwierdzenie zakupu. 

Dokumentacja PU3:   
● numer: PU3  
● nazwa: **Zarządzanie repertuarem**  
● cel: Administrator zarządza filmami oraz seansami.

● warunki wstępne:

- [ ] Administrator jest zalogowany do systemu.

● warunki końcowe:

- [ ] Repertuar został zmodyfikowany.

● scenariusz:

1. Administrator wchodzi do zakładki z repertuarem kina.  
2. System wyświetla listę filmów i seansów.  
3. Administrator dodaje, modyfikuje lub usuwa film lub seans.  
4. System zapisuje zmiany w repertuarze.  
5. System wyświetla komunikat o poprawnym zapisaniu zmian.

Dokumentacja PU4:  
● numer: PU4  
● nazwa: **Rejestracja użytkownika**  
● cel: Użytkownik tworzy konto w systemie.

● warunki wstępne:

- [ ] Użytkownik nie posiada konta na danym adresie mailowym.

● warunki końcowe:

- [ ] Konto użytkownika zostało utworzone.

● scenariusz:

1. Użytkownik wybiera opcję rejestracji.  
2. System wyświetla formularz rejestracyjny (email, hasło).  
3. Użytkownik wpisuje dane konta.  
4. System sprawdza poprawność danych.  
5. System tworzy konto użytkownika.  
6. System wyświetla komunikat o poprawnej rejestracji.

Dokumentacja PU5:

● numer: PU5  
● nazwa: **Logowanie użytkownika**  
● cel: Użytkownik loguje się  do swojego konta.

● warunki wstępne:

- [ ] Konto użytkownika istnieje w systemie.

● warunki końcowe:

- [ ] Użytkownik został zalogowany.

● scenariusz:

1. Użytkownik wybiera opcję logowania.  
2. System wyświetla formularz logowania (email, hasło).  
3. Użytkownik podaje email i hasło.  
4. System weryfikuje dane logowania.  
5. System przyznaje dostęp do konta użytkownikowi.  
6. System wyświetla stronę główną.

Dokumentacja PU6:

● numer: PU6  
● nazwa: **Udostępnienie biletu cyfrowego z kodem QR**   
● cel: System generuje unikalny kod QR i udostępnia bilet w panelu użytkownika. 

● warunki wstępne:

- [ ] Użytkownik jest zalogowany.   
- [ ] Płatność za rezerwację została zaakceptowana (status: *Confirmed*). 

● warunki końcowe:

- [ ] Bilet z kodem QR jest dostępny na koncie użytkownika.   
- [ ] Użytkownik ma możliwość pobrania biletu na urządzenie. 

● scenariusz:

1. System wykrywa zmianę statusu płatności na potwierdzoną.  
2. System wywołuje moduł generowania kodów QR   
3. System generuje unikalny **Kod QR** powiązany z identyfikatorem **Rezerwacji** i **Użytkownika**.  
4. System przypisuje wygenerowany bilet do **Panelu "Moje Bilety"** zalogowanego użytkownika.  
5. System wyświetla komunikat o sukcesie i prezentuje przycisk umożliwiający natychmiastowe wyświetlenie oraz **Pobranie** biletu.  
6. Użytkownik uzyskuje dostęp do biletu cyfrowego.

**Przypadek użycia**

# Taktyka

# **1\.**  **Styl architektoniczny**

System został zaprojektowany zgodnie z podejściem:

●     Domain-Driven Design (DDD),  
●     Clean Architecture,  
●     Hexagonal Architecture (Ports & Adapters).

Celem zastosowania tego podejścia jest oddzielenie logiki biznesowej od szczegółów technicznych, takich jak:

●     baza danych,  
●     system płatności,  
●     generowanie zasobów cyfrowych (kodów QR) ,  
●     interfejs użytkownika.

Najważniejszą zasadą architektury jest kierunek zależności — warstwy zewnętrzne mogą zależeć od wewnętrznych, natomiast logika domenowa pozostaje niezależna od infrastruktury.

Stripe/QR Generator

**Warstwa domenowa (Domain Layer)**

Odpowiada za:

●     logikę biznesową,  
●     agregaty,  
●     encje,  
●     reguły domenowe,  
●     zdarzenia domenowe.

Warstwa nie zależy od frameworków ani infrastruktury.

---

**Warstwa aplikacji (Application Layer)**

Odpowiada za:

●     realizację przypadków użycia,  
●     orkiestrację procesów,  
●     transakcje,  
●     komunikację między domeną a infrastrukturą.

---

**Warstwa infrastruktury (Infrastructure Layer)**

Odpowiada za:

●     dostęp do bazy danych,  
●     integrację z Stripe,  
●     generowanie zasobów cyfrowych (kodów QR) ,  
●     implementację repozytoriów.

---

**Adaptery i porty**

Komunikacja między domeną a światem zewnętrznym odbywa się za pomocą:

●     portów (interfejsów),  
●     adapterów (implementacji).

# **2\.**  **Model struktury całego systemu**

Celem zastosowanej architektury jest oddzielenie logiki biznesowej od szczegółów infrastrukturalnych takich jak baza danych, system płatności czy komunikacja e-mail.

System składa się z następujących głównych elementów:

* interfejs użytkownika klienta,  
* panel administratora,  
* backend aplikacyjny,  
* baza danych,  
* system płatności,  
* system e-mail,  
* ewentualny scheduler/timer,  
* zewnętrzny operator płatności.

MIEJSCE NA DIAGRAM 

# 3\. Model struktury i zachowania backendu systemu 

Backend dzielimy na:   

* Warstwa interfejsów / adapterów wejściowych  
* Warstwa aplikacji  
* Warstwa dziedziny  
* Warstwa infrastruktury / adapterów wyjściowych

## Porty (interfejsy — część domeny/aplikacji)

1. ### Booking Context:

   1. sprawdzenie dostępności miejsc,  
      2. utworzenie rezerwacji,  
      3. zablokowanie miejsc,  
      4. anulowanie rezerwacji,  
      5. obsługę wygaśnięcia rezerwacji,  
      6. potwierdzenie rezerwacji po płatności,  
      7. utworzenie biletu po udanej płatności,  
      8. udostępnienie biletów użytkownika.

   #### PORTY WEJSCIOWE:

      ●     CreateReservationUseCase

         ○     wybór seansu,

         ○     wybór miejsc,

         ○     wybór typu biletu dla każdego miejsca,

         ○     sprawdzenie dostępności,

         ○     obliczenie ceny,

         ○     utworzenie rezerwacji,

         ○     zablokowanie miejsca na 15 minut.

         ○     przygotowanie danych potrzebnych do rozpoczęcia płatności

      ●     CancelReservationUseCase

         ○     anulowanie rezerwacji przez klienta,

         ○     zmiana statusu rezerwacji na Cancelled

         ○     zwolnienie miejsc.

      ●     GetReservationDetailsUseCase

         ○     pobranie szczegółów rezerwacji,

      ●     GetUserTicketsUseCase

         ○     wyświetlenie biletów użytkownika,

         ○     pobranie kodu QR biletu.

      ●     ConfirmReservationPaymentUseCase

         ○     zmiana statusu rezerwacji na Confirmed,

         ○     utworzenie biletu po udanej płatności,

         ○     wygenerowanie kodu QR biletu,

         ○     przypisanie biletu do użytkownika,

         ○     zapisanie biletu w systemie,

         ○     udostępnienie biletu w panelu,

         ○     zakończenie procesu zakupu biletu.

      ●     ExpireReservationsUseCase

         ○     cykliczne sprawdzanie aktywnych, nieopłaconych rezerwacji,

         ○     wyszukanie rezerwacji, które przekroczyły limit 15 minut,

         ○     zmiana statusu wygasłych rezerwacji na Expired,

         ○     zwolnienie zablokowanych miejsc,

         ○     zapisanie zmian w rezerwacji,

         ○     zlecenie powiadomienia użytkownika o wygaśnięciu rezerwacji.

 

#### USŁUGI APLIKACJI:

●     ReservationApplicationService  
○     porty wejsciowe  
■     CreateReservationUseCase  
■     CancelReservationUseCase  
■     GetReservationDetailsUseCase  
■     ExpireReservationsUseCase  
○     Domeny:  
■     Reservation  
■     SeatReservation  
■     ReservationStatus  
■     SeatAvailabilityService  
■     ReservationExpirationPolicy  
■     PricingPolicy  
○     Porty wyjściowe  
■     ReservationRepositoryPort  
■     ScreeningAvailabilityPort  
■     ClockPort  
●     BookingApplicationService  
○     Porty wejściowe  
■     ConfirmReservationPaymentUseCase  
○     Porty wyjściowe  
■     ReservationRepositoryPort  
■     TicketRepositoryPort  
■     NotificationRequestPort  
■     QRCodeGeneratorPort  
●     TicketApplicationService  
○     Porty wejściowe  
■     GetUserTicketsUseCase  
○     Domeny:  
■     Ticket  
■     QRCode  
■     TicketStatus  
■     TicketGenerationService  
○     Porty wyjściowe:  
■     TicketRepositoryPort  
■     QRCodeGeneratorPort  
■     NotificationRequestPort

####         	WARSTWA DZIEDZINY:

        	Agregaty:

●     Reservation  
●     Ticket

Encje / obiekty:

● 	ReservedSeat

Value Objects:

●     ReservationId  
●     TicketId  
●     ScreeningId  
●     UserId  
●     SeatId  
●     Money  
●     TicketType  
●     QRCode  
●     ReservationStatus

Usługi dziedziny:

●     SeatAvailabilityService  
●     PricingPolicy  
●     ReservationExpirationPolicy  
●     TicketGenerationService

#### PORTY WYJŚCIOWE:     	

●     ReservationRepositoryPort  
○     zapis nowej rezerwacji,  
○     pobranie rezerwacji po identyfikatorze,  
○     pobranie aktywnych rezerwacji użytkownika,  
○     pobranie rezerwacji po identyfikatorze użytkownika,  
○     sprawdzenie, czy dla danego miejsca istnieje aktywna rezerwacja,  
○     wyszukanie rezerwacji, które wygasły,  
○     aktualizacja statusu rezerwacji,  
○     usunięcie albo oznaczenie wygasłej rezerwacji,  
○     zapis zmian po anulowaniu lub potwierdzeniu rezerwacji.  
●     ScreeningAvailabilityPort  
○     sprawdzenie, czy wybrany seans istnieje,  
○     pobranie danych seansu potrzebnych do rezerwacji,  
○     sprawdzenie, czy wybrane miejsca należą do sali przypisanej do seansu,  
○     sprawdzenie układu sali,  
○     sprawdzenie dostępności miejsc,  
○     pobranie ceny bazowej seansu,  
○     pobranie informacji potrzebnych do obliczenia ceny biletu,  
○     komunikacja z Schedule Management Context  
●     ClockPort  
○     pobranie aktualnego czasu systemowego,  
○     ustalenie czasu utworzenia rezerwacji,  
○     wyliczenie czasu wygaśnięcia rezerwacji,  
○     sprawdzenie, czy rezerwacja przekroczyła limit 15 minut,  
●     TicketRepositoryPort  
○     zapis nowego biletu,  
○     pobranie biletu po identyfikatorze,  
○     pobranie biletów przypisanych do użytkownika,  
○     pobranie biletu powiązanego z konkretną rezerwacją,  
○     zapis kodu QR lub danych potrzebnych do jego odtworzenia,  
○     pobranie historii biletów użytkownika,  
○     aktualizacja danych biletu, jeśli jest wymagana.  
●     PaymentRequestPort  
○     zlecenie utworzenia płatności dla rezerwacji,  
○     przekazanie danych rezerwacji do Payment Context,  
○     przekazanie kwoty do zapłaty,  
○     pobranie linku lub identyfikatora płatności,  
○     sprawdzenie statusu płatności,  
○     komunikacja z Payment Context bez bezpośredniego zależenia od zewnętrznego operatora płatności.  
●     NotificationRequestPort  
**Powiadomienie o dostępności biletu:** Przekazanie informacji o wygenerowaniu kodu QR i gotowości biletu do wyświetlenia w panelu użytkownika.  
**Rejestracja potwierdzenia zakupu:** Zlecenie wygenerowania wewnętrznego powiadomienia systemowego o poprawnym sfinalizowaniu transakcji.  
**Powiadomienie o anulowaniu rezerwacji:** Zlecenie wyświetlenia informacji w panelu użytkownika o manualnym anulowaniu rezerwacji przez klienta lub administratora.  
**Powiadomienie o wygaśnięciu rezerwacji:** Przesłanie informacji o automatycznym zwolnieniu miejsca po upływie 15 minut (Reservation Timeout).  
**Przekazanie danych:** Transfer identyfikatorów Użytkownika, Rezerwacji oraz wygenerowanego Biletu Cyfrowego do `Notification Context` w celu stworzenia widoku powiadomienia.  
**Komunikacja z Notification Context:** Interfejs służący do wyzwalania zdarzeń powiadomień (In-App Notifications) bez użycia kanałów zewnętrznych (e-mail).

●     QRCodeGeneratorPort  
○     wygenerowanie unikalnego kodu QR dla biletu,  
○     utworzenie danych QR na podstawie identyfikatora biletu,  
○     utworzenie kodu QR możliwego do wyświetlenia w aplikacji,  
○     utworzenie kodu QR możliwego do pobrania jako plik graficzny,

2. ### Schedule Management Context:

   1. zarządzanie repertuarem kina,  
      2.  dodawanie filmów,  
      3.  edycja filmów,  
      4.  usuwanie filmów,  
      5.  tworzenie seansów,  
      6.  edycja seansów,  
      7.  usuwanie seansów,  
      8.  przypisywanie sal do seansów,  
      9.  sprawdzanie, czy seanse w jednej sali się nie nakładają,  
      10. zarządzanie cennikiem seansów,  
      11.  udostępnianie danych seansu dla Booking Context.

#### PORTY WEJŚCIOWE:

●     AddMovieUseCase  
○     dodanie nowego filmu do katalogu,  
○     podanie tytułu filmu,  
○     podanie opisu filmu,  
○     podanie czasu trwania filmu,  
○     podanie gatunku filmu,  
○     podanie kategorii wiekowej,  
○     zapisanie filmu w repertuarze.  
●     EditMovieUseCase  
○     edycja danych istniejącego filmu,  
○     zmiana tytułu filmu,  
○     zmiana opisu filmu,  
○     zmiana czasu trwania filmu,  
○     zmiana gatunku filmu,  
○     zmiana kategorii wiekowej,  
○     zapisanie zmodyfikowanych danych filmu.  
●     RemoveMovieUseCase  
○     usunięcie filmu z katalogu,  
○     sprawdzenie, czy film istnieje,  
○     sprawdzenie, czy film nie ma aktywnych zaplanowanych seansów,  
○     usunięcie filmu albo oznaczenie go jako nieaktywny.  
●     AddScreeningUseCase  
○     utworzenie nowego seansu,  
○     wybór filmu,  
○     wybór sali kinowej,  
○     wybór daty i godziny seansu,  
○     ustawienie ceny bazowej seansu,  
○     sprawdzenie, czy sala jest dostępna w danym czasie,  
○     sprawdzenie, czy seans nie nachodzi na inny seans w tej samej sali,  
○     zapisanie seansu w repertuarze.  
●     EditScreeningUseCase  
○     edycja danych seansu,  
○     zmiana daty lub godziny seansu,  
○     zmiana sali kinowej,  
○     zmiana ceny bazowej,  
○     sprawdzenie kolizji czasowych w sali,  
○     zapisanie zmienionych danych seansu.  
●     RemoveScreeningUseCase  
○     usunięcie seansu z repertuaru,  
○     sprawdzenie, czy seans istnieje,  
○     sprawdzenie, czy na seans nie ma aktywnych rezerwacji lub sprzedanych biletów,  
○     usunięcie seansu albo oznaczenie go jako anulowany.  
●     SetScreeningPriceUseCase  
○     ustawienie ceny bazowej dla seansu,  
○     zmiana ceny bazowej seansu,  
○     sprawdzenie poprawności kwoty,  
○     zapisanie nowej ceny bazowej.  
●     GetScheduleUseCase  
○     pobranie repertuaru kina,  
○     filtrowanie seansów po dacie,  
○     filtrowanie seansów po filmie,  
○     filtrowanie filmów po tytule lub gatunku,  
○     wyświetlenie listy dostępnych seansów dla klienta.  
●     GetScreeningDetailsUseCase  
○     pobranie szczegółów konkretnego seansu,  
○     pobranie danych filmu,  
○     pobranie danych sali,  
○     pobranie układu miejsc w sali,  
○     pobranie ceny bazowej seansu,  
○     udostępnienie danych potrzebnych do rezerwacji.

#### USŁUGI APLIKACJI:

●     MovieApplicationService  
○     Porty wejściowe  
■     AddMovieUseCase  
■      EditMovieUseCase  
■      RemoveMovieUseCase  
○     Domeny:  
■      Movie  
■      MovieTitle  
■      MovieDescription  
■      Duration  
■      AgeCategory  
■      Genre  
○     Porty wyjściowe  
■      MovieRepositoryPort  
●     ScreeningApplicationService  
○     porty wejściowe  
■      AddScreeningUseCase  
■      EditScreeningUseCase  
■      RemoveScreeningUseCase  
■      GetScreeningDetailsUseCase  
○     Domeny:  
■      Screening  
■      CinemaHall  
■      ScreeningTime  
■      SeatLayout  
■      Schedule  
■      ScreeningCollisionPolicy  
○     Porty wyjściowe  
■      ScreeningRepositoryPort  
■      CinemaHallRepositoryPort  
■      MovieRepositoryPort  
■      BookingAvailabilityCheckPort  
■      ClockPort  
●     ScheduleApplicationService  
○     porty wejściowe  
■      GetScheduleUseCase  
○     Domeny:  
■      Schedule  
■      Movie  
■      Screening  
■      ScreeningTime  
○     Porty wyjściowe  
■      ScheduleRepositoryPort  
■      ScreeningRepositoryPort  
■      MovieRepositoryPort  
●     PricingApplicationService  
○     porty wejściowe  
■     SetScreeningPriceUseCase  
○     Domeny:  
■      BasePrice  
■      Money  
■      Screening  
○     Porty wyjściowe  
■      ScreeningRepositoryPort 	

#### WARSTWA DZIEDZINY:

●     Agregaty:  
  • Movie  
  • Screening  
  • Schedule  
  • CinemaHall  
●     Encje / obiekty:  
  • Seat  
  • SeatLayout  
●     Value Objects:  
  • MovieId  
  • ScreeningId  
  • CinemaHallId  
  • SeatId  
  • MovieTitle  
  • Duration  
  • Genre  
  • AgeCategory  
  • ScreeningTime  
  • BasePrice  
  • Money  
●     Usługi dziedziny:  
  • ScreeningCollisionPolicy  
  • ScheduleAvailabilityService  
  • ScreeningPricePolicy

#### PORTY WYJŚCIOWE:

●     MovieRepositoryPort  
○     zapis nowego filmu,  
○     pobranie filmu po identyfikatorze,  
○     pobranie listy filmów,  
○     wyszukiwanie filmu po tytule,  
○     filtrowanie filmów po gatunku,  
○     aktualizacja danych filmu,  
○     usunięcie filmu albo oznaczenie go jako nieaktywny.  
●     ScreeningRepositoryPort  
o   zapis nowego seansu,  
o   pobranie seansu po identyfikatorze,  
o   pobranie seansów dla danego filmu,  
o   pobranie seansów w wybranym dniu,  
o   pobranie seansów dla konkretnej sali,  
o   aktualizacja danych seansu,  
o   aktualizacja ceny bazowej seansu,  
o   usunięcie seansu albo oznaczenie go jako anulowany,  
o   sprawdzenie, czy w sali istnieje już seans w danym przedziale czasowym.

●     CinemaHallRepositoryPort  
○     zapis danych sali kinowej,  
○     pobranie sali po identyfikatorze,  
○     pobranie listy sal,  
○     pobranie układu miejsc w sali,  
○     sprawdzenie, czy sala istnieje,  
○     aktualizacja danych sali,  
○     aktualizacja układu miejsc w sali.  
●     ScheduleRepositoryPort  
○     pobranie repertuaru kina,  
○     pobranie repertuaru dla konkretnego dnia,  
○     pobranie repertuaru dla konkretnego filmu,  
○     pobranie aktywnych seansów,  
○     pobranie seansów dostępnych dla klientów.  
●     BookingAvailabilityCheckPort  
○     sprawdzenie, czy dla danego seansu istnieją aktywne rezerwacje,  
○     sprawdzenie, czy dla danego seansu istnieją sprzedane bilety,  
○     komunikacja z Booking Context,  
○     zabezpieczenie przed usunięciem seansu, na który istnieją rezerwacje lub bilety.  
●     ClockPort

* pobranie aktualnego czasu systemowego,  
* sprawdzenie, czy planowany seans znajduje się w przyszłości,  
* sprawdzenie poprawności daty i godziny seansu,  
* pomoc przy walidacji repertuaru.  
   

3. ### Identify Context:

   1. rejestracja użytkownika,  
      2. logowanie użytkownika,  
      3. zarządzanie kontem użytkownika,  
      4. zmiana danych profilu,  
      5. zmiana hasła,  
      6. weryfikacja danych logowania,  
      7. nadawanie ról użytkownikom,  
      8. udostępnianie danych użytkownika dla Booking Context.

#### PORTY WEJŚCIOWE:

●     RegisterUserUseCase  
○     utworzenie nowego konta użytkownika,  
○     podanie adresu e-mail,  
○     podanie hasła,  
○     sprawdzenie poprawności adresu e-mail,  
○     sprawdzenie, czy konto o podanym adresie e-mail już istnieje,  
○     zahashowanie hasła,  
○     zapisanie użytkownika w systemie,  
○     przypisanie domyślnej roli klienta.

●     LoginUserUseCase  
○     logowanie użytkownika do systemu,  
○     podanie adresu e-mail,  
○     podanie hasła,  
○     sprawdzenie, czy konto istnieje,  
○     weryfikacja hasła,  
○     wygenerowanie tokena dostępu,  
○     przyznanie dostępu do konta użytkownika.

●     UpdateProfileUseCase  
○     edycja danych profilu użytkownika,  
○     zmiana imienia,  
○     zmiana nazwiska,  
○     zmiana danych kontaktowych,  
○     sprawdzenie, czy użytkownik istnieje,  
○     zapisanie zmienionych danych użytkownika.

●     ChangePasswordUseCase  
○     zmiana hasła użytkownika,  
○     podanie aktualnego hasła,  
○     weryfikacja aktualnego hasła,  
○     podanie nowego hasła,  
○     sprawdzenie poprawności nowego hasła,  
○     zahashowanie nowego hasła,  
○     zapisanie nowego hasła.

●     GetUserAccountUseCase  
○     pobranie danych konta użytkownika,  
○     pobranie identyfikatora użytkownika,  
○     pobranie adresu e-mail użytkownika,  
○     pobranie imienia i nazwiska,  
○     pobranie roli użytkownika,  
○     udostępnienie danych potrzebnych innym kontekstom.

●     VerifyUserAccessUseCase  
○     sprawdzenie, czy użytkownik jest zalogowany,  
○     sprawdzenie ważności tokena,  
○     sprawdzenie roli użytkownika,  
○     weryfikacja, czy użytkownik ma uprawnienia do wykonania danej akcji.

#### USŁUGI APLIKACJI:

●     UserAccountApplicationService  
○     porty wejściowe  
○     RegisterUserUseCase  
○     UpdateProfileUseCase  
○     ChangePasswordUseCase  
○     GetUserAccountUseCase  
○     Domeny:  
○     UserAccount  
○     User  
○     Email  
○     PasswordHash  
○     UserRole  
○     Porty wyjściowe  
○     UserRepositoryPort  
○     PasswordHasherPort  
○     NotificationRequestPort

●     AuthenticationApplicationService  
○     porty wejściowe  
○     LoginUserUseCase  
○     VerifyUserAccessUseCase  
○     Domeny:  
○     UserAccount  
○     Credentials  
○     AuthToken  
○     UserRole  
○     Porty wyjściowe  
○     UserRepositoryPort  
○     PasswordHasherPort  
○     TokenProviderPort

#### WARSTWA DZIEDZINY:

●     Agregaty:  
○     UserAccount

●     Encje / obiekty:  
○     User  
○     Credentials

●     Value Objects:  
○     UserId  
○     Email  
○     PasswordHash  
○     PlainPassword  
○     AuthToken  
○     UserRole  
○     FirstName  
○     LastName

●     Usługi dziedziny:  
○     UserRegistrationPolicy  
○     PasswordPolicy  
○     AuthenticationPolicy

#### PORTY WYJŚCIOWE:

●     UserRepositoryPort  
○     zapis nowego użytkownika,  
○     pobranie użytkownika po identyfikatorze,  
○     pobranie użytkownika po adresie e-mail,  
○     sprawdzenie, czy użytkownik o danym adresie e-mail już istnieje,  
○     aktualizacja danych profilu użytkownika,  
○     aktualizacja hasła użytkownika,  
○     pobranie roli użytkownika,  
○     zapis zmian na koncie użytkownika.

●     PasswordHasherPort  
○     hashowanie hasła podczas rejestracji,  
○     hashowanie nowego hasła podczas zmiany hasła,  
○     weryfikacja hasła podczas logowania,  
○     porównanie hasła podanego przez użytkownika z zapisanym hashem,  
○     oddzielenie logiki kont użytkowników od konkretnego algorytmu hashowania.

●     TokenProviderPort  
○     wygenerowanie tokena dostępu po poprawnym logowaniu,  
○     sprawdzenie ważności tokena,  
○     odczytanie identyfikatora użytkownika z tokena,  
○     odczytanie roli użytkownika z tokena,  
○     unieważnienie tokena, jeśli jest to wymagane.

### **NotificationRequestPort**

* **Zlecenie powiadomienia powitalnego:** Rejestracja zdarzenia utworzenia nowego konta i wyświetlenie powitania w panelu użytkownika po pierwszym zalogowaniu.  
* **Rejestracja informacji o zmianie hasła:** Generowanie wewnętrznego komunikatu o pomyślnej aktualizacji poświadczeń w celu zapewnienia użytkownika o powodzeniu akcji.  
* **Powiadomienie o bezpieczeństwie konta:** Wyświetlenie alertu w aplikacji w przypadku wykrycia istotnych zmian na koncie (np. zmiany danych profilowych).  
* **Komunikacja z Notification Context:** Przekazywanie zdarzeń dotyczących konta użytkownika do modułu powiadomień wewnętrznych .


   

4. ### Payment Context:

   1. obsługa płatności za rezerwację,  
      2. utworzenie płatności,  
      3. przekazanie danych do operatora płatności,  
      4. odbiór wyniku płatności,  
      5. weryfikacja płatności,  
      6. zmiana statusu płatności,  
      7. poinformowanie Booking Context o zaakceptowanej płatności,  
      8. obsługa odrzuconej płatności,  
      9. opcjonalna obsługa zwrotów.

#### PORTY WEJŚCIOWE:

●     CreatePaymentUseCase  
○     utworzenie płatności dla rezerwacji,  
○     przyjęcie identyfikatora rezerwacji,  
○     przyjęcie kwoty do zapłaty,  
○     przyjęcie danych użytkownika,  
○     utworzenie transakcji płatniczej,  
○     przekazanie danych do operatora płatności,  
○     pobranie linku lub identyfikatora płatności,  
○     zapisanie płatności ze statusem Pending.

●     HandlePaymentCallbackUseCase  
○     odebranie informacji zwrotnej od operatora płatności,  
○     sprawdzenie poprawności danych otrzymanych od operatora,  
○     weryfikacja statusu płatności,  
○     zmiana statusu płatności na Accepted albo Rejected,  
○     zapisanie wyniku płatności,  
○     poinformowanie Booking Context o zaakceptowanej płatności,  
○     poinformowanie Booking Context o odrzuconej płatności, jeśli jest to wymagane.

●     GetPaymentStatusUseCase  
○     pobranie aktualnego statusu płatności,  
○     sprawdzenie, czy płatność istnieje,  
○     zwrócenie informacji, czy płatność jest oczekująca, zaakceptowana, odrzucona albo anulowana.

●     CancelPaymentUseCase  
○     anulowanie rozpoczętej płatności,  
○     sprawdzenie, czy płatność istnieje,  
○     sprawdzenie, czy płatność może zostać anulowana,  
○     zmiana statusu płatności na Cancelled,  
○     zapisanie zmiany statusu.

●     RefundPaymentUseCase  
○     rozpoczęcie procesu zwrotu płatności,  
○     sprawdzenie, czy płatność została wcześniej zaakceptowana,  
○     przekazanie żądania zwrotu do operatora płatności,  
○     zapisanie informacji o zwrocie,  
○     zmiana statusu płatności na Refunded.

#### USŁUGI APLIKACJI:

●     PaymentApplicationService  
○     porty wejściowe  
○     CreatePaymentUseCase  
○     GetPaymentStatusUseCase  
○     CancelPaymentUseCase  
○     RefundPaymentUseCase  
○     Domeny:  
○     Payment  
○     PaymentTransaction  
○     PaymentStatus  
○     Money  
○     PaymentMethod  
○     Porty wyjściowe  
○     PaymentRepositoryPort  
○     PaymentGatewayPort  
○     ClockPort

●     PaymentCallbackApplicationService  
○     porty wejściowe  
○     HandlePaymentCallbackUseCase  
○     Domeny:  
○     Payment  
○     PaymentTransaction  
○     PaymentStatus  
○     PaymentVerificationPolicy  
○     Porty wyjściowe  
○     PaymentRepositoryPort  
○     PaymentGatewayPort  
○     BookingConfirmationPort  
○     NotificationRequestPort

#### WARSTWA DZIEDZINY:

●     Agregaty:  
○     Payment

●     Encje / obiekty:  
○     PaymentTransaction

●     Value Objects:  
○     PaymentId  
○     ReservationId  
○     UserId  
○     Money  
○     PaymentStatus  
○     PaymentMethod  
○     PaymentProviderTransactionId  
○     PaymentDate

●     Usługi dziedziny:  
○     PaymentVerificationPolicy  
○     PaymentStatusPolicy  
○     RefundPolicy

#### PORTY WYJŚCIOWE:

●     PaymentRepositoryPort  
○     zapis nowej płatności,  
○     pobranie płatności po identyfikatorze,  
○     pobranie płatności po identyfikatorze rezerwacji,  
○     aktualizacja statusu płatności,  
○     zapis identyfikatora transakcji operatora płatności,  
○     zapis informacji o zaakceptowanej płatności,  
○     zapis informacji o odrzuconej płatności,  
○     zapis informacji o zwrocie płatności.

●     PaymentGatewayPort  
○     utworzenie płatności u zewnętrznego operatora,  
○     przekazanie kwoty płatności do operatora,  
○     przekazanie danych transakcji do operatora,  
○     pobranie linku do płatności,  
○     weryfikacja odpowiedzi od operatora płatności,  
○     sprawdzenie statusu płatności u operatora,  
○     zlecenie zwrotu płatności,  
○     oddzielenie Payment Context od konkretnego systemu płatności, np. Stripe.

●     BookingConfirmationPort  
○     przekazanie informacji do Booking Context, że płatność została zaakceptowana,  
○     przekazanie identyfikatora rezerwacji,  
○     przekazanie identyfikatora płatności,  
○     przekazanie zapłaconej kwoty,  
○     uruchomienie procesu potwierdzenia rezerwacji,  
○     umożliwienie utworzenia biletu w Booking Context.

●     NotificationRequestPort  
○     zlecenie wysłania potwierdzenia płatności,  
○     zlecenie wysłania informacji o odrzuconej płatności,  
○     zlecenie wysłania informacji o zwrocie płatności,  
○     przekazanie danych płatności do Notification Context.

●     ClockPort  
○     pobranie aktualnego czasu systemowego,  
○     zapisanie czasu utworzenia płatności,  
○     zapisanie czasu zaakceptowania płatności,  
○     sprawdzenie, czy płatność nie przekroczyła dopuszczalnego czasu oczekiwania.

 

5. ### Notification Context:

   1. rejestracja powiadomień w panelu użytkownika,   
      2. generowanie wizualne biletu cyfrowego,   
      3. udostępnianie kodu QR do wyświetlenia i pobrania,   
      4. rejestracja statusów (np. "Bilet gotowy", "Rezerwacja wygasła"),   
      5. obsługa szablonów komunikatów wewnątrz aplikacji.   
      6. wysyłanie informacji o wygaśnięciu rezerwacji,  
      7. obsługa szablonów wiadomości,  
      8. opcjonalna wysyłka informacji o promocjach i zniżkach.

#### PORTY WEJŚCIOWE:

**NotifyTicketReadyUseCase:**

* przygotowanie cyfrowej wersji biletu z kodem QR,  
* powiązanie biletu z kontem użytkownika,  
* udostępnienie przycisku "Pobierz bilet" w UI,  
* zapisanie informacji o udostępnieniu zasobu.

**RegisterPaymentConfirmationUseCase:**

* przygotowanie komunikatu o potwierdzeniu płatności,  
* wyświetlenie informacji o sukcesie w panelu powiadomień.

**NotifyReservationCancelledUseCase:**

* rejestracja komunikatu o anulowaniu rezerwacji.

**NotifyReservationExpiredUseCase:**

* rejestracja alertu o wygaśnięciu rezerwacji (timeout 15 min).

**GetNotificationHistoryUseCase:**

* pobranie historii powiadomień wyświetlonych w aplikacji.


  ### **USŁUGI APLIKACJI (Application Services)**

  #### **● NotificationApplicationService**

**Odpowiada za:** Koordynację procesu generowania powiadomień oraz udostępniania zasobów cyfrowych (biletów) użytkownikowi.

* **Porty wejściowe (Use Cases):**  
  * **NotifyTicketReadyUseCase**   
  * **RegisterPaymentConfirmationUseCase** .  
  * **NotifyReservationCancelledUseCase** .  
  * **NotifyReservationExpiredUseCase**   
  * **NotifyPromotionUseCase** .  
* **Domeny (Obiekty dziedzinowe):**  
  * **Notification** (Agregat powiadomienia).  
  * **AppMessage** .  
  * **NotificationStatus**.  
  * **NotificationTemplate** (Szablon komunikatu wewnątrz aplikacji).  
* **Porty wyjściowe:**  
  * **InAppNotificationPort** – przesyła dane powiadomienia do interfejsu.  
  * **NotificationRepositoryPort**.  
  * **TemplateRepositoryPort**.  
  * **ClockPort**.

    #### **● NotificationHistoryApplicationService**

**Odpowiada za:** Zarządzanie dostępem do archiwalnych komunikatów użytkownika.

* **Porty wejściowe (Use Cases):**  
  * **GetNotificationHistoryUseCase**.  
* **Domeny (Obiekty dziedzinowe):**  
  * **Notification**.  
  * **NotificationStatus**.  
* **Porty wyjściowe:**  
  * **NotificationRepositoryPort**.

#### WARSTWA DZIEDZINY:

●     Agregaty:  
○     Notification

●     Encje / obiekty:  
○     AppMessage  
○     NotificationTemplate

●     Value Objects:  
○     NotificationId  
○     UserId  
○     Subject  
○     MessageBody  
○     NotificationStatus  
○     SentDate  
○     TicketId  
○     ReservationId  
○     PaymentId  
○ QrCodeData 

●     Usługi dziedziny:  
○     NotificationTemplateService  
○     AppMessageFactory  
○     NotificationStatusPolicy

#### PORTY WYJŚCIOWE:

**InAppNotificationPort** (zamiast *EmailSenderPort*):

* Przesłanie powiadomienia do interfejsu użytkownika aplikacji.  
* Udostępnienie biletu cyfrowego w panelu użytkownika.  
* Przekazanie wizualnego kodu QR do widoku aplikacji.  
* Wyświetlenie potwierdzenia płatności w interfejsie.  
* Prezentacja informacji o anulowaniu lub wygaśnięciu rezerwacji.  
* Oddzielenie Notification Context od konkretnej technologii prezentacji powiadomień (np. WebSockets, Push API, REST polling).


  **NotificationRepositoryPort**:

* Zapis nowego powiadomienia systemowego w bazie danych.  
* Zapis statusu wyświetlenia (np. czy użytkownik przeczytał powiadomienie).  
* Pobranie powiadomienia po identyfikatorze.  
* Pobranie historii powiadomień użytkownika.  
* Aktualizacja statusu powiadomienia (np. zmiana na „przeczytane”).  
* Zapis informacji o błędach w generowaniu powiadomienia.  
* Zapis daty utworzenia i wyświetlenia komunikatu.


  **TemplateRepositoryPort**:

* Pobranie szablonu komunikatu systemowego .  
* Pobranie szablonu wizualnego biletu cyfrowego.  
* Pobranie szablonu potwierdzenia płatności.  
* Pobranie szablonu informacji o anulowaniu rezerwacji.  
* Pobranie szablonu informacji o wygaśnięciu rezerwacji.  
* Zapis lub aktualizacja szablonów komunikatów.  
  **TicketDataProviderPort** :  
* Pobranie danych biletu potrzebnych do wygenerowania widoku.  
* Pobranie lub wygenerowanie kodu QR biletu.  
* Komunikacja z Booking Context w celu synchronizacji danych biletu.  
* Umożliwienie dostępu do biletu bez przechowywania jego pełnej logiki w Notification Context.


  **ClockPort**:

* Pobranie aktualnego czasu systemowego.  
* Zapisanie daty utworzenia powiadomienia.  
* Określenie czasu wygaśnięcia widoczności powiadomienia (jeśli dotyczy).


   DO KAŻDEGO POWSTANĄ DIAGRAMY, mam jeden ale brzydko wygląda, więc będę nad tym sobie powoli pracować \- wtedy w  ostatecznej wersji ograniczę tekst

## Zdarzenia dziedziny

Zdarzenie dziedziny jest informacją o tym, że w modelu dziedziny zaszła ważna zmiana. Zdarzenie powstaje zwykle w agregacie, a następnie jest przekazywane przez usługę aplikacji do innych komponentów systemu lub innych kontekstów ograniczonych.

W systemie rezerwacji biletów do kina można wyróżnić następujące zdarzenia dziedziny:

• ReservationCreated,  
	 • ReservationCancelled,  
	 • ReservationExpired,  
	 • ReservationConfirmed,  
	 • PaymentCreated,  
	 • PaymentAccepted,  
	 • PaymentRejected,  
	 • TicketGenerated,  
	 • TicketAvailable,  
	 • ScreeningCreated,  
	 • ScreeningCancelled,  
	 • UserRegistered,  
	 • PasswordChanged,  
	 • NotificationRegistered.

#### Przykłady użycia zdarzeń:

* `ReservationCreated` powstaje po utworzeniu rezerwacji. Może zostać wykorzystane do rozpoczęcia procesu płatności lub zapisania informacji audytowej.  
* `PaymentAccepted` powstaje w Payment Context po zaakceptowaniu płatności przez operatora. Zdarzenie to jest przekazywane do Booking Context, gdzie powoduje potwierdzenie rezerwacji i utworzenie biletu.  
* `ReservationExpired` powstaje, gdy rezerwacja nie została opłacona w ciągu 15 minut. Może spowodować zwolnienie miejsc i wysłanie powiadomienia do użytkownika.  
* `TicketGenerated` powstaje po utworzeniu biletu i kodu QR. Może zostać przekazane do Notification Context w celu **udostępnienia biletu w panelu użytkownika**.


# 4\. Model mapowania między warstwami i między kontekstami ograniczonymi 

Ogólny kierunek mapowania:   
DTO żądania z interfejsu użytkownika  
→ komenda lub zapytanie przypadku użycia  
→ usługa aplikacji  
→ agregat / encja / obiekt wartości  
→ port wyjściowy  
→ adapter infrastruktury  
→ model techniczny / baza danych / system zewnętrzny  
W drugą stronę:  
	model techniczny / baza danych / system zewnętrzny  
→ adapter infrastruktury  
→ port wyjściowy  
→ usługa aplikacji  
→ model odpowiedzi  
→ DTO odpowiedzi  
→ interfejs użytkownika 

## Mapowanie na przykładzie procesu tworzenia rezerwacji 

1. Klient wybiera seans, miejsca i typy biletów w interfejsie użytkownika.  
2. Adapter UI tworzy `CreateReservationRequestDTO`.  
3. Adapter wejściowy mapuje DTO na `CreateReservationCommand`.  
4. Komenda trafia do `CreateReservationUseCase`.  
5. `ReservationApplicationService` pobiera dane seansu przez `ScreeningAvailabilityPort`.  
6. Adapter Schedule Management Context zwraca dane potrzebne do rezerwacji.  
7. `SeatAvailabilityService` sprawdza dostępność miejsc.  
8. `PricingPolicy` oblicza cenę końcową.  
9. `ReservationFactory` tworzy agregat `Reservation`.  
10. Agregat otrzymuje status `Pending` albo `Reserved`.  
11. `ReservationRepositoryPort` zapisuje rezerwację.  
12. Adapter bazy danych mapuje `Reservation` na `ReservationEntity`.  
13. Po zapisie może powstać zdarzenie `ReservationCreated`.  
14. Backend zwraca `CreateReservationResponseDTO` z informacją o rezerwacji.

## Mapowanie na przykładzie procesu płatności 

1. Po utworzeniu rezerwacji Booking Context przygotowuje dane do płatności.  
2. `BookingApplicationService` lub `ReservationApplicationService` wywołuje `PaymentRequestPort`.  
3. Adapter komunikacji z Payment Context mapuje dane rezerwacji na komendę `CreatePaymentCommand`.  
4. `PaymentApplicationService` tworzy agregat `Payment`.  
5. `PaymentGatewayPort` przekazuje dane do zewnętrznego operatora płatności.  
6. Operator płatności zwraca link lub identyfikator transakcji.  
7. Payment Context zapisuje płatność ze statusem `Pending`.  
8. Link do płatności wraca do Booking Context, a następnie do interfejsu użytkownika

## Po zakończeniu płatności zachodzi drugi przepływ: 

1. Operator płatności wysyła informację zwrotną do backendu.  
2. Adapter webhooka płatności odbiera dane techniczne operatora.  
3. Adapter mapuje dane operatora na komendę `HandlePaymentCallbackCommand`.  
4. `PaymentCallbackApplicationService` weryfikuje płatność.  
5. Agregat `Payment` zmienia status na `Accepted` albo `Rejected`.  
6. Jeśli płatność została zaakceptowana, powstaje zdarzenie `PaymentAccepted`.  
7. Payment Context przez `BookingConfirmationPort` przekazuje informację do Booking Context.  
8. Booking Context uruchamia `ConfirmReservationPaymentUseCase`.  
9. Rezerwacja zostaje potwierdzona, a bilet wygenerowany.

## Mapowanie na przykładzie wygenerowania biletu 

1. Booking Context otrzymuje informację o zaakceptowanej płatności.  
2. `BookingApplicationService` pobiera rezerwację przez `ReservationRepositoryPort`.  
3. Agregat `Reservation` zmienia status na `Confirmed`.  
4. `TicketFactory` albo `TicketGenerationService` tworzy bilet.  
5. `QRCodeGeneratorPort` generuje kod QR.  
6. Tworzony jest agregat `Ticket`.  
7. `TicketRepositoryPort` zapisuje bilet.  
8. Powstaje zdarzenie `TicketGenerated`.  
9. Booking Context zleca **udostępnienie biletu i powiadomienie użytkownika** do Notification Context 

## Mapowanie między kontekstami ograniczonymi 

W systemie wyróżniono następujące konteksty:

• Booking Context,  
	 • Schedule Management Context,  
	 • Identify Context,  
	 • Payment Context,  
	 • Notification Context.

Każdy kontekst ma własny model dziedziny. Oznacza to, że np. `User` w Identify Context nie powinien być bezpośrednio używany w Booking Context. Booking Context powinien posługiwać się jedynie prostą referencją, np. `UserId`.

Podobnie `Screening` w Schedule Management Context może być pełnym agregatem zawierającym film, salę, godzinę i cenę. Natomiast w Booking Context wystarczy referencja `ScreeningId` oraz dane potrzebne do rezerwacji, np.:

• identyfikator seansu,  
	 • układ miejsc,  
	 • cena bazowa,  
	 • informacja, czy seans istnieje.

Mapowanie Booking Context ↔ Schedule Management Context \- port ScreeningAvailabilityPort

Mapowanie Booking Context ↔ Payment Context \- port PaymentRequestPort

Mapowanie Booking Context ↔ Notification Context \- port NotificationRequestPort 

Mapowanie Payment Context ↔ Notification Context  \- port NotificationRequestPort 

Mapowanie Schedule Management Context ↔ Booking Context  \- port  BookingAvailabilityCheckPort 

## 5\. Model integracji i wdrożenia komponentów systemu 

Model integracji i wdrożenia opisuje sposób połączenia backendu z pozostałymi elementami systemu oraz infrastrukturą techniczną. W tym punkcie przedstawia się, jakie komponenty współpracują ze sobą, jakie są między nimi zależności oraz w jaki sposób system może zostać uruchomiony w środowisku produkcyjnym lub testowym.

TODO:

Diagramy heksagonalne

Diagramy klas

[image1]: <data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAlsAAAEVCAMAAADgodDCAAADAFBMVEX////+/v79/f38/Pz7+/v6+vr5+fn4+Pj39/f29va8vLyurq6xsbHGxsYYGBgAAAA9PT3n5+fi4uLj4+Pk5ORWVlY1NTU2NjY3NzcHBwcBAQEPDw80NDTx8fG0tLSvr6+np6cICAgJCQkKCgoLCws7Ozvz8/N1dXVxcXFnZ2dmZmZwcHBzc3Py8vKPj48rKysEBAQCAgJjY2PMzMzLy8sDAwMqKiozMzPZ2dnAwMCqqqqtra1AQEBPT09SUlJRUVFQUFBTU1M/Pz9+fn6rq6uZmZltbW1vb29ubm5UVFSRkZGQkJCioqKSkpKCgoJaWlrh4eFoaGgdHR0fHx8gICAeHh4sLCzCwsLKysr19fXPz8/Dw8MwMDAZGRlBQUHW1tbg4ODf39+1tbV3d3cGBgb09PRpaWkUFBRISEjt7e0QEBCenp7l5eUyMjIxMTEREREhISHNzc3r6+va2to6OjocHBwnJyfv7++pqamfn58TExNVVVViYmJNTU17e3vR0dFra2uVlZWUlJQbGxtdXV2ampqWlpZZWVl4eHgvLy8pKSnOzs4WFhYkJCQtLS2lpaWoqKgjIyNXV1dcXFwiIiJYWFiXl5empqawsLBqamqKioq4uLjb29uGhobd3d3e3t4uLi7Q0NDS0tKOjo5GRkbc3NzU1NQFBQVCQkLs7OxfX1+MjIwXFxfV1dUaGhpKSkqkpKSYmJgNDQ1LS0ugoKDBwcFlZWXT09Pu7u7p6elbW1uzs7NJSUmjo6N0dHQoKCibm5t9fX0mJiYlJSXm5ubY2Ni7u7uhoaGdnZ23t7deXl55eXmAgIBgYGCTk5O/v78VFRXJycmNjY25ublhYWHX19esrKzq6uqBgYFERERMTEy+vr7FxcV6enqIiIiLi4tHR0eFhYWcnJxkZGQSEhK2trbExMQMDAy9vb04ODhFRUU+Pj6ysrJsbGxDQ0N/f39ycnKEhISHh4d2dnaDg4N8fHzw8PAODg7Hx8eJiYnIyMjo6Oi6urpOTk48PDw5OTnllXwcAABye0lEQVR4XuxdBWAURxd+s3dJDg4YHHqUAoEGLwQI2uJFiru7W/GiBYq7O8HdXYK7WwkuCe4OAZKQ23/e7J5t9i53ySVAf77Sy+7M7OibN2/evJkhEAcggkAE/Kv0+A63QGT/jEZRFJUeXxZx09yE8ITiJrH/O3CSYoT1lZFWXDV3HCXz/4yvjbK+4zu+4zu+4zu+4zu+4zu+4zu+4zu+4zu+4zu+4zu+4zu+Iy7x/7oYQ6QlEiL/ZRCMVusmAhhNjw6AlWe11EJAlKtTRC+Rx2lJ4P8OWqXD/wkYFWCjm4iBIcLiCaAjznU68s7qhVOU5MwoComKCP+/lPX/S1syVRE77EnrHGkp2b6ZkkTBKFknWPz+/+BkHf4HkY7/WviT8NzsFW0kN5GqNux5cvx7x8rz/w7/OdpiQ5EmQhNBNJ9NDh7Gz9IA+MtLfLcexSBDsPWbBZmcrJcwW+LRh0h/vSHIW3vd8p6ZwAOAH4/jM4tZ4OMvEQVRiNB+5jKfzOf+U3CyDr8dsIYSjIIoamzkJyjMCkoCLe964M3uHWR2+cVKNiIHzI+OUdDT+k17xupFpisTeTHk+wRwvtBu0ytWPTFqjCJh4zP52oxG3YD/IG3JM7Oq+HIKwKggolLcvBoId8hElpvcmeBtIkcic5aoYE7L9Gp5rn8dBToxayh/22nxkGgtIUCaLJuLJibz8Y11BrQb/a/hP0dbDNrWS5VOHA2nKV2swUjLXBkisSfk2wBpy6oCPUO1poFYpjPdJ4svQOON1m8WlFupdPlv4L8xTzRxDMar0rK3D9YjUdP7jE8FlsdQ/B31WAj+jSSISTBaXohT6i1Ji2F5DYMIk9pM1nGE2nC2FM0BDjJZjEXOB0afByH6VEH6kHSdTua/zDjZBnPI/wa+Tb6FbcckFNzhwYmgVRqACbKfLEmVzcF+Xo83feEYRBg09p0YxzLPsOP5iHYUPmV4auoKZbIDDIkwcURixN84zZQ78W3SFhNQZMYSfziQAYygUj2Rm2cIK1NPm6FI48QUzDMevI+IYx06mydKxahcWgMLr0mO+hCUDEeEebWT3nGCEae5ciO+TdqSMPMs5D212sypAGp5J37dlz/hxAukVhGc4UdIW0anZCx3QjAiffFH/6eJX3MexqYdvJsM8TpToIUl6LeIr5625NUTayx76jkuYTA+8WaYFay/OA9IuBxaGk8sco7ya1V4xIeQiDjmEFgyniRB5ZacYw8Rlj3WnDP3mJmwoDwkaGn9kZNF+vL42mkL8yfygYELHktDj2RPmkDuz8m7RoDXI1h+3eaLaIHR1nun1A5xg7Uh8OfQiNObZJXF/NuQKhSacy+CkxHRmXH+i+Nrpy0mLZnWlWHDI8OHUZxfIXKVH/YRCE763dCNvy7a4tyXyWB3IUdD2SkDeAy84VOB+7LqEC3ajq8XXzttyROlXFBzLBsBJcGqU5FnKctxL4LCsBC1OBUlvjLaAhwg+fICQIARRp3j/Aul/DLX77zmAZTffIX42mkLPHd8ilfVpFZPPvfIzfkgzZ5wmMSZFo6X1h9EC18bbUlymKSD4MUbBkWqoJc3YE0s1xez+eDrxNdGW9L4ZtI9dod7t6/JQscWKL/6H77aGxugbJ4YYyKV2Il57mfjGh3uajvYb4fbOcRKspBfFtLCw+XyfECixJjm3u34umhLA6JFXZjKrKXSh7zhf6PTPs5h0AT4EG5W2UcPOEbL+nwVCVDAVWmloysw0Y4mAf7KehdeL4yYAYzOmcrGJb4u2pIaRfNXkb8562eYA5n8JIsU3nixVH3E5x0jXxWKcAkx/T4KCPwUJExEEJMFQEnJVZ9qxvOKwOsndpN3HV8bbQExnnnIJ0dsIKzlBXx5meurWKXamh24E5kfw5sY2yKYcpdwv5eVa2g9riOJ+ZCF+eMzSCmiDrDExL2OQI5Yp+xo4CuhLblirkxNNF1eZ56U72RzJCqu2UIbYS6ExVb97a0GMeRbpD00SlxAfrFaKjc9N4RGi9tntzhHB9IqI8iKVvYv+8oi6I4q5IYnTtuEtHr5UvjCtMX4PE6G8LEJ1c3itTQ3KNnBhegShxWEfEvpFiW40H5pdLWj5V81s6anDBNO+VlCnRrG/0grOTAz9XZoMnqhNIbFnJcxCIGvj7yexmfSG7Y/STiV837nbIRiGV+ctqR6WHo02SSpeY7AmSaSV1zWTnRoC0m/dOYj3IZBopwGSaEuGwR39LMJVwaNMVZMwUeZwHxWjpvG2XDMaYtHQW588vRjkheS15oVL/jWtZhHHWN8YdrirGltEo8KbPLDqj3zpK4nuN4Ks+XEErPbEB3aWuY1atzCbcAtMDKHbpxypMjLBTzHttNZeaHw0ut1R1ZWhuIL0E2fajKkPlvHKlR0YRJEdbtHPik2G+eP7YqPqVs/Lnm+XXwZ2uLSAnZccm/+GHTQp/r98hazn1XN2J/+YM7teLkM4uMcbUl5Y/+1b7JvOHvXp/k8ZGa/QpEDRXaQZnkcx2B6YDA+1Er/eTC3QnMbi644qe4Dzhp73t1/Q9Z6mfWv/xfQgFbgtFH5r0fUYDBQets/iTKQBA3+EA5bD6IRuIeta3SRmVKlkyo0Ap5nDnf9KKV+vpQe9VeGcArJ/KmMcexNQwS3FQT8U7JYWY3SSYORsjBaqa7/T4B0QTS/ZGDtQ6mv34am3FERSAJWOiGayLSFXu6jrbq+z5ROqsD0vIrxxvPbgDbIUuu5BinXz7P6cipY8ELqPMpQ0celDX5+1I9lsfhOjRazKAi8i8Y13FgkF7Bx6kn+N0NoGm457li9MD3N1I7sTyLcuWNBQq76Ar7KFmM4SN0GyecemYVTMsMV/Eb6T7FbzRkIII+Q+yvzBljknlIAnwHh/AggKzyUJkeLsIqcLZ9b8UVoC5ctsNg+v6PQQqSi2ym9hxH4Ioc9vFec5BA9WIykHSPda/D+q60PnOISO7dUiE6zaUSj3N5LOnAHdy2UmwRCfF4+KlhSjLgrclcRR8yS4KZAAcvsOeS0DjeMBj5rs+LhIdnb3DwsmMAniQDD//zltE6n8/C02V4aCZ6eniyUbmCNInvwlY8uOFgqwzlGVJdKIP2zPC/7hNLR0YeMJeAHUX1lF5aJ5LrQ0AHXP4CnbuAenm0X8+0Iax+HXnoWzkZcVkEDsXIEN4+9USFukiKCaNRECMaBb+YDeGuv60Y2UwbhIJLNW6Xigzlj836SBtdLqhfFZpTMLq0wj+e9i/Si5zqMZvfXIA9iHpqIaDa7OnCcSYn7WO/1nepuzRuLblEnZDBv3D128diajcnIK7PZ4hesGDhddWsaDhBHtCXpqgYbJ3AFX1BgcaspuTWwNgLX7ww0768Y+BZgkG0YW8x6BHsuWF67fRoBEilY3NwA1v6eKd7rQ4YmahLjZUclUL0/FDUx3QcovWIIVpts0O6WCLfX6UPuT2Dxa41uzr0DxBFtiTDmONnFek+Tlz1zYaKMi6lIAWPOhe3iD2W8wKPoQcbkJLIkaCCuyCqqbSwE1EyEzxAWwJ9/F72WmT3chGGjAWYWSi8pRt3LXSSZ7X2X1Xqd79oYGuIoQOTVWGj6OelC9t7hmvtr5gtBg+SAkpbnEkkdZNmvYgUmZggY0LMrm5OzQL4tMymDOI+W3rJ6Zz6SJTjbeeyGIpJ2aA2L8Teln5uRAPUGSkcbcK0Lyk34bMqzXEiBSLXNHyVPRaFa/sArhqL8KvArB6WTMWINsRg7wWUtAmxK1LXKIL3+elCWX58ry8tB+CgzvcpvTGgKatN46ecc0Rc5nw8lTSFEr4fLCbsyfmB15qQjCGLew0o3GYKogXg5wiFF4/7Rz5UTIKRekeugzztPNRGJFPAvcmtGFPVQ/YEqV1z0IVCvnhFwEZEVl59ViExdWjmTwV6fjx0YAnpvqNQ1KYBRI3zTZxqyHi8I8e5+ZKxo+Q+lcbySGJQCRKPzKo/cxjfD/tL4HqnHuQDeMj6lf/DGLro+q6dqS0UCmWVXL4+KeJY3tMRTy7zbgCype2mW6QC1LAuFttwWtIJGo/UQNOxvtzIaLXho8HzDGUQrwKxzRKslGk8yuJ1WqxE04AHHbGoRL0dl71VLZ1jOaqZRv6YCsjeVlNyI2NNBcJZxfcTEGWMBMudaGLyEdyu10jS+qb3H/qQ40mvBbc7NhRhkC+vwZfC7V4XvA1x+VmfEImUAVXTbEi6dZqQE46l/LF8TXmT/Z8m6IPbAUjoWPOgwJF2N60BK3Os8vu3VBGtefjj4IvWe2au2Pmw/P9fiH9PubuSV+sXe2vNupj+aPnv4uSGZ72+8XWZ22MapmZ4/vm49JknriuTq7Vceie7DtUsXng8aHKvFgdikLQZd4aCm+nAYNqzbWr5ej9vnlWHAy6veac/w+B6Zz45ADo/MPCaLt6g5xEq9le/neNfDL+7+5bHKnCES0h0Ce7QFTxeG95zBtwOq5N594Ox6t+HjmdqpDij9gHQPHzlh25+h8ZbNeLlkSqWIAW/ytwie8eCa3+fpze6snf4+x94VO7usLDv73xb5tmRrfjvbxv3ljtxS5hZTEMnFW/laHA7Xj7yW2PeqIoCbEQu0JasvtzTdpH1/BpIneLBtuuyjKCyGG3heqzl93//x2/fIukwhlLXiIvjn9248DD1QZdF7UbdmuYDkpnEQ63nodFDpJoPqwxOvVzrGGl63erDw0G9BSllI+3pq/QGZglesSt3nbWCNjnn7dva787PXsNY5LzyuWa3RXwsHX6QVJ2e6UyXx3iRDfqjy76cNwpVas+ywJXJ/V+jUs+/vv7yuW11gRyzqU2OBtnj3rts/9J9XUPI+ua8uvyMISdzv5Y1wEBZfxheldwzBqkyYs6L7D5d9lv3dZhUTfB1RrA5arVa6ceiGHwo33FQ2dSzi9PWx+qfvlXW2/eaV99qAcbvunZ5U8liqNcP+HLCgT/w69XdX0k0t02PD+sIL6m++PFnzsduB0U2GPLs5a8+CPEd+G2cn1ziEbH6ZoFGuM/ottFr7VZyhfUNYzQ1IcqTF2S4aw9hBARboJe4jQFHTzRBYyqzSJuZhaaQJBsc1SKm0eB4Jl6lhpJfDT90MAZ5SGik9ZAHt0moEsuMDdP8E3TTabl6eH4gXk+bhyg7wIBoIEDyJJ+nmYfkoUiwSCAr2zC8gB2+k1dYbR7566HmeFyTHYmD57LAkD67N0nB1jMZeRUQfkpaHkeyOZtRgoFuV/jagdJXSicOT4gTS7XlzAJbrvAY6R+Gq5VWJHZBY1Sfh5ePTF0nzRfAcSB4C9RNc4aUKaWVRgI7rsA0y/Kn0/7qAeeVlbtUWCStDEVzOtQfWy8BzMQvW94Y9wnMr1qamBnrfhwt46qCbGiidsAWEDgZqa9kTCQI2OZcwseFNTSz/h63Lrc9QHQNIBTyA/GMPPhl8f9Rg15DAKUiuXW7JhuoDSR+CKlBkQ+inMSUvJWBOxzF0EzJhe12Px5vQQaa+IFihschQtxHLaZsnTZT+NsDqScV4iRjA6yP2kXMwI65G9TgvUwVtE0/pxLP2t129lwzJwAMfkGxMPIN7yR6o5OOkIbcd/+O4GXsbaBPZWyIhWMY/8UTdl/Q1Rp2W/e3ejfAEWhGSth66I5V1kz7lzMscqSqY92HxEWuyqQmTsPCxIX27AbwUK/lo+Ih3eQelYmMghsMnR8HcB5YKrgQ1tkvJ9P4OpRNyAk/aWekYCURIyn6PrpSsr/F/4jUf3h/T8SogyQvXkxe/JHCKwx87OeEw0HFWtMdCV2Z/AuoWlLajSZg/qzD7HVRQCnEH4Lg/X9ZnoQewYWHWSkfUawZvgP58mcwH3915trI7KbXGw80A9/v0H0dMNlj2MOUwwI2h2AMt9yvFIrCNPw3dA9dSvFV6ydCt+my9dVTGjjHzKu5wnD/m6zGU0eWsrP+A7rMg1rsYb921a2vv7hgIoughwsbjx9ddAq10vHj3WbNEr8+ASry22S6oz+I4mp+nF+RuQODhxL1X594qNL7ksKlZb27cV7lWMe/WczffnDqp34RO3YZsPHBp+tFZM440GFAxc40OCwdMfvpX36zNN2Zu3L53g7az71hd16AGXv/CgdDQdmcgRFfl2IjoKxYjI8a0JQ/u0Grg5K6gnzdXNwRd7dYbHxnGDILkM5ceA1yltxvS3djVIMenJ4G5NqkRc7pPncep1Gqf3OE95ykdI0EzZtqWUk2CB1W59mT2oBI9hg2q0irJsqALT0fUPTziQ8dJGS4Jsxa2nPLPoGfBtOuk9tsmd1o+6cGCzh+3WzMhBaYtuiarcom4Y8CkoFmnZw8c/qBd5zp9fljSe/DEF3XSz1/6Z27//EU8x4cNHly1493JnvoedUd+etMzy/N+o3+70nXn+ZKHJ2ZN+DK3s3tFmn0sHBx+a8LEu095T1R6Rwsxpy2JR6Vr32zrK9hecnBU2SIgehzzfhU2L9aOO7ID4eyolnPmwGW15eup24iKjprkC3oxQ+moBBNS2k5LdC1BvK3tcox5Pszj0/AkA4tVKfDX+tozQxc8DT586Bl8zLTw2Zb3LVcuvlr8Gml29+KjUd3O6V42UiFmGULu3RAqyWoiuXX/WcUa2ZOXnZ+nhv+SRk8GLP+h7M5kIcMmF0396+wcDfdtTlntvj5gYKmjJ5PEW1gl2VXv0n55PBOWKvtP43yLL9Qv6OyZ9Zuun9m7CGD3m9MzMFU7qjHXEGPawpys7dt25iY4VWSuP/Ilh9lipNX3PJya8NahMBsLEIzC0sm/373V/ZBK/qpvS6d2aOrrS/HfR30FomYu3VX7XpYnZQ4/ux/cKUXbsjvq6XtsfzF714kc53sP7D4M+vQe3mq7T6aqk1LlMYzcWbGSodyGSYmPSbaPqhC3JoqYv4bbMwCpWCP+2fqD/Q4MyTe0QIU5M2qlP3W1RpOak16+O9KIjL+jmzRyXJ5asO39jeOpKpdcPsE/mV/TlKF592bImq/0xn/Sdrfc9REl/D+dr7UE5i3Nn/NoFI0YZyCgW8Nkwb6srgScGzsUUlnwptSwBh+iCOduSCN3akoDVYh6McVjhpQgjam3NNVzBOJRJF45MixJ8RNAEk4POE2KX1oZH1IAvCwrgK5/EU3a4Tc7/px2cZJb+a5UOry5ladu2JliEOFAtcHmmUXpEatsEtAeCCSAalETLzAJYzJC0eQPDSKIF4rjHqZZrwusg6uvW2RkQn2XE1GX2hnEPBLx0M0WAP8W1QMYRYjCZJaxrRb6kGCsFPtDQiwB2UClYH2Vy5EmGtv/0KMldCSMZd9EnU0ifpxcdtfyETfKJh2wpWSI+Pbc7kmQFeDiVCMJ/dnrV81zb1r0vm5zyqPZ7xZI/kvTfb2LeJGZb9Iq4zGDVaEAifmjpLkQ4fOKPEA+E7xzCB3QjAt1Zriwz21n8jXHMn1m4msYCwaf+bF4zMl5tkWMaBc2v8w0NgOt23CJ0jtugfuLgVxmnMAwfqDSUx3siz0G34hPdlUBUSLaH5pRw5e25goiK+ymltvIrBHB+FZUKWJD23RQSU5i/y2RJi4Sd1HE4pifECjG+JY6ZD0a13LxpTKkLdzbii6CBzcojS64ZhZgkh+lxkBPTEsZwiVE/2ujkZVG/PcjQMj8f+wvL1iDfZEtJMioi76xChqrK91cQ6Ygn5WigrnaXNdpAWmU4VOUWUUzUJFTIJH08Cy8RkCji0W4xwxZEHPBs6AsVBrVVVQi/Gr3xliWd75bh2sPjPIBUx5oR4STqoU9cZNTdCFKH7dismeSqufQQREgrsCqakd/1JQWdFoDSqA8pYlRjxxdkpYW0GKE19TwVkGg69X5lmZp7igXE/mgxRkIUpdZSU9QV85tPTnVccrj/5tCc65vD8JlSu0WVGAMJSfe1q7xgJxMCBMgHmxk/6f1Yj8LH0eRX4eQuCz7XdSZGujLwjGUiR0zZ3vgSTYLXnMS+mygD/hOHGUQVcyfAyfGAmc/kcBFB6n3yQ4S35eill/EVmdwEOCDgvk75Ar4udyCUmgeyBTGCmRkl8xNkiKnMqcDHZcltL6x1YyU4+ZsW6R0VMLE2DgrQQtIZOesStBG0YjeVnkC6bgsEUOrVIEJIj01V33tnKFimxk/9uw27tSA0KxbK6bS6Ua9eXDVENi+0c+9J+vKeXk5q9Ayw1JrDKU+aUJZxjYcnzFl4qRnjZLe4hVrFdoVRIO2pNEe2j26C/C4BFeVOgcCT5/Bc6vNhDbANVeRL8vyWscksJX4AMCLh+mKZ2XGILUV/4Ob8CSalMjJ5CjRXGQcKXr1A2omTVUmiOugwl61Cjz9y648W9Q8bIHJqqak6ugMum5MfNJek56ePzJLnQJV271/OjJp+gG1myd/nydg9ZwVQ0d+rLqof4Us2HVdgtSZeWK9fgkIh3Ce642jbk/1PjI06WlirxqjRjRoS8DOV7DkmrsQr3U5paddIAf6XGnqtUZ8574KmL9x6YohjCzqBX9mQoqAhRa3rECGsGyDkV8nJlS5KohJds5nzcbHIJO8yL6V1X0EL2nh9Gl/G+H1T/B4tNlUkEWi00+YqFqBm3W3KpxVOkaCRMjuA2k60qevv2o9EXKlTLNk4oyjxdrPOJ79qE9djy4jE5wb//lQge3zAuKHvPgtrzMW3DZAO3pWBO2rGbrTgT4v4JPUkYWxA7ss2hio03/gkl10EA3awpQWZ56uD887o7kLG5GIYFw5EnChQ/0bVsScXWp5vQDSf1cIF1Rx90Oy4xj+132f0VoSfhy1kIg+Q/+RmBoSoIhLddwSnxMaNgjBMVcQE+6dp54QfNDBlUvm6mLErPO8oKY6Rap7fVndjt4Wbj74/vhYuvWhGtcjouZdz9/a06Tdcp5uniBhj0+bcxpWdHiheXJq87U/S9CFuXP4W4QFJ8EqltVT4x3eoPf0fAynJ0u1Jmp2zxl8SB++LsGpuNWkHmCi3rXKvPadBfItSluAyQIlMgjM2lE3GZNVu13UMjJBw4RejAl5ES9NYS/wwl6QfHQ3qLfpEGhXglZAe8kPaVn75/TUeNYDLaSFD/WYWytGYb0App61m7sqTFQ2ixHsoXBlVcYjEBJIKc6XHIPL6y5BHs/toBelk9UjZcy6OS63C7ItpcXIVN4adVztqyhxgKL1JKUHK/NCYxR8zgHHnrCGfqUM7ixc5FtcmbL8zlQo372YfFOpsyCQ7R3gIqK9TkBgwsAiGzt1f7HtjOHOoF3/ZGwdQLN1fTpgb2+9cPuhV9nq22Dq9hOvjiQZVfRAmhP9HlVa0jBFrcKe25P7FPixSp7XS39P+e6ndrn6r1t4Of/20yOW6rbdssO3SFDVG1nWzLd43rumminmNmPpnrWvle6RYSchO7Df/LxBkwV+rjlGXUnBkjmHWl4Tm7SEkucGrkjy2J0+pB8XcV23KRy8m/zpHzr/mqJ15o59FXxx4oJUmgeqpB4FXLXXQdm6DfvbqIzSJwowvvqAD+5KDxMY//jZkBcyex7YdGTIDfA8uvjQ8kbQ8MQnSD1Ul/3eTz+MZoHy5x79Zm7gdf9PneJdPyXs/ut9VZ9Xha52P3S7Wql6K+qKZNm2uWtChZ9GT25qzOcZYC+tsA9w29GuHyu0CwvBrEURWJ0S7MF+ZCLRGMVuo6HWXPv15DYggbbkpt6siGt+UnpzCPFvr4C2kBZvRbMrv9qD2ljgEG0u6gFOvSnj8ocAtSClg3rFJnyYf3q6oWFvckIXGHAnzfA0ACc8CkPhHS3bdvdOuYmFaAo9qlSC+CVKrcrdQUxbM1eW8EqXxxZNI/wwkh7KDlNhV4/ggT8dgRuQ6W3gL/Z72gaA/s51xLe59fSlo0y7E4w5fDZWGA3e5ZU+sQHxrB/fRRDvz0dv3vykzpiMJP2bfYyxj51gJBq+79MFuDgmigX2rQy/UNGXz/Jdg0a85V3ijP2vGHNoW1MbP+jWlSW7bh4d0z/jq9Z7AvOdvadbG365Rp8C24q0D4ZMF2u1H1762AzPe0X1FSfmbnpw6Iu+5Rs1P7vkh3h+R3PueH+3lCFil+bKBb/TnTyP/bDWTmKsipJ8Xj5T6ayKiDvD9/pfd3liHz1gnfZfAwcGmYXBWMWHf8N7JPWf+P4wTrA0RlVOziS8WaGNL53ZleR9pGXYqOAiKc67CiEDLv/KNYQuguU8SMW20xrJt+zeX2/TiOyzYTWQxmPup0q0azi03L6kzFRiIAPYkJo93Zk2na4kuZx0RJ9NjSBFpoAN+WHTy20+oX/61btdBv6ArMuT+ybaHu8KvDpYap+DLNYGfs6qM1gBIVnsHUTiZjCh6URNb9NxdbGOJiGwdGkuUy3Z2cuOG93ntA7RfzzhcMyJAZBjCtD1ZzahiPadNPFptXiqjDdmWHH8l4VKNxn2EiOQXn2VRxUPLxjogiRYB0of9wLjf0oNfZcqPWIMbjMh5T5Jj59pAlc5CkDS2pT2eI2TSKWPO8CY429sQjo2+pEXNsy13pQQQ5i7G+DAjr+EK+ZlR4cLjwL8G9X+HRvg/NxlFu8qWNVk5ztU3N9+WOs4aftA8bQgWsn1ohDcwkmz2e+uanA2FSKKSZbrQyovt6ueihK18cedfJXP2LG4MjfnZge88JiKOovnIBpVcy07EGBvBoDKSYwxW7mNAsQoCnn0IOZ1rf2cAUZNPsPhpD6g14cEiesc1Y0qsK+yOr1/1u15A2zGtJmoIU1oTAremwbF4GslCGdUErMymS/xOpAfpApRBSPJMFf4Fotmizel53srPdyK0k+prwH3ikW789oFgW6Zu1C+jX1xUl5+ZYiogB/M3knp2PRKn5iC8apl+7h1jNLHeRAoTOdGm99LDIoP90g7nKj4qXkm5uUiIo2JUTQoyYfDVSZMXZBq2j2Qco8McT2Lf1KEG6KWRAOTFRPGVyhBLknvHtHdJqRrYJEyoYsulfIc83xKYPEsrcGirRptsyuO9IZgpZML+KDFQklGl1L9aeTTEFymLRbNGFvacnR2AgeBStlZt59WDwkh+mKBErxEGF+rkbj7dJk7moxwM2eeR6lmBi/HfkHp6l+i7EKOwCK71Jj6jQ7npOuGjHIQYHSf0T8mGWMgGpqhe3Qrr2DjC2UWg0aL5rsEyq3k8jurwGT3otGH2CdPaF8bp3RJHUeCBJy3+BoD9e1i3849GuC5b3A5A2v64qtlxhxDYLeLN1Na/Gl6MiMnq4zF67WSumQMgOaMY3400AJSrt2ErGw4qCiPRTEA9U0e3RgGPCFeuu3lZpFCq/cmgXHbLs3pr+84H87+UWO/61bdLA8pqa06lP7pmGT4hgdScAgTiXKlTK70jT5YrMnLbGIDlu+/EpuJZv1YgcXQaoFB0pHV5JTV9t/6PHJ5GTq64DJIO9YNUs5xjrai0MtjaePt9IcUi3phfDGb5enCMt5TujmJ+A2HRXzOmi5P1V9Pp56UY/HbK+O9tcv0E96PO9b7kjJslGCFGrX3kvXy/ryAf6fwjW32wA8LhfvHkjwJfx2RmCa2vmzRmWpWA2/oT81X3lgfHu7bpxigtYsyjIvA/i9Cs7+reJ7kpkEPAK4e9F49PZDHHbPo0ZiWwKlwASICQp2KKSraYnnVbwlvGDBX6eMqWEJp3uyepHR2EnWSzwZo235+oRLFcmf2uR9RIUfuZDffFx63dfEUV7kWb9QjMMh8IJcg7l0SnMQpC4LPb0Nn7gDhnUbInesGG8HQIFHj6oQeMElsK2j6PHOfXW/CDxwOvrNCGcR1CExeEEVoEXRl74vwVK+QD1SH4HF3byoDxgifPw04kvFj58NIx0o/V4AS7sPJvnST0iM6IFDCF82mooU3jaBeq93g+eOwrDBqy7ZW9baBBxRdtTb5iGjxjaZ0UkHTZwTtyuxvfbAFH3/fUz6dL1uWu7g8JMtJvS9J+fExJY6DRnCHoMX3sjWtxmLNvVJOBDPn4NjG6IBooMIh3zXckD4KRMG3RPAa9ap4cGDMBkMOQjLeDg9TujoJn31ZOiRqV6pwtSXz5+RIN2VU00355r/5s9Y5WiR11LZ7SpBzM8ObjTLZXDH24wX5nJvCMi6uEWF4+80bggDu32/z4NDjq64LCiIkKfe6WZNH+nAIL118w0y+dSPKlooajBPWCd2jD//9t44SPRH3xKuAcD3w1qZZm5ZGTVyOwAjvERMFY8r+zKBR3CliF9a8wSorphq0uDgHb5uDJoWhSmWXffAT//ktqndRSuZ3mPyqDBQV8CO881VKlmtS+FwhxijNcwRWZZNUEZYQMQfXPxRwqiXt8y2WLXHyvxPmN+2k9Ik2fnsWPn+t66QA9paK1F0dg/WTgLXhXfdbHMRXr7YscDJX3LyTW31OCIXwriLOTZ7qdL+Mqxle7ddfTzgQvR5rfzU2yPKo7i2dDl8zvDg3LvSj5IVRWgd1FUTaq/Mww2LvV21q2543HaOI1SECuZ9j73TdzQlR9Aj7nmzMEBlxGt+5bKllH6crN3y60IHtaVxAEI9XC6m60OLQfC3cx4JaXJyBVIgJ7/ASC367KsPLIfjbPZntyD/mhoH9zvogv3o/CYF8xQbgI7Fj1+IicEwVjHsLpfaGsEsuW4dGA2zK+dMb76DJTaOZFOpCGOcLdkR+LmMRpfudlJpjCwQ80lBvK4el1DCHl9ZFoKKTa/MvTZvMBzh5iJR/rWDjMGLyZP6xwE/9UUYaLWAmNKh+vT7LdWVfdIBTBFZm61pUg4MqbXf0mXgok5v6FgcRC1yF4R3ioGc5wOVC+vbVcliycLCS9zkTG3INsvZBune0aYmAsmm24PuDndaBAMoUQy3A+sHspwl34Hos4mgHpas4vmgpeJ9pvoCzFKWn+0GwCE0DHxQp10LpZQ1V2uKKtmUHl0P2o0qvGIGARq8PCcG9hnFQA5GALWqEESOh9hxz+kQ0wPi6NsHQlQsqWDdYE2ZXfJJUkHz6JZOHVVn4zpbuHW1PGLrLD4vnFwK5ETxz8mOycPabf4/7mIBT6DMdYFwrR9tr1MDnhYn8DDWVHjEEG3jeUMOL5FHIgLEFvoA/z0BHWbRJRBNGfQsrBkTTSSDSpNDar9j4n5cule7JxtjQL7JmSumgfHc7yHMDTbQotlNRQiDTDAbUhbuWMBtOh6XypQ2V7jEFtq3uPKVJXcyPm4ACzklKe1rbPHhRGsmwBWlQVj1a1xxzk1UHlKbcdi+bKaw5gAxOwlaIHQnIKhGCu9XdZpngLFh6w/6mqgcuOgKrRV9qyBGu0iljCC2BjdS3qNI5bsD40TCWeFN8NLkJ9FArEkl1bX6vPT7/frMjIUMo10xJwnmu2rnQOVINKSvN3XUYCVJfie1UlECDKx9Kf1C6OwKvit6UrjfnlhtnmP7J/QV/cOgk0gfckwfgj5KyVQ6rqGloSelgKWhcgqdXiNqoSVkmTlLFYVyFtjFkWyLzJ1+DUkk4bNgw2c/AaezQtnvbFMvlaGQm1Qm+mf5IFRgjyJWKj823Ufpc6ReXkAr4jBq2uVAslCKWcfWu6RNWHA+dlo8UvNoIKYjxcpsLdJSSMVWn7Er4cUf8E9ukNZCENcmVOKctIuQrRw1jTY2DTgBvLbRGYJdMMxadQf6TJ6dcNgUwheOfC4JmytCTUnAMj3dUyPCYeKziDcurLLFpsMD2NdVOQK5jbcUuODKzRPXKEHEMzM5bP8NS5xsSZY1SFPebmEcGDVxJnpOvHhDpMpXF/Bf/eQqgFWRDX6nWue26vIzB6cpmwOH8ivrR+NaOcQIC/dl49pJnW3Jg+a5hoS0B9DKdWGBvP6UpCtPajR+dYPHsxhxKWl55GxCi5XXhfDNEBpFosx0maMB0lQHiHBqB9Mrt+4+9Uqn0JCLmD4Rn/S0fsEnmxJ8e+k8f2uvnJWee719k9A+61DNrhfdPVlRfu2PRpakgXPY6GHjVZ/Jaz5GH337stfn18LZnkobXefCpy8BV/Ydfemw1SeWc7dMH0Axv7wazEleQzG+TPve5URadEmvwOz3hB9PIIpKwP3qWK7c0LCw0NPxjKMdsfmGsLXjv4PSigU+hj0PDQ2s0LpNwqCXAwjkAj3QmJEvYZlzV+vXr1/U4bwkSTczsG/pc4LeoTG80/ZNzRlSxCFTHHF439ViS9+o5iexKxHHjQu5IR1DLEIyaCoczLLoxfGLJDAVLHGj3as76NE/909+YNKV70kV/tXuxc7Func+ahIt8S/w0OsXqh622/3bkyZS7bV95pphzf0n3c1MSWUfG0W2udxC8wXZ2TTsSPWAa2Mtf40lT1ullfO59zv0Z8C8EPa2OWZZWhPhvE9TJm6CRj2ETpPNwAfNJBCN/xtMsZTeefRG6V6zKIkkVBNBr3AuT51cAcrEwxH+EiuRI9RiZbxE44Rm+876tY9vz4kcx7+1ld7Z3fdR5QMG2I3Y8+td7y7pR+zp4/bbh5tybfdsm+qGF9587pmU+ffKMZlwAKTZtrke+Uz+fM26dcj2bdY1KOJb2AcADPJkmMnG7G5zPdLjAWjZ8pWLx1gg/3nV/BjZNn76heQvEPHxFxSb+6tOGnbI+KM7CEc2jtOnJctoGPuFzhx3+oPcMeQV51rxaKft9FSDTdBAeqtqMKm7vMn9uNtq6CQRRLF9we5lp3T/OaFN/cK6F27Wbtt/s5wvGDCmFElUjvJonLbi1VOP17aeEDuv05/CLW2/EK9wpovz+kmVzLqs9s8vROkuKRyJpgKR+xwEqlWwe64sUjD2s7Hih8vUM04oo01rWrt8Lm5K6DXjipTnicH5fcSg5BetOWKXWq+Wc8tvZ35CSWbCTIf66WEd6MPEtluNuL5pqKyLfq3UheMP1ZtxmNVbyHC2w7pBkTYMr6d+ono+sxD7qp1jpYTJ5u6Tz283T+miuzNN9uAuHNb2Sr0zeUeMJnjrCuqWHFnKGC5lzgqaZrhVAR8+CHsIVT50GmqXVMlFf5dpL5Jc6SnPHiUCqQ+n3J8CCaK370iNKm6l1LnfAMhGSEjAxJJMrw0ZJIjepY62RzCq8JLj7GTzxVeDTc6s7qb80sJwTqZMnDXzIYKB4QaqVE85ydF4enoKGeHpqtHOB/XhpvDyJlggawRNXSIhWKwRpgL2wuYNOo2POGv6E80q1vX+skrQl8rN6ex/rFdV2HJv8NcyJh7rbVsAaSp2ykncdXD+Df/GPrJnFebRNTehxqzOHaXJqoAY/A/5pbQ4kcEtCmr97dy0SFip14lp74xhsRpOzjS+16bQmL9s3EdKIKVUmNETiwziooCiAryiCciMJPFGOr1hyIQGPT8Kz1eVtJfz4ZLvccuFECIIDT8tKi7+SQYFbwPOLWyVenaylT3U0811lAASF/j2Vbg6BMwE0xONH6ElVEqm7SmUQMHX2P7+3wiKYq+LTEdPFHAnf9UmAa9ra7eZtagTq1B3p/HWAaMjFc4QHo5tXkQU8W9j8xv9KwUzL7nKTItU6zitC5eBgCn/3jNzKyqrRJIBKS1WC8ZqSqknKC1IUMWrwmg5OWRJxyGSl+czpkBWA4GnLdqZiGOnW+uzB9/d+XERRDxYdEIlQH1+rzOZnlXL9pWYoRN4e+kPp5giCkZvYmzK5NtmbiwC//24dBKCrx/7iAKX4Tb/A21p00Lc4LLUjWFpWdsRKxDucVLKvCt6j8VtzX+euokn+k+gKH0V+75SI8fOKlzlEFHmVwtmGYbk7VBH6RD4tQ8G3hFMV+55eFLkkLM28542FutcEPFVUhDntPusW1pFmMVgKKddE7jPMuevkz1JL/JRno73s8uJvGIbHb3ccbYywrtoYAytpYPJ0jdjjwgUbVLqaWi05BpGOPyNaEC/ch2vGAdzVVjluuhTxl9qZIW0OgsKo/JldyN2AP5ryY0UXnOc4jsEKXMcijS5WxCUZpspMgde7fM4395GshJADILeNKiVpiLJ1gcPzztZL08DGFSLpIAxzEu84qlbhJG3fdZ9KlMsbcuDtub2vavctf2Xw0y03fgm8nntju7YJL+iuTA17N6bPrI+NZ7+93b/a1HEXUi5PNWCgFsbdHzRbGZcJBMfPFQ9D9y2FS2xWUDq56sgVTWzcrjt+YiUUuRi66qo6CfEx2yXcL/byORM8PTznbttwWLIAHHzRrCVFJGwjzYPeH1662t/T00Onqz247k7ZLl4dVqd7cqLAB8u5zyilucLQRfJT1fMYh6fWQiUsiSKsbmVJjYDntUnwoehi8u9MOFVoY699w0RkAm8IPBgXdUrCbOWWQiLOOzehV81IqhFr2iIkaSgsn27lYoVJBWa3XHMww8b4g7vUOrajT+t4hQKvHcyXJOztwUszshf90PvMyV2l3g0ec79rt565D9R82/3noBsVfUoWfvG27oio2nDujHI5DwG8eDXy1TC8A1eWYSwLf84AWSf+z6tvYek/OunD4a9FmUdHzeXtAjPApXEGzYJqJcq33fA0XI/qqsUZCxZc9nOF0uXKeU94boPz48sxdB7o8dtvh/A7/cX16yu23kRC7/Os8QhtElEdMS1OAt6ZFukTuyAQL0vbwCcexrQj8u5LAsa2P58cBhpt52OJXh+c17Tk8ZZnwcfwJNH2p+E9Emw8PP38ygmlUs0r4R8+whj+Iutfm9Jvq3c9IudzILotq7I9BV3WpyTnU832NZ+1UPfvC+8yvovweWVcNEqZKsP82auJ0ljJ6o0xkfJHIKsdwbE+bdhs1OZ2QVWnF9uQrkWWa6uKbNa2+CX7088nzzxMo2u5p3LFcz/2W1zYJ+vG4g93/L7x+fIDxtpDP2w+1f5M7yhkWY7WM5Lyv736SWxbYiuC0zeI8JmFNLo0qb5gL3erI87hrCC6wBildl50/8MUk2uuLM9SfJ5nCWUXp+ZA3r9MLx0S7NvFKd/o2siPo7kLkigR4+0r2Hti6QPFCrZqM3/0lSWw8tLkAwduLc02efSKyrUXNM24vrtwWntwRtoXY5r9m8d46l6F4VcKtV7iE7y+Y45BOzs/zZBzVJbJoRGV8vro873VpRjgGe/x3fzVFow+80+lir2qpVjaovbdUnuUqbJ0Rw/VX0+gED2s+BYrwuePGdSXZwl5uCfjxw+3y9QLbRoeQXcm2DjF95+uU4f07Txh9elEty8+SqjpkvzR3rDa3fI3Ov5nqH/fX7tdmNN2e1D1N3dXPHVi8BHO/BM6M+8hn0/7vHS3jLV2Ar83ytkalYCyH3RJ8/Dqv2e9X4Hxbei5M64JVEpwdsGiLHhl+6Mbr9hz/n6p94feOXfj1Hm8H5F42CUSvCCe+J8+vyk0NHRmfPE5wJuLF3Xd8x4HEbfVOw/WLbsUPOZEBZrx+WLbAgc3FNnZq8q0NsFj0/b8bXn1GX813HN6WLVSYpOi7zOtOZHq1qhD/VaWCTu+uPG1qY+3pFuaf0KCyr80qeG3f8nZuVdz7CzWwx9ezvjrZLaPHzdVnlLYL17/bRFrDmw7EfD3qlZV/Euv/XWqMk1W4F0nZ42PUHACmzGxyPMM8RSLPTIIhP248cDhnPnz3qjTb1OnFAuXL7z7sPfHdDW0VVb+PLRIsaD5/9Qq22PJ8xm1CgeverLh9OT2Z8aVuNXmeanq5QdPjLTcqwZCNuwKbZw942VYeOmY8Glal+Na04KbM/DSCEm7whvd+SCA0tl/2RMahqwMFQbKkM6DEWaru2OO3LgUDol7BdfcExq07jjKLmzGIuCFVHZJC+uLT3I0jMo2nr8fejCTPsVlOHVDyB02FO+ScR6CV+D5z86TliDmPDEy4aOrWXVN1ie6ri81s/TR/ZMyPXz9U+oVwt2340r/OXFNUpLJP2D+YJ9yM892OJ5vx6J8vuv+HnWxQKGkN3s+vuQRHN8zfPBDr3yrMne5F6/ip9pjUl3rPXJlxPmN9QKurx1zf0fbLpdKTFSmiuWdkXjq/o92x0Q4V/P5mVF840BkEPEnWdKOxAoK7UwoP5kHP6swleOtjPxJJPDhh81Rej0NT7pQcmp2X/TyfWi2XXEUR32A0LT35FO945fSwgIeIw6S9vQfTqF+pis7wTsIKiXtHdBMHqd5tJLIbT9mDMp/MX0+UrT7OK3NZlywTtpnP95b7iQIeHnBO9sFdkcgote/C0YXOZl3X8TlOwPbn1jaZt7y0LwdPh94vLV68csnQq6M67q8vn9ITr+ZvS6O29456OL7xIuq+Xu1fnynwF+DaLqtqWYODvU82CjnJL/bJ+deP17yZVHNutH9oMyeI/Fre64r2KrFomaZr2RUpgqY8NZWZ3Y2sVPbBB5Rg62xlRUkGVkFdpxjhLktuZY6t6yu9vT09PLEJQ9b6OLFYz5yGMmiL0NLZSB1RJVpLasGTx+MlVIno3QKvFyUnsK7oCVbnSggkHiUunIvDkapwftw5AEJ3x/ekJqVzzktICDzkcjZyFliVjPzlIoJwV1NSwuIDuZgtjDQnrZxWT9T+OGqXSFHusVUDXZoVYLd+OzBrGt8UQ9OKD3to8FNOP0SkHXay6YFDjMMPM/t7vesxJ7S700GPEtRfOEcCE5NylTuh8/pbnyUlPZRgAycINkiOQeuycKZJbJW6Z/EQmVOy5muSfclKcL5Aos8GeJDufkTwr+T5F4eAdeH2a2L06VgXCvr2ZeVvLV2I/g7OpzEXpwOYD8yuxA1RmmaPvrWrd+SPkzg4eHh6RmuZ/8rQ4Ie3eJ7eCTMmDLlriu3PgIKQ9qohTQh/OBShxM9ogu+tVyfNvRG4sKAew4iGwhGE4xKb7W49T7Dp/A32vPTnBHRhUfvwRUjQJwrm29ylamFv/E4OE3hLacYDrWLSGnoKYmlSEmmRrNMpmStmERruBBspzZm6yD7fusyWT2WOQFv7K4uOOg59ikZ4eBDVZhLiZUiLW+V5SkodSOtpYObAgDrwShLV0zAjppvVTyk79xL6WiFjldOM8EoRcYA3jpRrgc6D96SLNfl/CYzMe5efb4N2yEIyXaPtYrTdchDcv4osSaZ3Zh/5GVFqclM/NjEkEAWKEG6dYzgugWPQCY6nn9cdLGTnR8+NJuoRgwEutP7XZWu/y1wPWh9bn3wSenHgT0y3uUhTMpKWVLp52b8k5L60jbFF5qU5XbxiE6zFZO+WghHP1K1i49Y5puwQvzXIUBHPBC72h2lhwTWhvOLokVVCsCwsQhW32+Qxn9IohCwI4FSVzZpfUkQuE07Kh2B99gShsxK1/8cWpU7zxo0q4MzA8ax+WZDvQ6ZSawSF6OXiqkZGbeJ75By8LzMbMpdeF8t8hiyqdZsBTbXV3P/D+FsBDUYMs7jg6PSD6H5CRUfBwEFOHth3AQ59gQrDJSuirSt2wpa2rJ1FKPm1wIBWtWwud5NLhYRWgGEfRNFiBYItk+JpPqQkPLNcXlOKXDy5gvR6iEk0XL2aBRVwrgTcuzvP4boodUqI98rqYrB8FMSN6lAYhtGMicNnFW6Sry39rfRPaIDVjDNTLQ778+fIwP5yG4mw2cayOkw7pDvLzYwXrfPJWcbZiidvlYIAtmotv+BdG9JN34jvNd1EH5ut+HlOyQcVQ5B2FTGQPPjEz8pN66Aw8YwNnmwY9iEtGW1Y/srB4Fm1GB1WoEJE/GIdbVa/2/Ah/pRmh6LL6hKN4LwBwuRhV+yFJdiJ7KrtIxzeV9R+sg4S48pnb5aELxWR94EZ+18wuZY7P8Y8HgLml1qSRXKYs4NWIAB0l63uK+EXi1Y6njljtIDD2ON9nUPcQ9OWwOUrgCd6Xip7v9bQDlmLJ4gEqBKVQg8wWMPa9yAL1l4ln4itSVp/5bfEG0xVKf8TDKlY374D8pbrEBFkGl1inTimhms1OnaGujBL9mzSGtqWK525NHSb4y2EiGLUsKX/oZH3iidv3mMR8oqAnySr146ApeoYUg75HF2OFvsg+DAQfMonQECffFs+m8HG6if0gmZcoMvVrOxhyNogVUVRXVH3YZKZwPa5WyxD6R7qjZ/X+JW87HYx0zrQlgIqr67Vvu/CEz7cWwl4oN6CPHcQsBojHyCjxnZ9CEN8DOja9pSd1Iiakf7gF656EaEX2GrHXb7dWKE9YtMW1qopSzYtwVTA1jt9mMoRqa8eabc2mQDIvg9gA/THQWxB7dZdXGQ3j95PabdbJzAqGZX8DVDfAw+xKQglOunDgiZzAG+RYjywogt7yn8oLFjIUoQXz4An8/RUe05v9nZKYjCpWvg/aONGxHSwQEbl68ddzfBNdyrwiFPfMds4Ts1v10w0uIbaPKDZwIrZ6mU9sc6I6QD/S20hFb6RA37sUYHRCSeNOgfWyexIjx03jDwa0AasJweLdOW6ZKsLwE0ZbSwAMLr1MpbDWiWK9vv/4K2VmvTAfJeBu8g63DY/nbjwuEzab/FE4uhgbkzPCjU90hSqaVZ6r12nSV5O7UKlw5UEUT4sW2iPEUIN90EsdV0T7TAxINC5rdQKY7Fbt0E5Ltv/jgPDxKYTTf5d/ccWO5yAQBrAkMurMxc7hSz+G76peaoJxUAa8tiaWw3LjfClIaawi6uYbMdlERlgYCmy0aIF5Q80aFUY5i4fiUEIJ3pljnYs7OiNd9yCCMRL/vAA9nQOGp0LrGq/lL2VzqTdE5esSdEiGhEjXQhNPlwIT/Gw0khZIxErexH9apbyfZcORAL2yj8atX+LCp9mKOs4SFBzF8HraBn8T6mOpBR2edzqWTtPcLfrmuHxzxwco7Jdk2X8RXQlmjDMyQjb4cwvgJInxk8SlqcWLV6FsLlBmnnv1NgCf04HGbW4+blzqDboOFp4JLhSEWvids2L/PIu/d4y+YBTXcdK7JodW9Y1rnkyg2QoOTIbOl+bNv0ybYcgaEVk8+kYcaTf6iZxXMLdWU5jdBxfrBXuJm4xHgQ0qClfcJnMRjhSDZIDwtwS6YS1wFeYF/w+OlVzT0SF41TfAW0ZcuoI3iVWTlEgkjSW71V8AdIzHnDFjxfxfGnNhCMxjrLoJ58MrITSPzj6zsBHj+kLrgvYML1POuqe8zLm3T/9WzHkmVcD8KmxMtI6OVj1595fVyw7wBJ2GBjvGNJDr2osr3/VrU84bgfiV8ScRiFQB8zOyPr64BO7WsTxEQJ3+MZYj6MjPJsZQ/Wx/Z/+AfeBvEdLKMWaCkk8NvgzMDvRsi0FUtXCVhvZ7Pqp7ZdlsBgvDzVgkk2J0VOyG9buaxN2NypHUyH2WjatGwZxoA0xWsuCrq0BpOT5sCPb5yf771u5f8iNNmnR2nS/1Gt6g8Tqw7durrp32sSwfzuASCWvaKNAMPLUf/s2ZF+WPG/zlb3qFIx2VX61/Zqw9VyJIJXKFmhMBpgmc/W0y8JHj1h5WjzJoEXshv9KzW8BzaTFKHkK9gntaGl/KY23T54xavMLOQ+mrNeprJY987XkcvAXZ2mNjfzLeXY7xZIUqYMqxRsh31SwZq29NDZ6g2gtLIiBNEH4Bj4WlxEqxZQhrYPIrZcdUmb2vkPWvu+zDJ2OJR/8mvxcqXjLb6Z3HcN9FgLsOtxORBT3R/RU7u2a8+KPap1/bn11RUp1+Z8/35hr3L9btkh3VBC6isbWYRjD6D6XPN7OTROUYThu72IOP9N8WLjmZjZquPkodacIXJxykO6tEOn/ZpLnyYw8PGcVrgA4TSrdhmb2eTB1FnN88TYSc2qXkXo1sr0PKeAdY815k2FuwwlzIDfW1j5RQabHurZzNJpbmMXIvTbeqqaC5sP97V71rFJW++8f5edXmBChsc3syT97cUVcir98/SvgZTdGL4iaHeAWLBc8YsJbh17lujN9nyN9I8b1un3NokdeU4641KBBbAmMKf0KAKFfHvxeFVriNh23S52AW+opXm0aew4cXwUm8kJ3GvG/Ou2KwaFg2iuIxFKcnUzFNvFkxv+nG/97ibcw5ViVViHikJxqfAlfG+v0jU6mL2PNokUvX1YxCCzE18AvxLcvYSshEYf7kv4FXAy7KUgqJr9UFrW6vl1pJVQAgEjsQZzX+XX1fIbu+wmIcN022jhufjltVNKf3eBrC1DN5jX/E2ZohDujI4r51iliwmWCrHCGhsWZFYU6CHVOSt32yPBlBwpksCLPdctIkPG5797rHCeYWOShA86Fo0cZkTI/NNQP+5B5F3MyFytimEnr3YKMXZI6zHSk2Bsc3KOn3KYIyGFbushpPP1FVhXonx2qVpMZvBhFLjasEGCzawVxh+3c1xRTDFxILwxN5hlnnhMxaorUr00q23zaoVkL1T48kDrlw2FH8hPaR68trYnUfB8RTUpa02qSaWrHTiUXCcM7Pyb0s0BLE2Iu4BMbmwOceVKgOQhmnNrtC6GnfTtFULvIVOokfgPyWepVSQkRrGXGj7Thzx+5I1OPJHI1a6ElBJPbblmXkc2DWh1vCDqCRXhYg4dqBTXfH6+La4pgvVVBjCje1R8mXd6CXFmzSIge7a7h4bSf5VOXwECzZdMCGh0ZjW0YrU1Z1X9pKhVXboKFmXO+Ky1vZvZr5jo46i1tGPiWw2OPbE4mhACPopOv09m15HRmp9aroDV1zb8wy4rcTOMxFh6XSIVhipBb8/jC4JIF0DzGsIBzywT4IIFbGmgT/Wu/0Gr8K7CKEAgVDgML85W2uz+ZrgPc2uaX0yUu67jrXtmRwtOKQ8NlwSOyGDuKixWGuglWNEWceGQ3BgifvYHD5VuMj6lgvdxlQ3nQYT7WW6k5MdxEk5hllojnoPWXgevUsuluzmiDdYmP9eZDD5rf3I7cfWcnZlfjGUN8gv1thDafwaEfBjhRxMB3qMZCTfVDD2/Ajyiz5RO2BvBpyMbD920W1GAMUy8ed3R3dJJS9pD6QTCHD7KuzehrwCs61NfqryhQcK3RFs4Nm7JKBtfuwMErlI/mjEq/Y+roNaXRcuiojgf4EqkKdo3D9T9PAmC0Q5NT78JMImiwXPo/dZKbRYTEFHI8mYcfPw7BkOrCjwVV9DIeEQTq3fvbxuMcU00Gn5QOzn1m+JbkIyxGY3bZtgoHgOcoXRsKaVXTPCvDWM1d4O8oEMbhP8YUJvZxR8+qHanrx/mq+7AIyFchwilHjkGQF3+2QP6IfYOC4gWJikdEILQ4SvtxTGHBkZRmgOPWbF1Z6IxWjfFALGxoVPY3pKWlg9EyULRQJgv6jAxvlAsDOxrKP3bXTIXEWA87at0RSrW9KA+Stf/BpiIkprSQKUzCp5o8hQjuKdVbIBb/KRoj1CKwwpymDa+dJ6sUXUv0rvzXuWC9Lr1QS0mWR4iRkNDi/N/CLiM1omJAr1VqtDKTidakE7bdiuI5dYJT2k9B9PY/KR026i3EbgOknugfqpKxUQPrSGjtQm2ZdpRGN6qnYT67YM1Sb83vn/NGKFkM/PhZgyr1b2zLA7xX2iD4yCQpFVkKZGItaB2wvAY5lUdG26EGDK4pxhCs0yw204mKf0dvuCZCLEJwq8UF6y7EoMxI10UKwNNjEDpz+yXaIUxpkkX6RebB1id9KVn3RP7bMUZblaVndcb577u57tfHji9egDeW7rKF4XL8PoR9n6NOr2F+BMBr1PJ7+K22FwzKRykt9lpH33chg72qrMVpeliY+bz5UE0jHHpOlNqmdNz5KW5csZeo0UPeloC51QEBEqzSHnrzBhY7A0npAil+dwRf1JKH9gMA1YmHHOSQucIO3T3jcPIGNcnAfTeNq7EB26ntnH5CjANJuPl8CJkh7ktpMZYHdIPbBiuezGK6Fu5Y7jyh6ZD7cYznnrbFT8UzlZWtBYfYnqxCUzsxuks+DonQWsmPiW3teDlfuZw9lNiPn6UzrbVbGegh3h89j+LU7Bs/OktzRMJvKHrcRWRoG3dINtwCCey7EQQwFCHaaJ5zoW1D/b9ctX1BAlCs4a030PnEpGaGWHVLqYjkBVXSjhqcWfAPke7dA6lHwLdudU4/lV6moHfXjHQNBZDdhZ8OqWnrC3bvzAI5KN0olSLjSgN49ZbcNdQRTqJ1RYOyipBtbJUQLSdYqw3Z7Wbz/BzR9skrd6IuLgjjG5jcTCDm2FZczvrfYe2zuiqsH/nllvusBTakPAd+/13i/Vtdx4pWgMkhCxprNxUQfBOs05rQ45ns+SEQM2d0GK8alm+DO5XCpLtzRtt6jBCxDNQJs17EiBv/LEGiep+NDttFBkEbvnCG6WriyCN/fr16mvbytb7qoVGFFS3gHB7a+vv1E29TXQq3aNmgvSoFt4FHO34aSzUU7oirh/BX+9tADNxX7UDGAXxfQinddmBtc3YX6C9ygmdXwwVg5tNlPSxm6DPcDzDhAhBkFOlZ4pRadfU2ygyWBKzlG6uQ5yWBgY6THEgpXMi81ICr4Tf28nPkpLo9+av0Z0FXdxOGgr5V6vxr45vrkUIaFnR9WZhOMevK+Q7rqKCSfwxsXxfX361sJ+Vab4D5PZbYx2VJK9YQzmQxKMUj3pxJmexDJaBA9RAt+MjIUsplXNE6S21vG0bP/4hl8ekPQFSaaXyafnmz5+8dwbwcuF/evxF2ULzqaCKaEFRxRVtYJoTcO1IAVuzmhP+W+6+iHTTLYGTgcn7Dgwunun3WV2WNc04JnjTmQbe3VrrF0y+8GjS/V59FtZL/flNq3rHFyzp1nlFiTpn5wjdq4X12ln7QsIadffeSD4kYXi//p5Bh717dJrniLI5sA5EAVdquov6Uvr3r8ISvAKo1Z3+U+/3cjWqVKmyKNQG82qUq1Gu0eDy9esbjgK8TrZK0GVJlzhjnWOcWohyMFYWLaLCk1tFgwloosxYbEMAr9UZ9Hf48rkgZjrj/QifsKtuemEbkqPgpXGLwhZV3rhkba+uNbpeuj9nE2gKrJy3ZF/1wM5rmp2Borv7luz69mjio5c6LgrtFvDg/OELE6ptjug28rUx8mZBHVRZpHRzGmhhDbnOJD2s7J+2Z4182g9X59W3ceKoebK2X0DSssXSzSlwYOzFh1k7L8m6f1Dxkh0HhtxfmO3dKVid+3KC6VW6zj9a+FSe6huz5MmjuX489exKqa+NbFewxsp9y1vPyVYlea/lb9fWsb6nShV8v53wGZYtW57q8WPQh4QEwZ9ehUqSsepjgGzQz4rVpGeZv86x+bv+Nvs/tOIWFEjUdi5bg4gpQ3ya7yKxuIvdWYjieP8nW6S9dUaYBSukQ0I1oE+qKjgtCC+T5VIrow+s3JTm5YrU28b0LBHWC+IP7nha93vpGfDrMWgGww70m6pvFngwb7ZTC+Nl25N+/5oL1caXi2z9MbdFqNLJFTBuNAtSBBPbA0GV5oBnHk8MDVY2IoEufzZ4fqCMV80OZSb9mq9QwIT1W9Z1PLK9Xnah+sOxp/pVW27cXvrFr1DvU9G+C1JmaNKr1JrevU/XvzGxes03fbsWSnS6XrsUS5c2Hf40ZPcqVfqwhoBbOg5lPrVV95jxK1jtdexD6MG9izRG3Jynwl0EUSMvGJ/fNy+YMTK6fAVAeJJ3H3VbKqyxvzlRgghnCly63P75E/nG5i8HQXxb8VWxLvyZwO6tDRcE82dPbfhtNbs6z3WpR64an37f1lQtuzT0b0IK9vlDu3+V19GMfTyXVe/I2ESWraJXqd6tau8aVXX4j5uzzpxysG+Hy5XGrjFOVEYFMG3yMNvjXlyDNtOQPZcCzyt3LdvSFhHGegZpP+LobeOeLd2mJ+fCB4bV8R/4aMv5Sj4fqmZONaPN0DaLq0yu1bXIiNuH92wLW/1o5dSbXUus/bly4QeB/Qq/H/XA12NFhWljO9DtxvGHVgZ0LJ46c5ePNtEqwNMUxV8OLVp6iFVOssY/nghdeALzq9pxJeBRQ9aeJGRhaGjC+n77w2HVZt2Z5aFcR2EVAMNY/cKdZQuOvZG6bSQ5JK6AQ3ejtjBhpPxaekJ4vqU8N0SjhU9q+Wp0eNjQ+Gfz/ja7XbmJT1bv3XtTm3rjuU3989w5N2nZuNkEmtaaCInDb+7QTzrasdet3DuGtytTIXTiseO9Tu1VRgUwBzrGgLaI8fMe/ZbtkQQOBW2BMZEuvONRW9sRArnHbJxeKiTF2UnDXk96MHhDnloJlw5Jm7LC4AUTr42YVDzd6uWlfE5E7LtTNe+J9Weu7/v5rn+Pqn7/js4bOvzNWePN+CEpz/l/qNOgSlDLdK/s0gjXjhHB80LKHXP04Um7xR83+vB5ZRhn8eHUv+trZTwbDvNKVcx0nivHrBJmz7vffHgvu5CVfY7DsxHYvpYgcQ2tscV6/fli8htpegyORGB2BNBqIUxx7g9HtR7DIG2RZd1ChgxdP2bOlMN3wn5PVzLVqTsbW3yYd+VRBGQdUn/TjOILNPXfl/Pw3J+wSPHNPcPavPTyHvqsdGS5vfCjmNAWtAvUZzweVe2xuUZTNtlSdHU+3eOdi3tw1Sj648Pa3lo+AzHdHedZlb/gsxQUfzX8S7T8VHIQK0gTmgg+3ctUBB3sh40S3Mh0Sxoe2SrlpYkEzTg3W960LNAsvEY4BgnGDAQ+szxYrqJPRNdIuSFExyaMahnLzCTy2UVbX4E//4UJZMNrmCts6L8NhtZtMBNeXALIueX6gJUVz2zTFN0z/y3c0mvK3RtQ4Ui3V3WKK7ecMvxK+cQhunhiwJVEpasCSCDJx9FStisjeJsSpxg+5yU42RW4KpyHwn98rk9QWMK/giAxIYkUBfM7D+gAge/wGguKClK12nQFmC4n9lONMMqx+219oRylZn0ky9RRat4o/2XA0l/haX47TA1bJasBIsQzm6EqIHdgKC9phaTFEHP92hYGm8bqLVJ8z9SuSnEa5XxTLnbSMHo7pZdtaIvzHpl8JJrh6yQSfyJoZSDREG4w5TTEQ/NwGAKfkRABq8pBDrJloAY/WjE9PvPvFf6uAClcSjLvas68bO7KIYSVsaT5hSV0zZdO4U3wZTCZ+hZLYkn+IaXdJApAcwhDYWvCMIG3goaVcjsvJ9a99IFUIKkBpdGE/+MNh9WiVsrGdJvSyXkMo3Sx45a1QEt96VLVzUoC/FEP/NPiqX0IXCcIs2kRXgpTaYAUNrlfcNRuku5P195goGNjUER7IFCY0ZYhW12pgmU0pjZlFNYxur7MQ8ctMA8nNiLblIEEQA3mM17QqDEkVlc8pQQ3Kp2dhXQRkWq1Rd6SSIyhCT5sfTkscnmIqHl4N9OhwxW6PBnc5XBH/0Qd3oz43OSn47U2Z0jyoMVfx/ePW9xLd+jKx7XtlxhG1Zu4LuEuz20Nc6VrViAg2VBlXApcWqoNbNC7QMco1V+ugwj3P00bNe/TZUPd02ZmSP6dEbA1wmpuv7L+28czst0bYnGJE7BpRceGzdfPL3rVbENAxGVb74FJtCZi8rAXx6PQpMQIrEau+Htm5zc/RAdUX7vIUdX8qdAWgRcjodDiyNsMCPw464e5zbPA+xEnsvbtfDTnmTyJcl4qlS2YjstUuonfk/WzclXNnDltyfTrfcWkxdPMrVJ4Zp5TAVn9n4ZejmKpj8laAIn7bVI7CyfGEIm4aZIQ7v1w2QSrMi0fB/HNCmrmfP6JoH/aUEX3E6tgCSdZDJCp61Mrl/3GvVY7F9auPh8am7TFePlSMTzafAt04Zql6trByLQliGTQkk2r7o2JNCoSEJfrTqbWVfknN5R43LhrlwH1t/+aNlub17NaDm9ZYXfW2fdqNiwxqV+bTfOelGpVse7Jkan8Jx7qEZCrVqcw5TleVmDJdLkSCM3aD1XNoBsgsiRC2x+JmKF7OEp2ImTY30dLljxtCoLj8tmsO2boBu0xOcUNFu29D2RCF8sgQaBdxUN5TDveWM6nC4/3TjV7ux+s0tMbw6Orl180ZXfljREusYSXlKaLRFsAN4QDA65e37DVM1tIzhyVE15bXSbdhhtNWrTuBlNyBO8oVyY+bBUGJ1310GNn+MaAwA6ae0XK65e9aBGvnPqAjDVJIOwvg6/K4V9uBoH5TOqadEfOCSvcGkqb2M4YrqDU/wwlEHkOHGvgKWhhcmdqMOyy6eACGHFLg5VLM4pXQMYaCHhWj6b9FoHjVpJiJESWqhCkEXj3kA7JtHF/r7mcLk/lhy/CTj0OPJF31rgM7Tf9cbTe7vrvYH71p+XE4mtZfGU/zL0QPl6fbW9gl4iWfYeUEIN2VX1oj7Ax+pqzQoI+xWpLIgg061sZBkyTS8QKtxvA5ko5gKx9S+sh00LJ/CxWM4QpGD/P+3uBPqTg74qyF4CrNtU1H1Lg0mLs5SdsT/y+0Yqd4DUkKjupHYERXElKG16R5sFmEE09HS+jlatEm4TI18RLqgp5vmsm3IJ2K0YgExjl94eYaRycAU/hHjXwrcqYUQItqW9TZbqZkXWlWitpQWIPrHa0CzCp08ruTWDQ8se2ekBqaK9oCbei6TpDcLQKS0hvSncrXaMCFg3PrbJVdrL64MZC6Cagml1i7SB44DtXY2EoWdXBP5VVpg6yzpIpZ0OtsQWucNvLmnMZf8UDuNcbEtumjC24jLIs0Vi/TbIANfjSl1zgtc0C/7Wp9gO4UdGW3NyJ2mxY00Yn9pyUXwVuF6px4hnXAEH64rbLjyIx4rHHsoUzt1UWsT1EPF8F71Hj38n2jnioMDeeQtNa+8S1C4Iy1Mdw9gK4DZhb8piJ6tIx5rjCbQjZb3sWNmZjRDNWckhSV7Vm3AWPfnkhJKjfJzzI03YSKBINWq9ZuyQPUbaEW3ENkuF9aq5jC+hrjYpeu6X3pbd1uGSj9HAXBA3q3fIqnR2Aa5aVjhycKzmDkZSOk7kDgfaU9pGGbxvk7IfDFa3ER0Yi4HKoWyAvakynuLbV1+lrukjvR4aB7sqDLdjY04XS3krnKIBEoUn7M6ULlD7OgVXCJ0rzxyYzJnDbYHBJo6TxUowgVrDnrkQjSsfwwKyE4RQXhSPt9CGwthPFMatfV3xx25RRQBPv2yxmA22YXJIjnIBAdH9S2txNebAFAR9KeypdowSu1dai1OZOLxcgLQVQfaSKdycczWAjgxCvD3ZJyJ57JNTZZDjDQwusZIMo/RB5KQxpqSxnXfSPX+R39yCwAl+Ox2tVcL+lc/EKsNay/OleCDCTtr/pcguzfAsojztZACVQTMc+nnWtyyk7i4LVDY0+OMqe0gtHRKWbGR52fWxBoIZM0Swur1OGdUkif0j4v6S1OSFUr57vsDKAs8Co5ehJvvXVObl2no8XX/CJaOSU811SumAEpCOlJZTO7kCrNJS6XjhCPkxm9aKSfRdw5BClm7jhTGygLDXM0ahFzd0Es3xiahxJMuKZMc+upLzJJj38lc9eTe+qWE3pEVOcGmoYbetrhVbpSv/AZaN9xYvHk/efYp+TYRvYGpwlMX+NrIPV6UKK/80JK8PJdPyKJ1UIwmNqR93AcrHRQ5qIuwm8AKsorWyuYKfARQTtdSZrzVd6uYhu4w3cis6V1J3GIeork0okyAoMwu12WANdSecjtZJkOCPwB6wdubo5KXEHSTEi2ZaoRg3YUC9lTwK1DTTUTkB0XVYylTSK9RxSN8wSDA14VLuFDCl38mA7v26nIdIIm2rJUg9FSGsQstFgZ6BZzYS0HjxapU+0QYjuOZ4q7uzQLIGHTsy+2xEzosC2YjWS5lKMYrGHHdS3D5ogKd058lA49hvP/cq1MF24XudIclwZwSlb0bv1KtVD0gFJHL6wu0R5kF4J8LuhCae+f9RbCfAk5PY8BC9gDZpb6S+DG6axvz76vyX6otS7mHS7lETDtsGtYZpeFy/2jH+HX6c7hy6OWpKwRlO3V9EQXRaDYS9ycneBt60hVy9nTa9kYMlPUTvZtEXktWprsO9DF23+cWy1i0ofN6Dhmle7BVH14BwCVxq8H5vh2omJgwc3fDYteHPty5Wendnze48ZDXJtv/zi96rNExfJGKQ/XCjlOfFcreFtip+ttGzewfwtdecnnj2WJ3z9tIdjd9VZtGOGWtws9hpLArWfJZsIAcatCR+jdls5C8d3agrwKuzg/9o7D7gojjWAf3tH01NXBSUe0ShRYkEjllijvhBjiTWJsRuNJZrYS0w0EmOJz8Q8jE/FbgQFK4oVRWIvscTefYCKBTuaMyBy++ab2YO7vb7sARr+P8vezGyZmW/6N9+kLz1WK4k4/f30kcrLy2tZ558arZEGN6ZEeKdOxwQvr6cP56GFgcV/nJuYnroA9W8tfxKDA+/npR9ayjSB099TZayqvCzCkq88uv64I6PRnoM29rlYgoPzy8Nh30ybfQKG7UkWfGvnMQvAz+2FdBNpDiFPqweaVLN9tgwBGowbezk4xpf7AJIeD/ESjkBkBjc54IEn9D3y4OjlxsKS2b27Pd7RsflC7k9tYVg4r9zO7Sm/Lw0LCAnRPwhxCwgrtPeEf9YxsxKEtu8c0V5hb9ZzXzfbbcXsKZsFRvtKAN3g7LzRAzdMHkh90GjGu7vx6vqPWcEZienEvVlQP/ZLB3Dx3c11DpwtRn7gbLLNnfQCtF9xmc04SyFFsF7CvaQtbNJa6usk1G7H+349AWIsncJkC05wvwqwoYY1I25OoXKHDaQKfB9UtsXQSUhz08rqBAQpEVWaf33oyP7nUK6+TxeuFrTaXzi2qDfxSvWN7bF41fxCO+DnPQMDY3cGQOUppPIlfcJPD4wH/TxSm7xXo2n8n9rvAbc3WmEF3ySrScOa224RRMR+NOs5IZbtCJi4ShbD7YCt1PSsF5nTibStGda9HYXDbuow8nVoYMOhqIvgfT+Q+4o59g2220REDysDUuHWziXOCbgdOKHryaiev1kV/nLFqx27ecAtcmI0N2l5mdvaEyeOqoZGw8bZc294FT6x53pi0qbScdfh9T33pvwnPcOjyDEo0uC7Z5F7xv0KlW60GrRv243t92n/xhKqDR4pI7OG3vYrdwaHqm0cl5aenq7f0b37Ac/TD2rXLpFoGijkQovatWtz4wZ3Vz++np5+iA4sTINYBzfov3XIUrUF+JncuelXS3y7M82COXOnIN/TvfBOgFmTsddo+W0W4UA9fxJU+GS3YzfZq4zoUPrMpF80bRYMkPrlBCKoD0+MtCb+nFB2tWfNuFIdX/yQurX8qgrvDNiZ8vzoyZmfNlmz9U58u/DttYNXTukd79aic1FVr5iE08nLQodcmx31fr1x4UVmedQPfhrf6MKIXpW/ttJ64AFx5bJ0UNFajOVwppAmzdBbymiM/+IDtpUwCgEwc+0VulzJ9peyjcbOtTo1VFaWDrEdG36oJbTx6ZpDzW9Of/pd8O/ZrBZJZ5v9PykCTB3jnzC+E2aQ1E8ObIIvEud58MBYp+pQG6ihK/+21NGIM+Fw8HO42bYOwIfbG0BcgHd1CNvsvTT+TNnwNmNPQO+IK9Cou1c5dw4KhTZapoppC/tvwrxF1RO7rGtdXh0J5SA2zpro4gaHUIOnpRlMi7AKiAbGeywu2BjqKDbLhhc4b2ASxAaeydrRVs/PxU1xKqhKx5zZ283kcDWYZObreIWfKfW1QfVZvHZjSXqLM7fZ5Q8+iN9a1vGcsEt//jfHmm3F3mhARWVL6pofGG6tByqC4noAJ5f4gUzWHU4aNCdMm+fezaKJZG1d5vitgDJIOgT0KOIkQxlTEA6mkyfPwPkZqZcsVOA1bnZ3x57lWCjH4bBDHqp0CinAqGK8nf4vSlP/6ahgFnJK7YxssaULUHVPJpKlXay2XO1ah7xrxptBfL1Ciq4NiHDPyvF1tUlK5TQpRE2sjhNNcUE52c+nlFD6qQrwOMugmxVwNpfkxMK/iYD0u3Rd6m0DGttnvyfh4DVwodO5yKkhidSWWwtx4iqWktDnbSVV11Dry2FO0pzXsoJoD9rPs4z9my0RHqhtbOlWC065ylF7pY1WGvQru39K5zjqLc7qepl9PCfmGruEVFpj8RPi8LcjyU7hRBWjSeRW7MNji+PgrU7BwULyhslOLhJYpSxJSSyHOULW7VN5foRZErk52UooDUmJT+zJlhF9hmDLyPOjI5iosI+nUx4MuiiFio1USWo51lhaLX/GotFYG6A1D4Dd5O6Fn0n9FIR87h7yjk0l8VpWpppQnecPW11PdAyZzeV/SQEx7zbIe5ZSYFRIo+NwsSXhdExceD61ndTXmIB2pPcRhOEmfMjW8x2Hc6O1VmNSp4RIC6NdnAmPp+EIYTsTEnoPrpTzhQcAv7/8T0DOHiRrniW2s+bbIebvvVI9XeqUm+DGRPjdYQ1vknGcHmIj4VQSgEYH0BvVR41t55X8GyZ7zyEX/imgmz+7ehjehBNaTsQSU2lF032jfINnyEtrR8HoAIRgTWyh2DvPa7ia7oxwm+FcITRwRxsUbuFGfrvUJTfBRo3Xtjf/LCuoDV3qUNrxsg5T4AA6fMIcdPgNBgLx/pHudqfZzXD6TQCLD63R/DJ3H4dTxVbmkB1je93A1g375uQJ8vhyg2ei1I1kLEBYN8dm6GmqmZtSNaSImQfJUJz7pzujmCfdK2WSeOjOQ7qsqnMQTIV770hdKUVPw605EJb12/zbrENzN+z4GoBdJiamHEWGbEHDzcEJMGwSFgIhR8JFErPtcmdiqwjt9sDSj6SO1Hn81+YtpUXQSjnqvZi6qqjgCBaOq8DwerrAQv/SXXUk6Y21QPDNPAw0GKxwnoSH5J9gI4dCu/8qAu3w4Cl50IM1go/h4lwdqZ+rUFFzEdqzhck1qoXmAD9e65ymgALc4PkEi0Uqmde2WmbJwxwcgZm3LmwliA7SJB6cGycOidEPb+XMtw9xHXi+v7yuBj7PPCc4HCnhe6QeDqKCbk3JWPQTqbsLwXTp0y5Ky1dsG2CWjM5Axsd+PC8enJtbTKDWRKSulC5fah3cmMAFLClrHnUV5xaAOeppJiDbUJBqA/cGQNkzW/D1HFylIpoFeVyi4aBXZ6HrOUxgsxE3DXCyN2qV9Y4inbWI/bLXYuS8l/Qclm4sr4N7e1Pdbe2ZtoeQCT+10NwvKvd+OcTOgov9rXzyyho6qCp1tIgwtvo5k+aTPk8vbHmOVx+b9XovooZhZRD8Sd+ofBFy43MB0HKu0ROwldRl/3QGLhPQ+r5gqsMrAO6CJy568zbaEfqXSR6o0b3ds7FTfTRjzGtSB1kcfSwVPL3ev8iaAqm3g0T/61hY/LAw2fc7A6qTjDxzFjKtbtncXPXRr8lTJ0udLTDn7Q7Fv/mhdaMiQ/ZkZszo/vU6n4gGRyrtfjJsQOuVwsjNmX00sRF17+rU0wNv1ki4MPbj1zb+FllzfeaY86VHldK/IWgyqg0Yf3FUh8LvHsuKuQBc6og8HaoaoM32hfmXwjK8fptmVjs7jmzZgsiU9MtfLLrsdfU/tBcr9XYM1dGzs39bdHumXu4DHIbDr+wVdRZSbTR7d2LWLp76BnaK7dAjoX3q1eODQq6tjK7y02ea+tG7xiX3iPAt3nhW06/C1kQ+8bt8d1GJdUFrArdMaP95ZpVR43+I+PD8Laj9ZtpQ1YG/09adal/Ft1Kv60cfZXX9yH8X/n3gpKuTwSE4CDm56O+MgzOe5EhTTL5sEYGeWXSfJmNui0v2z82xhsD92j0w7fvAZDlts3OoOH2dg/6PIm0kF6eKuPMzfPKH1N2ce4c2PihcTXivTKX1U6YVG9StaofM5J86Xr19LFh7ZNP4JbcnHep8cnDxC9MSVf7H1V6/FY/75rlf9zUQGvAV98L93cO74lscXe8T7TeT25iVcirBa/PALKv3eQknBO7wf66LHHCXDG1VclvEnMgWlrQ96UQmrnk1vyy32iHj3BOjlvtnrlki9VEcQeAfwqNdzWy1vwJMXxt9Nc5qo5lFlT+7/BTOJ6XVfC058nrs6E0tj0cUvfdtrxsvNp0c+N/YKg02tRn4RdiMij9/0bl40qTqYRGbh3RdcfJa5oaOmS/4F8k34twvDT9//UzXief+Z8g5TrgevqO1yUvyigV7n8CjUb063sWl8bw8RMu9Sj+e529/TocktvLNGuS2gRW0fJnaeCnjfnuIe2JDvyCDHkfybgmJzmGnNEmyA57HMyfYz7loSMIUyRPprIGR0x0yZHb8pUrDpkWAe3Gb5OftyrKyUnmS6bICvZT3PWroyddlBuhckLYqNgg3rHzYg+723Yu3OfAptCXHY0Nod06l+syLDdjJn/37DWNwdbaWgiGFxEM7JGN7Xm4CKoEayyD5THoSKtruzbtPyQI/IRBXrfzOyJvRoHyOMdp7yhUxwgysfYM8HnUf7Msux3npeR6rYamPEVmTSfQ/9tdY9Yh6itYDWIGhqioG8yLUjQU2egveopD6kgzQjiJkVMR8CMaykiP9FIXARAXwQY1nXp61ZZr0AGXIE6Jc0rhPLUNkPxiPJbUpMAyMTlGSwN1sFRQqTaQJpI+MBzdPekFu+JyDRu7AedFfoStA5UWFhU7T1I+Epc+YNOHfsmNZK2R4JFZuDnyfqyBvfx1VdhoXpdFzoBTaxUYCOgjqbKju++DEX0CcSUF0jr7kCQOLU63I7AzIGayWiKv3TAO6Go0diypGp0wF0MzDH1Y/gZUBPGpBECLBbQOzeMnBHQG2ciD8QQOcDYXOh+hxovRvdDOYWI89Ev8p/pZ0Xdwp7RflYF8k6OOeAuh0zfGoLkV2TedknGiEABvTw58mwRaVnzoNN4hKAzjA3vQ5XWPIE7zc+x7LcQGmrREZPQ/2fK5evbrUa+cmHHY847iHdx5PC923GCNi46bye1+bGtx5BezcP69M5W/mxpbaNXup3/2PXqjKDfj5wc65UxJToy4lN7nvN3Hz0eFzVGkdvHXPPtgBnySn3bo0Zc3hkHGJ9+ge/rwGN/SSEUzDo1syYOm8kN1Sf/koI1sE1dqL6emk0U7zXBxtvbzbQAWbVqXXu6HxeHHGqyoe55cT+VLTuuJN/emUco9Ac+3mVGkAm3Aw9blnhEe67Xm7EZ0fuOnHPNQfK/ld8rDlYSWuue9u0zEtanrPNpO+9Kg2yne0x7VWf1Y8tvGUbxP3+Z27tC92x33Yvf3zyrd3H9VsUOCoCWMfyz57VElQeeN1bvs+yJgYs2qa1DcnONZQ2IfJwXFBp4Gjpd1t5IhV9KjT0euQTgcacJvg45OjelmvF3x8fKdoNJBQpNU2sNG6WUBUUfD30XOWToo20BgGanvsU0PUNBgRD7OHT1gLrUtGxjR0LwWwosZHoXAl5CAuxDf2CI2FpKmN409vhq5DB+hezPmsbXgpgfOxe8hRrsAJXtXmkoTyb9VS9sqhZRSrt+hXzUpPn7v1pBd4rV9BmyVn6h4ar41z0tMX/fkkbb9e7/VO4WR2fFnWQyw+jb2HXbG2EKBOsQ7/0+tfbM4Ibbru6XnadXIKAbgMj0f6arctvdDA9xc6R0S3SoKQ524/dumbkNh09JSqt75at6D0rjrtFn1wPbpNyTfTvx00K3Rt84/1K5v8a2PzLtWOq8evHtrT9/K2rpeSK3vO0Rs/3tarFAcTiaWVe6UMtyfrM0Kj7pxz5alBSkC+dusu1Pz/4jnQWtHZipHKRhN/XlTG1RTJ9mGDeqOw1JWJVLZDnAbvxT0wK1uLvXkZcFxGM57fZP1usw+h7AH8TrSzhQaAOE/MQlqA759qNMioJKvcOfcXJvKkhkG2zgFQGCZbAA2e0mSuLDeZchc1WiBChuGJXqgSJw1hG5QeFRT5EO3tBaGE1GqBSogMC7tU1CqVSm0Q4IDHLW6gYGF6JX6odmhCywqcPSvSVGzFOSwqQjg39RyFik5TiVOoohByz74pj1fke3DaFE3WF3pmqljVdb2ttykNTbOfW1SgonVdOourDEo/k2O2xzzfW1gNoJP/704f94JZItAm1hMazu+cABq/y+RJxGcLeeIsgLmSqvs8wNBng/aQK7Tk55+ig19XpR0UqCYVWNQwdggiK/p/aSwbFKTQE0Ko2hV+MCo5qzLF4z2oWjz6opq8qCLPDhKhEcN/MZq4bSr7ebF75+BBurkDefMb449ggnmmpmMRkZlKNnGJbGGSHahY6y+NDnrd2GSrP2wOzQHMANRGd/vUNxn0JQzmH3GrFPSRPG8d6DS+KaJaXTCn6nSoZQv2g8VNdveUCoiNu5kfjS3dZZGVlqguibp6KlSRZzrxGCUWMxZeTCXjx8cGVss92fJsVXZ/AknOxMlp8/VYjKQBlEBp2crG7ej8KCINnYYnt8SdjWKZdRoP4FYdBYe6mSH/7igswxO0X0oGZaxJVXigZgaVbSJIjS63x/L6cPIklwiViOtkC9Op23Vq467tclLtyo8FM5EG0M0XF5VCA0x9PwyCW6Ci5zvbrmfyN5ygcbtZBNTO1fLOwfaxQY+P+pBCX9Mv0tWi7DpUVHJ/7IVnxvVCo4Ny5ZhpydAJBqkXoOTR/jH6y35DvqBN0GmnR9XOMyCFdt+P0YSTeiqL2bYBxSD9WD0phuNWBfwZDzEwvTT0lVlK6I4CKpoWyhmWRbHnw07Ye3lJsXGqtxJw6oVw98dVGl2pPzbn2o5DVyGWi+rsUDe+KjaQbD7KJJijyL0vR4hTDC6HgzZ8oisiyOp8ynE6OcT/yPLB8M/LjtuLaTRaUW0OYna9PJGin5obwsXBoaA1LkgXnBshTw0Lq0nPs21Pp2+Vf03eEhNDpatfFZwbVWypydWQXKgyNTeygoOv6GGgSr+LthOFqrCWo2UMOuExjq8QdJOvesd7GMW6QRtQrfzlgFO102pzo5wTGeDL9HbJizZ8WRe778t3iPZ0c6eRz322FfmF2iP7tNWi/mJzkwOLBbnBBZ7vLXVzDXxUb6mTHJjs0IR9tmgns135S2FUBnnlUWFciXTVPYi/6N6SfCxapLvC162cO8KvkGxR2GTGzLrikr/r5zYs4Lo5CCtw+lRYVwpI16IV/xbHPbwsLr3lV9SZk0Lgi2wDVvkeulQF+vpQrs7U7zUa3Sq4+3EuzJvlA1BPgHYl7x9+mxnhPOuK8/MUA7UW4rQ9bOzzVw5l6i1sBc5+h20DGRZ+e5g5/mNkyw3UKF6PxcaRP+ApDZV/wL1UfwTlTo+LjyordZJF9QOGlP1adOFyvXlCcqUjYZXaP3j0phoMws4pm1D5QaVHC3vSYHkLJ2jhePkMm/rNijDpF5CnCYFL0BwzY3ju3O4V6KSZl+z7sSTYPwg2mAG25ZnaSu8FuL83v82+uEEEz0/LhVZlgU1dRBvgkNAdYBnrt/NyH6M0uZBk1qDaTChdK9ZpIAH8AQqt7qLOFDLz2bgxkzsJ8Ff+HW1gIRVAuLLaD3S498N/8AqmKJDP0jFXEWfxWBIsqWUwV/3Bbvt2ZHITFcf9TqoC15dC2fXW9bOGDlatBdSB2p/Ic9HK6/dnwwnwdiJ+jgZ0sCvl2ce0rtfjgQl5r93wybUSO7BbI3VXEtX/PkpItW+EHOdrsjUtt0GFephi/gnz1l86JQ1bgAgZ7Y/YWpWWQFIEg6bSQRPd2JDnJYA7zj/UOHHIphxU3F9aR2pH/AqVuMUlHs/ZYbX91vj8VFFQ8s/nUOvsqKq1qHftz2boNL4JACFQFebHyN9QoRxD1wq3DfqvLgErIh66zbdfb2H96bEBzsMk0rdyu9nhAAyBfqiwmo9noPMYjtYLdNkeILT8hCixDzFmWnvvPJmeMaGhlh/rWgNGHFr+ipW6WsDt3LRp68X6ql/NGmlABZN1XaVh85T88zXiHhhcAcLqIeAbXcbh7Wxrz4DXn/uOvC8Go92NXC+jASlwQSt1VBaO1Fu3NabxMotmODSMfa0v2/J0JwxKCJ9jKMPWNNd2CJ0l/8iWZcoPfxxKe/eE+XfnnaeOKjRxL3fjkCw4oe5lSDXLaSUhRYqHZxlGLnTrBEXALRqzYHAJ/IGp8VXk8OFGIfMn+Vq2VHqUIoibW2oV/R1wk8jYtMcwjnm7eNxmAle/+MGFn7pSuGhUTaKEw2R6cWqDO57zQ+twgJ+OT/Omtbwru39KkK9lC9s+ltgzV8cNCx5ocJ+c0vwDwbiE5wZ9ooO7u3IVhc0+SKSX8yANJczvI/7sFPzsyuy/qIeL9qv+Y2CzfwYroYRVdLjNLIkQnDYIIB/a03ZoB65s6DDGeA6iNIulGFneXQxlsHKZ53Oj9sjv32dG/3uwavT6zU1BbCPeV60eScaVrMTT8Tkzx6D8tMV7F3XP0xVeSGcbzvFb8fA7Wkerh4L2iJ5D45y0n9nu8jtljsAG6Z0vAS+bbIltxq1NZbuicIldEGgCgEdKoDYAySGBGiLNvkkZRi2CDuGcssJFD1bEukhUsugz5Pu5gfTKH9DGheZMV59IFlL5CLmal0y23PSCoKZnbpEfzZ/cJBUJoIz5J1DvipXCoz6jV2oXnOcwfCkZKirbzeFUmay0jNgHrX8l/2t8E1iJ2dDZI/od2hbrsaUUXFBYXM1LJlu0tcPGg57LLjo2gpPFvLgH2aEudhFgcylyQSVPKThv9eEK0s52DvAkj4xBQ6zGy4DeAgz9ruYB9oO0lVnq3oq9Nvd4yWTLGiWBq3jT7ybarzYYTAomf99fAjC0F0aSZQ3GVrRHwkQzyyfLxRZjbZ/4a/wwEXaqPbOBIkoJvqasL7koR/72wBEg6VbRtt3TAy6UByH7GDTl5DhPeEVkS8wHjQ/M2bRT8DY+pNm7LIlk5lEMks7aMwwq1nvGlm/sqyDYgbZcJphIm8oDXeqgCem6C5kTmxT2Jv2sbafA5xr65/Ab8hOvimxhJ14Atdh7QbBLPLEvYAaaHqjaAB3rxKFlHTDKzJznqnm9dSiZ/rdI3BGBaNDQE/0e1PPYR2fagck6h4YGs0O+9LwqsoVg3qJJ+OwM7rYRYEUvoyBGBKE9VhND1fYbRUeJb8b+L2lwMIxnxYtNeCAamwPFyhP/wf/x0gVjkLzilZEtXAQRl7CZSqGpNxvY3zB1pMOyrOvlb4CRkaK3DgzK/mGBtuYi20/qYMqpNvivZMccXaFHuaILpK+OXCGvjGw5Amv2xqLeb/cu/XHde8yYdhdFT0OPWkSc1ZCDRvdYvOo6eGWXtgBRLU38/yn8s2TLQnfmQn2pSxa4scEivnRe0wbSrWC4TJDv9sa5nH+WbOEsOOuPGdlPNuBhKi/XbBynEdO+6WKD8egsrlbJuswaF4hzEGjv+yW2xVqAcxhWeq0WLqseBRRQQAEFFFBAAQUUUEABBRRQQAEFFFBAAQUUIJv/A6kWvfosz36rAAAAAElFTkSuQmCC>