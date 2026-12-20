# TAHub Documentation Changelog

## WT-009 / WT-011 frontend integration — 2026-12-20

- Preserved the frontend rehearsal history (ef7f124, a8881cf, a9a8e8d); see [presentation guide](docs/planning/presentation-2-rehearsal.md).
- Connected authentication and real course flows (216301c), fixed TypeScript and detail routing (3c8d6a3), handled RATE_LIMITED and Retry-After (7caf842). Lint, production build, 27 API tests and 7 mock tests passed in the frontend review; the frontend lead confirmed local success with the updated backend (8694027).
- Integrated the backend hardening history into the frontend branch for final merge review. Detailed WT-012 acceptance evidence, PostgreSQL persistence check and presentation rehearsal remain to be recorded. Font publication permission and Figma review remain deferred.

## WT-011 backend hardening — 2026-12-20

- Initial WT-010/011 backend merged in main (9c82555).
- Added two concurrent-request tests (single-use professor invite and unique student membership) and three membership throttle tests. Backend lead reported successful completion; expected suite total 110 (105 + 5), exact final test log not supplied.
- Contract 0.4.1 adds HTTP 429 RATE_LIMITED to the join operation only: 10 requests/minute per authenticated student across offerings; Retry-After when available. DRF cache-based throttle is approximate under concurrency and needs shared cache in multi-worker deployment.
- The supplied generated schema confirms all 15 operations and their response status sets against 0.4.1; owner remains boolean. Browser acceptance and hardening merge are pending.

## WT-010 / WT-011 — presentation backend handoff (2026-12-20)

- Backend lead reported 105 passing Django tests (62 prior + 5 demo + 13 model + 9 creation/catalog + 16 enrollment/access). Models and migration, seed commands and 15 API operations are ready locally; merge and real browser acceptance are pending.
- Contract 0.4.0 adds eight course operations while preserving the seven P0 operations. Generated schema supplied by backend lead was compared for paths and status codes; the regenerated schema confirms boolean owner in both response schemas.
- Term code is exactly four ASCII digits, first digit 2–9. Demo data is generated locally; no credentials are committed.
- Third member temporarily unavailable: backend lead takes WT-010; Figma review deferred. No full P1 completion claim.

## WT-008 — backend authentication merged (2026-12-20)

- Main snapshot `9a58ea9` contains WT-007 and WT-008, including all seven authentication/majors operations, custom identifier backend, session/CSRF settings, invitation migration 0004 and keyed hashes.
- Backend lead reported 61 passing tests; repository contains 62 test methods including session expiry. The full final run and real-browser integration have not been independently verified.
- API contract 0.3.2 adds the implemented professor-registration HTTP 429 RATE_LIMITED response; previous auth paths and payloads are unchanged.
- Frontend branch WT-011 remains separate (7 ahead, 12 behind main); real course APIs and integration remain pending.
- Updated setup, task status, test evidence, structure, ERD implementation note and frontend handoff.

## WT-007 / WT-009 / WT-011 — cross-branch reconciliation (2026-12-19)

- Main snapshot `a3e32b8` contains the WT-009 UI merge. Real Django authentication remains pending.
- WT-007 custom user, Major, StudentNumberSettings, migrations and 18 passing accounts tests were reported by the backend lead locally; commit/merge and independent verification remain pending.
- WT-011 frontend branch `c894f80` is seven commits ahead of main and not merged at review time. It prepares the auth client, session flows and course rehearsal; independent mock HTTP tests passed 7/7. This does not establish real API integration or PostgreSQL persistence.
- Preserved the agreed API contract and conceptual ERD; updated setup, task status, and test evidence. Font permission and real end-to-end acceptance remain open.

## WT-009 — browser QA follow-up (2026-12-18)

- Frontend lead confirmed English/LTR rendering and reduced-motion browser checks. No permanent locale change or application code change was made.
- Font permission and weight review deferred; Figma excluded from current work. Real authentication integration remains pending; no merge performed.

## WT-009 — final local UI verification (2026-12-18)

- Frontend lead supplied successful lint/build/TypeScript logs, 8/8 static generation and 9/9 mocked API transport tests with zero failures on 4754b77.
- Branch clean and synchronized; development server ready and student registration returned HTTP 200.
- UI subtasks .01 and .02 remain complete; real API integration, font permission, English/LTR and reduced-motion browser QA, and Figma review remain open. No merge performed.

## WT-009 — UI progress and documentation reconciliation (2026-12-18)

- Recorded completed login/registration UI subtasks .01 and .02 and frontend-lead confirmation of validation, placeholder and responsive/keyboard checks.
- Reconciled README and work tasks; WT-005 is merged, WT-009 remains In Progress. Real API/session integration and acceptance remain pending.
- Latest full lint/build/test:api evidence, reduced-motion and English browser QA, font redistribution permission and Figma review remain open.

