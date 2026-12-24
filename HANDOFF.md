# AgroNexus local handoff

## XAMPP demo, 24 December 2026

- XAMPP MariaDB on 127.0.0.1 port 3306. Apache is only needed for phpMyAdmin. Leave Docker MySQL stopped while using XAMPP.
- Local backend/.env already has separate development and test database URLs, DEMO_PASSWORD and REDIS_ENABLED=false. Preserve this ignored file. Never copy the Docker defaults over it.
- Both databases have the initial migration. The development database has nine demo accounts. The farmer sign-in is farmer@agronexus.test.
- The Phase 2 migration adds product location fields and order delivery fields. It was applied to the development XAMPP database.
- Marketplace, cart, checkout and invoice APIs are implemented. Redis is not used locally.
- Start MySQL, then run npm run build from the repository root. In separate terminals run npm run start --prefix backend and npm run start --prefix frontend. Open http://localhost:3000/login. Use localhost consistently for cookies.
- Use npm run db:seed only when needed. Requires Node 24 and the existing backend/.env. Existing user passwords are preserved.
- npm test uses a local agronexus_test database for integration cases. Apply migrations there first on a new machine.
- Farmer dashboard supports creating, editing and removing empty farms, adding and removing crops, and changing their growth stage. Area is entered in acres.
- Remaining work includes full browser verification, marketplace integration tests and notification/admin UX. Redis, auction bidding, AI, weather and chat remain for later phases.
- Phase 3 auction, message and notification foundations are implemented. Run full browser verification before declaring the viva workflow complete.
- Browser verification is complete for live bidding, auction expiry, winner order generation and buyer/farmer messaging.
- Phase 4 routes include weather, market-prices, consultations, community and admin.
- Phase 6 adds consultation lifecycle UI, finance/tasks, profile, role overview API and administrative user expert pages.
- Live weather was browser-verified against Open-Meteo. Redis remains disabled locally.
- Phase 5 AI service uses `gianlab/swin-tiny-patch4-window7-224-finetuned-plantdisease` and is running on port 8000.
- Disease detection and voice assistant pages are implemented. Microphone input is browser-dependent and was not claimed as tested unless browser automation used real audio.
- Final stabilization: dashboard overview is registered in `backend/src/modules/dashboard/routes.ts`; farmer, buyer, expert and admin endpoints are verified.
- Admin product, order, auction, community, market-price and audit-log pages use database-backed data tables.
- Final test suite: 39 backend tests across 8 suites.
- Verified startup uses `npm run dev:all` for frontend, backend and AI services.
