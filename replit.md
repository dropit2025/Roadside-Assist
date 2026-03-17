# TOW&GO — Roadside Assistance Platform

## Overview

TOW&GO is a mobile-first roadside assistance marketplace that connects drivers (clients) who have breakdowns with professional tow truck operators and mechanics (providers). An admin manages the entire platform.

## Stack

- **Monorepo**: pnpm workspaces
- **Node.js**: 24
- **Package manager**: pnpm
- **TypeScript**: 5.9
- **Mobile app**: Expo (React Native) with Expo Router file-based routing
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec → React Query hooks + Zod schemas)
- **Auth**: JWT (jsonwebtoken) + bcryptjs
- **Payments**: Stripe (mock mode until keys are added)
- **Maps**: Google Maps API (mock mode until key is added)
- **Build**: esbuild (CJS bundle for API server)

## Structure

```text
artifacts-monorepo/
├── artifacts/
│   ├── api-server/          # Express API server (JWT auth, all routes)
│   └── mobile/              # Expo React Native app (client/provider/admin flows)
├── lib/
│   ├── api-spec/            # OpenAPI 3.1 spec + Orval codegen config
│   ├── api-client-react/    # Generated React Query hooks + customFetch
│   ├── api-zod/             # Generated Zod schemas
│   └── db/                  # Drizzle ORM schema + DB connection
├── scripts/                 # Utility scripts
├── pnpm-workspace.yaml
├── tsconfig.base.json
└── package.json
```

## Extended Features (Group 1–8 Completed)

- **French i18n**: All UI strings in `artifacts/mobile/lib/i18n.ts`
- **Vehicle management**: Client can add/edit/delete vehicles (brand, model, plate, color, year) — `app/client/vehicles.tsx`, `/api/vehicles`
- **Request wizard (4 steps)**: 1) Breakdown type + description, 2) GPS location, 3) Vehicle selector (saved or manual), 4) Safety checklist (6 items — must all be checked)
- **Emergency contacts**: Client can manage emergency contacts — `app/client/emergency.tsx`, `/api/emergency-contacts`
- **Disputes**: Client can report issues on completed missions — `app/client/dispute.tsx`, `/api/disputes`
- **Mission timer**: Provider sees a stopwatch on active missions — `components/MissionTimer.tsx`
- **Mission report**: Provider submits service description + labor/parts costs on completed missions — `app/provider/mission-report.tsx`, `/api/missions/:missionId/report`
- **Provider badges**: Badges displayed on provider cards and mission detail — `components/ProviderBadges.tsx`

## User Roles

### Client (Driver)
- Creates roadside assistance requests (4-step wizard with safety checklist)
- Manages vehicles (brand/model picker with all European brands)
- Manages emergency contacts
- Receives offers from nearby providers
- Selects an offer → mission created
- Pays through the platform (Stripe)
- Tracks provider location in real-time
- Opens disputes on completed missions
- Views mission history

### Provider (Tow Truck Operator / Mechanic)
- Creates a professional profile (pending admin approval)
- Toggles online/offline availability
- Sees nearby open requests
- Sends price + ETA offers
- Accepts missions, updates status (en_route → on_site → completed)
- Views earnings history

### Admin
- Approves/rejects provider accounts
- Monitors all requests, missions, payments
- Views platform-wide statistics

## Database Schema

Tables: `users`, `providers`, `requests`, `offers`, `missions`, `payments`, `notifications`

Enums:
- `user_role`: client | provider | admin
- `provider_status`: pending | approved | rejected
- `breakdown_type`: towing | flat_tire | battery | fuel | lockout | other
- `request_status`: draft | submitted | offers_open | offer_selected | expired | cancelled
- `mission_status`: awaiting_provider_acceptance | accepted | en_route | on_site | completed | cancelled
- `payment_status`: unpaid | processing | paid | failed | refunded

## API Routes

All routes prefixed with `/api`:

- `POST /auth/register`, `POST /auth/login`, `GET /auth/me`
- `GET/POST /requests`, `GET/PATCH /requests/:id`
- `GET/POST /requests/:requestId/offers`, `POST /requests/:requestId/offers/:offerId/accept`
- `GET /missions`, `GET /missions/:id`, `PATCH /missions/:id/status`, `PATCH /missions/:id/location`
- `GET/POST/PATCH /providers/profile`, `PATCH /providers/availability`, `GET /providers/earnings`
- `POST /payments/checkout`, `GET /payments/history`
- `GET/PATCH /notifications`, `PATCH /notifications/read-all`
- `GET /admin/providers`, `POST /admin/providers/:id/approve`, `POST /admin/providers/:id/reject`
- `GET /admin/stats`, `GET /admin/missions`, `GET /admin/payments`

## Mobile App Navigation

```
app/
  index.tsx              — Splash + role router
  auth/login.tsx         — Login screen
  auth/register.tsx      — Register (select role: client or provider)
  client/_layout.tsx     — Client tab bar (4 tabs)
  client/index.tsx       — Home + request button + active status
  client/request.tsx     — 4-step request wizard
  client/offers.tsx      — Offer list (poll every 5s)
  client/missions.tsx    — Mission history
  client/mission/[id].tsx— Mission tracking + pay button
  client/notifications.tsx
  provider/_layout.tsx   — Provider tab bar (4 tabs)
  provider/index.tsx     — Dashboard + online toggle + nearby requests
  provider/setup.tsx     — Profile setup (first-time)
  provider/missions.tsx  — Active missions
  provider/mission/[id].tsx — Status updater
  provider/earnings.tsx  — Earnings dashboard
  provider/notifications.tsx
  admin/_layout.tsx      — Admin tab bar
  admin/index.tsx        — Stats dashboard
  admin/providers.tsx    — Provider approval
  admin/missions.tsx     — Mission monitor
```

## Design System

- **Background**: `#0A0A0F`
- **Surface**: `#141420`
- **Primary accent**: `#FF6B35` (orange)
- **Secondary accent**: `#4A9EFF` (blue)
- **Font**: Inter (400, 500, 600, 700)

## API Keys Needed (for production)

1. `STRIPE_SECRET_KEY` — Stripe payments (currently mocked)
2. `STRIPE_WEBHOOK_SECRET` — Stripe webhook verification
3. `GOOGLE_MAPS_API_KEY` — Maps, geocoding, location tracking

## Running Locally

```bash
# API server
pnpm --filter @workspace/api-server run dev

# Mobile app (Expo)
pnpm --filter @workspace/mobile run dev

# Push DB schema
pnpm --filter @workspace/db run push-force

# Run codegen (after OpenAPI changes)
pnpm --filter @workspace/api-spec run codegen
```
