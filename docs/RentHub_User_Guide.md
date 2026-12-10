# RentHub User Guide

**Dipeshraj Shrestha (2337716) | CIS017-3 Undergraduate Project, University of Bedfordshire | Supervisor: Mr. Pawan KC**

This guide explains how to install and run **RentHub**, and how to use each part of the web application as a **Tenant**, a **Landlord**, and the **Platform Admin**.

---

## Contents

- **Part 1: Installing and running (Source / Development)**
  - 1.1 Requirements
  - 1.2 Set up
  - 1.3 Start
  - 1.4 Sign in
  - 1.5 Things to try
  - 1.6 Features that need outside accounts
  - 1.7 Troubleshooting
- **Part 1B: Windows Desktop Edition (`RentHub-Setup.exe` & `RentHub-Portable.exe`)**
  - 1B.1 Windows Installation & Launch
  - 1B.2 First-Run PostgreSQL 16 + PostGIS 3.4 Configuration
  - 1B.3 Where Desktop Settings, Logs & Uploads Are Stored
  - 1B.4 Uninstalling & Rebuilding Installers
- **Part 2: Using RentHub**
  - 2.1 Roles
  - 2.2 Getting started and identity verification (KYC)
  - 2.3 Exploring properties and match scoring
  - 2.4 Applications, booking locks, and bilateral digital leases
  - 2.5 Rent ledger, maintenance tickets, and statutory disputes
  - 2.6 Managing buildings, floor units, and photos (Landlord)
  - 2.7 Using the RentHub AI assistant
  - 2.8 Platform admin console

---

# Part 1: Installing and running

The database (`PostgreSQL 16 + PostGIS 3.4`) and Redis run inside Docker containers (`docker-compose.yml`), while the Express API server (`server/`) and React web dashboard (`web/`) run locally with Node.js. Automated backend tests can also run offline without external PostgreSQL using embedded WebAssembly PostgreSQL (`@electric-sql/pglite`).

## 1.1 Requirements

- **Node.js `20.x`** (matching `.nvmrc`) and **npm**
- **Docker Desktop** for Windows, macOS, or Linux (`https://www.docker.com/products/docker-desktop`) to run the PostGIS database container
- About **2–4 GB** of free disk space and an internet connection for container images and package installation
- **Optional external credentials:**
  - A **Google OAuth 2.0 Web Client ID** if you want to test the `Continue with Google` button (not needed for local admin or development sign-in)
  - A **Gemini** or **OpenAI** API key if you want generative LLM phrasing in the chatbot (without a key, RentHub automatically uses its built-in deterministic Nepali/English rule engine)

## 1.2 Set up

Open a terminal in the project root folder (`RentHub_Cd`, the folder containing `docker-compose.yml`).

1. **Start the PostgreSQL + PostGIS database (and Redis):**

```bash
docker compose up -d
```

This launches `renthub-db` (`postgis/postgis:16-3.4`) on port `5432` with database `renthub_dev`, user `postgres`, and password `postgres`.

2. **Create environment settings files:**

Copy the template files if `server/.env` and `web/.env` do not already exist:

- **macOS / Linux / Git Bash:**
```bash
cp server/.env.example server/.env
cp web/.env.example web/.env
```
- **Windows PowerShell:**
```powershell
Copy-Item server\.env.example server\.env
Copy-Item web\.env.example web\.env
```

Check `server/.env` to verify:
- `PORT=5000` (must match the Vite proxy target in `web/vite.config.ts`)
- `DB_HOST=localhost`, `DB_PORT=5432`, `DB_NAME=renthub_dev`, `DB_USER=postgres`, `DB_PASSWORD=postgres`
- `JWT_SECRET` and `JWT_REFRESH_SECRET` (at least `16` characters each; use strong random values outside local demos)
- `CORS_ORIGIN=http://localhost:5173`
- *(Optional)* `GEMINI_API_KEY=...` or `OPENAI_API_KEY=...`, plus `GOOGLE_CLIENT_ID=...` and matching `VITE_GOOGLE_CLIENT_ID=...` in `web/.env`.

