import { expect, mockSupabase, navigateToAppTab, signIn, test, type MockCycle, type MockOrder } from './fixtures'

const cycle: MockCycle = {
  id: 'schema-compat-cycle',
  label: '12.2026',
  starts_on: '2026-11-21',
  ends_on: '2026-12-20',
  opening_balance: 0,
  status: 'open',
}

const order: MockOrder = {
  id: 'schema-compat-order',
  description: 'Retained Production order',
  placed_at: '2026-11-25',
  amount: 125000,
  status: 'unpaid',
  billing_cycle_id: cycle.id,
}

test('Admin Orders remain visible when an older database has no item_snapshot column', async ({ page }) => {
  await mockSupabase(page, 'admin', { orders: [order], cycles: [cycle] })
  await page.route('**/rest/v1/orders*', async (route) => {
    const select = new URL(route.request().url()).searchParams.get('select') ?? ''
    if (select.split(',').includes('item_snapshot')) {
      await route.fulfill({
        status: 400,
        contentType: 'application/json',
        body: JSON.stringify({ code: '42703', message: 'column orders.item_snapshot does not exist' }),
      })
      return
    }
    await route.fallback()
  })

  await page.goto('/')
  await signIn(page, 'admin')
  await navigateToAppTab(page, 'orders')

  await expect(page.locator('.order-row')).toHaveCount(1)
  await expect(page.locator('.order-row').first()).toContainText('Retained Production order')
})
