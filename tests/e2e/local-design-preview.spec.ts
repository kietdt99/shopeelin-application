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

  const storageAfter = await page.evaluate(() => JSON.stringify({
    local: Object.entries(localStorage).sort(([a], [b]) => a.localeCompare(b)),
    session: Object.entries(sessionStorage).sort(([a], [b]) => a.localeCompare(b)),
  }))
  const storageBefore = await page.evaluate(() => (window as Window & { __designPreviewStorageBefore?: string }).__designPreviewStorageBefore)
  expect(storageAfter).toBe(storageBefore)
})