3. **Install packages and run database migrations:**

```bash
cd server
npm install
npm run migrate
cd ../web
npm install
cd ..
```

`npm run migrate` executes Kysely migrations `00001` through `00009`, provisioning PostGIS, all `20` domain tables (`properties`, `property_units`, `rental_requests`, `tenancies`, `kyc_submissions`, `maintenance_requests`, `rent_payments`, `tenancy_disputes`, `chatbot_conversations`, `chatbot_messages`, etc.), partial unique booking indexes, and Row Level Security (`RLS`) policies across all `23` `public` schema tables.

## 1.3 Start

From the `RentHub_Cd` root directory, start both the API and the React frontend:

- **Windows PowerShell:**
```powershell
.\run.ps1
```
*(If script execution is restricted, run `powershell -ExecutionPolicy Bypass -File run.ps1`.)*

- **macOS / Linux / Git Bash / WSL:**
```bash
./run.sh
```

Or run them manually in two separate terminals:
- Terminal 1: `cd server && npm run dev` (starts Express API on `http://localhost:5000`)
- Terminal 2: `cd web && npm run dev` (starts Vite frontend on `http://localhost:5173` and proxies `/api` and `/uploads` to `http://localhost:5000`)

Once running, open **`http://localhost:5173`** in your browser. You can confirm backend database + PostGIS readiness at **`http://localhost:5000/health`**.

To stop the servers:
- In `run.ps1`: press **Enter** in the launcher window.
- In `run.sh`: press **Ctrl+C**, or run `./run.sh --stop`.
- To stop the PostgreSQL Docker container while keeping all saved data: `docker compose down`.

## 1.4 Sign in

The login page (`http://localhost:5173/login`) supports **Google OAuth** and **credentials sign-in** depending on role and environment:

| Role | Email / Sign-In Method | Password / Behavior | Workspace Opened |
| :--- | :--- | :--- | :--- |
| **Platform admin** | `admin@gmail.com` | `admin123` (`POST /api/auth/admin-login`) | `/admin` console (users, KYC desk, disputes, financials) |
| **Tenant (dev quick sign-in)** | Any non-admin email (only when `NODE_ENV=development`) | Any non-empty password in the login form (`POST /api/auth/dev-login`) | Auto-creates/signs in as a `tenant` and opens `/tenant` |
| **Tenant or Landlord (Google OAuth)** | Click **Continue with Google** | Federated Google account verification | New accounts open `/onboarding/role` to pick Tenant or Landlord |

*(Note: `/api/auth/dev-login` is registered strictly in non-production environments and automatically returns `404` when `NODE_ENV=production`. To create a local development **Landlord** test user without Google OAuth, send a `POST` request to `http://localhost:5000/api/auth/dev-login` with JSON body `{"email": "landlord@example.com", "name": "Demo Landlord", "roles": ["landlord"]}`, or approve your own account via Google sign-in + `/onboarding/role`.)*

## 1.5 Things to try

