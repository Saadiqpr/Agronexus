# Architecture

AgroNexus uses a modular monolith with a separate Next.js frontend and Express API. Phase 1 establishes the authentication, profile and database foundations.

## Request lifecycle

1. Next.js calls the Express API over HTTP.
2. CORS and Helmet validate browser and transport controls.
3. Cookie parser exposes HTTP-only access and refresh cookies.
4. Zod validates request bodies.
5. Authentication middleware loads the user and account status.
6. Prisma executes typed MySQL operations.
7. Centralized middleware formats success or error JSON.

## Authentication

Access cookies expire after 15 minutes. Refresh cookies expire after seven days and are stored only as SHA-256 hashes in `RefreshSession`. Refreshing rotates and revokes the old session.

## Data model

The schema includes users, profiles, expert profiles, refresh sessions, farms, crops, expenses, tasks, marketplace entities, auctions and bids, cart and order records, consultation/chat entities, community records, notifications, disease reports, market prices and audit logs.
