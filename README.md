# Business Owner Dashboard — The Bookkeepers Marketplace

The business owner app of The Bookkeepers Marketplace. Owners apply, get
AI-matched with vetted bookkeepers, run interviews, sign contracts, pay the 10%
platform fee, message their bookkeeper and leave reviews.

It is one of four apps that share the NestJS API (`theresamccoy_backend_nestjs`):

| App                  | Port |
| -------------------- | ---- |
| Marketing website    | 3000 |
| **Owner dashboard**  | 3001 |
| Bookkeeper dashboard | 3002 |
| Admin dashboard      | 3003 |
| API (`/api/v1`)      | 5001 |

Only accounts with the `business` role can sign in. Bookkeeper and admin
accounts are sent back to the login page with `?error=AccessDenied`.

---

## Getting started

**Requirements:** Node.js **22.22.x** and npm **10.9.x** (`nvm use` reads `.nvmrc`).
`.npmrc` sets `engine-strict=true`, so installs fail on other Node versions on
purpose. The **API must be running** on `NEXT_PUBLIC_API_URL`, with
`http://localhost:3001` in its `CORS_ORIGIN`.

```bash
nvm use                           # Node 22.22.2 (see .nvmrc)
npm ci                            # lifecycle scripts are disabled by .npmrc
cp example.env.local .env.local   # then fill in the values below
npm run dev                       # http://localhost:3001
```

Use `localhost` everywhere (not `127.0.0.1`): the API's refresh cookie is
host-specific. To try the owner flow, sign up as a **business** on the website
(or `/signup` here), enter the 6-digit email code (printed in the API's log in
development when SMTP is not configured), then complete the application at
`/apply`. An admin must approve it before matching unlocks.

### Environment variables

| Variable                             | Purpose                                                                                               |
| ------------------------------------ | ----------------------------------------------------------------------------------------------------- |
| `NEXT_PUBLIC_API_URL`                | API base, e.g. `http://localhost:5001/api/v1`. Must be HTTPS in production.                           |
| `NEXTAUTH_SECRET`                    | A unique secret per environment (`openssl rand -hex 32`).                                             |
| `NEXTAUTH_URL`                       | This app's URL (`http://localhost:3001` locally).                                                     |
| `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` | Stripe publishable key from the same account as the API's `STRIPE_SECRET_KEY`.                        |
| `NEXT_PUBLIC_WEBSITE_URL`            | Marketing website URL.                                                                                |
| `NEXT_PUBLIC_*_DASHBOARD_URL`        | Per-role app URLs, used to hand a new account to the app for its role.                                |
| `NEXT_PUBLIC_RECAPTCHA_SITE_KEY`     | reCAPTCHA v3 site key, used when submitting the application. Empty locally; required in production.   |
| `NEXT_PUBLIC_MEDIA_URL`              | Origin serving uploaded photos/logos (the API's `AWS_PUBLIC_BASE_URL`) so `next/image` may load them. |

> `npm run build && npm start` runs in production mode, which requires an HTTPS
> API URL and secure (`__Secure-`) cookies. Use `npm run dev` for local
> testing over plain HTTP.

---

## Authentication and sessions

- Only the `business` role can hold a session here. Sign up (`/signup`) emails a
  6-digit code; `/verify-email?mode=signup` confirms it and signs the user in. An
  unverified account that tries to sign in is routed to the same screen.
- **Sessions refresh silently.** The API's refresh token is captured server-side at
  login and stored only inside NextAuth's encrypted cookie (never in the
  browser-readable session). `src/lib/backend-session.ts` renews the access token
  shortly before it expires; if the refresh is rejected the session ends.
- Cookies are named per app (`tbm-owner.*`) so the four apps don't overwrite each
  other's sessions on `localhost`.
- The dashboard header has a **notifications bell** (unread count, mark as read),
  polled every 30 seconds.

---

## Owner journey and API mapping

