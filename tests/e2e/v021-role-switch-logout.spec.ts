import { expect, mockSupabase, navigateToAppTab, signIn, test, type TestRole } from './fixtures'

const userIds: Record<TestRole, string> = {
  admin: '00000000-0000-4000-8000-000000000001',
  viewer: '00000000-0000-4000-8000-000000000002',
}

const userEmails: Record<TestRole, string> = {
  admin: 'admin@example.test',
  viewer: 'viewer@example.test',
}

async function allowSwitchToRole(page: import('@playwright/test').Page, role: TestRole) {
  const displayName = role === 'admin' ? 'Bé Kịt Thần Kỳ' : 'Bé Lin Tốc Độ Cao'
  const user = {
    id: userIds[role],
    aud: 'authenticated',
    role: 'authenticated',
    email: userEmails[role],
    app_metadata: { provider: 'email', providers: ['email'] },
    user_metadata: {},
    identities: [],
    created_at: '2026-01-01T00:00:00.000Z',
  }
  await page.route('**/auth/v1/token*', async (route) => {
    const body = route.request().postDataJSON() as { email?: string; password?: string }
    const regularLogin = body.email === userEmails[role] && body.password === 'test-password'
    if (!regularLogin) return route.fallback()
    await route.fulfill({
      status: 200,
      json: {
        access_token: `role-switch-access-${role}`,
        token_type: 'bearer',
        expires_in: 3600,
        expires_at: Math.floor(Date.now() / 1000) + 3600,
        refresh_token: `role-switch-refresh-${role}`,
        user: { ...user, email: body.email, user_metadata: { full_name: displayName } },
      },
    })
  })
}

for (const currentRole of ['admin', 'viewer'] as const) {
  const nextRole: TestRole = currentRole === 'admin' ? 'viewer' : 'admin'
  test(`${currentRole} signing out from Installments and switching to ${nextRole} opens Overview`, async ({ page }) => {
    await mockSupabase(page, currentRole)
    await allowSwitchToRole(page, nextRole)
    await page.goto('/')
    await signIn(page, currentRole)

    await navigateToAppTab(page, 'installments')
    await expect(page.getByRole('heading', { name: currentRole === 'admin' ? 'Quản Lý Trả Góp' : 'Trả Góp', exact: true })).toBeVisible()
    await expect(page).toHaveURL((url) => url.pathname === `/installments/${currentRole}`)

    const mobileMenu = page.locator('.mobile-menu-trigger')
    if (await mobileMenu.isVisible()) {
      await mobileMenu.click()
      const drawer = page.getByRole('dialog', { name: 'Menu ShopeeLin' })
      await expect(drawer).toBeVisible()
      await drawer.getByRole('button', { name: 'Đăng Xuất', exact: true }).click()
    } else {
      await page.locator('.sidebar-user-signout').click()
    }
    await expect(page.getByLabel('Email')).toBeVisible()
    await expect(page).toHaveURL((url) => url.pathname === '/')
    await expect(page.locator('.app-shell')).toHaveCount(0)

    await signIn(page, nextRole)
    await expect(page.getByRole('heading', { name: 'Tổng Quan Tài Chính', exact: true })).toBeVisible()
    await expect(page).toHaveURL((url) => url.pathname === '/')
    await expect(page.locator('.installments-page-heading')).toHaveCount(0)
  })
}

test('Viewer direct login deep link restores Installments and preserves safe URL state', async ({ page }) => {
  const deepLink = '/installments/viewer?campaign=login-route#state=return'
  await mockSupabase(page, 'viewer')
  await page.goto(deepLink)
  await expect(page.getByLabel('Email')).toBeVisible()
  await expect(page).toHaveURL(deepLink)

  await signIn(page, 'viewer')
  await expect(page.getByRole('heading', { name: 'Trả Góp', exact: true })).toBeVisible()
  await expect(page).toHaveURL(deepLink)
})
