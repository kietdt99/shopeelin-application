# Implementation plan

## v0.2.1 current release objective — 2026-12-06

- [x] Implement Admin Gmail report delivery in the candidate: JWT-verified Edge Function, server-side report assembly and stale-preview guard, role-bound separate recipients, UUID duplicate protection, and 90-day role-only log. Sender is the Admin's own Gmail account, confirmed by the customer. See `docs/report-email-setup.md`.
- [x] Align release metadata with v0.2.1 in `package.json` and the app footer; assert the displayed version in desktop/mobile E2E.
- [x] Reconstruct CHANGELOG history for deployed v0.1.0–v0.1.2 from their release branches and successful GitHub Pages deployment runs; mark that no tags exist for those historical versions.
- [x] **Scope decision:** v0.2.1 supports manual entry and local screenshot OCR with Admin review; a Shopee URL is reference-only. Automatic extraction from the buyer link is deferred to a future version and does not block this release. Do not use private `/api/v4` endpoints, cookies, scraping, or unofficial MCP/API access.
- [x] Create and protect `release/production` from the deployed v0.2.0 baseline. Merge the release-branch/E2E policy through PR #76 into `main`; see `docs/release-process.md`. Customer screenshot confirms the Vercel Production Branch is now saved as exactly `release/production`; the redeploy prompt has not been triggered. No v0.2.1 Production deployment is authorized.
- [ ] Complete hosted lower-environment checks before enabling report mail. On 2026-12-10, Staging Viewer Auth/profile read was verified after applying the reviewed `profiles` SELECT grant; RLS and table privileges were read-only verified, and a Viewer direct request to `/orders/admin` redirected to `/orders/viewer`. Still open: authenticated Admin flow, trusted Preview publishing, hosted send-log grants/RLS, successful cleanup Cron evidence, Gmail OAuth and actual lower-environment delivery. Local snapshot/role checks passed. See `docs/test-plan.md` and `supabase/verification/report_email_snapshot_security.sql`.
- [ ] Configure OAuth in the Admin-owned Google Personal mode app and Supabase Function Secrets after customer preview/review; verify Admin identity and actual delivery to Admin and Bé Lin in an isolated lower environment. No OAuth credentials/secrets exist; the local function safely returns `not_configured` and has sent no email.
- [x] Merge PR #75 into `main` at `ca89c3ccb3bca53626b1d6641898eaedb1787273` on 2026-12-06. Exact-head Quality Checks run [#47644184540](https://github.com/kietdt99/shopeelin-application/actions/runs/47644184540) passed: bundle passed; full E2E 690 passed, 30 skipped, 0 failed / 720; Vercel and Preview Comments passed. This is integration evidence only; it does not authorize Production deployment.
- [x] Merge the release-process documentation and workflow changes through PR #76 into `main`; details are in `docs/release-process.md`.
- [x] For v0.2.1, require full `build-and-e2e` on every personal-branch-to-`main` PR. Do not rerun full E2E when creating `release/v0.2.1` or promoting it to `release/production` if each step preserves the exact tested tree.
- [x] Customer configured and saved Vercel Production Branch as `release/production`; the redeploy prompt remains pending.
- [ ] After the customer has reviewed the Non-prod candidate and given fresh explicit authorization, deploy the approved candidate to Vercel Production and complete the authorized production smoke checks.
- [ ] Do not call the Vercel cutover complete or retire GitHub Pages until the Vercel deployment serves the app at `/`, loads root-relative assets, and returns the SPA shell for all direct routes. Read-only recheck on 2026-12-10 confirms Production root returns 200 but HTML-referenced `/shopee-lin/assets/...` JS/CSS return 404; the corresponding `/assets/...` files return 200. GitHub Pages remains active.
- [ ] Close the hotfix QA/CI gap: local full E2E on the updated QA/source snapshot is 732 passed, 30 skipped, 0 failed; GitHub Quality on pushed `043392f` is red (514 passed, 200 failed, 30 skipped). The tested QA/source changes remain uncommitted/unpushed, and PR #78 Draft points at `2d51ea7`, before the hotfix. Do not merge PR #78 as the hotfix release.