1. **Landmark Search & Exponential Radius Map:** Sign in as a tenant, open **Explore**, search **`"Patan"`**, **`"Jhamsikhel"`**, or **`"Baneshwor"`**, and move filters. When fewer than `3` matching units fall inside `1 km`, PostGIS automatically widens search rings (`1 -> 2 -> 4 -> 8 -> 16 -> 32 km`) and updates the Leaflet map overlay.
2. **RentHub AI Conversational Assistant:** Click the floating chat button in the corner and type **`"2bhk apartment in patan under 25k"`** or **`"pipe burst leakage in kitchen"`**. Local regex rules parse Nepali budget shorthand (`25k`), Kathmandu areas, bedrooms, and maintenance triage even without external LLM API keys.
3. **KYC Submission & Admin Review:** Submit citizen *Nagarikta* (or landlord *Lalpurja*) verification documents from your account **Settings**, then sign in as the Platform Admin (`admin@gmail.com` / `admin123`), open the **Identity KYC** tab, inspect the uploaded document, and approve verification.
4. **Booking Lock & Bilateral Lease Signing:** As a verified tenant, submit a rental application on an available unit. Sign in as that property's Landlord, open **Applications**, and click approve (PostgreSQL locks the unit row with `SELECT ... FOR UPDATE`, switches it to `PENDING_SIGNATURE`, and declines competing requests). Both Landlord (`Leases`) and Tenant (`Resident Hub`) then draw digital signatures inside the lease modal before the unit transitions to `ON_RENT`.
5. **Run the Automated Non-Mock Test Suite:** Inside `server/`, execute:
   ```bash
   npm test
   ```
   This runs `vitest run` across all `16` unit and integration suites (`316` checks covering PostGIS spatial distance, `3NF` FK/XOR constraints, parallel booking write-skew locks, RBAC, and Nepali NLP) using in-memory `@electric-sql/pglite` WASM PostgreSQL + PostGIS.

## 1.6 Features that need outside accounts

| Feature | External Requirement / Behavior |
| :--- | :--- |
| **Continue with Google** | Requires a Google Cloud OAuth 2.0 Web Client ID configured in both `server/.env` (`GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`) and `web/.env` (`VITE_GOOGLE_CLIENT_ID`). In development mode, email sign-in works locally via `/api/auth/dev-login` and `/api/auth/admin-login`. |
| **LLM Conversational Phrasing** | Requires `GEMINI_API_KEY` (`gemini-1.5-flash`) or `OPENAI_API_KEY` (`gpt-4o-mini`) in `server/.env`. Without external keys, RentHub automatically falls back to `renthub-intelligent-rule-engine-v1` (zero downtime, zero hallucinated properties). |
| **Commercial Payment Clearing (Khalti / eSewa)** | Version `1.0` records simulated gateway transaction references inside `rent_payments` and generates downloadable receipts rather than connecting live commercial merchant accounts. |

## 1.7 Troubleshooting

| Problem | Fix |
| :--- | :--- |
| **Database connection refused (`5432`)** | Ensure Docker Desktop is running and execute `docker compose up -d` in `RentHub_Cd`, then run `cd server && npm run migrate`. |
| **`/api` proxy error (`ECONNREFUSED`)** | Check `server/.env` sets `PORT=5000` (Note: `run.ps1` / `run.sh` status banners display `3000` from an older port comment, while `web/vite.config.ts` and `server/config/env.ts` default to port `5000`). Set `PORT=5000` in `server/.env` or match `VITE_API_URL` in `web/.env`. |
| **Port `5173` or `5000` already in use** | Stop the conflicting process, or run `./run.sh --stop` on macOS/Linux before restarting. |
| **`403 KYC_REQUIRED` when applying or publishing listings** | RentHub blocks unverified rental applications and property publishing by design. Submit a KYC document in **Settings** and approve it via the Admin console (`Identity KYC` tab). |
| **`JWT_SECRET` startup configuration error** | Ensure `JWT_SECRET` and `JWT_REFRESH_SECRET` inside `server/.env` are each at least `16` characters long. |
| **Start again with an empty database** | Run `docker compose down -v` from the root directory to wipe Docker volumes, then run `docker compose up -d` and `cd server && npm run migrate`. |

---

# Part 1B: Windows Desktop Edition (`RentHub-Setup.exe` & `RentHub-Portable.exe`)

RentHub is also packaged as a native Windows 10/11 desktop application via Electron (`desktop/`), bundling the production React web interface (`web/dist`) and Express 5 backend (`server/dist`) behind a loopback host (`http://127.0.0.1:<port>`).

