# Cadence — Progressive Speaking Fluency Trainer

A full-stack **Bun** monorepo web application designed to help speakers improve English fluency through **progressive speed-based speaking exercises**.

Users pick a topic and sentence, speak each displayed word aloud one at a time, and repeat the exact same sentence across accelerating rounds (e.g., `2000ms → 1900ms → 1800ms → 1700ms`) until reaching their target minimum interval.

---

## Core Concept

1. **One sentence, repeated progressively** — A single natural sentence is split into word tokens while preserving punctuation.
2. **Word-by-word full-screen stage** — Only the current word takes center stage in a distraction-free dark interface.
3. **Drift-free progressive acceleration** — Each completed round automatically reduces the display interval by a configured step (`100ms`, `50ms`, `10ms`, or custom) down to a configurable minimum floor.
4. **Guest & Account modes** — Guests can practice immediately without signing up; authenticated users automatically save sessions, round breakdowns, fastest achieved intervals, custom sentences, and preferences.

---

## Architecture & Component Structure

```text
speed-speaking/
├── docker-compose.yml          # PostgreSQL 16 Docker container
├── package.json                # Bun workspace root scripts
├── bun.lock                    # Unified Bun lockfile
├── backend/                    # Express.js + TypeScript + Prisma REST API (Bun runtime)
│   ├── prisma/
│   │   ├── schema.prisma       # PostgreSQL models & tokenVersion revocation
│   │   ├── migrations/         # Prisma SQL migrations
│   │   └── seed.ts             # 10 topics & 100 curated sentences
│   └── src/
│       ├── config/             # Strict env & Prisma client
│       ├── controllers/        # Thin asyncHandler HTTP controllers
│       ├── middleware/         # JWT cookie auth, CSRF, rate limiter, input sanitizer, Zod validation, error handler
│       ├── routes/             # REST API routes
│       ├── schemas/            # Zod request validation & password policy schemas
│       ├── services/           # Business logic & DB queries
│       ├── utils/              # Reusable helpers (cookies, jwt, asyncHandler, ownership, pagination, topicLookup, words)
│       └── __tests__/          # Native `bun:test` unit & API security integration tests
└── frontend/                   # Next.js (App Router) + React + Tailwind CSS (Bun)
    └── src/
        ├── app/                # Composed routes (Landing, Dashboard, Topics, Setup, Active Practice, Results, History, Settings, Auth, Profile)
        ├── components/
        │   ├── ui/             # Reusable primitives (Button, Card, Input, FormFields, Alert, Badge, StatCard, PageHeader, FilterPills, Modal, EmptyState, TopicIcon)
        │   ├── layout/         # AppProviders, AppShell, Navbar, Footer
        │   ├── auth/           # AuthCardShell, AuthRequiredState
        │   ├── topics/         # TopicCard, CustomSentenceModal
        │   ├── practice/       # SpeedProfileSelector, SpeedParametersForm, RoundSchedulePreview, SentencePicker, WordTokensPreview, PracticeHud, WordStage, PracticeControls, RoundProgressionBars, SessionHistoryItem
        │   ├── analytics/      # DailyPracticeBanner, SpeedProgressionChart, TopicProgressList, RecommendedTopicsCard
        │   └── landing/        # InteractiveDemo
        ├── hooks/              # Reusable hooks (useSpeedEngine, useKeyboardShortcuts, useScrollLock)
        ├── lib/
        │   ├── speed-engine/   # Standalone, React-independent timestamp speed engine + `bun:test` suite
        │   ├── api/            # Cookie-authenticated typed API client & services
        │   └── utils/          # Formatting & class utilities
        ├── store/              # Zustand stores (auth, practice, theme)
        └── types/              # Shared TypeScript interfaces
```

---

## Security Architecture

- **HttpOnly Cookie Sessions:** JWTs are issued inside `HttpOnly`, `SameSite=Lax` (`Secure` in production) cookies — never stored in `localStorage` or exposed in JSON responses.
- **Immediate Token Revocation:** Each `User` carries a `tokenVersion` checked on every authenticated request; logging out, changing a password, or resetting a password immediately revokes prior tokens.
- **CSRF Defense-in-Depth:** State-changing requests verify `Origin` against allowed CORS origins and require the custom `X-Requested-With: XMLHttpRequest` header when authenticating via cookies.
- **Sliding-Window Rate Limiting:** Reusable `createRateLimiter` middleware protects `/api/*` generally and applies strict limits to authentication endpoints (`/login`, `/register`, `/forgot-password`, `/reset-password`).
- **Input & Auth Hardening:** Zod request validation, deep control-character & prototype-pollution sanitization, `100kb` payload limit, timing-safe bcrypt verification to prevent email enumeration, and strict password requirements (8+ characters including a letter and a number).
- **Security Headers:** Hardened Helmet headers on Express and strict CSP, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`, and `HSTS` on Next.js.

---

## Technology Stack

- **Runtime & Package Manager:** Bun (`bun install`, `bun run`, `bunx`, `bun test`)
- **Frontend:** Next.js (App Router), React, TypeScript, Tailwind CSS, Framer Motion, Lucide React, Zustand
- **Backend:** Express.js, TypeScript, Zod, JWT (`jsonwebtoken`), `bcryptjs`, `cookie-parser`, Helmet, CORS
- **Database:** PostgreSQL 16 (via Docker Compose) + Prisma ORM

---

## Progressive Speed Engine

Located in `frontend/src/lib/speed-engine/`, completely decoupled from React:

- **Timestamp-anchored scheduling** (`performance.now()` + `requestAnimationFrame`) to eliminate cumulative timing drift across long sessions.
- **Predefined Speed Profiles:**
  - **Beginner:** `2500ms` initial, `-100ms` per round
  - **Intermediate:** `2000ms` initial, `-50ms` per round
  - **Advanced:** `2000ms` initial, `-10ms` per round
- **Practice Keyboard Shortcuts:**
  - `Space` — Pause / Resume
  - `R` — Restart from Round 1
  - `Escape` — Exit & view session results

---

## Getting Started (Bun + Docker)

### Prerequisites

- [Bun](https://bun.sh) 1.2+
- Docker & Docker Compose

### 1. Start PostgreSQL with Docker

```bash
bun run db:up
```

Starts PostgreSQL 16 (`speed-speaking-postgres`) on `localhost:5432` with database `speed_speaking`.

### 2. Configure Environment Variables

```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env.local
```

### 3. Install Dependencies

```bash
bun install
```

### 4. Run Database Migrations & Seed Data

```bash
bun run db:migrate
bun run db:seed
```

### 5. Run Locally

```bash
# Terminal 1 — Backend API (http://localhost:4000)
bun run dev:backend

# Terminal 2 — Frontend Web App (http://localhost:3000)
bun run dev:frontend
```

---

## Testing & Production Builds

```bash
# Typecheck backend and frontend
bun run typecheck

# Run all Bun tests (backend API/security + frontend speed engine)
bun run test

# Build backend and frontend for production
bun run build
```