### Sen Vườn full-app redesign execution plan — 2026-12-06

| Slice | Owner / branch | Status | Acceptance and evidence |
|---|---|---|---|
| App shell + Overview | Frontend / `feature/v021-mobile-redesign` | Integrated at `2b3973f`; candidate build passes, visual fidelity review ongoing | PC left sidebar; mobile identity always visible with right hamburger/right drawer; Admin/Viewer nav and avatar defaults; Shopee debt separate from unpaid installment cards; paid plans hidden. |
| Orders + Add Order | Frontend / `feature/v021-orders-add-flow` | Integrated at `cf763ad`; agent build passed | Approved Sen Vườn visual system on desktop/mobile; manage order table/list and long Add Order flow; preserve OCR, validation, attestation, idempotency, API/RPC behavior. |
| Installments + QR | Frontend / `feature/v021-installments-redesign` | Integrated at `f0fcbc4`; candidate build passes | Progress cards and responsive management; preserve QR association/setup/retry and contribution behavior. |
| Reports + Accounts + Payments | Frontend / `feature/v021-admin-pages-redesign` | Integrated at `569fb23`; agent build passed | Report/email preview/confirmation and settings/account screens use the approved design without changing business or auth rules. |
| Product and avatar illustrations | Frontend / `feature/v021-sen-vuon-illustrations` | Integrated at `f1b7e05`; simplified local SVGs, fidelity review ongoing | Local headphones, watch, tablet, male/female profile art; uploaded avatars keep precedence. |
| Local fake-data preview | Frontend / `feature/v021-mobile-demo` | Integrated from `cf74afb`; guarded behind dev-only `?demo=design`, desktop and 390px screenshot checked | Admin PC + Viewer PC/mobile preview, reconciled demo totals, per-plan report values, accessible drawer/dialog, no backend/network/write. Must visually match the approved mockups before acceptance. |
| Design review | QA / `test/full-app-sen-vuon-redesign-qa` | In progress | QA must capture and compare the running demo directly against the approved Admin PC, Viewer PC, and Viewer mobile mockups. Record mismatches in layout, imagery/icons, typography, color, spacing, and responsive behavior; fix and re-capture until aligned. Also cover role, focus, and workflows. QA-only changes stay on `test/...`. |
| Integration + release verification | Tech Lead / `feature/v021-sen-vuon-redesign` | In progress | Cherry-pick reviewed screen slices from isolated worktrees; resolve textual/semantic conflicts; update coverage map and release notes; run build, full E2E, bundle, responsive/accessibility review on the integrated tree. Verify every direct Vercel route returns the SPA shell on Preview before release. |
| Test-impact selection | QA/Tech Lead / `test/v021-test-impact-selection` | Implemented at `7e21461`; selector checks 4/4 passed | Define multi-tag categories and a PR-owner impact map for faster targeted feedback. Keep the agreed full E2E `feature -> main` required gate; do not weaken or replace it. |

All implementation slices use isolated worktrees, so shared source paths can be edited in parallel. Tech Lead owns integration and final conflict/review checks. The UI is not accepted based on functionality or matching theme alone: QA must compare demo screenshots with the approved mockups on desktop and mobile, report visual gaps, and verify fixes. Do not cut `release/v0.2.1` until the integrated tree is green and the candidate is ready for customer Non-prod review. Production remains blocked until customer review and fresh explicit deployment authorization.
- [x] After Vercel Production Branch was configured as `release/production`, implement test-impact selection on a separate `test/...` branch while preserving mandatory full E2E for every PR to `main`.

## v0.1.4 planned

- [x] Add the scheduled daily GitHub Actions run for the full Playwright suite on Chrome and Edge. It does not deploy and retains test artifacts for QA triage. Production UI smoke runs separately at 01:05 Asia/Ho_Chi_Minh, one hour after the 00:05 full E2E start; it intercepts Supabase with synthetic responses and does not write Production data. Verified in `.github/workflows/e2e-nightly.yml` and `.github/workflows/prod-ui-smoke.yml` on 2026-12-06.

