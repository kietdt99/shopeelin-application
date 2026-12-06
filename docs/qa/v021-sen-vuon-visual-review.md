# v0.2.1 Sen Vườn Visual QA

## Captures and references

Captured from the local `?demo=design` preview on 2026-12-06 using synthetic data. No hosted app, Supabase, or production data was accessed. The preview toolbar is hidden by default; captures use direct `?demo=design&role=admin|viewer` URLs. Preview role controls require `?previewControls=1`.

Latest screenshots, after integrated FE final9 `cf14c47e62ca096b1be94fb8a8659b75cac4022d` (QA cherry-pick `2d248f4`), are in `test-results/v021-sen-vuon-qa-final9-cf14c47/`. Files were freshly recaptured locally at 20:54 on 2026-12-06 at 1440×1000 desktop and 390×844 mobile:

- `admin-desktop-1440x1000.png`
- `admin-mobile-390x844.png`
- `viewer-desktop-1440x1000.png`
- `viewer-mobile-390x844.png`
- `viewer-mobile-right-drawer-390x844.png`

The previous integrated captures at `test-results/v021-sen-vuon-qa-final6-14eaa779/`, `test-results/v021-sen-vuon-qa-final7-481e663/`, `test-results/v021-sen-vuon-qa-144b30e8/`, and `test-results/v021-sen-vuon-qa-b3aeaf1/` record earlier states. Captures at `test-results/v021-sen-vuon-qa-3160877/` and `test-results/v021-sen-vuon-qa-43c3923/` record earlier stages. The initial candidate capture is preserved in `test-results/v021-sen-vuon-qa-baseline-20261206/`.

Approved references compared side by side:

- Admin desktop: `C:\Users\tuank\.codex\generated_images\01a1fd4b-3f62-7dc1-afdc-82d96ad615d9\exec-8ca78060-18d3-48b5-b8d7-f98b114e0dd0.png`
- Viewer desktop and mobile: `C:\Users\tuank\.codex\generated_images\01a1fd4b-3f62-7dc1-afdc-82d96ad615d9\exec-555aaeb6-a9bc-47f6-809b-60cb3f7d31da.png`
- Latest Viewer composite: `C:\Users\tuank\AppData\Local\Temp\codex-clipboard-e50cbf8d-efae-4387-b666-c9c14f691ca7.png`

## Before and after

The first fidelity pass had product status badges above product titles, compressed current-cycle text, and plain role labels. In `43c3923`, badges moved beside titles, current-cycle label/date/copy got separate lines, and Admin/Viewer roles gained the pink crown pill. Later passes removed preview chrome by default, cleared the debt amount from the bag, restored two mobile plan cards, and narrowed the right drawer. Final9 adds the illustrated lotus and water edge, a smaller bag, and the approved 74vw drawer proportion.

## Illustration asset pass

On 2026-12-06, the debt-card bag and lotus, overview lotus scene, and installment thumbnails were aligned to the approved soft illustrated treatment. The same artwork renders in the isolated preview and working app. Per product-owner direction, every default installment thumbnail now uses one centered, generic parcel illustration instead of implying a specific product. Actual Shopee item image URLs continue to show their real product images. The active debt-card image is `sen-vuon-debt-illustration-v2.webp` (182 KB).

Fresh app and isolated-preview captures are in `test-results/sen-vuon-image-review/`: actual app and demo at Chrome desktop and mobile 390px. The illustration review E2E passed 2/2. Desktop product art stays inside its card wells. Admin mobile uses the compact header arrow to open Orders, leaving the bag illustration and debt amount unobstructed; the Viewer payment action remains visible.

After the final mobile sizing pass, validation passed: `pnpm build`, `pnpm test:unit` (71/71), and focused local-preview plus Viewer no-clipping E2E (4/4 on Chrome desktop and mobile 390px). The production build still reports its existing 526 KB JS chunk warning; the illustration assets add 358 KB total.

After the generic-thumbnail update on 2026-12-06, `pnpm build` passed and the focused local-preview isolation plus Viewer no-clipping run passed 12/12 across Chrome/Edge desktop and 390px/320px mobile. Fresh desktop/mobile screenshots are under `test-results/v021-generic-installment-image/`; the fallback parcel sits centered in each installment image frame without clipping.

