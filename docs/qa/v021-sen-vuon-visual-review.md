# v0.2.1 Sen Vườn Visual QA

## Captures and references

Captured from the local `?demo=design` preview on 2026-12-06 using synthetic data. No hosted app, Supabase, or production data was accessed. Screenshots show the demo toolbar collapsed; the remaining `Tùy chọn xem trước` control and footer are preview-only chrome.

Latest screenshots, after integrated fidelity fix `43c3923` (QA cherry-pick `c5379d8`), are in `test-results/v021-sen-vuon-qa-43c3923/`:

- `admin-desktop-1440x1000.png`
- `admin-mobile-390x844.png`
- `viewer-desktop-1440x1000.png`
- `viewer-mobile-390x844.png`
- `viewer-mobile-right-drawer-390x844.png`

The previous integrated capture at `test-results/v021-sen-vuon-qa-3160877/` records the state before the fixes to product status placement, current-cycle copy, and role pills. The initial candidate capture is preserved in `test-results/v021-sen-vuon-qa-baseline-20261206/`.

Approved references compared side by side:

- Admin desktop: `C:\Users\tuank\.codex\generated_images\01a1fd4b-3f62-7dc1-afdc-82d96ad615d9\exec-8ca78060-18d3-48b5-b8d7-f98b114e0dd0.png`
- Viewer desktop and mobile: `C:\Users\tuank\.codex\generated_images\01a1fd4b-3f62-7dc1-afdc-82d96ad615d9\exec-555aaeb6-a9bc-47f6-809b-60cb3f7d31da.png`
- Latest Viewer composite: `C:\Users\tuank\AppData\Local\Temp\codex-clipboard-e50cbf8d-efae-4387-b666-c9c14f691ca7.png`

## Before and after

The first fidelity pass had product status badges above product titles, compressed current-cycle text, and plain role labels. In `43c3923`, the badges now sit beside each title, current-cycle label/date/copy use separate lines, and Admin/Viewer roles use the pink crown pill in the profile and mobile identity. Those changes bring the candidate closer to the approved desktop and mobile compositions.

## Remaining visual differences

The latest candidate is not a full visual match to the approved mockups:

- **Admin desktop (1440×1000):** The lotus/water scene now spans the title and debt hero, and the debt amount scale is close. The pink bag remains a large flat illustration with an oversized “S”; the reference uses a smaller dimensional bag paired with lotus leaves and flowers. Sidebar wordmark and profile avatar are still more simplified than the approved art. Product images are closer in style, though the card imagery and cards themselves are more compact, leaving more content visible in the candidate viewport.
- **Viewer desktop (1440×1000):** The same hero/bag-art difference remains. Role navigation and the crown pill align more closely now. The approved mockup uses a smaller profile avatar and more illustrated profile artwork than the current preview.
- **Admin and Viewer mobile (390×844):** The candidate retains the lotus, debt, and installment hierarchy. Its bag overlaps a larger area of the hero card than the approved compact bag. Product cards are tighter and show more list content within the viewport. The sticky preview-only toolbar control at the top and preview footer are absent from the final mockup and shift the simulated screen vertically; these controls belong to the local preview, not the product UI.
- **Viewer right-side drawer (390×844):** Drawer direction, width, backdrop, active Overview row, orders/installments entries, and bottom profile placement match the mockup structure. The role crown pill is now present. The avatar/wordmark illustration and logout button treatment remain simpler and smaller than the reference; the screenshot also shows the preview page blurred behind the drawer as expected.

These are visible art and scale differences. Do not mark visual acceptance complete until the owner reviews them against the approved mockups.

## App accessibility findings

These findings came from the actual local application E2E accessibility scans, not from the isolated `?demo=design` preview screenshots. The WCAG axe assertions remain enabled and continue to fail on these serious color-contrast violations:

- **Serious — Admin Orders:** `.apply-order-filters` contrast is **1.22:1** (`#116b4a` foreground on `#147a56` background), below 4.5:1.
- **Serious — Viewer Orders:** `.primary-button` contrast is **1.22:1** (`#116b4a` foreground on `#147a56` background), below 4.5:1.
- **Serious — Admin Reports:** `div > small` contrast is **4.29:1** (`#658074` foreground on white), below 4.5:1.

Evidence: `test-results/v021-sen-vuon-qa-nav-final/accessibility-Login-and-au-8a7c5-omated-accessibility-checks-chrome-desktop/error-context.md` and `test-results/v021-sen-vuon-qa-nav-final/accessibility-Viewer-payme-7f0b4-omated-accessibility-checks-chrome-desktop/error-context.md`. These require product remediation before accessibility acceptance.

## QA scope and gates

- Navigation tests use the desktop sidebar or the accessible `Mở menu điều hướng` right drawer. Coverage includes role navigation, canonical direct routes, refresh, browser Back/Forward, auth hash preservation, and retired `?tab=` URL normalization.
- Production UI smoke defaults to `https://shopeelin.vercel.app/` and retains `PROD_UI_BASE_URL` override. It mocks Supabase, blocks unrelated network access, and only opens/fills/closes Add Order without saving. The workflow was not triggered and Production was not accessed.
- Production smoke was audited statically but not run; no hosted app or workflow was accessed.
- Unit tests: `pnpm test:unit` — 71 passed across 6 files.
- Final focused E2E run: **74/74 passed** across Chrome and Edge desktop, 390px, and 320px, plus Chrome/Edge hosted-auth desktop. It covered New Report preview, recipient selection and confirmation; Accounts and Payment Settings role access; Viewer QR flows; canonical routes, refresh, Back/Forward, and old URL normalization.
- Follow-up focused checks also passed: Admin installment create/record flow 6/6; Viewer QR direct-detail flow 6/6; Admin overview controls 6/6; responsive role/direct-route/history set 38/38.
- Unit tests: `pnpm test:unit` — 71 passed across 6 files.
- Accessibility scans remain failing for the serious contrast findings above. The visual review remains unaccepted due to the residual differences above.

Exact final E2E command (PowerShell):

```powershell
$env:PLAYWRIGHT_PORT_BASE='8120'
$env:PLAYWRIGHT_OUTPUT_DIR='test-results/v021-sen-vuon-qa-74-final'
pnpm exec playwright test tests/e2e/app.spec.ts tests/e2e/admin-new-report.spec.ts tests/e2e/auth-routing.spec.ts tests/e2e/v021-viewer-visual.spec.ts tests/e2e/v020-viewer-qr.spec.ts --project=chrome-desktop --project=edge-desktop --project=chrome-mobile-390 --project=edge-mobile-390 --project=chrome-mobile-320 --project=edge-mobile-320 --project=chrome-hosted-auth --project=edge-hosted-auth --workers=1 --grep="Admin can open account management|Viewer cannot open payment settings|Viewer can open orders and installments|All tabs survive refresh|Viewer cannot open either Admin-only|Viewer Reports route redirects|Admin overview and installment controls|Admin Reports remain accessible|Admin can choose report recipients|Admin confirms and sends|Admin New Report previews|Viewer gets direct detail navigation|signed-in session restores"
```
