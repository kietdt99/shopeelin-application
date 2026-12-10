import AxeBuilder from '@axe-core/playwright'
import { expect, mockSupabase, signIn, test, navigateToAppTab, openAppNavigation, type MockInstallmentSummary } from './fixtures'

const plans: MockInstallmentSummary[] = [
  { id: 'v021-plan-partial', name: 'S25 Ultra', total_amount: 21_599_000, total_paid: 3_599_000, payment_qr_image_path: 'viewer/s25-qr.png' },
  { id: 'v021-plan-half', name: 'Laptop', total_amount: 8_000_000, total_paid: 4_000_000, payment_qr_image_path: 'viewer/laptop-qr.png' },
  { id: 'v021-plan-paid', name: 'Headphones', total_amount: 1_000_000, total_paid: 1_000_000, payment_qr_image_path: 'viewer/headphones-qr.png' },
  { id: 'v021-plan-no-qr', name: 'Tablet', total_amount: 2_000_000, total_paid: 0, payment_qr_image_path: null },
]

const cycle = { id: 'v021-cycle', label: '12.2026', starts_on: '2026-11-21', ends_on: '2026-12-20', opening_balance: 0, status: 'open' as const }

test('Viewer installment progress exposes accurate values and payment eligibility', async ({ page }) => {
  await page.goto('/')
  await mockSupabase(page, 'viewer', { installmentSummary: plans })
  await signIn(page, 'viewer')

  const progress = page.getByRole('progressbar', { name: /^Đã góp / })
  await expect(progress).toHaveCount(3)
  const expected = [
    ['S25 Ultra', '17', 'Đã góp 3.599.000 ₫ trên tổng 21.599.000 ₫'],
    ['Laptop', '50', 'Đã góp 4.000.000 ₫ trên tổng 8.000.000 ₫'],
    ['Tablet', '0', 'Đã góp 0 ₫ trên tổng 2.000.000 ₫'],
  ]
  const cardSelector = (page.viewportSize()?.width ?? 1280) <= 520 ? '.mobile-installment-card' : '.overview-installment-card'
  for (const [name, value, text] of expected) {
    const card = page.locator(cardSelector).filter({ hasText: name })
    const bar = card.getByRole('progressbar', { name: `Đã góp ${name}` })
    await expect(bar).toHaveAttribute('aria-valuemin', '0')
    await expect(bar).toHaveAttribute('aria-valuemax', '100')
    await expect(bar).toHaveAttribute('aria-valuenow', value)
    await expect(bar).toHaveAttribute('aria-valuetext', text)
  }

  await expect(page.locator(cardSelector).filter({ hasText: 'Headphones' })).toHaveCount(0)

  await navigateToAppTab(page, 'installments')
  const noQr = page.locator('.installment-plan-card').filter({ hasText: 'Tablet' })
  await expect(noQr.getByRole('button', { name: /Thanh Toán/ })).toHaveCount(0)
  await expect(noQr.getByRole('status')).toHaveText('Admin chưa thiết lập QR cho khoản này.')
  const paidPlan = page.locator('.installment-plan-card').filter({ has: page.getByRole('heading', { name: 'Headphones', exact: true }) })
  await expect(paidPlan).toBeVisible()
  await expect(paidPlan.getByText('Đã góp đủ')).toBeVisible()
})

