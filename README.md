# Daily Expense Tracker

A full-stack expense tracker with a React/TypeScript frontend, Express REST API, and PostgreSQL through Prisma. Track expenses in INR, manage a single overall budget per month, and explore daily, monthly, and yearly category analytics.

## Requirements

- Node.js 22.12+ (verified with Node.js 24) and npm 10+
- PostgreSQL 16+ running locally or an accessible PostgreSQL service
- A modern browser

## Install and configure

From the repository root:

```sh
npm install
cp .env.example server/.env
```

Create a database role and two databases using a PostgreSQL administrator. For a standard installation, open `psql -U postgres postgres`; on Homebrew installations, use `psql postgres` with your operating-system user. Inside psql:

```sql
CREATE ROLE expense_app LOGIN;
\password expense_app
CREATE DATABASE expense_tracker OWNER expense_app;
CREATE DATABASE expense_tracker_test OWNER expense_app;
\q
```

The `\password` command prompts securely for your chosen password. Edit `server/.env`, replacing the placeholder in both URLs with that password (URL-encode special characters). The test database must be separate from your application database. Never commit this file.

| Variable            | Purpose                                               |
| ------------------- | ----------------------------------------------------- |
| `DATABASE_URL`      | PostgreSQL application connection string              |
| `TEST_DATABASE_URL` | Separate PostgreSQL database for integration tests    |
| `CLIENT_ORIGIN`     | Exact browser origin, default `http://localhost:5173` |
| `PORT`              | API port, default `4000`                              |
| `NODE_ENV`          | `development`, `test`, or `production`                |

Prisma loads `server/.env`; the API loads this file regardless of its working directory. The browser uses relative `/api` URLs and Vite proxies them to port 4000.

```sh
npm run prisma:generate
npm run prisma:migrate
npm run db:seed
```

The committed migration creates tables, indexes, foreign keys, and database CHECK constraints. Seeding verifies database connectivity; registration creates nine private default categories for each new user. No demo account or sample expenses are inserted.

Apply migrations to the test database as well:

```sh
npm run db:migrate:test
```

To create future migrations during development: `npm exec -w server -- prisma migrate dev --name describe_change`. This requires permission to create a shadow database, or a separately configured shadow database. Applying the committed migrations does not require that permission.

## Run

Start both applications:

```sh
npm run dev
```

Open **http://localhost:5173** and register an account. The API runs at **http://localhost:4000/api**.

Or start each in a separate terminal:

```sh
npm run dev:server
npm run dev:client
```

## Verify

```sh
npm run typecheck
npm run lint
npm test
npm run build
```

Backend tests exercise real PostgreSQL registration, login/logout, protected routes, complete expense CRUD, validation, cross-user access, budgets, and dashboard aggregates. They require `TEST_DATABASE_URL` (otherwise integration tests explicitly skip), create random test users, and clean up their own records. Configure and migrate `TEST_DATABASE_URL` first. Unit tests check password hashing, validation, month boundaries, and budget arithmetic. Frontend tests cover currency conversion, validation, and important UI behavior.

```sh
npm run test -w server
npm run test -w client
```

## Production

```sh
npm ci
npm run prisma:generate
npm run prisma:migrate
npm run build
NODE_ENV=production npm run start -w server
```

The production Express server serves `client/dist` and handles React deep links, so the frontend and API share one origin. Build both workspaces before starting. Set `CLIENT_ORIGIN` to the exact HTTPS site origin; on Render it defaults automatically to `RENDER_EXTERNAL_URL`. Production cookies require HTTPS. `server/dist` contains the compiled backend. Keep PostgreSQL private and provide environment variables securely.

## Free deployment: Render + Neon

The repository includes `render.yaml` for one **Free** Render web service. It creates no Render database or paid resources. PostgreSQL is hosted separately on Neon's Free plan.

