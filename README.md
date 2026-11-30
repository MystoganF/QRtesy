<div align="center">
  <img src="qrtesy-web/public/favicon.svg" alt="QRtesy Logo" width="76" height="76" />
  <h1>QRtesy</h1>
  <p><strong>Event Registration, Waitlist Management &amp; Cryptographic QR Ticketing Platform</strong></p>

  <p>
    <a href="https://qrtesy-peach.vercel.app"><strong>Live Deployment (HTTPS)</strong></a> •
    <a href="https://github.com/MystoganF/QRtesy"><strong>Git Repository</strong></a> •
    <a href="https://qrtesy-backend.onrender.com/api/health"><strong>Backend API Health</strong></a> •
    <a href="#demo-walkthrough-video"><strong>Demo Video (3–5 min)</strong></a>
  </p>

  <p>
    <img src="https://img.shields.io/badge/Java-21-0f172a?style=flat-square&logo=openjdk&logoColor=white" alt="Java 21" />
    <img src="https://img.shields.io/badge/Spring_Boot-4.2-0f172a?style=flat-square&logo=springboot&logoColor=white" alt="Spring Boot 4.2" />
    <img src="https://img.shields.io/badge/React_19-TypeScript-0f172a?style=flat-square&logo=react&logoColor=white" alt="React TypeScript" />
    <img src="https://img.shields.io/badge/PostgreSQL-Supabase-0f172a?style=flat-square&logo=postgresql&logoColor=white" alt="PostgreSQL" />
    <img src="https://img.shields.io/badge/Level_Reached-Level_3_(6%2F6_Advanced)-16a34a?style=flat-square" alt="Level 3 Complete" />
  </p>
</div>

---

## Overview & Deployed Links

**QRtesy** is a full-stack event registration, capacity-aware waitlist management, and cryptographic QR check-in platform built for reliable door operations under concurrent traffic. All event schedules and check-in timestamps are stored in UTC and displayed in **Cebu local time (`Asia/Manila`, UTC+8)** using 12-hour AM/PM formatting.