> **Important Database Prerequisite:** RentHub Desktop preserves the full PostgreSQL + PostGIS spatial and Row Level Security architecture rather than downgrading to an embedded toy database. Therefore, **a reachable PostgreSQL instance with the `postgis` extension enabled** (local PostgreSQL `16+`/`17` service, `docker compose up -d`, or a hosted PostgreSQL/Supabase URI) is required outside the `.exe`. Zero database credentials or `.env` files are bundled inside `RentHub-Setup.exe` or `RentHub-Portable.exe`.

## 1B.1 Windows Installation & Launch

1. **Standard Installer (`desktop/release/RentHub-Setup.exe`):**
   - Double-click `RentHub-Setup.exe` on Windows 10 or Windows 11 (`x64`).
   - Follow the per-user NSIS wizard (no administrator elevation required; allows choosing install directory and creates Desktop and Start Menu shortcuts).
   - Launch **RentHub** from the Start Menu or Desktop shortcut (typical cold start: ~1–2 seconds).
2. **Portable Executable (`desktop/release/RentHub-Portable.exe`):**
   - Double-click `RentHub-Portable.exe` directly without installation.
   - Note: Because the portable archive unpacks ~250 MB (Chromium runtime + Node modules) into `%TEMP%` on every launch, first-run extraction typically takes ~40–45 seconds; `RentHub-Setup.exe` is recommended for everyday use.

## 1B.2 First-Run PostgreSQL Configuration & Migrations

1. On first launch (or whenever PostgreSQL is unreachable), RentHub opens **Database & Environment Setup** (`setup.html`).
2. Enter either discrete PostgreSQL fields (`Host`, `Port`, `Database`, `Username`, `Password`, `SSL`) or a single `DATABASE_URL` URI, plus optional `GEMINI_API_KEY` and `GOOGLE_CLIENT_ID`.
3. Click **Test Connection** to verify PostgreSQL and PostGIS availability.
4. If schema tables are not yet initialized, click **Apply Migrations (00001–00009)** to execute all Kysely migrations directly against your target database.
5. Click **Save & Launch RentHub** — the desktop shell generates local `JWT_SECRET` and `JWT_REFRESH_SECRET` values into `%APPDATA%\RentHub\renthub.env`, spawns the local Express server (`http://127.0.0.1:<port>`), and opens `/login`. You can reopen this screen anytime via **RentHub -> Database & Configuration...** in the top menu bar.

## 1B.3 Where Desktop Settings, Logs & Uploads Are Stored

