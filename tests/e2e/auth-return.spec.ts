import { test, expect, mockSupabase } from './fixtures'

test.use({ trace: 'off', screenshot: 'off', video: 'off' })

test('ordinary password login ignores a stale password-setup marker', async ({ page }) => {
  await mockSupabase(page, 'admin')
  await page.addInitScript(() => localStorage.setItem('shopee-lin-password-setup', 'true'))
  await page.goto('/')

  await page.getByLabel('Email').fill('admin@example.test')
  await page.getByRole('textbox', { name: 'Mật Khẩu' }).fill('test-password')
  await page.getByRole('button', { name: 'Đăng nhập' }).click()

  await expect(page.getByRole('heading', { name: 'Tổng Quan Tài Chính' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Đặt Mật Khẩu' })).toHaveCount(0)
})