test('Viewer overview has no clipping or overlap across the v0.2.1 viewport matrix', async ({ page, expectNoHorizontalOverflow }, testInfo) => {
  await page.goto('/')
  await mockSupabase(page, 'viewer', {
    installmentSummary: plans,
    cycles: [cycle],
    orders: [{ id: 'v021-order', description: 'Synthetic responsive test order', placed_at: '2026-12-01', amount: 25_000, status: 'unpaid', billing_cycle_id: cycle.id }],
  })
  await signIn(page, 'viewer')

  const viewports = [
    { width: 320, height: 568 },
    { width: 384, height: 854 },
    { width: 390, height: 844 },
    { width: 1366, height: 768 },
    { width: 2560, height: 1440 },
  ]
  for (const viewport of viewports) {
    await page.setViewportSize(viewport)
    await expectNoHorizontalOverflow()
    const isMobile = viewport.width <= 520
    const overview = page.locator(isMobile ? '.mobile-overview-presentation' : '.viewer-overview')
    const geometry = await overview.evaluate((root, mobile) => {
      const rect = (element: Element) => {
        const { x, y, width, height, right, bottom } = element.getBoundingClientRect()
        return { x, y, width, height, right, bottom }
      }
      const cards = [...root.querySelectorAll<HTMLElement>(mobile ? '.mobile-shopee-debt-card, .mobile-installment-card' : '.overview-debt-card, .overview-installment-card')].map(rect)
      const buttons = [...root.querySelectorAll<HTMLElement>(mobile ? '.mobile-card-action' : '.overview-debt-card > button')].map(rect)
      return { cards, buttons }
    }, isMobile)
    expect(geometry.cards.length).toBeGreaterThanOrEqual(2)
    for (const card of geometry.cards) {
      expect(card.width, `card should fit at ${viewport.width}px`).toBeGreaterThan(0)
      expect(card.x, `card should not extend beyond left edge at ${viewport.width}px`).toBeGreaterThanOrEqual(0)
      expect(card.right, `card should not extend beyond right edge at ${viewport.width}px`).toBeLessThanOrEqual(viewport.width)
    }
    for (const button of geometry.buttons) {
      expect(button.x, `payment action should fit at ${viewport.width}px`).toBeGreaterThanOrEqual(0)
      expect(button.right, `payment action should fit at ${viewport.width}px`).toBeLessThanOrEqual(viewport.width)
    }
    for (let i = 0; i < geometry.cards.length; i += 1) {
      for (let j = i + 1; j < geometry.cards.length; j += 1) {
        const a = geometry.cards[i]
        const b = geometry.cards[j]
        const overlaps = a.x < b.right && a.right > b.x && a.y < b.bottom && a.bottom > b.y
        expect(overlaps, `summary cards ${i} and ${j} overlap at ${viewport.width}x${viewport.height}`).toBe(false)
      }
    }
    await page.screenshot({ path: testInfo.outputPath(`viewer-overview-${viewport.width}x${viewport.height}.png`), fullPage: true })
  }
})

test('Viewer first fold at 320x568 shows both debts and payment actions with direct detail navigation', async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 320, height: 568 })
  await page.goto('/')
  await mockSupabase(page, 'viewer', {
    installmentSummary: [plans[0]],
    cycles: [cycle],
    orders: [{ id: 'v021-first-fold-order', description: 'Synthetic first-fold test order', placed_at: '2026-12-01', amount: 25_000, status: 'unpaid', billing_cycle_id: cycle.id }],
  })
  await signIn(page, 'viewer')

  const navigation = await openAppNavigation(page)
  await expect(navigation.getByRole('button', { name: 'Đơn Hàng', exact: true })).toBeVisible()
  await expect(navigation.getByRole('button', { name: 'Trả Góp', exact: true })).toBeVisible()
  await expect(page.locator('.mobile-cycle-card > button')).toHaveCount(0)
  await page.locator('.mobile-drawer-close').click()

  const shopeeCard = page.locator('.mobile-shopee-debt-card')
  const installmentCard = page.locator('.mobile-installment-card').filter({ hasText: 'S25 Ultra' })
  await expect(shopeeCard).toContainText('25.000')
  await expect(installmentCard).toContainText('18.000.000')
  const shopeeAction = shopeeCard.getByRole('button', { name: 'Thanh Toán', exact: true })
  await expect(shopeeAction).toBeVisible()
  const installmentAmount = installmentCard.locator('.mobile-installment-copy > p')
  const installmentAction = installmentCard.getByRole('button', { name: 'Mở QR thanh toán S25 Ultra' })
  await expect(installmentAmount).toBeVisible()
  await expect(installmentAction).toBeVisible()
  await expect(installmentAction).toBeEnabled()

  const firstFoldGeometry = await page.evaluate(() => {
    const selectors = [
      '.mobile-shopee-debt-card .mobile-debt-amount',
      '.mobile-shopee-debt-card .mobile-card-action',
      '.mobile-installment-card .mobile-installment-copy > p',
      '.mobile-installment-card .overview-installment-pay-button',
    ]
    return selectors.map((selector) => {
      const element = document.querySelector<HTMLElement>(selector)
      if (!element) return { selector, missing: true, bottom: Number.POSITIVE_INFINITY }
      const rect = element.getBoundingClientRect()
      return { selector, missing: false, top: rect.top, bottom: rect.bottom, visible: rect.width > 0 && rect.height > 0 }
    })
  })
  for (const item of firstFoldGeometry) {
    expect(item.missing, `${item.selector} should exist`).toBe(false)
    expect(item.visible, `${item.selector} should be visible`).toBe(true)
    expect(item.top!, `${item.selector} should start within the initial viewport`).toBeGreaterThanOrEqual(0)
    expect.soft(item.bottom, `${item.selector} should fit within 320x568 without scrolling`).toBeLessThanOrEqual(568)
  }
  await page.screenshot({ path: testInfo.outputPath('viewer-first-fold-320x568.png') })
})