- **Configuration (`renthub.env`):** `%APPDATA%\RentHub\renthub.env`
- **Uploaded Assets (KYC, Property Photos, Signatures):** `%APPDATA%\RentHub\uploads\`
- **Desktop & API Runtime Logs:** `%APPDATA%\RentHub\logs\renthub-desktop.log`

## 1B.4 Uninstalling & Rebuilding Installers

- **Uninstall:** Remove **RentHub** anytime from Windows **Settings -> Apps -> Installed apps** (`Uninstall RentHub.exe`). User data inside `%APPDATA%\RentHub` is preserved by default unless deleted manually.
- **Rebuild Windows `.exe` packages from source (`desktop/`):**
  ```powershell
  cd desktop
  npm install
  npm run dist:win
  ```

---

# Part 2: Using RentHub

RentHub runs entirely inside standard desktop and mobile web browsers (`web/` responsive down to `375 px` viewport widths). Interface screenshots are included in Appendix G and Chapter 5 of the final dissertation.

## 2.1 Roles

| Role | Capabilities |
| :--- | :--- |
| **Unauthenticated Guest** | Browse active property listings, search `64` Kathmandu Valley locations on the Leaflet map, inspect property/unit details and public reviews, and test rental search queries in the chatbot. |
| **Tenant** | Complete onboarding preference calibration, upload citizenship KYC, bookmark listings, submit availability-checked rental requests, draw digital/biometric lease counter-signatures, pay/track rent invoices, submit repair tickets, and file *Muluki Civil Code § 398* disputes. |
| **Landlord** | Upload *Lalpurja* / identity KYC, publish multi-storey residential buildings, add floor-by-floor child units (`property_units`) and photos, approve/reject rental applications under database locks, counter-sign leases, monitor rent roll ledgers, triage maintenance tickets, and manage disputes. |
| **Platform Admin** | Sign in via `admin@gmail.com` to view system-wide health metrics, suspend or reactivate accounts, inspect and approve/reject pending KYC identity submissions, arbitrate disputes, and review platform payment summaries. |

*(Role isolation is strict: Tenants cannot access Landlord routes, Landlords cannot submit tenant booking applications, and Admin role does not bypass role-specific tenant/landlord endpoints.)*

## 2.2 Getting started and identity verification (KYC)

1. **Initial Onboarding (`/onboarding/role`):** New accounts without an assigned role select either **Tenant Workspace** or **Landlord Portfolio**. Single-role assignment is enforced cleanly per account.
2. **Tenant Preference Calibration:** Prospective tenants answer five quick matching criteria saved into `users.preferences`:
   - **Home type:** Apartment / Flat, Independent Floor, Studio / 1-BHK, or Co-Living / Shared
   - **Monthly rent budget (NPR):** Under 15,000, 15,000–30,000, 30,000–50,000, or 50,000+
   - **Move-in timeline:** Immediately (within 14 days), Next Month, or Flexible
   - **Household size:** Individual, Couple, Family with Children, or Roommates
   - **Preferred Valley city & priority amenities:** Choose Kathmandu, Lalitpur, Bhaktapur, or Any Valley City alongside water, parking, Wi-Fi, power backup, pet policy, and balcony needs.
3. **Submitting KYC:**
   - Tenants go to **Settings** -> KYC Verification banner to upload citizenship ID scans.
   - Landlords go to **Settings and KYC** to submit citizenship ID plus *Lalpurja* ownership verification before publishing buildings.

## 2.3 Exploring properties and match scoring

Open the **Explore** tab inside the Tenant dashboard:
- **Spatial Search & Landmark Aliases:** Type any recognized Valley neighborhood or landmark (`64` client coordinates covering Kathmandu, Lalitpur, Bhaktapur, and Banepa corridor hubs, plus synonym awareness such as `Patan` $\leftrightarrow$ `Lalitpur`).
- **Exponential Radius Widening:** When sparse availability would otherwise cause a frustrating "0 results" screen, PostGIS automatically expands the circle across `1 km -> 2 km -> 4 km -> 8 km -> 16 km -> 32 km` until sufficient active units (`>= 3`) appear and displays exact geodesic distance in meters.
- **Filter Drawer & Compatibility Badge:** Narrow results by monthly rent range, bedrooms, bathrooms, floor area, or amenities (`Filters`), inspect computed `%` match scores (`evaluateSurveyMatch`) against your onboarding choices, and bookmark homes under **Saved**.

## 2.4 Applications, booking locks, and bilateral digital leases

1. **Apply (`Explore` -> Unit Details):** Verified tenants select a vacant `'AVAILABLE'` unit (`unit_id`), choose a proposed move-in date, optionally add an introductory note, and submit. An active-tenancy guard ensures one active or pending-signature lease per tenant and per unit. Track status under **Applications** (and cancel while still pending if plans change).
2. **Approve Under Lock (`Landlord -> Applications`):** When the landlord clicks approve, the server opens an ACID transaction locking the unit with `SELECT ... FOR UPDATE`, marks competing applications rejected, changes unit availability to `'PENDING_SIGNATURE'`, and creates a `tenancies` lease draft (`1`-year default term).
3. **Dual-Signature Activation (`Resident Hub` & `Leases`):** Both Tenant and Landlord open the Lease Agreement modal, review terms grounded in Part 4, Chapter 9 of Nepal's *Muluki Civil Code 2074*, draw a compulsory digital signature (plus optional biometric signature capture), and confirm. Whichever party signs first preserves `'pending_signature'`; once the second party countersigns, the lease activates atomically (`status = 'active'`) and the unit becomes `'ON_RENT'`.
4. **Early Termination:** Either party of an `'active'` tenancy can trigger early termination (`EarlyTerminationModal`), which records an audit entry in `early_termination_records` (`reason_code`, `narrative`) and immediately restores the unit status to `'AVAILABLE'`.

## 2.5 Rent ledger, maintenance tickets, and statutory disputes

- **Rent & Payments (Tenant) / Rent and financials (Landlord):** View monthly NPR billing invoices (`rent_payments`), submit simulated payment settlements (`PayRentModal`), and download formatted payment receipts (`ReceiptModal`). Live real-time SSE notifications (`25 s` keep-alive heartbeat) update connected dashboards when leases or statuses change.
- **Maintenance:** Tenants file repair tickets with category and urgency (`NewMaintenanceModal`), while Landlords triage and resolve tickets across their **Maintenance** board.
- **Disputes:** Separate statutory tables (`listing_disputes` for misleading advertisements vs. `tenancy_disputes` for active lease/repair claims under *Muluki Civil Code § 398*) let tenants and landlords upload claim narratives, claim amounts (NPR), and evidence links for admin review.

## 2.6 Managing buildings, floor units, and photos (Landlord)

Landlords organize housing hierarchically under **Overview** and **Properties**:
1. **Publish Building:** Click add property (`AddPropertyModal`), pin exact WGS 84 map coordinates across Kathmandu Valley, set address, city, and `totalFloors`.
2. **Add Floor-Level Child Units:** Inside a building card, open unit management (`AddOrEditUnitModal`) to create discrete rooms or apartments (`unitIdentifier`, `floorNumber`, `bedrooms`, `bathrooms`, `areaSqft`, `monthlyRent`, `securityDeposit`, `availabilityStatus`).
3. **Manage Photos:** Upload photos scoped strictly either at the building facade level or per individual child unit (`ManagePhotosModal`), and choose a cover photo.
4. **Configure Payout & Settings:** Update landlord profile details and bank/wallet payout metadata under **Settings and KYC**.

## 2.7 Using the RentHub AI assistant

Click the floating RentHub AI Assistant button available across workspace views:
- **Search by Natural Nepali/English Queries:** Try messages like `"need 2bhk near pulchowk below 25k"` or `"room in baneshwor between 15k and 20k"`. The assistant extracts criteria into clickable **Property Cards** fetched live from PostgreSQL + PostGIS.
- **Maintenance & Communication Help:** Describe a household repair issue to stage a structured maintenance ticket card (confirmed explicitly before submission), ask for polite landlord message drafts during temporary rent delays, or trigger immediate safety instructions (`Police 100`, `Fire 101`, `Ambulance 102`) for urgent hazards.

## 2.8 Platform admin console

Sign in with the administrator credentials (`admin@gmail.com` / `admin123`) to manage five governance tabs:
- **Overview:** Monitor total/active users, tenants vs. landlords, listed properties, active tenancies, open disputes, pending KYC count, open maintenance tickets, and aggregate payment metrics.
- **Users:** Search accounts by name or email, filter by role (`tenant`, `landlord`, `admin`), and toggle account status (`active` / `suspended`).
- **Identity KYC:** Open pending *Nagarikta* / *Lalpurja* submissions inside the inspection queue (`AdminKycReviewView`) to verify documents and unlock user permissions.
- **Disputes:** Inspect submitted `listing_disputes` / `tenancy_disputes` and record structured arbitration decisions and resolution notes.
- **Financials:** Review platform-wide paid, pending, and overdue rent ledger totals.
