# AgroNexus 2.0

AgroNexus is a modular agricultural marketplace and farmer assistance platform for Pakistani farmers, buyers and experts.

## Phase 1 implemented

- Next.js App Router frontend and Express/TypeScript backend
- Prisma/MySQL normalized Phase 1 schema
- HTTP-only JWT access and rotating refresh cookies
- Registration, login, logout, profile and role-aware dashboard shells
- Docker Compose infrastructure for MySQL 8, Redis 7 and phpMyAdmin
- Health endpoints, seed data and automated health testing

## Phase 2 implemented

- Redesigned public landing page and role-aware navigation
- Agricultural marketplace search, filtering and product details
- Farmer product listing management
- Persistent buyer cart
- Transactional checkout with cash on delivery
- Split seller orders, status transitions and inventory restoration
- PDF invoice downloads
- 15 realistic seeded marketplace listings

## Phase 4 implemented

- Live Open-Meteo weather search and seven-day forecasts
- Agricultural market price analytics
- Verified expert directory
- Consultation request lifecycle
- Agricultural community posts and engagement
- Admin metrics and moderation routes
- Phase 5 pretrained crop disease inference and voice assistant
- Phase 6 role-specific dashboards, consultation lifecycle UI, farm finance/tasks, profile, community comments and admin user management
- Auction winner delivery-details integration

## Prerequisites

- Node.js 24
- npm 11
- Python 3.12 for the AI service
- XAMPP MySQL/MariaDB on port 3306
- Redis is optional and disabled for local development

## Setup

```powershell
npm install
npm install --prefix frontend
npm install --prefix backend
py -3.12 -m pip install -r ai-service/requirements.txt
npm run dev:all
```

Set `DEMO_PASSWORD` in `.env` or the shell before seeding. Demo accounts:

- admin@agronexus.test
- farmer@agronexus.test
- buyer@agronexus.test
- buyer2@agronexus.test
- expert@agronexus.test

The password is intentionally not committed. Use the local `DEMO_PASSWORD` value.

## Commands

- `npm run dev` - frontend and backend
- `npm run dev:all` - frontend, backend and AI service
- `npm run dev:ai` - FastAPI disease service on port 8000
- `npm run dev:frontend` - Next.js on port 3000
- `npm run dev:backend` - Express on port 5000
- `npm run build`
- `npm run lint`
- `npm run test`
- `npm run db:migrate`
- `npm run db:seed`
- `npm run db:studio`

## URLs

- Frontend: http://localhost:3000
- Backend: http://localhost:5000
- API health: http://localhost:5000/api/v1/health
- phpMyAdmin: http://localhost:8081

## Viva preparation

Explain that Next.js provides the typed React interface, Express exposes versioned APIs, Prisma translates domain models into MySQL records, JWT cookies provide session security, Redis is reserved for caching and real-time infrastructure, and Docker Compose gives the project a reproducible local environment.