test('Viewer Orders and Installments stay within narrow and desktop layouts', async ({ page, expectNoHorizontalOverflow }, testInfo) => {
  await page.goto('/')
  await mockSupabase(page, 'viewer', {
    installmentSummary: plans,
    cycles: [cycle],
    orders: [{ id: 'v021-detail-order', description: 'Synthetic responsive test order', placed_at: '2026-12-01', amount: 25_000, status: 'unpaid', billing_cycle_id: cycle.id }],
  })
  await signIn(page, 'viewer')
  const navigation = await openAppNavigation(page)
  await expect(navigation.getByRole('button', { name: 'Đơn Hàng', exact: true })).toBeVisible()
  await expect(navigation.getByRole('button', { name: 'Trả Góp', exact: true })).toBeVisible()
  await expect(page.locator('details.viewer-detail-navigation')).toHaveCount(0)

  const cases = [
    { tab: 'Đơn Hàng', heading: 'Đơn hàng', file: 'orders' },
    { tab: 'Trả Góp', heading: 'Trả Góp', file: 'installments' },
  ] as const
  const viewports = [{ width: 320, height: 568 }, { width: 390, height: 844 }, { width: 1366, height: 768 }]

  for (const item of cases) {
    await navigateToAppTab(page, item.tab === 'Đơn Hàng' ? 'orders' : item.tab === 'Trả Góp' ? 'installments' : 'overview')
    const activeNavigation = await openAppNavigation(page)
    await expect(activeNavigation.getByRole('button', { name: item.tab, exact: true })).toHaveAttribute('aria-current', 'page')
    if (await page.getByRole('dialog', { name: 'Menu ShopeeLin' }).isVisible()) await page.getByRole('dialog', { name: 'Menu ShopeeLin' }).getByRole('button', { name: 'Đóng menu' }).click()
    await expect(page.getByRole('heading', { name: item.heading })).toBeVisible()
    for (const viewport of viewports) {
      await page.setViewportSize(viewport)
      await expectNoHorizontalOverflow()
      const panel = page.locator('.main-area > section').first()
      const panelRect = await panel.evaluate((element) => {
        const { x, right, width } = element.getBoundingClientRect()
        return { x, right, width }
      })
      expect(panelRect.width, `${item.tab} panel has width at ${viewport.width}px`).toBeGreaterThan(0)
      expect(panelRect.x, `${item.tab} panel starts inside viewport at ${viewport.width}px`).toBeGreaterThanOrEqual(0)
      expect(panelRect.right, `${item.tab} panel ends inside viewport at ${viewport.width}px`).toBeLessThanOrEqual(viewport.width)
      await page.screenshot({ path: testInfo.outputPath(`viewer-${item.file}-${viewport.width}x${viewport.height}.png`), fullPage: true })
    }
  }
})