A follow-up whole-app image pass extends the same soft illustrated style beyond the Overview mockup: Admin and Tester Quèn share an illustrated male default avatar, Bé Lin has a matching illustrated female avatar, and installment/default order thumbnails use the generic parcel illustration. These visuals are shared by the real app and local preview. Real Shopee item image URLs and user-uploaded payment QR images remain intact; Shopee images are contained in the pastel thumbnail frame. The avatar art uses `sen-vuon-avatar-female.webp` (67 KB) and `sen-vuon-avatar-male.webp` (51 KB).

A broader combined visual run passed 20/24. The four failures were stale Viewer E2E assumptions on mobile: the suite queries the desktop-only `.v020-debt-card` and expects the old “Dư nợ Shopee” heading, while the responsive view uses `.mobile-installment-card` and “Công nợ Shopee”; the keyboard path check also expects a payment button to receive focus from its current Tab step. These checks still need to be reconciled with the current responsive UI; the targeted preview-isolation and layout checks passed.

## Remaining visual differences

The final9 candidate was compared directly with all approved Admin desktop, Viewer desktop/mobile, and right-drawer references:

- **Admin desktop (1440×1000):** The debt card now has the illustrated lotus and water edge, clear amount, small Shopee mark at left, and smaller pink bag at right. The desktop layout and hierarchy align closely. Product cards and the current-cycle panel remain somewhat denser/shorter than the mockup, leaving more bottom whitespace; this does not disrupt the composition.
- **Viewer desktop (1440×1000):** Role navigation and crown pill align with the reference. The same hero composition is present and the debt amount remains unobstructed. The brand lockup and profile portrait are simpler illustrations than the approved artwork.
- **Admin and Viewer mobile (390×844):** The two visible plan cards match the approved mobile composition. The illustrated water/lotus edge and smaller bag sit behind the debt amount without overlap. Preview controls remain hidden by default. The portrait and wordmark have simpler illustration details than the mockup.
- **Viewer right-side drawer (390×844):** The drawer opens from the right with the correct active Overview, Orders, Installments, crown role pill, and sign-out actions. Its 74vw width matches the approved composite closely. Profile and brand illustrations remain simpler than the reference.

Visual acceptance: **PASS** for the approved layout and responsive composition. Final9 closes the material hero scene, bag scale/overlap, drawer width, and mobile card-count gaps. Minor residuals are the simpler avatar/wordmark illustrations and slightly denser desktop cards; these are cosmetic and do not create a material mismatch.

## App accessibility findings

These findings came from actual local application E2E axe scans, distinct from the isolated `?demo=design` screenshots. Before contrast fix `67b510a`, scans found serious contrast issues in Admin Orders `.apply-order-filters` and Viewer Orders `.primary-button` (1.22:1; `#116b4a` on `#147a56`) and Admin Reports `div > small` (4.29:1; `#658074` on white). The fix switched filter text to white on Shopee green and darkened report copy. FE contrast measurements after the fix were 5.32:1 for the default filter, 8.48:1 on hover, and 4.66:1 for report copy.

I independently reran axe against the application after contrast remediation and final9 art/drawer refinement `cf14c47e62ca096b1be94fb8a8659b75cac4022d`: **12/12 passed** across Chrome and Edge desktop, 390px, and 320px. The scans found no WCAG 2.1 A/AA violations on the covered surfaces. On desktop, the Admin scan checks the Profile dialog; on mobile, it checks the responsive navigation drawer because the edit-profile action is not exposed in the mobile UI. The Admin mobile scan helper also selects the visible brand button when the desktop sidebar brand is hidden. Axe assertions remain enabled.

Evidence is in `test-results/v021-sen-vuon-qa-a11y-final9/`. Exact PowerShell command:

```powershell
$env:PLAYWRIGHT_PORT_BASE='8120'
$env:PLAYWRIGHT_OUTPUT_DIR='test-results/v021-sen-vuon-qa-a11y-final9'
pnpm exec playwright test tests/e2e/accessibility.spec.ts --project=chrome-desktop --project=edge-desktop --project=chrome-mobile-390 --project=edge-mobile-390 --project=chrome-mobile-320 --project=edge-mobile-320 --workers=1
```

## QA scope and gates

