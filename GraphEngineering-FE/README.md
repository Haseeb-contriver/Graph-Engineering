# GraphEngineering-FE — Mental Wellness Platform Frontend

> **Strict Separation Rule:** This directory contains **Frontend Engineering** code only. Never place backend, Django, ETL, Neo4j, or LLM orchestration source code inside `GraphEngineering-FE/`.

## Technology Stack

| Layer | Choice | Purpose |
|---|---|---|
| Framework | Next.js 15 (App Router) | Routing, layouts, SSR/CSR hybrid rendering |
| UI Library | React 19 + TypeScript 5 | Strongly-typed modular UI components |
| Styling | Tailwind CSS v4 | Utility-first responsive design system |
| Data Fetching | TanStack Query (React Query) | Caching, loading/error states, backend synchronization |
| Forms & Validation | React Hook Form + Zod | Schema-validated forms matching DRF API contracts |
| Charts | Recharts | Real backend-driven trend & summary charts (no mock data) |
| Icons | Lucide React | Consistent lightweight iconography |
| Testing | Vitest + React Testing Library + MSW | Unit, component, and mocked API integration tests |

## Planned Application Pages

1. **Dashboard** (`/`) — Current wellness overview, recent observations, daily activity summary, goals & progress, supportive suggestions, and Copilot sidebar.
2. **Onboarding** (`/onboarding`) — Basic profile setup, daily routine, preferences, user-identified stressors, and initial wellness goals + Onboarding Copilot.
3. **Observations / Journals** (`/observations`) — Daily mood, energy, stress, sleep, activities, and journal entries + Observations Copilot.
4. **Insights** (`/insights`) — Mood, energy, stress, and sleep trends, activity summaries, and daily/weekly comparisons driven solely by backend analytics + Insights Copilot.
5. **Goals** (`/goals`) — Create personal goals, track progress, update status, review history + Goals Copilot (with confirmation before mutating records).
6. **Care Circle** (`/care-circle`) — Invite trusted supporters, manage granular sharing permissions, inspect shared views, and revoke access + Care Circle Copilot.
7. **Profile & Settings** (`/settings`) — Account preferences, notification controls, data export/deletion controls.

## Planned Directory Structure

```text
GraphEngineering-FE/
├── src/
│   ├── app/                  # Next.js App Router pages & layouts
│   ├── components/
│   │   ├── layout/           # App shell, navigation, auth guards
│   │   ├── copilot/          # Shared Copilot drawer + page-specific adapters
│   │   ├── charts/           # Insights chart components (Recharts)
│   │   └── features/         # Domain UI modules (observations, goals, care-circle, etc.)
│   ├── hooks/                # TanStack Query hooks & auth hooks
│   ├── lib/
│   │   ├── api/              # Typed REST client for GraphEngineering-BE (/api/v1)
│   │   └── validators/       # Zod schemas aligned with backend contracts
│   └── types/                # Shared TypeScript domain interfaces
├── tests/                    # Vitest + RTL test suites
├── .env.example
├── package.json
├── Dockerfile                # Added in Phase 7
└── README.md
```

## Local Setup (Available starting Phase 3)

```bash
cp .env.example .env.local
npm install
npm run dev
```

Frontend runs at `http://localhost:3000` and communicates exclusively with `NEXT_PUBLIC_API_BASE_URL` (`http://localhost:8000/api/v1`).
