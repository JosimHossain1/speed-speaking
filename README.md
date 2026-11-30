# Cadence — Progressive Speaking Fluency Trainer

A full-stack web application designed to help speakers improve English fluency through **progressive speed-based speaking exercises**.

Users pick a topic and sentence, speak each displayed word aloud one at a time, and repeat the exact same sentence across accelerating rounds (e.g., `2000ms → 1900ms → 1800ms → 1700ms`) until reaching their target minimum interval.

---

## Core Concept

1. **One sentence, repeated progressively** — A single natural sentence is split into word tokens while preserving punctuation.
2. **Word-by-word full-screen stage** — Only the current word takes center stage in a distraction-free dark interface.
3. **Drift-free progressive acceleration** — Each completed round automatically reduces the display interval by a configured step (`100ms`, `50ms`, `10ms`, or custom) down to a configurable minimum floor.
4. **Guest & Account modes** — Guests can practice immediately without signing up; authenticated users automatically save sessions, round breakdowns, fastest achieved intervals, custom sentences, and preferences.

---

## Architecture & Project Structure

```text
speed-speaking/
├── docker-compose.yml          # PostgreSQL 16 Docker container
├── package.json                # Root monorepo convenience scripts
├── backend/                    # Express.js + TypeScript + Prisma REST API
│   ├── prisma/
│   │   ├── schema.prisma       # PostgreSQL models & relations
│   │   ├── migrations/         # Prisma SQL migrations
│   │   └── seed.ts             # 10 topics & 100 curated sentences
│   └── src/
│       ├── config/             # Environment & Prisma client
│       ├── controllers/        # HTTP route controllers
│       ├── middleware/         # JWT auth, Zod validation, error handling
│       ├── routes/             # REST API routes
│       ├── schemas/            # Zod request validation schemas
│       ├── services/           # Business logic & DB queries
│       └── __tests__/          # Unit & API integration tests
└── frontend/                   # Next.js (App Router) + React + Tailwind CSS
    └── src/
        ├── app/                # All pages (Landing, Dashboard, Topics, Setup, Active Practice, Results, History, Settings, Auth, Profile)
        ├── components/         # Reusable UI primitives, layout, interactive demo
        ├── lib/
        │   ├── speed-engine/   # Standalone, React-independent timestamp speed engine + tests
        │   ├── api/            # Reusable typed HTTP client & API services
        │   └── utils/          # Formatting & class utilities
        ├── store/              # Zustand stores (auth, practice, theme)
        └── types/              # Shared TypeScript interfaces
```

---

## Technology Stack

- **Frontend:** Next.js (App Router), React, TypeScript, Tailwind CSS, Framer Motion, Lucide React, Zustand
- **Backend:** Node.js, Express.js, TypeScript, Zod, JWT (`jsonwebtoken`), `bcryptjs`, Helmet, CORS
- **Database:** PostgreSQL 16 (via Docker Compose) + Prisma ORM
- **Testing:** Vitest (standalone speed engine unit tests + Express/PostgreSQL API integration tests)

---

## Progressive Speed Engine

Located in `frontend/src/lib/speed-engine/`, completely decoupled from React:

- **Timestamp-anchored scheduling** (`performance.now()` + `requestAnimationFrame`) to eliminate cumulative timing drift across long sessions.
- **Predefined Speed Profiles:**
  - **Beginner:** `2500ms` initial, `-100ms` per round
  - **Intermediate:** `2000ms` initial, `-50ms` per round
  - **Advanced:** `2000ms` initial, `-10ms` per round
- **Controls & Resilience:** Pause, resume (preserving exact remaining word milliseconds without inflating active time), restart, stop, automatic round transitions, minimum interval clamping, and automatic pause on browser tab visibility changes.
- **Practice Keyboard Shortcuts:**
  - `Space` — Pause / Resume
  - `R` — Restart from Round 1
  - `Escape` — Exit & view session results

---

## Getting Started

### Prerequisites

- Node.js 20+ and npm
- Docker & Docker Compose

### 1. Start PostgreSQL with Docker

```bash
docker compose up -d
```

This starts PostgreSQL 16 (`speed-speaking-postgres`) on `localhost:5432` with database `speed_speaking`.

### 2. Configure Environment Variables

Copy the example environment files if needed:

```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env.local
```

Default local values:
- **Backend (`backend/.env`):** `PORT=4000`, `DATABASE_URL="postgresql://postgres:postgres@localhost:5432/speed_speaking?schema=public"`, `CORS_ORIGIN="http://localhost:3000"`
- **Frontend (`frontend/.env.local`):** `NEXT_PUBLIC_API_URL=http://localhost:4000/api`

### 3. Install Dependencies

```bash
npm run install:all
```

### 4. Run Database Migrations & Seed Data

```bash
npm run db:migrate
npm run db:seed
```

This creates all tables and seeds 10 conversational English topics with 100 natural sentences across Beginner, Intermediate, and Advanced difficulty levels.

### 5. Run the Application Locally

Start the backend API (`http://localhost:4000`) and frontend (`http://localhost:3000`) in separate terminals:

```bash
# Terminal 1 — Backend API
npm run dev:backend

# Terminal 2 — Frontend Web App
npm run dev:frontend
```

---

## Testing & Production Builds

```bash
# Run backend unit + PostgreSQL API integration tests
npm --prefix backend test

# Run frontend Progressive Speed Engine unit tests
npm --prefix frontend test

# Build both backend and frontend for production
npm run build
```

---

## REST API Overview

| Domain | Endpoints |
| --- | --- |
| **Health** | `GET /api/health` |
| **Auth** | `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`, `PUT /api/auth/profile`, `POST /api/auth/forgot-password`, `POST /api/auth/reset-password` |
| **Topics** | `GET /api/topics`, `GET /api/topics/:id`, `GET /api/topics/:id/sentences` |
| **Sentences** | `GET /api/sentences/:id`, `POST /api/sentences`, `PUT /api/sentences/:id`, `DELETE /api/sentences/:id` |
| **Practice** | `POST /api/practice/sessions`, `GET /api/practice/sessions`, `GET /api/practice/sessions/:id`, `PATCH /api/practice/sessions/:id`, `POST /api/practice/sessions/:id/complete` |
| **Statistics** | `GET /api/statistics/overview`, `GET /api/statistics/progress`, `GET /api/statistics/history` |
| **Settings** | `GET /api/settings`, `PUT /api/settings` |

---

## Future-Ready Extensibility

Both the `ProgressiveSpeedEngine` lifecycle callbacks (`onWordChange`, `onRoundComplete`, `onSessionEnd`) and the `PracticeSession.metadata` JSON column are structured to support future capabilities without architectural rewrites:

- Microphone-based speech detection & voice recording
- Speech-to-text alignment & pronunciation accuracy analysis
- Hesitation, pause, and filler-word detection
- AI speaking feedback & custom practice playlists
