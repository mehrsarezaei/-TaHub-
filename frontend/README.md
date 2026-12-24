# TAHub Frontend

This is the frontend of the TAHub monorepo. The backend and shared project requirements are documented in the [root README](../README.md).

## Second presentation • 2026-12-19

| Goal | Start in frontend | Auth and courses |
|---|---|---|
| Preview screens | `npm run dev` with default settings | Static samples, no session |
| Rehearse classroom roles | `npm run dev:mock` | Temporary HTTP service, shared offerings, isolated browser sessions |
| Verify Django auth | `NEXT_PUBLIC_AUTH_MODE=api` in .env.local, then `npm run dev` | Django auth, majors and WT-011 course endpoints |

Stop the previous server before switching. See the [rehearsal record](../docs/planning/presentation-2-rehearsal.md) and [Django handoff](../docs/api/frontend-integration.md). The static preview sections below describe default mode.

## Stack

- Next.js App Router, React, TypeScript
- Tailwind CSS and shadcn/ui (Radix Nova)
- Persian-first interface with an RTL root layout

## Local development

From the repository root:

```bash
cd frontend
npm ci
npm run dev
```

Open http://localhost:3000 (login: `/login`; dashboard: `/dashboard`).

Quality checks:

```bash
npm run lint
npm run build
npm run test:api
npm run test:mock
```

## API transport (WT-005.04)

In the frontend directory, copy `.env.example` to `.env.local` (Windows CMD: `copy .env.example .env.local`). Restart the dev server after editing it. The example uses the draft API base `http://127.0.0.1:8000/api/v1/`; confirm the actual backend address with the team. Never put secrets in NEXT_PUBLIC variables.

`src/lib/api/client.ts` provides JSON requests, typed results (204 returns undefined), stable error codes, HTTP status, optional cancellation and an optional CSRF token header. It includes browser credentials and disables caching. It does not obtain CSRF tokens, forward server-side session cookies or implement authentication. The session module handles CSRF and same-origin requests.

The API test script uses Node's built-in test runner and the existing TypeScript dependency, with mocked fetch; it does not contact Django.

## WT-009 auth integration (frontend only)

Default preview keeps the demo available offline. In frontend/.env.local set NEXT_PUBLIC_AUTH_MODE=api and restart npm run dev for API mode. Use http://localhost:3000/login. Next dev forwards /api/v1/ to Django on 127.0.0.1:8000. Auth always uses the browser origin, ignoring NEXT_PUBLIC_API_URL. Confirm Django accepts the development host and trusted frontend origin with the backend owner. Production requires a same-origin reverse proxy and API mode at build time.

Smoke check: fetch majors, register or sign in, verify CSRF renewal and /auth/me/, refresh the dashboard, test student denial of /courses/new, then sign out and revisit the dashboard. Verify the actual server rejects unauthorized operations separately. The client gate only controls display. All course data and course submissions remain previews pending the P1 contract. Do not rely on UI filtering for access control.

## Preview mode and previous milestones