test('Viewer Installments passes WCAG 2.1 A/AA scans and exposes no write controls', async ({ page }) => {
  await page.goto('/')
  await mockSupabase(page, 'viewer', { installmentSummary: plans, cycles: [cycle] })
  await signIn(page, 'viewer')
  const violations: string[] = []
  await navigateToAppTab(page, 'installments')
  await expect(page.getByRole('heading', { name: 'Trả Góp' })).toBeVisible()
  await expect(page.getByRole('button', { name: /Tạo Khoản Trả Góp|Ghi Nhận Góp/ })).toHaveCount(0)
  const result = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()
  violations.push(...result.violations.map((item) => `Trả Góp: ${item.id} — ${item.help}: ${item.nodes.map((node) => node.target.join(' ')).join(', ')}`))
  expect(violations, 'WCAG violations on Viewer Installments').toEqual([])
})

test('Viewer Overview and Orders pass automated WCAG 2.1 A/AA scans', async ({ page }) => {
  await page.goto('/')
  await mockSupabase(page, 'viewer', {
    installmentSummary: plans,
    cycles: [cycle],
    orders: [{ id: 'v021-axe-order', description: 'Synthetic contrast review order', placed_at: '2026-12-01', amount: 25_000, status: 'unpaid', billing_cycle_id: cycle.id }],
  })
  await signIn(page, 'viewer')

  const findings: string[] = []
  const scan = async (surface: string) => {
    await expect.poll(
      () => page.evaluate(() => document.getAnimations({ subtree: true }).filter(({ playState }) => playState === 'running').length),
      { timeout: 1_000 },
    ).toBe(0)
    const result = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()
    findings.push(...result.violations.map((item) => `${surface}: ${item.id} — ${item.help}: ${item.nodes.map((node) => `${node.target.join(' ')} (${node.failureSummary ?? 'no failure summary'})`).join('; ')}`))
  }

  await expect(page.getByRole('heading', { name: 'Công Nợ Shopee', exact: true })).toBeVisible()
  await scan('Viewer Overview')
  await navigateToAppTab(page, 'orders')
  await expect(page.getByRole('heading', { name: 'Đơn hàng' })).toBeVisible()
  await scan('Viewer Orders')
  expect(findings, 'WCAG 2.1 A/AA violations on refreshed Viewer surfaces').toEqual([])
})

test('Viewer Reports route redirects to Orders and direct navigation omits Reports', async ({ page }) => {
  await mockSupabase(page, 'viewer', { installmentSummary: plans })
  await page.goto('/?tab=reports')
  await signIn(page, 'viewer')
  await expect(page.getByRole('heading', { name: 'Đơn hàng' })).toBeVisible()
  await expect(page).toHaveURL((url) => url.pathname === '/orders/viewer' && !url.searchParams.has('tab'))
  const navigation = await openAppNavigation(page)
  await expect(navigation.getByRole('button', { name: 'Đơn Hàng', exact: true })).toBeVisible()
  await expect(navigation.getByRole('button', { name: 'Trả Góp', exact: true })).toBeVisible()
  await expect(navigation.getByRole('button', { name: 'Quản Lý Báo Cáo', exact: true })).toHaveCount(0)
  await expect(page.locator('details.viewer-detail-navigation')).toHaveCount(0)

  // Model a legacy browser-history entry from before Reports was removed.
  await page.evaluate(() => window.history.pushState({ legacyTab: 'reports' }, '', '/?tab=reports'))
  if (await page.getByRole('dialog', { name: 'Menu ShopeeLin' }).isVisible()) await page.getByRole('dialog', { name: 'Menu ShopeeLin' }).getByRole('button', { name: 'Đóng menu' }).click()
  await navigateToAppTab(page, 'installments')
  await expect(page.getByRole('heading', { name: 'Trả Góp' })).toBeVisible()
  await page.goBack()
  await expect(page.getByRole('heading', { name: 'Đơn hàng' })).toBeVisible()
  await expect(page).toHaveURL((url) => url.pathname === '/orders/viewer' && !url.searchParams.has('tab'))
  await page.goForward()
  await expect(page.getByRole('heading', { name: 'Trả Góp' })).toBeVisible()
  await expect(page).toHaveURL((url) => url.pathname === '/installments/viewer' && !url.searchParams.has('tab'))
})

