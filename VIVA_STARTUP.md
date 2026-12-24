# AgroNexus Viva Startup

1. Start XAMPP and verify MySQL/MariaDB is listening on `127.0.0.1:3306`.
2. Open PowerShell in the repository root.
3. Start all application services:

```powershell
npm run dev:all
```

4. Open:
   - Frontend: http://localhost:3000
   - Backend health: http://localhost:5000/api/v1/health
   - Disease AI: http://127.0.0.1:8000/health

Demo accounts use emails from `HANDOFF.md`. The password is supplied by the local `DEMO_PASSWORD` environment variable and must not be printed or committed.