1. Sign in at https://console.neon.tech and create a project on the **Free** plan. Choose a region close to your Render service. In **Connect**, copy the PostgreSQL connection string. For this small single-instance deployment, use the direct (non-pooled) connection so the same URL works for Prisma migrations and API requests. Keep the provided `sslmode=require` parameter. The URL contains a password; enter it only in Render's secret environment settings, never GitHub or chat.
2. Sign in at https://dashboard.render.com with GitHub and grant access to `sourabhAgithub/Daily-Expense-Tracker`.
3. Select **New → Blueprint**, select this repository and the `main` branch, and use the root `render.yaml` file. Confirm the service plan is **Free**.
4. When prompted for `DATABASE_URL`, paste the Neon connection string and deploy. The build installs dependencies, generates Prisma, and builds both applications. The start command applies committed migrations before starting Express. Startup migrations are used because Render Free does not offer a pre-deploy command.
5. Open the HTTPS `onrender.com` URL shown by Render and register an account. No `CLIENT_ORIGIN` setting is needed for the default Render domain. If adding a custom domain later, set `CLIENT_ORIGIN` to that exact HTTPS origin without a trailing slash.
6. Verify registration/login, refresh `/expenses`, add an expense, and check the dashboard. `/api/health` should return `{ "data": { "status": "ok" } }`.

If you prefer **New → Web Service**, use these settings:

| Setting        | Value                                                              |
| -------------- | ------------------------------------------------------------------ |
| Repository     | `sourabhAgithub/Daily-Expense-Tracker`                             |
| Branch         | `main`                                                             |
| Root directory | Leave blank                                                        |
| Runtime        | Node                                                               |
| Plan           | Free                                                               |
| Build command  | `npm ci --include=dev && npm run prisma:generate && npm run build` |
| Start command  | `npm run prisma:migrate && npm run start`                          |
| Health check   | `/api/health`                                                      |
| Environment    | `NODE_ENV=production`, `NODE_VERSION=24`, secret `DATABASE_URL`    |

Render supplies `PORT` and `RENDER_EXTERNAL_URL`. The app trusts Render's nearest reverse proxy for client IP rate limiting. Do not set `RENDER=true` on a server directly exposed without that proxy.

