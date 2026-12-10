# RentHub Desktop (Windows 10/11 Electron Wrapper)

This workspace packages the existing RentHub React 18 SPA (`web/`) and Express 5 TypeScript backend (`server/`) into standalone Windows x64 executables using Electron 35 and `electron-builder` 26.

## Architecture Summary

- **Frontend UI:** Existing compiled `web/dist` served on local loopback (`http://127.0.0.1:<port>`) with BrowserRouter SPA fallback — preserves relative `/api/*`, `/uploads/*`, EventSource SSE streams, and `HttpOnly` refresh cookies (`COOKIE_SECURE=false` on loopback) without hardcoded URLs.
- **Backend Runtime:** Existing `server/dist` executed out-of-process inside Electron's Node runtime (`ELECTRON_RUN_AS_NODE=1` via `src/server-runner.mjs`) with graceful IPC shutdown on window close.
- **Database Policy:** Strictly preserves **PostgreSQL + PostGIS** (`server/config/database.ts` + Kysely migrations `00001–00009`). **Zero database credentials or `.env` files are embedded inside `RentHub-Setup.exe` or `RentHub-Portable.exe`.**

## First-Run & Database Prerequisite

Users must point the app at a running **PostgreSQL 16+ / 17** server with the **PostGIS** extension installed (via Docker `docker compose up -d`, local Windows PostgreSQL service, or hosted Supabase/Postgres URI).

On initial launch:
1. RentHub automatically checks connectivity using `%APPDATA%\RentHub\renthub.env` (auto-generating local `JWT_SECRET` and `JWT_REFRESH_SECRET` if absent).
2. If unconfigured or unmigrated, the built-in **Database & Environment Setup** view (`src/setup.html`) lets the user enter DB host/port/password or `DATABASE_URL`, click **Test Connection**, click **Apply Migrations (00001–00009)**, and click **Save & Launch RentHub**.
3. User uploads and logs live in `%APPDATA%\RentHub\uploads` and `%APPDATA%\RentHub\logs\renthub-desktop.log`.

## Build Scripts

```powershell
cd desktop
npm install          # Installs electron & electron-builder
npm run icons        # Generates assets/icon.png (512x512) & multi-size assets/icon.ico
npm run stage        # Rebuilds clean server/dist + web/dist + 117 production node packages
npm run dist:win     # Outputs desktop/release/RentHub-Setup.exe & RentHub-Portable.exe
```

## Outputs (`desktop/release/`, gitignored)

- `desktop/release/RentHub-Setup.exe` — Per-user NSIS Windows 10/11 installer + uninstaller + Desktop/Start Menu shortcuts.
- `desktop/release/RentHub-Portable.exe` — Single-file portable Windows x64 executable (unpacks to `%TEMP%` on launch).
