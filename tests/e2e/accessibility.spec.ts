import AxeBuilder from '@axe-core/playwright'
import { test, expect, mockSupabase, signIn, navigateToAppTab, openAppNavigation, openLocalAccountPicker } from './fixtures'
import type { Page } from '@playwright/test'

type AccessibilityFinding = { surface: string; id: string; impact: string | undefined; help: string; targets: string[]; failureSummaries: string[] }

async function collectAccessibilityViolations(page: Page, surface: string): Promise<AccessibilityFinding[]> {
  await expect.poll(
    () => page.evaluate(() => document.getAnimations({ subtree: true }).filter(({ playState }) => playState === 'running').length),
    { timeout: 1_000 },
  ).toBe(0)
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze()

  return results.violations.map(({ id, impact, help, nodes }) => ({
      surface,
      id,
      impact,
      help,
      targets: nodes.map(({ target }) => target.join(' ')),
      failureSummaries: nodes.map(({ failureSummary }) => failureSummary ?? ''),
    }))
}

test('Login and authenticated application surfaces pass automated accessibility checks', async ({ page }, testInfo) => {
  // This test runs seven full axe scans; allow time when it shares workers with mobile OCR/QR tests.
  testInfo.setTimeout(60_000)
  const findings: AccessibilityFinding[] = []
  await page.goto('/')
  await openLocalAccountPicker(page)
  await expect(page.getByRole('heading', { name: 'Chọn Tài Khoản' })).toBeVisible()
  findings.push(...await collectAccessibilityViolations(page, 'Local account picker'))

  await mockSupabase(page, 'admin')
  await signIn(page, 'admin')
  findings.push(...await collectAccessibilityViolations(page, 'Admin overview'))

  await navigateToAppTab(page, 'orders')
  await expect(page.getByRole('heading', { name: 'Quản Lý Đơn Hàng' })).toBeVisible()
  findings.push(...await collectAccessibilityViolations(page, 'Admin orders'))

  await navigateToAppTab(page, 'installments')
  await expect(page.getByRole('heading', { name: 'Quản Lý Trả Góp' })).toBeVisible()
  findings.push(...await collectAccessibilityViolations(page, 'Admin installments'))

  await navigateToAppTab(page, 'reports')
  await expect(page.getByRole('heading', { name: 'Báo Cáo', exact: true })).toBeVisible()
  findings.push(...await collectAccessibilityViolations(page, 'Admin reports'))

  await navigateToAppTab(page, 'accounts')
  await expect(page.getByRole('heading', { name: 'Quản Lý Tài Khoản' })).toBeVisible()
  findings.push(...await collectAccessibilityViolations(page, 'Admin account management'))

  const profileButton = page.getByRole('button', { name: 'Mở Hồ Sơ', exact: true }).filter({ visible: true }).first()
  if (await profileButton.isVisible()) {
    await profileButton.click()
    await expect(page.getByRole('dialog', { name: 'Hồ Sơ' })).toBeVisible()
    findings.push(...await collectAccessibilityViolations(page, 'Profile dialog'))
  } else {
    await openAppNavigation(page)
    await expect(page.getByRole('dialog', { name: 'Menu ShopeeLin' })).toBeVisible()
    findings.push(...await collectAccessibilityViolations(page, 'Viewer/Admin mobile navigation drawer'))
    await page.getByRole('dialog', { name: 'Menu ShopeeLin' }).getByRole('button', { name: 'Đóng menu' }).click()
  }
  expect(findings.map(({ surface, id, impact, help, targets, failureSummaries }) => `${surface}: ${id} (${impact}) — ${help}; selector ${targets.join(', ')}; ${failureSummaries.join(' | ')}`), 'WCAG 2.1 A/AA violations by UI surface').toEqual([])
})

test('Viewer payment and order surfaces pass automated accessibility checks', async ({ page }) => {
  const findings: AccessibilityFinding[] = []
  await page.goto('/')
  await mockSupabase(page, 'viewer', {
    orders: [{ id: 'axe-payment', description: 'Accessibility payment fixture', placed_at: '2026-12-01', amount: 5000, status: 'unpaid', billing_cycle_id: null }],
    paymentSettings: {
      singleton: true,
      note: 'Accessibility payment note',
      qr_image_path: 'admin/payment-qr.png',
      installment_qr_image_path: null,
      updated_at: '',
      updated_by: null,
    },
  })
  await signIn(page, 'viewer')

  const mobilePaymentAction = page.locator('.mobile-shopee-debt-card .mobile-debt-pay-button:visible')
  if (await mobilePaymentAction.count()) {
    await expect(mobilePaymentAction).toHaveAccessibleName('Thanh Toán')
    await mobilePaymentAction.click()
  } else {
    await page.locator('.overview-debt-card > button:visible').click()
  }
  await expect(page.getByRole('dialog', { name: 'Thanh toán' })).toBeVisible()
  findings.push(...await collectAccessibilityViolations(page, 'Viewer payment dialog'))
  await page.getByRole('button', { name: 'Đóng' }).click()

  await navigateToAppTab(page, 'orders')
  await expect(page.getByRole('heading', { name: 'Đơn hàng' })).toBeVisible()
  findings.push(...await collectAccessibilityViolations(page, 'Viewer orders'))
  expect(findings.map(({ surface, id, impact, help, targets, failureSummaries }) => `${surface}: ${id} (${impact}) — ${help}; selector ${targets.join(', ')}; ${failureSummaries.join(' | ')}`), 'WCAG 2.1 A/AA violations by UI surface').toEqual([])
})
