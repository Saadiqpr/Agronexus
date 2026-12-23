# AgroNexus local handoff

## XAMPP demo, 24 December 2026

- XAMPP MariaDB on 127.0.0.1 port 3306. Apache is only needed for phpMyAdmin. Leave Docker MySQL stopped while using XAMPP.
- Local backend/.env already has separate development and test database URLs, DEMO_PASSWORD and REDIS_ENABLED=false. Preserve this ignored file. Never copy the Docker defaults over it.
- Both databases have the initial migration. The development database has nine demo accounts. The farmer sign-in is farmer@agronexus.test.
- Start MySQL, then run npm run build from the repository root. In separate terminals run npm run start --prefix backend and npm run start --prefix frontend. Open http://localhost:3000/login. Use localhost consistently for cookies.
- Use npm run db:seed only when needed. Requires Node 24 and the existing backend/.env. Existing user passwords are preserved.
- npm test uses a local agronexus_test database for integration cases. Apply migrations there first on a new machine.
- Farmer dashboard supports creating, editing and removing empty farms, adding and removing crops, and changing their growth stage. Area is entered in acres.
- Next milestone is marketplace listings and buyer orders. Other role dashboards are placeholders. Redis, auction bidding, AI, weather and chat remain unverified or unfinished.