## WT-009 — accessibility and responsive refinements (2026-12-18)

- Improved keyboard focus, password toggle targets, hint contrast, small-screen spacing and reduced-motion behavior across auth pages.
- Corrected shared feature badge translation rendering. Preliminary validation was manually confirmed by the frontend lead.
- Yekan redistribution permission and browser QA remain pending; no additional font assets added.

## WT-009 — preliminary field validation (2026-12-18)

- Added localized field-specific errors, accessible error associations and first-invalid-field focus to login and both registration forms.
- Normalize Persian and Arabic student-number digits to ASCII without changing passwords or backend validation policy.
- No real API requests; local lint/build/browser checks pending.

- WT-009: corrected mixed-direction professor placeholders with explicit RTL embedding and nested LTR examples; browser recheck pending.

## WT-009 — bidirectional credential placeholders (2026-12-18)

- Corrected placeholder direction and alignment for login identifier, student number, professor invitation code and username without changing credential value direction.
- Isolated Latin examples in Persian translations and removed uppercase/expanded tracking from invitation placeholder text. Browser verification pending.

## WT-009 — direction-aware authentication styling (2026-12-18)

- Replaced physical auth icon, preview card and ambient orb offsets with logical inline positioning; mirrored submit arrows and hover motion by direction.
- Retained LTR numeric/English registration fields and automatic login identifier direction; used symmetric padding where field direction can differ from layout direction.
- Preserved the palette and decorative gradient direction. Translation-stage checks were reported successful by the frontend lead; fresh checks and RTL/LTR browser QA remain pending.

## WT-009 — authentication translations (2026-12-18)

- Added Persian and English messages for both registration pages and the shared authentication layout; preserved the existing visual design and preliminary validation.
- Registration UI and page transitions were previously built successfully locally on the branch ending at 529788e. New translation changes require fresh lint/build/browser checks.
- Real authentication, direction-aware styling and field-level validation remain pending.

## WT-009 — authentication UI visual refresh (2026-12-18)

- Refined the existing login screen without adding a new route or page: navy feature panel, floating notification/task preview cards, orange accents, white login card and dotted neutral form surface.
- Added staged entrance, ambient background and floating-card motion with `prefers-reduced-motion` support.
- Preserved the original Persian tagline and restyled it with a bold dimensional orange text-shadow treatment inspired by the supplied reference.
- Preserved Yekan typography, existing form fields, password visibility behavior and the non-authenticating integration-pending notice.
- Updated frontend README. Figma visual sync and local lint/build/browser QA remain pending.

- Configured the supplied Yekan regular WOFF webfont as the global UI font; the font binary must be placed at `frontend/public/fonts/yekan-regular.woff`.

- Replaced the centered placeholder login card with a responsive split authentication layout.
- Added Persian-first student number/username and password fields, password visibility control, registration entry points and an explicit backend-integration notice.
- Applied the warm neutral and blue `#356AE6` visual direction to the shared theme tokens.
- Updated Persian and English login dictionaries and the frontend README.
- At this historical login-only step, registration pages were not yet implemented; no real authentication, session, CSRF or route protection was implemented; lint/build and browser QA are pending.


## P0/P1 docs reconciliation (2026-12-17)

- Reconciled the approved authentication contract v0.3.1 with the RTL/i18n/API-client work on WT-005.
- Preserved the frontend branch's next-intl 4.17.4 decision and recorded the FE-reported lint/build and 9/9 mocked transport tests (not independently rerun).
- Updated requirements, access/ERD notes, diagram source and PNG, Figma corrections, work tasks, OpenAPI preview and frontend cookie/CSRF integration guidance.
- Offline structural checks: 7 operations, 37 request/response examples, and internal references passed. Formal OpenAPI conformance/Swagger and real end-to-end API tests remain pending.
- Keep Figma changes, production same-origin proxy, runtime language selection and visual QA as separate implementation work.

## WT-005 — final local verification (2026-12-17)

- Frontend lead reported 9/9 Node tests passing (eight mocked API scenarios plus parent), lint/build success and six static pages on ff7cc80.
- Working tree clean, branch synchronized and .env.local ignored.
- Foundation ready for merge; real API integration and visual QA remain separate.

## WT-005 — verification preparation (2026-12-17)

- Recorded successful local lint/build on a821f50, including .env.local detection and six static pages.
- Added mocked API transport tests using Node test runner and existing TypeScript dependency; execution pending.
- Updated WT-005 task evidence; final acceptance and merge remain pending.

## WT-005 — API transport foundation (2026-12-17)

- Added public API base URL example and shared JSON client with structured errors, 204 handling and optional CSRF header.
- Kept mock pages disconnected; OD-02 and real authentication remain pending.
- Recorded successful local lint/build on d8d73fa; API transport changes are not yet tested.

## WT-005 — i18n foundation (2026-12-17)

