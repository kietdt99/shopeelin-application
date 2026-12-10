import { expect, mockSupabase, signIn, test } from './fixtures'
import type { Locator } from '@playwright/test'

const logoAssetSuffix = '/shopeelin-lotus.svg'

async function expectVisibleLotusLogo(image: Locator) {
  await expect(image).toBeVisible()
  await expect(image).toHaveAttribute('src', new RegExp(`${logoAssetSuffix.replaceAll('/', '\\/')}$`))
  await expect.poll(() => image.evaluate((element: HTMLImageElement) => element.complete && element.naturalWidth > 0)).toBe(true)
}

async function expectSingleLineWordmark(wordmark: Locator) {
  await expect(wordmark).toHaveText('ShopeeLin')
  const box = await wordmark.boundingBox()
  expect(box, 'wordmark should have a rendered box').not.toBeNull()
  expect(box!.height, 'ShopeeLin should stay on one line above its underline').toBeLessThan(32)
}

test('document title and favicon use the ShopeeLin identity', async ({ page }) => {
  await page.goto('/')
  await expect(page).toHaveTitle('ShopeeLin')

  const icon = page.locator('link[rel="icon"]')
  await expect(icon).toHaveAttribute('href', './favicon.svg')
  const href = await icon.evaluate((element) => (element as HTMLLinkElement).href)
  const response = await page.request.get(href)
  expect(response.ok()).toBe(true)
  expect(response.headers()['content-type']).toContain('image/svg+xml')
  expect(await response.text()).toContain('<svg')
})

for (const role of ['admin', 'viewer'] as const) {
  test(`${role} app header renders the selected Sen Vuon wordmark`, async ({ page }) => {
    await page.goto('/')
    await mockSupabase(page, role)
    await signIn(page, role)

    const brand = page.getByRole('button', { name: /^ShopeeLin/ }).first()
    await expect(brand).toBeVisible()
    const mark = brand.locator('.shopeelin-brand__mark')
    await expectVisibleLotusLogo(mark)
    await expectSingleLineWordmark(brand.locator('.shopeelin-brand__wordmark'))
    await expect(page).toHaveTitle('ShopeeLin')
  })
}

test('login form renders the Sen Vuon logo', async ({ page }) => {
  await mockSupabase(page, 'viewer')
  const configuredPort = Number(process.env.PLAYWRIGHT_PORT_BASE) || 4173
  await page.goto(`http://127.0.0.1:${configuredPort + 1}/`)
  await expect(page.getByLabel('Email')).toBeVisible()
  await expectVisibleLotusLogo(page.locator('.login-brand .shopeelin-brand__mark'))
  await expectSingleLineWordmark(page.locator('.login-brand .shopeelin-brand__wordmark'))
  await expect(page).toHaveTitle('ShopeeLin')
})

test('local account picker also renders the Sen Vuon logo', async ({ page }) => {
  await page.goto('/')
  const brandTrigger = page.getByTestId('login-brand-trigger')
  await expect(brandTrigger).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Chọn Tài Khoản' })).toHaveCount(0)
  for (let tap = 0; tap < 5; tap += 1) {
    await brandTrigger.click()
  }
  await expect(page.getByRole('heading', { name: 'Chọn Tài Khoản' })).toBeVisible()
  await expectVisibleLotusLogo(page.locator('.auth-card .login-brand .shopeelin-brand__mark'))
  await expectSingleLineWordmark(page.locator('.auth-card .login-brand .shopeelin-brand__wordmark'))
})

test('loading overlay renders the Sen Vuon logo while app data is pending', async ({ page }) => {
  await page.goto('/')
  await mockSupabase(page, 'viewer', { responseDelays: { billing_cycles: 2_500 } })
  await signIn(page, 'viewer')
  await page.goto('/?tab=orders')

  await expect(page.getByRole('status', { name: 'Đang tải ShopeeLin' })).toBeVisible()
  await expectVisibleLotusLogo(page.locator('.loading-spinner img'))
  await expect(page.getByRole('heading', { name: 'Đơn hàng' })).toHaveCount(0)
})

for (const role of ['admin', 'viewer'] as const) {
  test(`${role} overview keeps Shopee debt distinct from installment cards`, async ({ page }) => {
    await page.goto('/')
    await mockSupabase(page, role, {
      installmentSummary: [
        { id: `brand-plan-partial-${role}`, name: 'S25 Ultra', total_amount: 21_599_000, total_paid: 3_599_000, payment_qr_image_path: 'viewer/s25-qr.png' },
        { id: `brand-plan-paid-${role}`, name: 'Headphones', total_amount: 1_000_000, total_paid: 1_000_000, payment_qr_image_path: null },
      ],
    })
    await signIn(page, role)

    const debt = page.locator('.overview-debt-card:visible, .mobile-shopee-debt-card:visible').first()
    const installment = page.locator('.overview-installment-card:visible, .mobile-installment-card:visible').filter({ hasText: 'S25 Ultra' })
    await expect(debt).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Công Nợ Shopee', exact: true })).toBeVisible()
    await expect(installment).toBeVisible()
    await expect(page.locator('.overview-installment-card, .mobile-installment-card').filter({ hasText: 'Headphones' })).toHaveCount(0)

    const surfaces = await page.evaluate(() => {
      const visible = <T extends HTMLElement>(selector: string) => Array.from(document.querySelectorAll<T>(selector)).find((element) => element.getClientRects().length > 0)!
      const debt = visible<HTMLElement>('.overview-debt-card, .mobile-shopee-debt-card')
      const installment = visible<HTMLElement>('.overview-installment-card, .mobile-installment-card')
      const art = installment.querySelector<HTMLElement>('.overview-product-art, .mobile-product-art')!
      return {
        debtBackground: getComputedStyle(debt).backgroundImage,
        installmentBackgroundColor: getComputedStyle(installment).backgroundColor,
        installmentBackground: getComputedStyle(installment).backgroundImage,
        installmentBorder: getComputedStyle(installment).borderColor,
        productArtBackgroundColor: getComputedStyle(art).backgroundColor,
        productArtBackground: getComputedStyle(art).backgroundImage,
      }
    })
    expect(surfaces.debtBackground).toMatch(/(?:232,\s*248,\s*239|217,\s*241,\s*228|231,\s*247,\s*238|229,\s*247,\s*237)/)
    if ((page.viewportSize()?.width ?? 1280) <= 520) {
      expect(surfaces.installmentBackgroundColor).toBe('rgba(255, 255, 255, 0.94)')
      expect(surfaces.productArtBackgroundColor).toBe('rgb(255, 255, 255)')
    } else {
      expect(`${surfaces.installmentBackground} ${surfaces.installmentBorder} ${surfaces.productArtBackground}`).toMatch(/(?:255,\s*(?:248|249|246),\s*(?:251|252|250)|253,\s*(?:235|238|232),\s*(?:243|245|240)|239,\s*194,\s*212|242,\s*220,\s*229)/)
    }
    expect(surfaces.debtBackground).not.toContain('238, 77, 45')
  })
}
