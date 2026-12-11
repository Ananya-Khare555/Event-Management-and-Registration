# EventHub — Event Management & Registration Platform

A full-stack multi-tenant event management and registration platform where organizations can sign up, create events, design custom public landing pages without writing code, configure dynamic registration forms and free ticket categories, collect attendee registrations, and manage everything from an isolated organizer dashboard.

---

## Tech Stack & Design Choices

| Layer | Choice | Why I chose it |
| :--- | :--- | :--- |
| **Frontend** | React 18 (Vite) + Tailwind CSS | Fast local dev and clean component composition. Tailwind keeps responsive layouts consistent across mobile, tablet, and desktop without fighting a heavy UI framework. |
| **Backend** | Node.js + Express | Lightweight, straightforward REST API structure with clean middleware separation for auth, tenant isolation, file uploads, and error handling. |
| **Database** | PostgreSQL (hosted on Neon) + Prisma ORM | Events, ticket categories, form fields, and registrations are strongly relational. PostgreSQL gives us ACID transactions to prevent overselling seats when multiple visitors register at the same time. Neon provides a serverless PostgreSQL instance with zero local setup overhead. |
| **Authentication** | JWT in HTTP-only cookies + `bcryptjs` | Keeps auth tokens out of `localStorage` (mitigating XSS token theft) while staying stateless and easy to verify on every protected route. |
| **File Storage** | Multer + local disk (`server/uploads`) or Cloudinary | Works out of the box locally with zero external keys, and switches to Cloudinary automatically via `STORAGE_PROVIDER=cloudinary` for production deployments. |
| **Email** | Nodemailer (Gmail SMTP / Mailtrap) | Sends HTML registration confirmation emails with the unique registration code; fails gracefully if SMTP credentials are not configured in `.env`. |
| **QR Codes** | `qrcode` (client-side canvas export) | Generates scannable QR passes on the confirmation page and lets participants download a PNG ticket card. |

---

## Database Schema & ER Diagram

The Prisma schema lives at `server/prisma/schema.prisma`. Each `Organization` owns multiple `Event` records, and every `Event` has a 1-to-1 `LandingPage` plus ordered `FormField`, `TicketCategory`, and `Registration` records. Dynamic landing page sections/theme and participant form responses are stored as structured `Json` columns so organizers can customize them freely without schema migrations.

```mermaid
erDiagram
    Organization ||--o{ Event : "owns"
    Event ||--o| LandingPage : "has"
    Event ||--o{ FormField : "defines"
    Event ||--o{ TicketCategory : "offers"
    Event ||--o{ Registration : "collects"
    TicketCategory ||--o{ Registration : "assigned_to"

    Organization {
        string id PK
        string name
        string email UK
        string phone
        string passwordHash
        string logoUrl
        string description
        boolean isActive
        datetime createdAt
    }

    Event {
        string id PK
        string organizationId FK
        string title
        string slug UK
        string description
        string category
        datetime date
        string startTime
        string endTime
        enum mode
        string venueOrLocation
        enum status
        datetime registrationStart
        datetime registrationEnd
        int maxRegistrations
        json galleryImages
        string promoVideoUrl
    }

    LandingPage {
        string id PK
        string eventId FK
        string templateId
        string headline
        string subheadline
        json highlights
        json themeConfig
        json sections
    }

    FormField {
        string id PK
        string eventId FK
        string label
        string fieldKey
        enum type
        boolean required
        json options
        json validationRules
        int order
    }

    TicketCategory {
        string id PK
        string eventId FK
        string name
        string description
        int quantity
        int order
    }

    Registration {
        string id PK
        string registrationCode UK
        string eventId FK
        string ticketCategoryId FK
        string participantName
        string participantEmail
        string participantPhone
        json responses
        datetime createdAt
    }
```

---

## Local Setup Instructions