- Selected next-intl 4.17.4; added Persian and English dictionaries and Persian-first request configuration.
- Localized mock login, dashboard and navigation without changing routes or authentication behavior.
- Preserved Cache Components; runtime language switching and post-change lint/build and visual QA are pending.
- Updated both READMEs and OD-03.

## WT-005 — RTL frontend foundation (2026-12-17, feature branch)

- Confirmed the Next.js/TypeScript scaffold and shadcn/ui configuration already exist in `frontend/`.
- Set root document language to Persian (`fa`) and direction to RTL.
- Enabled shadcn RTL generation and changed the sidebar divider to a logical directional border.
- Replaced generated application metadata with TAHub metadata.
- Updated both the frontend and root README to show progress and outstanding work.
- Outstanding: i18n selection/infrastructure, Persian typography review, API base URL configuration, authentication and RTL visual QA.
- Changes committed on `feature/WT-005-rtl-foundation`, not merged to `main`; no new lint/build verification has been executed yet.


## v1.0 — 22 Azar 1405

### Updated from the six original project documents
- Reframed the documents as the new TAHub version; the old Spring project is a reference only.
- Clarified TA as a course-scoped assignment on a student account, not a global account role or same-offering membership.
- Separated account deactivation from membership state; normal reactivation restores access to active memberships.
- Defined student-number digits and admission-year range as admin-configurable settings.
- Clarified public offering metadata and the Join Code input field; the actual Join Code is not exposed to non-members.
- Defined `enrollment_source` on Membership and automatic enrollment from pending class-list entries.
- Defined resource copying as creating new records for selected resources while preserving the previous offering's resources.
- Kept simple DB constraints/transactions and simple application logs; deferred advanced concurrency, full audit logs, Redis, Celery and automated backups.
- Marked bilingual UI and account reactivation request as Should.
- Adopted Django Session Authentication, Modular Monolith, Monorepo and local Feature Branch + `--no-ff` Merge Commit workflow.
- Added dated Work Tasks for the second-presentation milestone and P0/P1 completion.

### Draw.io design views
- Added editable Use Case, Activity, System Architecture and ERD diagrams under `docs/design/diagrams/`.
- Figma remains the clickable prototype source; a review checklist was added, but the actual Figma file has not yet been inspected.

### Important assumptions
- The five-day extension is treated as a move from 22 to 27 Azar 1405 for planning. Confirm the exact deadline from the instructor's announcement.
- Work Task assignees use team roles because member names were not confirmed in this conversation.
- API paths and payloads are proposed v0.1 contracts and should be reviewed by the frontend/backend pair before implementation.


## v1.1 — 22 Azar 1405

- Corrected README line breaks and added direct links to the four editable draw.io files.
- Updated Use Case actor links to reflect public offering metadata and professor/admin access.
- Made the unique `(course_id, term_id, professor_id)` constraint visible in the ERD diagram.
- Expanded API Contract to cover offering cancellation/restore, Join Code lifecycle, repeat offering/resource copy, membership leave/remove/restore, pending class-list entries, and telegram-link retrieval.
- Marked WT-001 through WT-003 as `Review` because the deliverables exist but still require team approval and visual review in diagrams.net.


## v1.2 — Documentation update

- Consolidated all ten ADRs into `docs/adr.md`.
- Added PNG previews and GitHub Mermaid pages for all four draw.io diagrams.
- Corrected optional MAJOR and source RESOURCE cardinality arrows in the ERD.
- Updated README navigation and clarified implementation status.


## v1.3 — Documentation update

- Redrew all four editable draw.io diagrams and generated PNGs from the same geometry.
- Split the ERD into four readable subject areas with crow's-foot relationship markers; repeated references are not new tables.
- Reworked the UML Use Case into role views with actors, system boundaries and use-case ellipses; improved the activity decisions and error paths.
- Clarified that the existing AI SQLite file is internal storage, not a separately deployed database server. No AI service/storage implementation changed.
- Consolidated detailed dated P0/P1 work tasks and editable checkboxes into the existing planning file. Added proposed direct owners, effort estimates and completion evidence fields.
- Added ADR-011 for REST-oriented HTTP/JSON API; improved Markdown RTL and technical-term formatting.
- Actual progress, hosting choice, instructor's extended submission cutoff and diagram rendering in diagrams.net/GitHub still require team verification.

## v1.4 — Documentation

- Improved bidirectional Markdown formatting without changing code fences or link targets.
- Added three PNG activity diagrams for P0/P1.
- Added UML include/extend relationships and priority tags to all Use Case representations.
- AI architecture and work-task scope unchanged.

## v1.5 — Editorial and bidirectional formatting

- Reviewed all Markdown documents and normalized Persian prose, mixed-direction technical terms, headings, tables and task metadata.
- Preserved existing feature IDs, API paths, task dates and status, diagram files and AI design decisions.
- Updated the Markdown writing guide. No application code or GitHub repository was changed.
