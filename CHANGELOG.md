# Changelog

## [2.0.1] — Hotfix candidate

### Fixed

- Keep existing Orders data visible when Production has not yet received the additive `item_snapshot` column migration; legacy orders display from their stored descriptions until the column is available.

Historical entries for v0.1.0–v0.1.2 are reconstructed from their release branches and successful GitHub Pages deployment runs; the repository has no Git tags for those versions.

## [2.0.0] — Candidate (release blocked)

### Fixed

- Hide the zero remaining-balance label and the unavailable Edit action on fully paid Orders rows.
- Read the transfer note from full-frame VietQR card images when the QR fills most of the image; preserve the original uploaded image.
- Keep snapshot-backed product details consistent when editing an order by making those details read-only while preserving supported date/amount edits.

### Changed

- Redesign the full application for Admin and Viewer around the approved Sen Vườn PC and mobile mockups, with responsive layouts across Overview, Orders, Installments, Reports, Accounts, Payment Settings, forms, dialogs, and states.
- Use `/` for Overview, role-specific `/orders/viewer`, `/orders/admin`, `/installments/viewer`, and `/installments/admin` routes, plus Admin-only `/report`, `/accounts-management`, and `/payments-management`; legacy detail routes and `?tab=` links normalize after role resolution.
- Use Vercel root-host paths by default and explicitly set the repository base path only for the retained manual GitHub Pages fallback.
- Remove Reports from Viewer navigation and redirect Viewer Reports deep links/history to Orders; keep the Admin Báo Cáo tab and replace its old report/export view with the live-data New Report preview.
- Hide fully paid installment plans from Viewer Overview while keeping their records and contribution history available in Trả Góp.
- Apply the selected Sen Vườn logo, ShopeeLin tab title, and mint/pink Viewer colors to distinguish Shopee debt from installment balances.
- Remove duplicate Viewer detail shortcuts so Orders and Trả Góp remain direct navigation items.
- Remove the Admin Excel/PDF export controls. Add the approved confirmation and Gmail delivery implementation; live sending still requires Admin OAuth secrets and hosted function/migration setup.
- Update the application footer and package metadata to version `2.0.0` for the Sen Vườn major redesign.

### Added

- Add multi-category Playwright spec metadata and a PR-owner-editable source impact map, with `pnpm run test:e2e:impact -- --base <git-ref>` for focused local feedback. Unknown or unmapped changes fall back to the full suite. Every personal-branch-to-`main` PR still runs required full E2E; release promotion and nightly rules remain unchanged.
- Add delivery-confirmed Shopee order entry with editable review-before-save fields, structured product snapshots, and retry-safe create behavior. Admin can enter details manually or use local screenshot OCR; a Shopee buyer-order link is attached as reference only. Automatic extraction from the link is deferred to a future version and does not block v2.0.0. Do not use cookies, scraping, or the private API.
- Add Admin New Report preview using current Shopee cycle balances and outstanding installment plans, recipient role toggles, and the approved confirmation popup. Add a Gmail Edge Function with Admin/OAuth identity checks, a single-statement PostgreSQL report snapshot, selected-role recipients, duplicate-request protection, and a minimal delivery log. Schedule daily 90-day send-log cleanup with Supabase Cron. Live delivery is not verified: independent migration review, lower-environment migration/Cron verification, Gmail OAuth secrets, and hosted function setup are still outstanding.

### Quality

- Add regression coverage for responsive layouts, reduced motion, keyboard focus, touch-target sizing, Viewer Reports redirect/history behavior, product snapshots, paid-plan Overview visibility, and the New Report flow. Automated and mocked checks do not establish hosted data/security, real email delivery, physical-device behavior, or production release status. The buyer-link extraction feature is deferred; v2.0.0 remains release-blocked until its open release gates pass.

## [0.2.0] — 2026-12-03

### Added