## v0.1.0

## Product polish backlog

- [ ] Add an Admin-only **Thanh Toán** tab to upload the full QR image and edit its note; render the image as-is for Viewer without repeating bank/account details. Persist settings in Supabase and retain replaced QR images.
- [ ] Add restrained interaction animations: short transitions for navigation changes, dialogs, filter menus, and action feedback; respect `prefers-reduced-motion`, avoid animating layout dimensions, and keep motion from delaying input.
- [ ] Run a visual consistency pass for spacing, typography, color hierarchy, and component states across Overview, Orders, Installments, Reports, Accounts, and dialogs. Keep Shopee orange as the accent and use consistent neutral surfaces, borders, and status colors.
- [ ] Validate the visual pass at the four agreed targets: 2560×1440 desktop (2K 27-inch), 1366×768 laptop (14-inch reference viewport), 384×854 Samsung S23 Ultra CSS viewport, and 384×854 Samsung S25 Ultra CSS viewport. Record actual device/browser measurements when available; CSS viewports are not substitutes for physical-device review.
- [ ] Add Playwright coverage for animation reduced-motion behavior, dialog/filter transitions, and visual regression checks for key desktop/mobile screens before enabling motion broadly.

- [x] Establish repository guidance and branch strategy.
- [x] Create Supabase schema, roles, and Row Level Security policies.
- [x] Build role-aware application shell; switch routine login to email/password with one-time email activation and password recovery.
- [x] Implement Admin account management with a one-time recovery link for provisioned Viewer accounts. Production `admin-reset-password-link` is deployed with JWT verification enabled; Auth email OTP expiry is configured to 300 seconds. Live authorized-link, single-use, and expiry tests remain open.
- [x] Add per-user display name editing with constrained self-only update RPC.
- [x] Add a Hồ Sơ dialog with private per-user avatar upload, editable display name, and read-only email. The migration is applied on local Supabase and mocked browser coverage passes; local cross-user Storage authorization remains to verify.
- [x] Implement Admin order create/edit/delete and cancellation/refund flow.
- [x] Replace hard delete with reversible order soft-delete/restore; retain reopened cycle snapshots; remove database DELETE access for all app business tables. The migration is applied locally; all nine public app tables report no `DELETE` privilege for `authenticated`, and the local Viewer API/RPC check passed.
- [x] Redesign Orders as a responsive table with explicit cycle labels, manual-submit search, multi-select cycle/status filters, safe multi-item descriptions, and optional Shopee URL viewing. The table was visually checked locally; 77 Playwright tests pass on `test/orders-management` across 1280/390/320 px.
- [x] Expand the desktop frame to 2048px and style the sidebar as a separate panel; place profile controls and the `v0.1.0` label at its bottom. Verify on 2560/1920 desktop and representative S23 Ultra/S25 Ultra CSS viewports.
- [x] Align the sidebar version label to the left and show an enlarged profile card with the account avatar or a shared default avatar and labeled actions.
- [x] Keep profile email view-only for every role with visible styling and mark required display name with `*`.
- [x] Keep required field asterisks inline with their labels in Hồ Sơ and order create/edit forms.
- [x] Assign orders to 21st–20th cycles; implement cycle close, reports, and Admin reopen with database guards.
- [x] Record lump payments and allocate across selected orders, including partial allocations.
- [x] Add installment plan/payment entry and history.
- [x] Add cycle report (opening balance, purchases, payments, closing balance) and Excel-compatible/print-to-PDF export.
- [x] Generate and review one-time legacy SQL including May 2026, order history, payments, opening credit, and S25U; reconcile Shopee balance 2,999,619 VND and S25U balance 18,000,000 VND.
- [x] Apply import to Supabase and verify persisted rows and balances (2026-11-21: 60 orders; 2 payments / 24 allocations; Shopee debt 2,999,619 VND; S25U remaining 18,000,000 VND).
- [ ] Verify password setup and email/password sign-in for Admin, Viewer test, and Bé Lin; exercise Viewer write denial through the authenticated PostgREST API. A post-ACL production SQL role simulation confirmed Viewer reads, denied installment-plan insert and payment RPC, and rolled back with no fixture. Viewer test magic-link sign-in succeeded locally and its existing confirmed account must be reused without requesting more email. Reserve Supabase's two-per-hour built-in email quota for the Admin and Bé Lin production accounts. Bé Lin has no provisioned profile yet after an earlier email rate limit (HTTP 429).
- [x] Configure local and GitHub Pages Auth redirect URLs, set Supabase Auth Email OTP expiry to 300 seconds, and deploy `admin-reset-password-link` with JWT verification enabled. The global setting also shortens activation and self-service recovery links. [ ] Verify real generated recovery links are single-use and expire after 300 seconds.
- [x] Apply `supabase/migrations/20261121_profile_display_names.sql` to Supabase and verify default names plus self-only updates (2026-11-21: Admin and Viewer test defaults confirmed; RPC succeeded in a simulated Viewer transaction that was rolled back).
- [x] Check the deployed unauthenticated login shell at mobile and desktop widths and confirm the production bundle includes the configured Supabase and TPBank values. [ ] Run authenticated app smoke checks against Supabase for QR rendering, reports, balances, and role visibility; mocked E2E covers empty/cancelled/installment/payment UI cases.
- [x] Configure GitHub Pages deployment through Actions and confirm all five required Actions variables exist. Cut and protect immutable `release/v0.1.0`; deployment succeeded and the production login shell returned HTTP 200 at mobile and desktop widths with no horizontal overflow. [ ] Complete real Auth/RLS, report, QR, and recovery smoke checks, then create tag `v0.1.0`.
- [ ] Establish reliable Supabase migration history before the next CLI-managed schema change: production schema/data and ACLs are applied and verified, but the project has no `supabase_migrations.schema_migrations` history table, and the original five date-only migration filenames all parse as version `20261121`. Do not run `db push` against these files.
- [x] Complete one-time import guide; keep this plan/decision notes current.
- [x] Add Playwright UI regression coverage, QA test plan, and PR quality workflow using isolated mocked Supabase requests. Coverage includes Chrome and Edge only, automated WCAG scans, local authenticated API/RLS checks, and a production bundle-size budget; full cross-browser run and any remaining accessibility findings stay release gates until retested.
- [x] Add an isolated local Supabase bootstrap and one-click Admin/Tester login shortcuts. Docker Desktop is installed, the local stack starts without resetting the DB, and both local Auth accounts are seeded.
- [x] Expand Playwright E2E coverage for order create/edit/soft-delete/restore, multi-order payment and excess rejection, 20th/21st plus year rollover, cancellation/refund, cycle close/reopen UI with modeled snapshot and downstream-opening restoration, selected-cycle Excel export, print layout, profile/avatar editing, and target device layouts. Latest `pnpm test:e2e` passes 89/89; retain live Supabase RLS/Auth/ledger checks as separate gates.
- [x] Serialize payment allocation and cancellation RPCs with cycle-before-order locks, including the payment-date cycle; reject repeated cancellation before adding another refund entry.
- [x] Apply `supabase/migrations/20261121130000_serialize_order_financial_rpcs.sql` to Supabase; audit found zero prior refund rows. A temporary live RPC smoke test verified payment allocation and duplicate-cancellation rejection, and confirmed temporary rows were cleaned up.
- [x] Local startup/import verification (2026-11-22): 60 workbook orders, 2 payments, 24 allocations; Shopee debt 2,999,619 VND; S25 Ultra remaining 18,000,000 VND. The import SQL remains ignored and local-only.
- [x] Local Viewer Auth/PostgREST smoke (2026-11-22): profile/orders reads succeed; installment plan insert is denied at RLS; payment/cancellation/cycle close/reopen RPCs are rejected by Admin guards. Local catalog confirms no authenticated DELETE privilege on the nine app tables.
- [x] Run `pnpm build` after the final local copy pass on integrated `main`; TypeScript/Vite build passed with 1,628 modules (2026-11-22). Rerun before the eventual production release.
- [x] Update `docs/implementation-backlog.md`, `docs/test-plan.md`, and `docs/implementation-notes.md` with branch-local status and explicit unverified production gates.
- [x] Merge `feature/orders-management` and `test/orders-management` into local `main`; run the integrated suite (77/77), production build, and `git diff --check`. The local `main` branch is ahead of `origin/main`; it has not been pushed.
- [x] Run a two-request payment/cancellation concurrency check; final synthetic state had one allocation and a cancelled order, and all test rows were removed.
- [x] Run live cycle-close races against cancellation and a payment dated inside the cycle (2026-11-21): close won the cancellation race and the cancel RPC rejected; payment won its race and close stored the matching 5,555 VND purchases / 4,321 VND payment snapshot. All isolated 2000-dated synthetic rows were removed and verified absent.
- [x] Apply `20261121213000_restrict_anonymous_function_execute.sql` to production and run `supabase/verification/function_execute_acl.sql`; verifier returned zero rows, and direct anonymous calls to six app RPCs returned HTTP 401. Authenticated Viewer API/RPC denial checks remain open; the legacy full-payment RPC is not client-executable.