| Route                               | Screen (Figma)                             | API                                                                                                                                                                               |
| ----------------------------------- | ------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/login`, `/signup`, recovery pages | Auth                                       | `POST /auth/login`, `/auth/register`, `/auth/verify-email`, `/auth/forgot-password`, `/auth/verify`, `/auth/reset-password`                                                       |
| `/apply`                            | Business Owner Application                 | `POST /businesswoner`                                                                                                                                                             |
| `/dashboard`                        | Dashboard Overview                         | `GET /dashboard/business`, `GET /match-bookkeepers?limit=1`, `GET /engagement`                                                                                                    |
| `/dashboard/matches`                | Matched Bookkeepers (project card)         | `GET /businesswoner/profile/me`, `GET /match-bookkeepers`                                                                                                                         |
| `/dashboard/matches/bookkeepers`    | AI Matched Bookkeepers                     | `GET /match-bookkeepers?searchTerm=&page=&limit=5`, `POST /request/:bookkeeperId`                                                                                                 |
| `/dashboard/matches/[id]`           | View Candidate                             | `GET /bookkeeper/:id`, `GET /reviews/user/:userId`                                                                                                                                |
| `/dashboard/requests?tab=`          | Requests / Contract Signing / Meeting Link | `GET /request/my-requests`, `GET /engagement`, `POST /engagement/:id/sign`, `GET /meeting-schedule/my-schedules`, `PATCH /meeting-schedule/:id/status`                            |
| `/dashboard/contracts`              | Contracts                                  | `GET /engagement`                                                                                                                                                                 |
| `/dashboard/contracts/[id]`         | Contract Signing Details                   | `GET /engagement/:id`, `POST /engagement/:id/sign`, `POST /engagement/:id/decline`, `PATCH /engagement/:id/complete`                                                              |
| `/dashboard/payments`               | Payments                                   | `POST /engagement/:id/payment` + Stripe `PaymentElement`. The API's Stripe webhook activates the engagement.                                                                      |
| `/dashboard/messages?thread=`       | Messages                                   | `GET /engagement/messages/inbox`, `GET /engagement/inbox/me`, `GET/POST /engagement/:id/messages`, `PATCH /engagement/:id/messages/read`, `GET/POST /engagement/support/messages` |
| `/dashboard/reviews`                | Reviews                                    | `GET /engagement` (completed), `GET /reviews/me`                                                                                                                                  |
| `/dashboard/reviews/[engagementId]` | Review form                                | `GET /engagement/:id`, `POST /reviews`                                                                                                                                            |
| `/dashboard/contracts/[id]` (active/completed) | Project workspace: milestones + shared files | `PATCH/POST/DELETE /engagement/:id/milestones`, `GET/POST /documents?engagementId=` |
| `/dashboard/reviews` (check-ins) | 30-day / 90-day check-in reviews with per-dimension ratings | `GET /reviews/due`, `POST /reviews` `{ cycle, ratings }` |
| `/dashboard/shortlist` | Saved bookkeepers + side-by-side comparison (up to 3) | `GET/POST/DELETE /shortlist/:bookkeeperId`, `GET /bookkeeper/:id` |
| `/dashboard/documents` | Document vault | `GET/POST /documents`, `POST /documents/:id/versions`, `GET /documents/:id/download`, `DELETE /documents/:id` |
| `/dashboard/disputes` | Report a project problem and follow it | `POST /disputes`, `GET /disputes/me`, `GET /disputes/:id`, `POST /disputes/:id/messages` |
| `/dashboard/settings?tab=`          | Settings (Profile / Password)              | `GET/PATCH /businesswoner/profile/me`, `GET/PUT /user/profile` (multipart logo), `POST /auth/change-password`                                                                     |

Hiring features need an **approved** application: the API answers 403 on
matching until an admin approves it. `ApplicationGate` shows the next step
instead (apply, under review, or contact support).

Contract lifecycle:
`contacted → bookkeeper_signed → awaiting_payment → active → completed` (or `cancelled`).
The owner signs after the bookkeeper. Payment unlocks messaging and contact
details. Reviews unlock once the engagement is completed.

### Known API limitations

- Contracts are signed with a typed legal name (`POST /engagement/:id/sign`). The API has no DocuSign or signature-file upload yet.
- Logo uploads and other files need the API's S3 settings (`AWS_BUCKET_NAME` and the related variables).
- Payments need `STRIPE_SECRET_KEY` and `STRIPE_WEBHOOK_SECRET` on the API and `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` here. Without them the Payments page explains that online payments aren't configured.
- Messaging has no websocket API, so open threads poll every 5 seconds and the inbox every 15.
- There is no "reviews I wrote" endpoint for the final review, so this browser remembers which final reviews were submitted (localStorage). Check-ins use `GET /reviews/due`, which is authoritative.
- Subscription plan checkout (`GET /subscribe`, `POST /payment/:subscribeId`) has no screen yet; the platform fee per contract is the main payment flow.

---

## Project structure

```
src/
├── app/
│   ├── (auth)/            # login, signup, verify-email, password recovery
│   ├── (onboarding)/apply # Business Owner Application (no sidebar)
│   ├── (dashboard)/dashboard/…  # dashboard routes (shell + sidebar)
│   └── api/auth/[...nextauth]   # NextAuth: business-role credentials session
├── components/
│   ├── layout/            # shell, sidebar, header, logo, mask icons
│   ├── shared/            # pagination, search, avatar, query states, ApplicationGate
│   └── ui/                # shadcn/Radix primitives
├── features/<feature>/    # api.ts (TanStack Query hooks), utils.ts (+ tests), components/
├── lib/                   # http (envelope helpers), api (axios), format, query-keys
├── types/domain.ts        # API resource types
└── proxy.ts               # route protection + CSP (allows Stripe.js)
```

Each feature (`overview`, `onboarding`, `matches`, `requests`, `contracts`,
`payments`, `messages`, `reviews`, `settings`, `notifications`, `account`) keeps its API calls in
`api.ts` and its pure logic, with unit tests, in `utils.ts` / `schema.ts`.

---

## 🛠️ Developer Tooling

### ESLint

Configured in `eslint.config.mjs`. Extends `eslint-config-next`.

```bash
npm run lint
```

### Prettier

Config in `.prettierrc`. Auto-formats on commit via lint-staged.

```bash
# Format all files manually
npx prettier --write .
```

### Husky + Lint-staged

Pre-commit hooks auto-run linting on staged files before every commit.

Config in `.lintstagedrc.json` and `.lintstagedrc`.

### Jest

Security tests live in `src/tests/`; feature tests sit next to the code they cover (`src/features/**/*.test.ts(x)`).

```bash
npm run test         # Run all tests once
npm run test:watch   # Run tests in watch mode
```

### TypeScript Type Checking

```bash
npm run type-check   # Runs tsc --noEmit
```

---

## 📜 Scripts Reference

| Script      | Command              | Description                          |
| ----------- | -------------------- | ------------------------------------ |
| Development | `npm run dev`        | Start the dev server with Webpack    |
| Build       | `npm run build`      | Create an optimized production build |
| Start       | `npm run start`      | Start the production server          |
| Lint        | `npm run lint`       | Run ESLint                           |
| Test        | `npm run test`       | Run Jest tests                       |
| Test Watch  | `npm run test:watch` | Run tests in watch mode              |
| Type Check  | `npm run type-check` | TypeScript type validation           |
| Commit      | `npm run commit`     | Interactive commit with Commitizen   |

---

## 📝 Commit Convention

This project enforces **Conventional Commits** via `Commitlint`. Every commit message must follow the format:

```
<type>: <subject>
```

### Allowed Types

| Type       | When to Use                               |
| ---------- | ----------------------------------------- |
| `feat`     | A new feature                             |
| `fix`      | A bug fix                                 |
| `docs`     | Documentation changes only                |
| `style`    | Code style / formatting (no logic change) |
| `refactor` | Code refactoring (no feature or bug fix)  |
| `test`     | Adding or updating tests                  |
| `build`    | Build system or dependency changes        |
| `chore`    | Maintenance tasks                         |
| `ci`       | CI/CD configuration changes               |
| `perf`     | Performance improvements                  |
| `revert`   | Reverting a previous commit               |
| `security` | Security-related changes                  |

### Examples

```bash
feat: add user profile page
fix: resolve token expiry loop on 401
docs: update environment variable guide
refactor: extract api calls into feature module
```

### Using Commitizen (Interactive)

```bash
npm run commit
```

This launches an interactive CLI to guide you through writing a valid commit message.

---

## Security and dependency maintenance

Read [SECURITY.md](SECURITY.md) for the threat model, verification evidence,
remaining development-tool advisory, and deployment requirements.

Use `nvm use` and `npm ci --ignore-scripts` for reproducible installs. Dependency
lifecycle scripts are blocked in `.npmrc`; no dependency scripts are approved.
To install the reviewed local Git hooks explicitly, run `npm run prepare`.

Run `npm run security:audit` and `npm run security:signatures` before releases.
The GitHub Actions workflow also runs the frozen install, checks, and build.