test('Reduced motion removes installment progress and payment-action transitions', async ({ page }) => {
  await page.goto('/')
  await mockSupabase(page, 'viewer', { installmentSummary: [plans[0]], paymentSettings: { singleton: true, note: '', qr_image_path: 'admin/payment-qr.svg', updated_at: '', updated_by: null } })
  await signIn(page, 'viewer')
  await navigateToAppTab(page, 'installments')
  await page.emulateMedia({ reducedMotion: 'reduce' })
  const card = page.locator('.installment-plan-card').filter({ hasText: 'S25 Ultra' })
  const durations = await card.evaluate((element) => ({
    prefersReducedMotion: matchMedia('(prefers-reduced-motion: reduce)').matches,
    progress: getComputedStyle(element.querySelector('.installment-plan-progress > span')!).transitionDuration,
    action: getComputedStyle(element.querySelector('.installment-plan-payment > button')!).transitionDuration,
  }))
  expect(durations.progress.split(',').every((duration) => Number.parseFloat(duration) <= 0.00001)).toBe(true)
  expect(durations.action.split(',').every((duration) => Number.parseFloat(duration) <= 0.00001)).toBe(true)
})

test('Viewer key path has visible keyboard focus in navigation order and 44px touch targets', async ({ page }) => {
  await page.goto('/')
  await mockSupabase(page, 'viewer', { installmentSummary: [plans[0]], orders: [] })
  await signIn(page, 'viewer')

  const navigation = await openAppNavigation(page)
  const isMobile = (page.viewportSize()?.width ?? 1280) <= 900
  const overviewTab = navigation.getByRole('button', { name: 'Tổng Quan', exact: true })
  const ordersTab = navigation.getByRole('button', { name: 'Đơn Hàng', exact: true })
  const installmentsTab = navigation.getByRole('button', { name: 'Trả Góp', exact: true })
  if (isMobile) {
    await expect(page.getByRole('dialog', { name: 'Menu ShopeeLin' }).getByRole('button', { name: 'Đóng menu' })).toBeFocused()
    await page.keyboard.press('Tab')
    await expect(overviewTab).toBeFocused()
    await expect.poll(() => overviewTab.evaluate((element) => element.matches(':focus-visible'))).toBe(true)
    await page.keyboard.press('Tab')
    await expect(ordersTab).toBeFocused()
    await expect.poll(() => ordersTab.evaluate((element) => element.matches(':focus-visible'))).toBe(true)
    await page.keyboard.press('Tab')
    await expect(installmentsTab).toBeFocused()
    await expect.poll(() => installmentsTab.evaluate((element) => element.matches(':focus-visible'))).toBe(true)
    await page.keyboard.press('Enter')
    await expect(page.getByRole('button', { name: 'Mở menu điều hướng', exact: true })).toBeFocused()
  } else {
    await overviewTab.focus()
    await page.keyboard.press('Tab')
    await expect(ordersTab).toBeFocused()
    await expect.poll(() => ordersTab.evaluate((element) => element.matches(':focus-visible'))).toBe(true)
    await page.keyboard.press('Tab')
    await expect(installmentsTab).toBeFocused()
    await expect.poll(() => installmentsTab.evaluate((element) => element.matches(':focus-visible'))).toBe(true)
    await page.keyboard.press('Enter')
  }
  await expect(page.getByRole('heading', { name: 'Trả Góp' })).toBeVisible()
  if (isMobile) await page.getByRole('button', { name: 'Mở menu điều hướng', exact: true }).press('Tab')
  const paymentButton = page.locator('.installment-plan-card').filter({ has: page.getByRole('heading', { name: 'S25 Ultra', exact: true }) }).getByRole('button', { name: /Thanh Toán · QR/ })
  for (let tabCount = 0; tabCount < 24 && !(await paymentButton.evaluate((element) => element === document.activeElement)); tabCount += 1) {
    await page.keyboard.press('Tab')
  }
  await expect(paymentButton).toBeFocused()
  await expect.poll(() => paymentButton.evaluate((element) => element.matches(':focus-visible'))).toBe(true)

  for (const viewport of [{ width: 320, height: 568 }, { width: 390, height: 844 }]) {
    await page.setViewportSize(viewport)
    if (viewport.width === 320) {
      if (await page.getByRole('dialog', { name: 'Menu ShopeeLin' }).isVisible()) await page.getByRole('dialog', { name: 'Menu ShopeeLin' }).getByRole('button', { name: 'Đóng menu' }).click()
      await navigateToAppTab(page, 'overview')
      await expect(page.getByRole('heading', { name: 'Tổng Quan Tài Chính' })).toBeVisible()
    }
    const geometry = await page.evaluate(() => {
      const selectors = [
        '.mobile-menu-trigger',
        '.mobile-shopee-debt-card .mobile-card-action',
      ]
      return selectors.map((selector) => {
        const element = document.querySelector<HTMLElement>(selector)
        if (!element) return { selector, missing: true, width: 0, height: 0 }
        const { width, height } = element.getBoundingClientRect()
        return { selector, missing: false, width, height }
      })
    })
    for (const target of geometry) {
      expect(target.missing, `${target.selector} should exist at ${viewport.width}px`).toBe(false)
      expect(target.width, `${target.selector} width at ${viewport.width}px`).toBeGreaterThanOrEqual(44)
      expect(target.height, `${target.selector} height at ${viewport.width}px`).toBeGreaterThanOrEqual(44)
    }
  }
})

