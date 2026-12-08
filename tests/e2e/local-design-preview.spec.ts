import { expect, test } from './fixtures'

test('local design preview renders without backend requests or persistent storage writes', async ({ page, baseURL }) => {
  const deniedRequests: string[] = []
  const appOrigin = new URL(baseURL!).origin

  await page.addInitScript(() => {
    const win = window as Window & { __designPreviewStorageBefore?: string }
    win.__designPreviewStorageBefore = JSON.stringify({
      local: Object.entries(localStorage).sort(([a], [b]) => a.localeCompare(b)),
      session: Object.entries(sessionStorage).sort(([a], [b]) => a.localeCompare(b)),
    })
  })

  await page.route('**/*', async (route) => {
    const requestUrl = new URL(route.request().url())
    const isBackendPath = /(^|\/)(api|supabase)(\/|$)/i.test(requestUrl.pathname)
    if (requestUrl.origin !== appOrigin || isBackendPath) {
      deniedRequests.push(requestUrl.href)
      await route.abort()
      return
    }
    await route.continue()
  })

  await page.goto('/?demo=design')
  await expect(page.locator('.local-preview')).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Tổng quan tài chính' })).toBeVisible()
  expect(deniedRequests).toEqual([])

  await page.setViewportSize({ width: 1280, height: 800 })
  await page.goto('/?demo=design&previewControls=1')
  await page.getByRole('button', { name: 'Viewer', exact: true }).click()
  await expect(page.locator('.preview-sidebar .preview-nav button')).toHaveCount(3)
  await expect(page.locator('.preview-sidebar .preview-nav')).toContainText('Đơn Hàng')
  await expect(page.locator('.preview-sidebar .preview-nav')).toContainText('Trả Góp')
  await expect(page.locator('.preview-sidebar .preview-nav')).not.toContainText('Quản Lý Báo Cáo')
  await expect(page.locator('.preview-sidebar .preview-profile')).toContainText('Bé Lin')

  await page.setViewportSize({ width: 320, height: 780 })
  const menuTrigger = page.getByRole('button', { name: 'Mở menu điều hướng' })
  const triggerBounds = await menuTrigger.boundingBox()
  expect(triggerBounds?.width).toBeGreaterThanOrEqual(44)
  expect(triggerBounds?.height).toBeGreaterThanOrEqual(44)
  await menuTrigger.click()
  const drawer = page.getByRole('dialog', { name: 'Menu ShopeeLin' })
  await expect(drawer.locator('.preview-nav button')).toHaveCount(3)
  await expect(drawer).toContainText('Bé Lin')
  const drawerBounds = await drawer.boundingBox()
  expect(drawerBounds).not.toBeNull()
  expect(drawerBounds!.x).toBeGreaterThan(0)
  expect(drawerBounds!.x + drawerBounds!.width).toBeGreaterThanOrEqual(320)
  await drawer.getByRole('button', { name: 'Đóng menu' }).click()

  const storageAfter = await page.evaluate(() => JSON.stringify({
    local: Object.entries(localStorage).sort(([a], [b]) => a.localeCompare(b)),
    session: Object.entries(sessionStorage).sort(([a], [b]) => a.localeCompare(b)),
  }))
  const storageBefore = await page.evaluate(() => (window as Window & { __designPreviewStorageBefore?: string }).__designPreviewStorageBefore)
  expect(storageAfter).toBe(storageBefore)
})
