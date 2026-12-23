# Phase 1 Handoff

## Structure

- `legacy/` - original HTML, CSS, JavaScript, PHP and Docker project
- `frontend/` - Next.js 16 App Router application
- `backend/` - Express 5, Prisma 6 and Socket.IO backend
- `docker-compose.yml` - MySQL, Redis and phpMyAdmin
- `docs/` - future documentation area

## Start

1. Start Docker Desktop.
2. Copy `.env.example` to `.env`.
3. Run `docker compose up -d`.
4. Run `npm run db:migrate`.
5. Set `DEMO_PASSWORD` and run `npm run db:seed`.
6. Run `npm run dev`.

## Known issues

- Docker Engine was unavailable, so database startup and migration application could not be verified.
- The initial migration SQL exists in `backend/prisma/migrations/202612230001_phase1_initial/migration.sql`.
- `npm audit` reports dependency advisories; dependency upgrades should be reviewed before production deployment.

## Next recommended phase

Implement farm management CRUD and dashboard data integration first, then marketplace and orders.
