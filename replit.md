# TOW&GO — Roadside Assistance Platform

## Overview

TOW&GO is a mobile-first roadside assistance marketplace that connects drivers (clients) who have breakdowns with professional tow truck operators (providers). An admin manages the platform. Uses an Uber-style auto-dispatch engine.

## Stack

- **Monorepo**: pnpm workspaces
- **Node.js**: 24
- **Package manager**: pnpm
- **TypeScript**: 5.9
- **Mobile app**: Expo (React Native) with Expo Router file-based routing
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **Auth**: JWT (jsonwebtoken) + bcryptjs (rounds: 12)
- **Queue**: BullMQ (requires Redis in production; in-process fallback in dev)
- **Cache**: Redis (ioredis) for location + dispatch state (in-memory fallback in dev)
- **Payments**: Stripe Connect (mock mode without key; test mode with `sk_test_...` key)
- **Maps**: Google Maps API (mock mode until key is added)
- **Logging**: Winston structured logger

## Structure

```text
artifacts/
├── api-server/          # Express API server (JWT auth, all routes, WebSocket)
└── mobile/              # Expo React Native app (client/provider/admin flows)
lib/
├── api-spec/            # OpenAPI 3.1 spec + Orval codegen config
├── api-client-react/    # Generated React Query hooks + customFetch
├── api-zod/             # Generated Zod schemas
└── db/                  # Drizzle ORM schema + DB connection
```

## Security Hardening (Production-Ready)

- `SESSION_SECRET` must be set — server crashes on startup if missing
- `REDIS_URL` must be set in production (`NODE_ENV=production`) — server crashes if missing
- BullMQ also requires Redis in production — crashes if not available
- Rate limiting: 10 req/15min on auth routes, 200 req/min global (express-rate-limit)
- All failed logins logged with IP via Winston (`[SECURITY]` events)
- Rate limit hits logged with IP, path, user-agent

## Redis / BullMQ Behavior

| Environment | REDIS_URL absent | REDIS_URL present |
|-------------|-----------------|-------------------|
| Development | In-memory fallback (missions lost on restart) | Full Redis + BullMQ |
| Production  | **FATAL CRASH** (server refuses to start) | Full Redis + BullMQ |

## Stripe Integration

- **Mock mode** (no `STRIPE_SECRET_KEY`): Payments processed in DB without actual charge
- **Test mode** (`sk_test_...` key): Real Stripe test transactions, Stripe Connect onboarding
- **Production** (`sk_live_...` key): Live payments
- Webhook idempotency via Redis (24h deduplication per event ID)
- Robust event handler: `checkout.session.completed`, `payment_intent.payment_failed`, `account.updated`, `transfer.created`, `payout.paid`
- Platform fee: 20% commission + 5€ insurance per mission
- Cancellation fees: 0€ (pre-accept) / 5€ (accepted) / max(15€, 20% price) (en route) / 100% (on site)

## Pricing Formula

```
client_price_TTC = round(provider_price_HT × 1.3 × 1.2, 2)
```

Market base prices (HT): towing=90€, flat_tire=60€, battery=55€, fuel=50€, lockout=65€, other=70€
Distance surcharge: +2€/km beyond 5km

## Dispatch Engine

Auto-dispatch (Uber-style), no manual offer system used for dispatch:
1. Client submits request → `enqueueDispatch(requestId)` called
2. In dev (no Redis): fires via `setImmediate` in-process
3. In prod (Redis): queued as BullMQ job with 3 retries + exponential backoff
4. Dispatcher finds ranked providers (status=approved, isOnline=true, within serviceRadius)
5. Sends `dispatch_request` via WebSocket to provider + patrolling drivers within alertRadius
6. Provider has 15 seconds to respond (WebSocket `dispatch_accept`/`dispatch_reject` OR REST endpoint)
7. First-to-accept wins → mission created
8. On timeout → next provider tried, up to 5 attempts

### REST Dispatch Endpoints (fallback for push notifications)

- `POST /api/requests/:id/dispatch-accept` — provider accepts (role: provider)
- `POST /api/requests/:id/dispatch-reject` — provider rejects (role: provider)

## Provider Registration Flow

Registration (`POST /auth/register` with `role: "provider"`) automatically creates:
1. User account (users table)
2. Provider profile (providers table, status=`pending`) 
Provider must be approved by admin (status=`approved`) to appear in dispatch.

## Extended Features

- **Provider fleet management**: tow trucks CRUD + patrol mode toggle (`/api/tow-trucks`)
- **Driver accounts**: providers create driver accounts with bcrypt passwords, assign to trucks (`/api/drivers`)
- **Legal document uploads**: K-bis, insurance, professional card (`/api/provider-documents`)
- **Dual dispatch**: provider admin + on-patrol drivers all notified; first-to-accept wins
- **Geofence alerts**: patrolling drivers notified if within alertRadius of request
- **French i18n**: All UI strings in `artifacts/mobile/lib/i18n.ts`
- **Vehicle management**: Client manages saved vehicles
- **Emergency contacts**: Client manages emergency contacts
- **Disputes**: Client reports issues on completed missions
- **Mission reports**: Provider submits service + cost breakdown after completion
- **Ratings**: Post-mission rating system

## Database Schema

### Tables
`users`, `providers`, `requests`, `missions`, `payments`, `notifications`,  
`tow_trucks`, `drivers`, `provider_documents`, `offers`, `ratings`,  
`disputes`, `messages`, `emergency_contacts`, `vehicles`, `mission_reports`