* **Live Web Application (Frontend):** [https://qrtesy-peach.vercel.app](https://qrtesy-peach.vercel.app)
* **Backend Health Check:** [https://qrtesy-backend.onrender.com/api/health](https://qrtesy-backend.onrender.com/api/health)
* **GitHub Repository:** [https://github.com/MystoganF/QRtesy](https://github.com/MystoganF/QRtesy)

### Demo Walkthrough Video

> **Video Link:** *[Add your 3–5 minute YouTube / Loom / Google Drive walkthrough link here before final submission]*
>
> Covers: mobile attendee registration, QR ticket pass & ticket lookup, live door camera check-in (`Checked in`, `Already checked in`, and `Invalid ticket`), full event waitlist entry, `#1` waitlist promotion, role separation (`ORGANIZER` vs. `DOOR_STAFF`), and audit log inspection.

### Demo Staff Login Credentials

| Role | Username | Password | Access Scope |
| :--- | :--- | :--- | :--- |
| **Organizer** | `staff` | `ChangeMe123!` | Full administrative & operational access: create, edit, and close events; cancel or promote registrations; export CSV rosters; inspect audit logs; perform door check-ins |
| **Door Staff** | `door` | `DoorStaff123!` | Operational check-in access only: view dashboard metrics, search attendees, scan or enter QR tickets, and undo check-ins |

---

## Level Reached

### **Level 3 · Advanced — All 6 of 6 Advanced Items Completed**

This submission implements the complete **Level 1 (Core)**, **Level 2 (Intermediate)**, and **all 6 optional items in Level 3 (Advanced)**:

* **Level 1 · Core (01–06):** Public event browsing and detail views, Philippine mobile number validation (`09XXXXXXXXX`), unique `QRT-XXXXXX` ticket code generation, duplicate active email prevention, mobile-responsive QR ticket pass, self-service ticket lookup (`ticket code + email`), BCrypt-hashed staff authentication, color + text door check-in statuses, and searchable attendee rosters.
* **Level 2 · Intermediate (07–11):** Full event lifecycle management (`Draft`, `Published`, `Closed`) with time-order and capacity-floor guards, FIFO waitlist queueing (`#1`, `#2`, ...), manual `#1` waitlist promotion, attendee and staff cancellations, live door check-in counter, post-start no-show tracking, per-event CSV export, and audited check-in undo.
* **Level 3 · Advanced (12–17 — 6/6):**
  1. **Camera QR Scanning:** Live smartphone and laptop camera decoding via `html5-qrcode` with a ~2-second feedback toast, automatic reset for continuous door scanning, and manual code entry fallback.
  2. **Last-Spot & Check-In Concurrency Protection:** Pessimistic row-level database locking (`SELECT ... FOR UPDATE`) preventing overselling on the final seat and preventing duplicate check-in races.
  3. **Cryptographic QR Content & Rate Limiting:** HMAC-SHA256 signed QR payloads (`QRT1.<CODE>.<SIG>`) bound to `eventId:ticketCode` paired with sliding-window rate limiting on ticket lookup/cancellation and door check-in endpoints.
  4. **Email Confirmations:** Transaction-synchronized HTML and plain-text emails dispatched via Resend's HTTPS API upon registration confirmation, waitlist entry, and waitlist promotion.
  5. **Role Separation & Immutable Audit Trail:** Strict RBAC (`ORGANIZER` vs. `DOOR_STAFF`) enforced at both Spring Security and React Router layers, backed by a filterable persistent audit log.
  6. **HTTPS Production Deployment:** Deployed across Vercel (HTTPS), Render (Docker), and Supabase PostgreSQL so reviewers can test mobile camera QR scanning directly from a smartphone.

---

## Tech Stack

* **Backend:** Java 21, Spring Boot 4.2, Spring Security (Stateless JWT in `HttpOnly` cookies + BCrypt cost 12), Spring Data JPA, Flyway Migrations (`V1`–`V4`), HikariCP
* **Frontend:** React 19, TypeScript, Vite, Tailwind CSS v4, TanStack Query, React Router v7, `html5-qrcode`, `qrcode.react`
* **Database & Cloud Services:** PostgreSQL (Supabase), Docker on Render (Backend), Vercel (Frontend), Resend HTTPS Email API

---

## Repository Structure

```text
QRtesy/
├── .env.example                     # Environment variables template (no secrets committed)
├── README.md                        # Project documentation, setup guide, data model, and acceptance checklist
├── qrtesy-backend/                  # Java 21 + Spring Boot 4 API (Vertical Slice Architecture)
│   ├── Dockerfile                   # Multi-stage Eclipse Temurin 21 Alpine production build
│   ├── pom.xml                      # Maven dependencies and build configuration
│   └── src/
│       ├── main/java/com/qrtesy/
│       │   ├── modules/
│       │   │   ├── audit/           # Immutable staff/attendee/system action logging & query endpoints
│       │   │   ├── auth/            # JWT cookie login/logout/me & staff account seeder
│       │   │   ├── checkin/         # Pessimistic-locked door scan & undo check-in handlers
│       │   │   ├── events/          # Public browsing, organizer CRUD, close lifecycle, dashboard, options
│       │   │   ├── notifications/   # Post-commit Resend email confirmation & promotion service
│       │   │   └── registrations/   # Pessimistic-locked registration, lookup, cancel, promote, roster, CSV
│       │   └── shared/              # SecurityConfig, RateLimitFilter, TicketQrSigner, AppTimeConfig, Health
│       ├── main/resources/
│       │   ├── application.yml      # Runtime configuration, Asia/Manila timezone, and Flyway settings
│       │   └── db/migration/        # Flyway SQL migrations (V1–V4)
│       │       ├── V1__init_schema.sql
│       │       ├── V2__seed_data.sql
│       │       ├── V3__audit_logs_and_lifecycle.sql
│       │       └── V4__optimize_event_roster_queries.sql
│       └── test/java/com/qrtesy/    # JUnit 5 concurrency, security, lifecycle, audit, and email tests
└── qrtesy-web/                      # React 19 + TypeScript + Vite SPA
    ├── public/favicon.svg           # Custom QRtesy SVG brand icon
    ├── vercel.json                  # SPA client-side route rewrites
    └── src/
        ├── app/                     # API client, TanStack Query provider, and router configuration
        ├── modules/                 # Feature-isolated modules (audit, auth, checkin, events, registrations)
        └── shared/                  # AppShell layout, Asia/Manila date/time formatters, pagination, tokens
```

---

## Local Setup & Run Commands

### Prerequisites

* **Java 21+** (or use the bundled Maven Wrapper `./mvnw` / `mvnw.cmd`)
* **Node.js 20+** and **npm 10+**
* **PostgreSQL 15+** (local PostgreSQL instance or a Supabase PostgreSQL connection string)

### 1. Clone the Repository & Configure Environment Variables

```bash
git clone [https://github.com/MystoganF/QRtesy.git](https://github.com/MystoganF/QRtesy.git)
cd QRtesy
```

Create a `.env` file inside `qrtesy-backend/` based on `.env.example`:

```bash
cp .env.example qrtesy-backend/.env
```

Update `qrtesy-backend/.env` with your PostgreSQL credentials and a 32+ character `JWT_SECRET`:

```env
DB_URL=jdbc:postgresql://localhost:5432/qrtesy
DB_USERNAME=postgres
DB_PASSWORD=your-postgres-password

JWT_SECRET=replace-with-a-long-random-secret-at-least-32-chars
APP_PUBLIC_BASE_URL=http://localhost:5173
CORS_ALLOWED_ORIGINS=http://localhost:5173
COOKIE_SECURE=false

# Optional: Resend sandbox email notifications (set MAIL_ENABLED=false to skip outbound HTTP calls)
MAIL_ENABLED=false
RESEND_API_KEY=re_replace_with_your_resend_sandbox_api_key
MAIL_FROM=QRtesy <onboarding@resend.dev>

# Default demo staff accounts seeded on startup
SEED_STAFF_NAME=Event Organizer
SEED_STAFF_USERNAME=staff
SEED_STAFF_PASSWORD=ChangeMe123!
SEED_DOOR_NAME=Door Check-in Staff
SEED_DOOR_USERNAME=door
SEED_DOOR_PASSWORD=DoorStaff123!
```

Create `qrtesy-web/.env` so the Vite frontend targets your local backend:

```env
VITE_API_BASE_URL=http://localhost:8080
```

### 2. Run the Backend (`qrtesy-backend`)

**macOS / Linux:**
```bash
cd qrtesy-backend
./mvnw spring-boot:run
```

**Windows (PowerShell):**
```powershell
cd qrtesy-backend
.\mvnw.cmd spring-boot:run
```

The API starts on `http://localhost:8080` (health check: `GET http://localhost:8080/api/health`).

To run the automated backend unit and concurrency/security test suite:
```bash
./mvnw test
```

### 3. Run the Frontend (`qrtesy-web`)

In a second terminal:
```bash
cd qrtesy-web
npm install
npm run dev
```

Open `http://localhost:5173` in your browser.

---

## How Seed Data Is Loaded

No manual SQL import is required—all schema migrations, demo events, sample registrations, and staff accounts are loaded automatically when `qrtesy-backend` starts:

1. **Flyway Database Migrations (`V1`–`V4`):**
   * On startup (`spring.flyway.enabled=true`), Flyway automatically creates the `qrtesy` schema and executes `V1__init_schema.sql`, `V2__seed_data.sql`, `V3__audit_logs_and_lifecycle.sql`, and `V4__optimize_event_roster_queries.sql`.
   * `V2__seed_data.sql` uses `ON CONFLICT (id) DO NOTHING` so restarts are idempotent and pre-loads:
     * **Cebu Dev Meetup 2026** (`Ayala Center Cebu, Function Room 2`, capacity `30`, scheduled for **today** in `Asia/Manila` from `1:00 PM – 10:00 PM`, `PUBLISHED`) with 2 pre-seeded confirmed attendees (`Maria Santos` — `CDM-7K3P9Q`, `Jose Reyes` — `CDM-4M8R2X`), leaving **28 spots open** and immediately eligible for same-day door check-in.
     * **Spring Boot & PostgreSQL Clinic** (`IT Park Cebu, Skyrise 4B`, capacity `2`, scheduled 3 days ahead in `Asia/Manila` from `10:00 AM – 4:00 PM`, `PUBLISHED`) with 2 confirmed attendees (`Ana Villanueva` — `SBQ-9N2L5T`, `Carlo Mendoza` — `SBQ-6H4W8Y`), so the **"Full"** badge and **Waitlist** flow can be tested immediately without entering 30 registrations.
2. **Staff Account Seeder (`StaffAccountSeeder.java`):**
   * Runs via Spring Boot's `ApplicationRunner` after Flyway completes, creating the `staff` (`ORGANIZER`) and `door` (`DOOR_STAFF`) accounts with BCrypt (cost 12) password hashes if they do not already exist.
3. **Resetting to Clean Seed Data:**
   * Drop the `qrtesy` schema in PostgreSQL (`DROP SCHEMA IF EXISTS qrtesy CASCADE;`) and restart the Spring Boot backend to re-run `V1`–`V4` and `StaffAccountSeeder` cleanly.

---

## Data Model

All tables reside in the `qrtesy` PostgreSQL schema (`V1__init_schema.sql`, `V3__audit_logs_and_lifecycle.sql`, and `V4__optimize_event_roster_queries.sql`):

### `qrtesy.events`
| Column | Type | Constraints / Notes |
| :--- | :--- | :--- |
| `id` | `UUID` | Primary key (`gen_random_uuid()`) |
| `title` | `VARCHAR(160)` | Not null |
| `description` | `TEXT` | Not null |
| `venue` | `VARCHAR(200)` | Not null |
| `starts_at` | `TIMESTAMPTZ` | Not null (stored in UTC, rendered in `Asia/Manila`) |
| `ends_at` | `TIMESTAMPTZ` | Not null (`CHECK (ends_at > starts_at)`) |
| `capacity` | `INTEGER` | Not null (`CHECK (capacity >= 1)`) |
| `status` | `VARCHAR(20)` | Not null (`DRAFT`, `PUBLISHED`, `CLOSED`) |
| `created_at` | `TIMESTAMPTZ` | Not null, defaults to `NOW()` |
| `updated_at` | `TIMESTAMPTZ` | Not null, defaults to `NOW()` |

### `qrtesy.registrations`
| Column | Type | Constraints / Notes |
| :--- | :--- | :--- |
| `id` | `UUID` | Primary key (`gen_random_uuid()`) |
| `event_id` | `UUID` | Not null, foreign key → `qrtesy.events(id) ON DELETE RESTRICT` |
| `full_name` | `VARCHAR(120)` | Not null |
| `email` | `VARCHAR(160)` | Not null |
| `mobile` | `VARCHAR(11)` | Not null (`CHECK (mobile ~ '^09[0-9]{9}$')`) |
| `ticket_code` | `VARCHAR(32)` | Not null, `UNIQUE` (e.g., `QRT-7K3P9Q`) |
| `status` | `VARCHAR(20)` | Not null (`CONFIRMED`, `CHECKED_IN`, `WAITLISTED`, `CANCELLED`) |
| `registered_at` | `TIMESTAMPTZ` | Not null, defaults to `NOW()` (determines FIFO waitlist order) |
| `checked_in_at` | `TIMESTAMPTZ` | Nullable; populated on door check-in, cleared on undo check-in |
| `checked_in_by` | `UUID` | Nullable; foreign key → `qrtesy.staff_users(id)` |

* **Database-Level Integrity Indexes:**
  * `uq_registrations_active_email_per_event`: Partial unique index on `(event_id, LOWER(email)) WHERE status IN ('CONFIRMED', 'CHECKED_IN', 'WAITLISTED')`—blocks duplicate active registrations while allowing an attendee to re-register after cancelling.
  * `idx_registrations_event_status`, `idx_registrations_event_code`, `idx_registrations_event_id_status`, `idx_events_status_starts_at`, `idx_events_starts_at`, and `idx_events_status_ends_at_starts_at` (`V4`): Composite indexes optimizing occupancy counts, waitlist position lookups, and paginated staff/public event queries.

### `qrtesy.staff_users`
| Column | Type | Constraints / Notes |
| :--- | :--- | :--- |
| `id` | `UUID` | Primary key (`gen_random_uuid()`) |
| `name` | `VARCHAR(120)` | Not null |
| `username` | `VARCHAR(60)` | Not null, `UNIQUE` |
| `password_hash` | `VARCHAR(255)` | Not null (BCrypt strength 12) |
| `role` | `VARCHAR(20)` | Not null (`ORGANIZER`, `DOOR_STAFF`) |
| `created_at` | `TIMESTAMPTZ` | Not null, defaults to `NOW()` |

### `qrtesy.audit_logs`
| Column | Type | Constraints / Notes |
| :--- | :--- | :--- |
| `id` | `UUID` | Primary key (`gen_random_uuid()`) |
| `event_id` | `UUID` | Nullable, foreign key → `qrtesy.events(id) ON DELETE SET NULL` |
| `registration_id` | `UUID` | Nullable, foreign key → `qrtesy.registrations(id) ON DELETE SET NULL` |
| `actor_type` | `VARCHAR(20)` | Not null (`STAFF`, `ATTENDEE`, `SYSTEM`) |
| `actor_id` | `UUID` | Nullable (staff user ID when initiated by staff) |
| `actor_label` | `VARCHAR(120)` | Not null (staff username/name or attendee email) |
| `action` | `VARCHAR(40)` | Not null (`EVENT_CREATED`, `EVENT_UPDATED`, `EVENT_CLOSED`, `REGISTRATION_CANCELLED`, `WAITLIST_PROMOTED`, `TICKET_CHECKED_IN`, `CHECKIN_UNDONE`) |
| `summary` | `TEXT` | Not null human-readable audit description |
| `created_at` | `TIMESTAMPTZ` | Not null, defaults to `NOW()` (indexed via `idx_audit_logs_created_at` and `idx_audit_logs_event_created_at`) |

---

## Concurrency, Race-Condition & Security Approach

To prevent seat overselling, duplicate check-ins, and forged QR passes under real event traffic, QRtesy enforces invariants at both the transaction layer and the PostgreSQL schema layer:

1. **Last-Spot Registration Race Condition (`RegisterAttendeeHandler`):**
   * Every registration runs inside a `@Transactional` boundary that first acquires a **pessimistic write row lock** (`SELECT ... FOR UPDATE` via `EventRepository.findByIdForUpdate`) on the target `qrtesy.events` row.
   * When two users submit registrations for the final remaining seat at the exact same millisecond, PostgreSQL serializes the transactions on that event row lock: Transaction A reads `occupiedSpots = capacity - 1`, inserts a `CONFIRMED` registration, and commits; Transaction B unblocks only after Transaction A commits, reads `occupiedSpots == capacity`, and places the second attendee into `WAITLISTED` with an exact FIFO queue position (`#1`).
2. **Duplicate Active Registration Race (`uq_registrations_active_email_per_event`):**
   * Even if the same email submits two parallel requests, the PostgreSQL partial unique index on `(event_id, LOWER(email)) WHERE status IN ('CONFIRMED', 'CHECKED_IN', 'WAITLISTED')` guarantees at most one active registration per email per event while permitting re-registration if a prior pass was `CANCELLED`.
3. **Concurrent Door Check-In Race (`ScanTicketHandler`):**
   * Door check-in executes inside `@Transactional` and locks the target registration row via `RegistrationRepository.findByEventIdAndTicketCodeForUpdate` (`SELECT ... FOR UPDATE`).
   * If two door devices scan the same QR code simultaneously, Transaction A transitions `CONFIRMED → CHECKED_IN`, records `checked_in_at` and `checked_in_by`, and returns green `CHECKED_IN`; Transaction B unblocks after commit, observes `status == CHECKED_IN`, and returns yellow `ALREADY_CHECKED_IN` displaying the first check-in timestamp.
4. **Atomic Cancellation, Capacity Floor & FIFO Waitlist Promotion (`CancelRegistrationHandler`, `PromoteWaitlistHandler`, `ManageEventsHandler`):**
   * Event edits, cancellations, and promotions acquire row locks (`findByIdForUpdate`) on both the `events` row and the `registrations` row(s) (`ORDER BY registered_at ASC, id ASC FOR UPDATE`), ensuring capacity cannot be lowered below active `CONFIRMED + CHECKED_IN` counts and waitlist promotions strictly honor FIFO order.
5. **Cryptographic QR Signing & Endpoint Rate Limiting (`TicketQrSigner`, `RateLimitFilter`):**
   * Generated QR passes encode `QRT1.<TICKET_CODE>.<HMAC_SHA256_BASE64URL>` signed over `eventId:ticketCode` and verified using constant-time `MessageDigest.isEqual(...)`, preventing cross-event reuse, tampered tokens, or sequential guessing.
   * `RateLimitFilter` enforces per-minute sliding-window rate limits (`15 req/min` per client IP on public ticket lookup and cancellation; `45 req/min` per staff/IP on door check-in).

---

## Known Limitations

* **In-Memory Rate Limiter State:** `RateLimitFilter` stores sliding-window counters in an in-memory `ConcurrentHashMap`. Counters reset if the backend container restarts and are scoped per backend instance (for multi-instance horizontal scaling, counters should be backed by Redis).
* **Resend Sandbox Recipient Restriction:** In Resend's free/test mode (`onboarding@resend.dev`), outbound confirmation and waitlist promotion emails can only be delivered to the verified Resend account owner's email address until a custom sending domain is verified in Resend.
* **Manual `#1` Waitlist Promotion Policy:** When a confirmed attendee cancels or an organizer increases capacity, freed seats remain available until an `ORGANIZER` explicitly promotes the `#1` person in the waitlist queue (matching the activity rule that staff promote the first waitlisted person).
* **Render Free-Tier Cold Starts:** On the hosted Render free tier, if external health pings are paused for more than 15 minutes, the first API request after idle sleep may take ~30–50 seconds while the JVM container wakes up.

---

## Acceptance Checklist

### Level 1 · Core
| Check | Status | Notes |
| :--- | :---: | :--- |
| Register for **Cebu Dev Meetup 2026** on a phone-sized screen and see a ticket with a QR code | **PASS** | Responsive mobile layout renders ticket details, `QRT-XXXXXX` code, and scannable QR pass |
| Scan the QR with any phone QR app: it shows the ticket payload | **PASS** | QR encodes signed `QRT1.<TICKET_CODE>.<HMAC>` payload verified at the door |
| Refresh the browser, then find the ticket again with ticket code + email | **PASS** | Self-service lookup (`/tickets/lookup`) retrieves full pass and cancellation option |
| A wrong ticket code or wrong email shows `"Ticket not found"` and no details | **PASS** | Returns uniform `404` `"Ticket not found"` without leaking attendee data |
| Register the same email twice for one event: the second attempt is blocked | **PASS** | Blocked by both service check (`409 ALREADY_REGISTERED`) and partial unique DB index |
| Submit the form with a bad email and a 10-digit mobile number: both show errors | **PASS** | Inline field-level validation enforces RFC email format and `^09\d{9}$` (11 digits) |
| Open the seeded full event: it shows `"Full"` and disables standard confirmation | **PASS** | Seeded *Spring Boot & PostgreSQL Clinic* (`2/2`) displays `"Full"` and switches registration to Waitlist |
| Open a staff page while signed out: redirected to the sign-in page | **PASS** | `RequireStaffAuth` redirects unauthenticated users to `/staff/login`; API returns `401` |
| Check in a valid ticket: green `"Checked in"` with the attendee's name | **PASS** | Transitions `CONFIRMED → CHECKED_IN`, saves timestamp, and shows green confirmation banner |
| Check in the same ticket again: yellow `"Already checked in"` with the first time | **PASS** | Displays yellow warning banner with the original `Asia/Manila` check-in timestamp |
| Enter a made-up code or a real code from a different event: both show `"Invalid ticket"` | **PASS** | Rejects unknown codes, tampered signatures, and codes belonging to other events |
| The attendee list shows correct registered and checked-in totals | **PASS** | Displays `Registered / Capacity`, `Checked In / Registered`, and `Waitlisted Queue` KPIs |

### Level 2 · Intermediate
| Check | Status | Notes |
| :--- | :---: | :--- |
| Create a Draft event: attendees cannot see it. Publish it: it appears | **PASS** | Public event endpoints filter strictly by `status = 'PUBLISHED'` |
| Try to save an event whose end time is before its start time: blocked | **PASS** | Validated in `EventFormModal`, `ManageEventsHandler`, and DB `CHECK (ends_at > starts_at)` |
| Try to lower capacity below the number registered: blocked with a message | **PASS** | Returns `409 CAPACITY_BELOW_REGISTERED` with current occupied seat count |
| Fill an event, then join the waitlist and see your position | **PASS** | Assigns `WAITLISTED` status and displays exact FIFO position (`#1`, `#2`, ...) |
| Scan a waitlisted ticket: `"On waitlist — not confirmed"` | **PASS** | Door check-in rejects waitlisted passes with red `"On waitlist — not confirmed"` status |
| Cancel one confirmed registration: spots left goes up by 1; scanning it shows `"Cancelled"` | **PASS** | Frees seat immediately and rejects door scans with `"Cancelled"` |
| Promote the first waitlisted person: they now check in successfully | **PASS** | Enforces `#1` FIFO order (`NOT_FIRST_IN_WAITLIST` otherwise) and promotes to `CONFIRMED` |
| Try to cancel a checked-in registration: blocked | **PASS** | Both attendee and staff cancellations return `409 ALREADY_CHECKED_IN` |
| Undo a check-in: the ticket can be checked in again, and the undo is recorded | **PASS** | Reverts `CHECKED_IN → CONFIRMED`, clears `checked_in_at`, and writes `CHECKIN_UNDONE` audit log |
| Dashboard counts match the attendee list, and CSV export opens cleanly | **PASS** | Server-side counts and post-start no-show metrics match roster; CSV includes UTF-8 headers |

### Level 3 · Advanced
| Check | Status | Notes |
| :--- | :---: | :--- |
| Scan a ticket from another phone's screen with the camera: correct result, then ready for next scan | **PASS** | `QrCameraScanner` decodes live video, displays ~2s feedback toast, and resets automatically |
| Two browsers register for the last spot at the same moment: only one gets it | **PASS** | Serialized via `FOR UPDATE` lock on `events` row; verified in `TicketSecurityAndConcurrencyTest` |
| Two devices check in the same ticket at the same moment: only one says `"Checked in"` | **PASS** | Serialized via `FOR UPDATE` lock on `registrations` row; verified in `TicketSecurityAndConcurrencyTest` |
| Guess a sequential or edited ticket code: never valid | **PASS** | `SecureRandom` 6-char codes + HMAC-SHA256 `QRT1` signatures reject sequential/edited codes |
| Registration and waitlist-promotion emails arrive in the sandbox inbox with QR / ticket link | **PASS** | Sent post-commit via Resend API; verified in `EmailAndPromotionTest` |
| Door staff cannot create or edit events; Organizer can | **PASS** | Enforced via Spring Security `.hasRole("ORGANIZER")` and frontend route/UI guards |
| The deployed link works on a phone over HTTPS, including the camera | **PASS** | Hosted over HTTPS on Vercel (`https://qrtesy-peach.vercel.app`) with mobile camera access |