- [x] Remove the duplicate Admin badge from the current-period card and remove the redundant “Tổng đã thanh toán” Overview metric for all roles; cycle reports remain the source for period payment totals.
- [x] Show the account role beneath the sidebar display name and keep profile actions aligned without wrapping.

- [x] Match the current-period label to the neutral metric-label style and remove the duplicate “Kỳ” from its value.
- [x] Show date ranges consistently in Overview, Orders filtering, and Reports while keeping the Orders table cycle column compact.
- [x] Simplify the cycle filter list into grouped single-column options for narrow and desktop layouts.
- [x] Constrain the report cycle selector width to prevent mobile horizontal overflow with date-range labels.
- [x] Keep `Đã Xóa` available as an Admin Orders filter status even when no deleted rows currently exist.
- [x] Remove “Trả Một Phần” as an order status. New Admin payments must settle every selected order's full outstanding amount; show a custom confirmation with selected count and total; preserve imported historical allocations and keep any remaining balance under “Chưa Thanh Toán”.
- [x] Prevent accidental text highlighting when clicking the order filter while preserving text selection in its search field.
- [x] Audit and prevent accidental text selection across clickable controls and filter options throughout the app; preserve input text selection.
- [x] Close the Orders filter on outside click and Escape; restore focus to its trigger on Escape.
- [x] Keep Orders cycle/status filter controls persistently visible. Entering Orders selects the newest cycle for both roles; statuses start unchecked and mean all. Empty selections mean all matching results and stay unchecked when reopened. Add select-all checkboxes, retain explicit Apply, and prevent the menus from opening together. The mobile CSS stacks the controls; physical-device fit still needs a release spot-check.
- [x] Enforce Shopee completion semantics: Chưa Thanh Toán means awaiting delivery/transport; Đã Thanh Toán means complete and cannot be edited, cancelled, or refunded. Guard both UI and `cancel_order` RPC.
- [x] Replace native browser alert/confirm/prompt product flows with custom ShopeeLin dialogs or inline errors; native print remains for PDF export.
- [x] Complete local full E2E for the final v0.2.1 hotfix candidate (2026-12-10): 732 passed, 30 conditional skips, 0 failed / 762 configured; build and `git diff --check` pass. QA artifacts and exact snapshot evidence are in the QA worktree `docs/test-plan.md`.
- [x] Show the compact `Loại: …` / `SL: …` format for structured item snapshots and legacy descriptions that match the validated `product + Phân loại hàng + xquantity` format. Keep unparseable descriptions intact. Focused desktop and 320px mobile coverage passes; latest full-suite evidence is in the QA worktree checkpoint.
- [ ] Obtain green exact-tree GitHub CI and route the hotfix through the protected integration/release PRs. PR #78 remains Draft at stale `2d51ea7`; do not merge it as the current candidate.
- [ ] Complete the required Local review of the updated Orders UI using Docker Supabase. Source commit `0ef3d6c` and QA commit `93356d7` are local only; do not push to Staging Preview until that review is complete.
