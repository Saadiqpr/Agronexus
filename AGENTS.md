# AgroNexus Development Instructions

- Use Next.js App Router, React and TypeScript in `frontend/`.
- Use Express, TypeScript and Prisma in `backend/`.
- Keep the modular monolith feature-based and use routes, controllers, services and validation separation.
- Prefix all APIs with `/api/v1/`.
- Use the standard `{ success, data, message }` and `{ success, error: { code, message } }` response shapes.
- Keep password hashes and refresh-token hashes server-side only.
- Never expose database credentials or real secrets to the frontend or Git.
- Public registration may create only FARMER, BUYER or EXPERT accounts.
- Expert-only functionality requires a verified `ExpertProfile`.
- Store money as Prisma decimals and timestamps consistently in UTC.
- Use Redis for cache/session infrastructure; do not replace MySQL.
- Preserve `legacy/` as the original project and do not modify it while building Phase 2.
- Run targeted tests and production builds before marking work complete.