- Replace the Viewer-first landing screen with separate Shopee debt and per-installment-plan balance cards, matching payment actions, and a compact “Xem chi tiết” area.
- Add a distinct QR image association for every installment plan. Extract and display only the QR transfer note as read-only metadata; keep the fixed 1,800,000 VND QR amount separate from the remaining balance and warn before transfer when it exceeds the balance.
- Support same-phone QR use with download/share guidance, browser sharing where supported, explicit fallback and retry states, and no claim that a downloaded image will appear in Gallery.
- Add Admin per-plan QR selection/upload preview and preserve the currently configured QR when replacement validation or save fails.
- Add the requested Add Order date label, raw-digit amount entry, immediate row/total refresh, and success/failure toast behavior.

### Changed

- Keep the Viewer navigation compact while preserving Orders, Installments, and Reports through “Xem chi tiết”; retain Admin navigation and workflows.
- Add restrained motion with reduced-motion support and expand phone/tablet/desktop responsive and accessibility coverage.

### Quality

- Full E2E: 496 passed, 8 intentional performance skips, 0 failed; unit: 44/44; build and bundle budgets pass; local API/RLS and read-only per-plan QR catalog/ACL checks pass.
- The per-plan QR production migration and its read-only security verifier passed on 2026-12-03 through the authenticated Dashboard SQL Editor. The customer confirms the correct QR asset was uploaded previously; hosted verification that it is associated with the intended plan and readable by Viewer, production app smoke, and physical Android/banking-app verification remain outstanding.
- The production migration ledger contains 12 entries through `20261123100000`; Dashboard SQL execution did not record the manually applied `20261202110000` migration. Reconcile the ledger before the next CLI-managed migration; do not run `db push` blindly.

## [0.1.3] — 2026-11-23

### Added

- Add a separate Admin-configured installment QR and Viewer payment dialog. The 1,800,000 VND amount and transfer note are fixed display information; QR payload is not decoded or verified.
- Show paid and unpaid totals for the applied order billing-cycle selection, with an explicit cycle context.
- Add a password visibility control and a full-screen loading state during sign-in and app initialization.
- Add unit coverage for billing-cycle order summaries and expand cross-browser auth, filter, search, and reduced-motion checks.

### Fixed

- Keep ordinary sign-in and expired activation links on the correct auth screen; restore the requested tab after refresh or browser navigation.
- Improve cycle summary helper text contrast to meet WCAG AA.
- Make password-field browser tests target the textbox rather than the adjacent visibility button.

### Quality

- Derive test redirects from the active Playwright port and include a desktop-only synthetic Orders performance baseline.
- Add a local API configuration guard that refuses hosted or non-loopback Supabase URLs.

## [0.1.2] — 2026-11-22

### Added

- Let Viewers download the configured payment QR image, preserving the original image format and using a stable filename.
- Add ShopeeLin branding to the hosted login screen.
- Add restrained interaction motion and coverage for reduced-motion preferences.

### Fixed

- Keep the mobile Orders date label/value readable and keep cycle/status filters within the viewport without overlapping controls.
- Preserve filter usability and QR download behavior across the supported mobile viewport sizes.

## [0.1.1] — 2026-11-22

### Added

- Add persistent sidebar navigation, profile editing, avatar support, and Admin account management for the two-user workflow.
- Add a local Supabase test-account shortcut for Admin and Viewer development.
- Add append-only order history, soft-delete/restore, and server-side rules for payment, cancellation/refund, and installment contributions.

### Security

- Restrict anonymous RPC execution and add Viewer RLS verification and financial-write serialization checks.

## [0.1.0] — 2026-11-21

### Added

- Launch the ShopeeLin web app with Admin/Viewer sign-in, Shopee order and billing-cycle tracking, payment allocation, installment tracking, reports, and QR payment display.
- Add Supabase-backed role policies and financial RPCs, with GitHub Pages deployment from a protected release branch.