- Navigation tests use the desktop sidebar or the accessible `Mở menu điều hướng` right drawer. Coverage includes role navigation, canonical direct routes, refresh, browser Back/Forward, auth hash preservation, and retired `?tab=` URL normalization.
- Local demo isolation is tested only against the local Playwright dev server: `/?demo=design` must render, attempts to reach non-local or API/Supabase endpoints are denied and recorded, and local/session storage snapshots must remain unchanged.
- Production UI smoke defaults to `https://shopeelin.vercel.app/` and retains `PROD_UI_BASE_URL` override. It mocks Supabase, blocks unrelated network access, and only opens/fills/closes Add Order without saving. The workflow was not triggered and Production was not accessed.
- Production smoke was audited statically but not run; no hosted app or workflow was accessed.
- Unit tests: `pnpm test:unit` — 71 passed across 6 files.
- Final focused E2E run: **74/74 passed** across Chrome and Edge desktop, 390px, and 320px, plus Chrome/Edge hosted-auth desktop. It covered New Report preview, recipient selection and confirmation; Accounts and Payment Settings role access; Viewer QR flows; canonical routes, refresh, Back/Forward, and old URL normalization.
- Follow-up focused checks also passed: Admin installment create/record flow 6/6; Viewer QR direct-detail flow 6/6; Admin overview controls 6/6; responsive role/direct-route/history set 38/38.
- Accessibility scans: 12/12 passed after contrast remediation and final9.
- Local demo isolation: 4/4 passed in Chrome/Edge desktop and 390px mobile on the local dev server; no backend/external requests were attempted and persistent storage stayed unchanged. This was rerun on final9.
- Final9 responsive role/routes/history rerun: 38/38 passed across Chrome/Edge desktop, 390px, and 320px, plus hosted-auth desktop projects.
- Final6 focused QR detail and Admin overview checks: QR detail 6/6 passed after updating its heading selector; Admin overview/installment controls 6/6 passed after asserting the shared overview title (mobile intentionally omits the desktop debt-card heading).
- The final9 visual review is accepted for layout and responsive composition; minor avatar/wordmark art simplification remains disclosed above.

Local demo isolation command (PowerShell):

```powershell
$env:PLAYWRIGHT_PORT_BASE='8120'
$env:PLAYWRIGHT_OUTPUT_DIR='test-results/v021-sen-vuon-qa-local-demo-isolation-final9'
pnpm exec playwright test tests/e2e/local-design-preview.spec.ts --project=chrome-desktop --project=edge-desktop --project=chrome-mobile-390 --project=edge-mobile-390 --workers=1
```

Final9 screenshot capture used the local Vite server from this QA checkout and the preserved script `test-results/v021-sen-vuon-qa-final9-cf14c47/capture.mjs`; it captured direct Admin and Viewer roles, then opened the right drawer for the fifth view. No hosted site or production data was accessed.

Final6 responsive role/navigation command:

```powershell
$env:PLAYWRIGHT_PORT_BASE='8120'
$env:PLAYWRIGHT_OUTPUT_DIR='test-results/v021-sen-vuon-qa-nav-final9'
pnpm exec playwright test tests/e2e/app.spec.ts tests/e2e/v021-viewer-visual.spec.ts tests/e2e/auth-routing.spec.ts --project=chrome-desktop --project=edge-desktop --project=chrome-mobile-390 --project=edge-mobile-390 --project=chrome-mobile-320 --project=edge-mobile-320 --project=chrome-hosted-auth --project=edge-hosted-auth --workers=1 --grep="Admin can open account management|Viewer cannot open payment settings|Viewer can open orders and installments|All tabs survive refresh|Viewer cannot open either Admin-only|Viewer Reports route redirects|signed-in session restores"
```

Exact final E2E command (PowerShell):

```powershell
$env:PLAYWRIGHT_PORT_BASE='8120'
$env:PLAYWRIGHT_OUTPUT_DIR='test-results/v021-sen-vuon-qa-74-final'
pnpm exec playwright test tests/e2e/app.spec.ts tests/e2e/admin-new-report.spec.ts tests/e2e/auth-routing.spec.ts tests/e2e/v021-viewer-visual.spec.ts tests/e2e/v020-viewer-qr.spec.ts --project=chrome-desktop --project=edge-desktop --project=chrome-mobile-390 --project=edge-mobile-390 --project=chrome-mobile-320 --project=edge-mobile-320 --project=chrome-hosted-auth --project=edge-hosted-auth --workers=1 --grep="Admin can open account management|Viewer cannot open payment settings|Viewer can open orders and installments|All tabs survive refresh|Viewer cannot open either Admin-only|Viewer Reports route redirects|Admin overview and installment controls|Admin Reports remain accessible|Admin can choose report recipients|Admin confirms and sends|Admin New Report previews|Viewer gets direct detail navigation|signed-in session restores"
```