### Prerequisites
- Node.js `v18+` (tested on Node `v22`)
- A PostgreSQL database URL (e.g., [Neon](https://neon.tech) or local PostgreSQL)

### 1. Clone and install dependencies
```bash
git clone <your-repo-url>
cd Event_Management_Registration_Platform
npm run install:all
```

### 2. Configure environment variables
Copy `server/.env.example` to `server/.env` (and check the root `.env.example` for reference):
```bash
cp server/.env.example server/.env
```
Update `server/.env` with your values:
- `DATABASE_URL`: Your PostgreSQL connection string
- `JWT_SECRET`: Any long random string
- `ADMIN_EMAIL` / `ADMIN_PASSWORD`: Optional override for the Platform Admin account
- `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `EMAIL_FROM`: Optional (Mailtrap or Gmail App Password for sending confirmation emails)
- `STORAGE_PROVIDER`: Keep `local` for local dev, or set `cloudinary` with your Cloudinary keys

### 3. Push schema & seed demo data
```bash
npm --prefix server run prisma:push
npm --prefix server run prisma:seed
```

### 4. Run the application
You can run both backend and frontend together from the root:
```bash
npm run dev
```
Or run them in two separate terminals:
```bash
# Terminal 1 — Backend (http://localhost:5000)
npm run dev:server

# Terminal 2 — Frontend (http://localhost:5173)
npm run dev:client
```

### 5. Run automated backend tests
```bash
npm --prefix server test
```

---

## Test Credentials

After running `npm --prefix server run prisma:seed`:

- **Demo Organization Account** (`/login`):
  - **Email:** `demo@eventhub.local`
  - **Password:** `Demo@12345`
  - **Pre-seeded Public Event:** `http://localhost:5173/event/techfest-demo-2027`

- **Platform Admin Account** (`/admin/login`):
  - **Email:** `admin@gmail.com`
  - **Password:** `admin@1234`

*(You can override the admin credentials anytime using `ADMIN_EMAIL` and `ADMIN_PASSWORD` in `server/.env`.)*

---

## Features Implemented

### Core Modules (1–9 & 11)
1. **Organization Auth & Multi-Tenancy:** Sign-up with logo upload, login/logout via HTTP-only cookies, and server-side ownership checks (`requireAuth` + `requireEventOwner`) so an organization can only read or modify its own events and registrations.
2. **Organization Dashboard:** Summary KPIs (total events, active events, total registrations), upcoming/past event tabs, recent registrations feed, and quick event creation.
3. **Event Creation & Management:** Multi-step creation flow with live slug availability check, basic details, online/offline mode, banner/logo uploads, and full editing.
4. **No-Code Landing Page Builder:** Live side-by-side preview, customizable colors and font styles, hero/highlights editing, custom image uploads, and 7 configurable sections (About, Schedule, Speakers, Sponsors, Venue, FAQs, Contact) with add/remove/reorder support.
5. **Dynamic Registration Form Builder:** Add/remove/reorder fields, toggle required/optional, support for `SHORT_TEXT`, `LONG_TEXT`, `EMAIL`, `PHONE`, `NUMBER`, `DROPDOWN`, `RADIO`, `CHECKBOX`, and `DATE`, custom options, and client + server validation.
6. **Ticket Categories & Capacity Control:** Multiple free ticket categories per event, per-category seat counts, optional overall event registration limit, registration start/end window, live remaining seat count, and Prisma transaction checks to prevent overselling under concurrent requests.
7. **Publishing & Public URL:** Unique readable `/event/:slug` page accessible without logging in, plus publish, unpublish, and close-registrations controls.
8. **Participant Registration & Confirmation:** Saves all dynamic responses, generates a unique `REG-YYYY-XXXXXX` code, displays a confirmation page, and dispatches a confirmation email via Nodemailer.
9. **Event Management Dashboard:** Per-event stats, category capacity bars, attendee search (name/email/phone), filters (ticket category + date range), participant details modal, CSV export, and event actions (close/unpublish/cancel/delete).
10. **UI/UX:** Responsive layout across mobile (`375px`), tablet, and desktop, pinned sidebar navigation, loading skeletons, empty states, and clear inline validation messages.

### Bonus Features Implemented
- **Platform Admin Panel (`/admin/login`, `/admin`):** Separate admin authentication, global platform KPIs, organization activation/deactivation, and event takedown.
- **Downloadable QR Ticket Pass:** Scannable QR code rendered on the confirmation page with one-click PNG ticket download.
- **Drag-and-Drop Reordering & Extra Templates:** Drag-and-drop support in both the Landing Page Builder and Form Builder, plus multiple landing page layout templates.
- **Custom Field Validation Rules:** Min/max length for text fields and min/max range for numeric fields.
- **`FILE` Upload Field & Event Media:** Participants can upload PDF/image documents (`<= 5 MB`) on registration forms; organizers can attach up to 6 gallery images and a YouTube/Vimeo promotional video link.
- **Registrations-Over-Time Chart:** Daily sign-up bar chart on the Event Management Dashboard.
- **Automated Test Suite:** End-to-end API tests (`node --test`) covering health check, form validation, tenant isolation, file uploads, atomic sold-out `409`, chart data, CSV export, and admin moderation.

### Skipped Features & Known Issues
- **Skipped features:** None — all Core (1–9, 11) and Bonus (10 + extras) requirements are implemented.
- **Known notes:**
  - When `STORAGE_PROVIDER=local` is used, uploaded files are stored under `server/uploads/` on the server filesystem. For stateless cloud hosts (Render/Railway), set `STORAGE_PROVIDER=cloudinary` so uploads persist across redeploys.
  - On Neon free-tier databases, the very first request after an idle period can take a couple of seconds while the compute wakes up; `server/src/config/prisma.js` includes an automatic connection retry to handle this cleanly.

---

## Assumptions Made
- **Free Events Only:** All ticket categories are free (`quantity` + optional `maxRegistrations`), so no payment gateway or pricing column is needed.
- **Email Optionality in Local Dev:** Registration succeeds and shows the confirmation/QR pass even if SMTP credentials are not configured in `.env`, logging a sandbox info message on the server instead of blocking the participant.
- **Platform Admin Credentials:** The platform admin uses environment-configured credentials (`ADMIN_EMAIL` / `ADMIN_PASSWORD`) rather than sharing the `Organization` table, keeping organizer and admin auth cookies completely separate.