test('Admin overview and installment controls remain available after Viewer refresh', async ({ page }) => {
  await page.goto('/')
  await mockSupabase(page, 'admin', { installmentSummary: plans })
  await signIn(page, 'admin')
  await expect(page.locator('.app-shell-viewer')).toHaveCount(0)
  await expect(page.locator('.mobile-overview-presentation')).toHaveCount(1)
  await expect(page.getByRole('heading', { name: 'Tổng Quan Tài Chính', exact: true })).toBeVisible()
  await navigateToAppTab(page, 'installments')
  await expect(page.getByRole('button', { name: 'Tạo Khoản Trả Góp' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Ghi Nhận Lần Góp' }).first()).toBeVisible()
  await navigateToAppTab(page, 'reports')
  await expect(page.getByRole('button', { name: /Khóa sổ kỳ này|Mở khóa kỳ/ })).toHaveCount(0)
})

test('Admin Reports remain accessible and show the approved New Report preview', async ({ page }) => {
  await mockSupabase(page, 'admin', {
    installmentSummary: plans,
    cycles: [cycle],
    orders: [{ id: 'v021-admin-report-order', description: 'Synthetic Admin report order', placed_at: '2026-12-01', amount: 25_000, status: 'unpaid', billing_cycle_id: cycle.id }],
  })
  await page.goto('/')
  await signIn(page, 'admin')
  await navigateToAppTab(page, 'reports')
  await expect(page.getByRole('heading', { name: 'Báo Cáo', exact: true })).toBeVisible()
  await expect(page.getByText('Tổng dư nợ Shopee chưa thanh toán')).toBeVisible()
  await expect(page.getByText('25.000 ₫').first()).toBeVisible()
  await expect(page.getByRole('button', { name: 'Xuất Excel' })).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Lưu PDF' })).toHaveCount(0)
})