Free services have usage limits and sleep after inactivity; the first visit can be slow. Local development data is not transferred to Neon. Keep backups of any important data. See [Render free-tier limits](https://render.com/docs/free), [Blueprint configuration](https://render.com/docs/blueprint-spec), and [Neon plans](https://neon.com/pricing).

## Structure

```text
client/src/
  components/   navigation, reusable UI, chart components
  hooks/        authentication and loading state
  pages/        authentication, dashboard, expenses, budgets, categories, analytics
  services/     centralized API client
  types/        API contracts
  utils/        money and date helpers
server/
  prisma/       schema, committed SQL migration, seed
  src/
    config/     environment and Prisma client
    middleware/ session authentication
    routes/     auth, resource, dashboard HTTP handlers
    services/   ownership helpers, serialization, budget calculations
    utils/      password/session cryptography and HTTP errors
    validation/ Zod schemas
    app.ts      middleware, routing, centralized errors
    index.ts    server lifecycle
  test/         unit and real-database integration tests
```

## Data model

- **User** owns sessions, expenses, categories, and budgets; email is unique and normalized.
- **Session** stores only a SHA-256 digest of a random opaque cookie token and an expiry. Logout revokes it immediately.
- **Category** belongs to one user. Registration copies default categories into that user's account; custom categories have the same ownership guarantees. Names are unique within each user.
- **Expense** references its user and category, with composite foreign keys enforcing matching ownership. Amounts use PostgreSQL integer minor units, and expense dates use PostgreSQL `date`.
- **Budget** belongs to a user. New and edited budgets are monthly overall limits, unique per user/month. Spending totals all expenses in that calendar month. Period columns remain for migration compatibility. Previously saved category and non-monthly budgets are preserved under “Previous budgets”, cannot be edited or converted, and are excluded from dashboard calculations. They can be explicitly deleted.

Amounts are integer paise (`amountCents` in the API), avoiding floating-point money arithmetic. A single amount must be positive and at most 100,000,000 paise (₹10 lakh). Budget percentages may exceed 100%; remaining amounts may be negative. An absent overall budget is returned as `null`. Dates are calendar dates; the browser supplies local today to dashboard queries.

## REST API

Success responses use `{ "data": ... }`; errors use `{ "error": { "message": "...", "details": ... } }`. All mutation requests require an `Origin` header matching `CLIENT_ORIGIN`; browsers supply it automatically. Use credentials/cookies when making API requests.

| Method             | Endpoint                                        | Purpose                                            |
| ------------------ | ----------------------------------------------- | -------------------------------------------------- |
| POST               | `/api/auth/register`                            | Register (`name`, `email`, `password`) and sign in |
| POST               | `/api/auth/login`                               | Sign in with email/password                        |
| POST               | `/api/auth/logout`                              | Revoke session                                     |
| GET                | `/api/auth/me`                                  | Current user                                       |
| GET                | `/api/expenses`                                 | Search, filter, sort, paginate owned expenses      |
| POST               | `/api/expenses`                                 | Create expense                                     |
| GET / PUT / DELETE | `/api/expenses/:id`                             | Read, replace, delete owned expense                |
| GET / POST         | `/api/categories`                               | List owned categories / create custom category     |
| GET                | `/api/budgets?month=YYYY-MM`                    | Budgets including actual spending                  |
| PUT                | `/api/budgets`                                  | Create/update a monthly overall budget             |
| DELETE             | `/api/budgets/:id`                              | Delete owned budget                                |
| GET                | `/api/dashboard?month=YYYY-MM&today=YYYY-MM-DD` | Summary and analytics, including 12-month trends   |
| GET                | `/api/health`                                   | Server liveness                                    |

Expense filters: `search`, `categoryId`, inclusive `from` and `to`, `page`, `limit`, and `sort` (`date_desc`, `date_asc`, `amount_desc`, `amount_asc`). Expense writes accept `amountCents`, `categoryId`, `description`, `expenseDate`, `paymentMethod`, and optional `notes`. Payment methods: `CASH`, `CARD`, `BANK_TRANSFER`, `UPI`, `OTHER`. Budget writes accept `month` (`YYYY-MM`), `amountCents`, and optional `id` to edit an owned monthly budget. Saving the same month without `id` updates its limit. The API rejects non-monthly periods and non-null categories. The budget list includes previous records overlapping the selected month for reference; dashboard summaries and comparisons include only the monthly overall budget. Remaining budget = monthly limit − all spending dated in that month. Apply migrations with `npm run prisma:migrate` before starting the updated server. The already-created period migration is retained unchanged so databases that applied it remain compatible; this monthly-only change requires no additional migration.

Security includes scrypt password hashing with per-password salts, random session cookies, hashed database tokens, HttpOnly/SameSite cookies (Secure in production), mutation origin checks, auth rate limiting, Helmet headers, restricted CORS, Zod validation, parameterized database operations, ownership-scoped queries, and database-level ownership constraints. Sessions expire; expired records can be periodically removed by an operational cleanup job.

## Browser verification

With the development database migrated, install Chromium once and run the browser workflow:

```sh
npx playwright install chromium
npm run test:e2e
```

Alternatively, use an installed Google Chrome: `PLAYWRIGHT_CHANNEL=chrome npm run test:e2e`. The test starts the development servers if needed, verifies registration, persistent login, custom categories, expense creation/edit/search/delete, budget arithmetic, charts, mobile layout/navigation, and logout/login. It uses a unique temporary account in the development database and deletes that account afterward. It never modifies existing accounts. Screenshots and failure traces go to ignored `test-results/`.

The dependency lockfile includes a patched `deepmerge-ts` override for Prisma's configuration dependency. Prisma generation, migration application, schema drift checks, and tests have been verified with the override.

### Guest mode

The login page offers **Continue as guest**. Expenses, custom categories, monthly budgets, and derived analytics use a separate `daybook:guest-data:v1` localStorage record. No guest records or accounts are created in PostgreSQL, and the guest adapter never sends API requests. The active guest mode uses sessionStorage, survives refresh in that tab, and ends with **Exit guest mode and sign in**. Guest data remains available when returning as a guest in the same browser; clearing site storage removes it. It does not sync between devices or merge into an account on sign-in. Saved account data still requires the existing server authentication. Browser storage must be enabled; failed storage writes show an error rather than silently losing data or falling back to the backend.

### Analytics comparisons

Analytics compares the selected month with the previous month. Past months use full calendar months. The current month uses matching elapsed days in both months; if the previous month is shorter, both ranges stop at its last day. Exact date ranges are displayed. Future months have no comparison, and a zero previous total shows no percentage rather than dividing by zero. Signed-in comparisons are calculated by the backend from owner-scoped expense aggregates; guest comparisons use only local data. Category links open expense history with the selected category and calendar-month date range, preserved in the URL. The budget-progress card shows monthly spending, limit, remaining/over-budget amounts and an action to add or edit the budget.

### Password recovery and account security

Registration shows a randomly generated recovery code once. Save it outside the app, preferably in a password manager. Only its SHA-256 hash is stored in PostgreSQL; plaintext is held briefly in browser memory and never in localStorage.

Existing users see an enrollment notice and can open **Account security** to generate a code after confirming their current password. That page also supports changing a password or replacing a code, verified by either the current password or the current recovery code. Codes are random, not derived from passwords or chosen by users.

**Forgot password?** opens `/forgot-password`, where users enter their account email, saved code and new password. Password changes and resets keep the existing recovery code valid. Only an explicit generate/replace-code request changes it. Password changes and code-based verification revoke all sessions. Code replacement is atomic and invalidates the previous code; password resets may reuse the saved code. Authentication errors are generic and recovery endpoints are rate limited. This proves possession of a secret; it does not verify ownership of the email address.

If both password and code are lost, there is no self-service recovery. Users who refresh before saving can generate another code using their password. A lost response during password recovery does not change the saved recovery code.

No email provider, API key or custom domain is needed. This feature introduces no paid service. Apply `npm run prisma:migrate` before running the updated server (Render's configured start command already does this). Migration `20260926010000_recovery_codes` replaces the old email-token table; existing accounts and expense data are preserved, and old email reset links stop working. Existing users must enroll while they still remember their password. Remove any obsolete `RESEND_API_KEY` / `RESET_EMAIL_FROM` deployment settings.

| Method | Endpoint                    | Purpose                                           |
| ------ | --------------------------- | ------------------------------------------------- |
| GET    | `/api/auth/recovery-code`   | Signed-in enrollment status only                  |
| POST   | `/api/auth/recovery-code`   | Generate/replace code with password or code proof |
| POST   | `/api/auth/change-password` | Change password with password or code proof       |
| POST   | `/api/auth/reset-password`  | Public recovery with email, code and new password |

Run `npm run test -w server` for database-backed verification (including code persistence, explicit replacement, legacy enrollment, isolation and session revocation), `npm run test -w client` for form checks, and `PLAYWRIGHT_CHANNEL=chrome npm run test:e2e` for browser workflows.

### Appearance

Use the theme button at the top of any page to cycle through Light mode, Custom mode, and Dark mode. The button displays the active mode: Light uses light surfaces, Custom uses forest green, and Dark uses neutral black. Clicking cycles to the next mode. Light mode is the default. The preference is saved in this browser (including guest mode), applies to charts and dialogs, and does not change account data.

### Category icons

Category creation includes a compact color input and a predefined icon picker on the same row. Sixteen icons are available; selections appear on category cards and expense rows. Signed-in selections persist in PostgreSQL; guest selections stay in localStorage. Existing categories default to General, while existing default categories receive matching icons. Apply `npm run prisma:migrate` before starting the updated server; migration `20260927010000_category_icons` adds the validated icon identifier. Category POST requests may include `icon`; omitting it uses `tags`.

Custom categories are labelled **Custom** and support `PUT /api/categories/:id` (name, color, icon) and `DELETE /api/categories/:id`. Default categories are labelled **Default** and are immutable through these APIs. Only the owner can change a category. Deletion returns 409 while expenses or budgets reference the category, so no history is silently deleted. Guest mode enforces the same restrictions and updates cached category details on linked expenses when renamed.