- The authentication forms are implemented as UI-only flows; the dashboard still uses mock data.
- Login displays an integration-pending notice and does not authenticate or redirect. The mock dashboard is not protected.
- The HTML document defaults to `lang="fa"` and `dir="rtl"`. shadcn's component generator is configured for RTL; the sidebar border uses a direction-aware logical utility.
- Existing UI components still require a detailed Figma review and Persian visual QA.
- The `next-intl` dictionaries in `messages/fa.json` and `messages/en.json` use the Asia/Tehran time zone. See [WT-S02](#wt-s02).
- Preview mode skips network authentication and role checks. Do not treat the mock dashboard as protected.
- Yekan Regular is configured; font redistribution permission and weight rendering remain to be verified.

## Typography

- The UI uses the Yekan regular webfont. The existing file is tracked at `frontend/public/fonts/yekan-regular.woff`; the global stylesheet loads it with `font-display: swap`. Only the regular weight is bundled; heavier weights are synthesized. Redistribution permission is unverified and must be resolved before merge; do not add further font files without a verified license.

## Authentication UI (WT-009)

- The login screen uses a responsive split layout: a navy feature panel with floating preview cards on the inline-start side and a white sign-in card on a subtle dotted surface on the inline-end side.
- Visual palette: navy `#24384D`, blue `#356AE6`, orange `#F08B3E`, and cool neutral surfaces. Yekan remains the global Persian font.
- Added staged entrance, floating-card and ambient-orb animations, with `prefers-reduced-motion` support. The original Persian tagline is emphasized with a dimensional orange extruded-text treatment. Hover and focus states remain usable without animation.
- In static preview, the page displays an explicit integration-pending notice and never redirects to the mock dashboard.
- Student and professor registration pages exist with preliminary local validation and shared page-entry motion. API mode posts to the agreed registration endpoints. Live verification is pending.
- The auth layout, login and both registration pages use the `next-intl` Persian and English dictionaries.

## WT-005 implementation notes

- `WT-005.01`: Next.js + TypeScript scaffold exists.
- `WT-005.02`: shadcn/ui and Tailwind configuration exist.
- `WT-005.03`: base Persian HTML/RTL and RTL generator setting prepared on `feature/WT-005-rtl-foundation`; translation infrastructure is implemented; post-change lint/build passed locally on d8d73fa per frontend lead.
- `WT-005.04`: layout and API base URL/client prepared; lint/build passed on a821f50; mocked transport tests passed on ff7cc80; real integration pending.
- `WT-005.05`: local lint/build passed on a821f50 (2026-12-17), including TypeScript and six static pages; final local lint/build and all eight mocked API scenarios passed on ff7cc80 (9/9 including parent test); working tree clean and .env.local ignored. WT-005 merged in fe263cc.

See [WT-005 in the project plan](../docs/planning/work-tasks-p0-p1.md) and the [Figma review checklist](../docs/prototype/prototype-review-checklist.md).

## WT-009 progress and verification

- WT-009.01 and .02: UI forms implemented, with Persian/English dictionaries, logical positioning, bidirectional placeholders, localized field errors, first-invalid-field focus, and password visibility controls. Student registration normalizes Persian/Arabic digits; 4–20 digits is a preliminary check, not the backend's configurable policy.
- Accessibility refinements include keyboard focus, larger toggle targets, hint contrast, narrow-screen spacing and reduced-motion CSS.
- Evidence: build succeeded on 529788e (eight generated static pages, including both registration routes). Translation checks were reported successful; the frontend lead confirmed placeholder corrections, validation scenarios and seven manual responsive/keyboard/readability checks. Final local logs on 4754b77 confirm ESLint, production build and TypeScript success, 8/8 static generation, 9/9 mocked API transport tests (zero failures), clean synchronized branch, dev server ready and student registration HTTP 200. No independent browser audit was performed.
- Frontend lead confirmed English/LTR rendering (temporary locale and dictionary switch) and reduced-motion browser checks on 2026-12-18. These are user-reported checks, not an independent browser audit. Font redistribution permission and weight review are deferred; Figma review is outside the current UI work. Resolve font permission before public redistribution.
- WT-009.03–.06 still require live backend verification. The local mock exercises the client only.
- WT-009 remains In Progress; UI completion is not authentication acceptance.


## WT-011.05 early UI preview

- Dashboard links to both demo flows, not a role selector or authenticated dashboard.
- `/courses` shows sample offerings and local search. `/courses/[id]` renders only public metadata; join form is shown only when enrollment is open. Try `/courses/demo-1` (open) and `/courses/demo-2` (closed).
- `/courses/new` selects a reference course and displays a read-only sample current term, consistent with the planned `POST /offerings/` payload.
- In static preview, form submissions perform local checks only. They neither call APIs nor create data or validate/generate join codes. No secret codes are embedded in fixtures.
- Both translation dictionaries are supplied; Persian remains the default.
- Backend integration, authorization, real data/search, and WT-011 acceptance tests remain pending. Do not mark WT-011.05 complete until the real endpoints are wired and verified. Verify lint, build, API transport tests and mobile/RTL rendering locally.

## My courses preview (WT-016.02)

Open `/my-courses` from desktop or mobile navigation. In static preview, switch between sample student and professor views. The current term is selected initially. Try 1404-2 for archived offerings and 1404-1 for an empty list. All terms resets the filter. Cards summarize existing memberships or teaching assignments without linking to a non-member join form. The switch is only a preview control and is hidden in API mode. Replace sample data with authenticated `GET /my/offerings/` and derive the role from the session during integration.

## Local authentication rehearsal

Stop any running Next dev server. Run `npm run dev:mock` from frontend and use the printed 127.0.0.1 address with /login. No .env changes or Django installation are needed. This command starts a loopback-only temporary API and Next dev. Use only fictional credentials. Avoid running two Next instances in the same directory.

- Student: 40312345678. Professor: demo.prof. Both demo passwords: DemoOnly123!
- Register a new student using a different number or a professor using DEMO123456 (once per process).
- Refresh after signing in, check the account name and role, sign out, then open /dashboard to confirm redirection. Try a wrong password and a duplicate number.
- Ctrl+C clears all mock accounts and resets the invitation on restart. Normal npm run dev uses your configured mode again.
- Run npm run test:mock for HTTP checks. This mock approximates registration validation and session behavior. It cannot verify Django policy, authorization or database persistence.

### Course rehearsal (dev:mock only)

Use two isolated browser profiles on the same local origin. As demo.prof, open /courses/new and create an offering. Save the code before opening the roster. In a separate student session open /courses, select the offering and enter its code. Refresh /my-courses, then refresh the professor roster. The student and other professors cannot read that roster. The list starts empty on each restart. No enrollment survives a mock server restart.

The mock shares the admin catalog and active term with the course screens. Course data resets when the process stops. The Django integration for the original WT-011 flow remains available in API mode. New classroom management controls are gated by development mock mode until the related server contracts are verified.


## WT-014

Run `npm run dev:mock` from `frontend/`. Sign in at `/login` with the fictional local account `demo.admin` and password `DemoOnly123!`. Open **مدیریت آموزشی** or visit `/admin`. The current session determines navigation and access. Restarting the mock clears changes. Never use real credentials or contact details here.

- Create a term such as `4052`, activate it and check that only one term is current.
- Add or rename a major and edit the student number rules. Try an inverted year range. The mock enforces the saved rules on new registrations.
- Create a course, edit its name and try a duplicate code.
- Issue an invitation and copy the code before dismissing it. Only the last four characters appear in the list. Revoke an active invitation or use it once in a separate professor registration session.
- Sign in as a student or professor and verify direct access is denied.

Run `npm run test:mock` and `npm run test:api`. The admin interface uses the same-origin v1 client with CSRF. WT-013 still needs to confirm response shapes (including invite status names and pagination) and permissions against Django. The course rehearsal now consumes this catalog.


## WT-016 / WT-019 / WT-021 / WT-023

Start a fresh `npm run dev:mock` and use separate browser profiles on the same origin. All accounts below use the local-only password `DemoOnly123!`.

1. Sign in as `demo.prof`, create a course offering at `/courses/new` and open its details. Rotating or closing the join code invalidates the previous one. Cancellation freezes writes. Restoring a current offering generates a new code.
2. Open the numeric course URL as a guest. After entering a code, choose login or student signup. Only the numeric course ID is carried to the authentication page. Re-enter the code as a student to confirm joining. The seeded student is `40312345678`.
3. As the instructor, paste up to 500 numbers separated by whitespace or commas. Try an existing member, an unregistered number and an invalid value. Pending entries are processed after signup. Removing a student blocks joining with a code until the instructor restores access.
4. Publish an announcement, add grouped HTTP(S) resources and set an HTTPS group URL on t.me or telegram.me. Refresh the student's page to see updates. Leaving the course or losing active membership removes content access on the next read.
5. Sign in as `demo.admin`, create and activate term 4052. Return to `/courses/new` as the original instructor and repeat a previous course. Only checked resources are copied. The old course remains read-only.

### Creating an offering as an administrator

In the mock dashboard, sign in as `demo.admin`. Choose the delegated offering card and enter professor ID `2` for `demo.prof`. Pick a catalog course that this instructor has not yet offered in the current term. The response names the owning professor. In another browser session, verify the offering under the professor's **My courses**. A student ID or an unknown ID should produce a validation error.

The form sends a numeric `professor_id` only for an administrator. The current contract does not define a professor directory for this form. The seeded ID hint appears only in the development mock. Verify delegated creation against Django before closing WT-016.

### Browser regression

Use a **fresh** mock server at `http://127.0.0.1:3000` with no existing offerings. The test creates temporary records and changes the active term. In a separate terminal with Python 3 and Playwright installed, run `python tests/classroom_smoke.py`. The script uses system Chromium if available or Playwright Chromium (`python -m playwright install chromium`). Restart the mock before each run. These tools are optional and are not runtime dependencies.

### Integration checklist

- Confirm the five class-list response keys (`enrolled`, `already`, `pending`, `rejected`, `invalid`), membership IDs, status transitions and pending pagination.
- Verify timestamps, group URL validation, resource response envelopes and repeatable offering shapes. Confirm how admins retrieve existing join codes privately. Public metadata and course listings must never return a code.
- Confirm TA permission flags with the backend before enabling delegated controls. Exercise concurrent operations, rate limits, permission failures and persistence against Django/PostgreSQL before enabling the mock-only features in API mode.


### Responsive and keyboard checks

After `python tests/classroom_smoke.py` succeeds, keep the same mock server running and run `python tests/responsive_smoke.py`. The second test uses the offering created in the first run. It checks RTL and document width across 13 routes at 320, 360, 390, 768 and 1280 CSS pixels, and verifies empty-result filter reset. The classroom test covers keyboard skip navigation, course shortcuts and invitation copy/dismiss using a test clipboard.

On the same mock instance after classroom_smoke.py, run `python tests/signup_smoke.py`. It uses offering 2, creates temporary accounts and checks student registration with Persian digits, return to the intended offering, sign-in, admin invitation issuance, professor registration and rejection of a reused code. Restart the mock to clear the fixtures.


## WT-S02

Open Settings at `/settings`, select فارسی or English and save. Persian (RTL) is the default. English uses LTR. The app reloads the current route and reads the `tahub_locale` cookie during server rendering. Routes now render on demand and require the Next.js server. User-entered names and course content retain their original language.

- In `npm run dev:mock`, the provisional CSRF-protected `PATCH /api/v1/auth/me/` updates only the current mock account. Preferences survive a new browser login until the mock process stops.
- In Django mode the frontend makes no preference writes to the server. It reads `preferred_language` at sign-in and applies any browser override for that account. Cross-device persistence requires an agreed backend write contract for FR-26.2.
- Run `python tests/language_smoke.py` on a fresh mock server with Playwright and Chromium. It checks language, direction, account isolation, new-session login and responsive layout. It restores the admin preference to Persian. The Node tests check dictionary keys and placeholders, invalid languages, CSRF and mismatched account IDs.


## WT-S01

Use a fresh `npm run dev:mock` instance and fictional data. In the admin panel, open Accounts. Search matches names, student numbers (including released ones) and usernames before pagination. Each page shows up to 20 results. Filter by status to review pending requests.

- Deactivation ends existing sessions and preserves membership states. An inactive user who supplies valid credentials on the login screen can request review. An approval reactivates the account. A rejection leaves it inactive. The admin cannot deactivate their own account.
- Releasing a student number requires an inactive student and exact typed confirmation. The mock keeps the archived identity separate, removes active memberships, clears pending class entries for the number and prevents restoration of the released account. A new registration receives a distinct ID.
- Run `python tests/accounts_smoke.py` with Chromium and Playwright. This changes the seeded student. Restart the mock before other browser checks. Run `npm run test:mock` for isolation, permissions, CSRF, pagination and rejection cases.

Provisional mock routes under `/api/v1/` are `GET admin/accounts/` (query, status, page), `POST admin/accounts/{id}/{action}/` (activate, deactivate, approve, reject or release with student_number), and `POST auth/reactivation-requests/` (identifier and password, checked again without creating a session). No Django calls are enabled for these actions. Agree the real API, transactional release, TA cleanup, old account reassignment procedure and concurrent session checks before production use.


### Faculty and global announcements (WT-S03 / WT-S04)

Use `npm run dev:mock`. Sign in and open /professors. Search by name, select a professor and view offerings. The owner or an admin can update the optional office fields. A change of active term flags earlier entries as potentially outdated.

In /admin, choose Global announcements to create or edit a message. Clear Active to hide it. Editing preserves individual dismissals unless Show again to everyone is selected. Other sessions refresh on navigation, window focus or reload. Restarting the mock clears all changes.

Temporary paths relative to /api/v1/ are GET professors/?query=&page=1, GET/PATCH professors/{id}/, GET/POST bulletins/, GET bulletins/?manage=1, PATCH bulletins/{id}/ and POST bulletins/{id}/dismiss/ with the displayed version. These development features await backend contracts.

Run `python tests/community_smoke.py` against a fresh mock with Playwright and Chromium installed. Run `node --test tests/*.mjs` for validation, authorization, stale office details and dismissal isolation.