### Key Enums
- `user_role`: client | provider | admin | driver
- `provider_status`: pending | approved | rejected
- `breakdown_type`: towing | flat_tire | battery | fuel | lockout | other
- `request_status`: draft | submitted | dispatching | offer_selected | expired | cancelled | no_providers_found
- `mission_status`: awaiting_provider_acceptance | accepted | en_route | on_site | completed | cancelled
- `payment_status`: unpaid | processing | paid | failed | refunded

## Production Hardening (Phase Finale)

### Mission State Machine
Strict transition matrix — any illegal transition is rejected with 400:
```
awaiting_provider_acceptance → accepted | cancelled
accepted → en_route | cancelled
en_route → on_site | cancelled  
on_site → in_progress | cancelled
in_progress → completed
completed → (terminal)
cancelled → (terminal)
```

### Payment Security
- **Anti double-paiement** : checkout vérifie l'existence avant INSERT; si `paid` → 409
- **Auto-capture** : sur `completed`, paiement capturé automatiquement (idempotent via Redis)
- **Stripe mock** : mode demo complet sans clé (DB uniquement); un seul enregistrement par mission
- **Webhook idempotency** : Redis deduplication 24h par event ID
- **payment_intent.payment_failed** : met à jour `missions.payment_status = 'failed'` + notification client

### Re-Dispatch Automatique
Quand un prestataire annule : request reset à `submitted`, re-dispatch immédiat, prestataire pénalisé (taux d'acceptation).

### Disputes
- Zod validation (type enum strict, description ≥ 10 chars)
- Un seul litige par mission (409 si doublon)
- Notification push admin instantanée à l'ouverture
- PATCH admin pour statut + adminNote, notification client à la résolution
- Interdit si mission pas encore démarrée

### Input Validation (Zod)
- `POST /requests` : breakdownType enum, lat/lng range, longueurs max  
- `POST /disputes` : type enum, description 10-2000 chars
- `PATCH /disputes/:id` : status enum, adminNote max 2000 chars

### Coherence Endpoint
`GET /payments/coherence` (admin only) : détecte missions complétées sans paiement, statuts incohérents, paiements orphelins.

### Legal
Écrans accessibles dans l'app mobile : CGU, CGV, Politique de confidentialité, Mentions légales — adaptés au modèle plateforme intermédiaire + responsabilité prestataire + paiement Stripe.

## API Routes

All routes prefixed with `/api`:

```
Auth:     POST /auth/register, POST /auth/login, GET /auth/me
Requests: GET/POST /requests, GET/PATCH /requests/:id
          POST /requests/:id/dispatch-accept, POST /requests/:id/dispatch-reject
          POST /requests/:id/retry
Missions: GET /missions, GET /missions/:id, PATCH /missions/:id/status
          PATCH /missions/:id/location
Providers:GET/POST/PATCH /providers/profile, PATCH /providers/availability
Fleet:    GET/POST /tow-trucks, PATCH /tow-trucks/:id, DELETE /tow-trucks/:id
          PATCH /tow-trucks/:id/patrol
Drivers:  GET/POST /drivers, PATCH /drivers/:id, DELETE /drivers/:id
Documents:GET/POST /provider-documents, DELETE /provider-documents/:id
Payments: POST /payments/checkout, GET /payments/history, GET /payments/coherence (admin)
          POST /payments/connect/onboard, GET /payments/connect/status
          POST /payments/webhook, GET /payments/success, GET /payments/cancel
          POST /payments/cancel/:missionId, POST /payments/capture/:missionId
Disputes: GET/POST /disputes, GET/PATCH /disputes/:id
Admin:    GET /admin/providers, POST /admin/providers/:id/approve|reject
          GET /admin/stats, GET /admin/missions, GET /admin/payments
```

## WebSocket Messages

Server → Client:
- `dispatch_request` — new job available
- `dispatch_accepted` — job accepted by someone
- `dispatch_timeout` — no response in 15s
- `dispatch_no_providers` — all attempts exhausted
- `mission_created` — mission object
- `mission_status_update` — status changed
- `provider_location` / `truck_location` — real-time position

Client → Server:
- `dispatch_accept` — accept current dispatch
- `dispatch_reject` — reject current dispatch
- `provider_location` — update provider GPS
- `truck_location` — update truck GPS
- `ping` / `pong`

## Environment Variables

| Variable | Required | Description |
|----------|----------|-------------|
| `SESSION_SECRET` | **MANDATORY** | JWT signing secret (crashes on startup if missing) |
| `REDIS_URL` | **MANDATORY in prod** | Redis connection URL |
| `STRIPE_SECRET_KEY` | Optional | Stripe key (mock mode if absent) |
| `STRIPE_WEBHOOK_SECRET` | Optional | For Stripe webhook verification |
| `GOOGLE_MAPS_API_KEY` | Optional | Maps/geocoding (mock if absent) |
| `PORT` | Set by Replit | API server port |

## Design System

- **Background**: `#0A0A0F`
- **Surface**: `#141420`
- **Primary accent**: `#FF6B35` (orange)
- **Secondary accent**: `#4A9EFF` (blue)
- **Font**: Inter (400, 500, 600, 700)

## Running Locally

```bash
pnpm --filter @workspace/api-server run dev   # API server
pnpm --filter @workspace/mobile run dev        # Expo mobile app
pnpm --filter @workspace/db run push-force     # Push DB schema
```
