import { test, expect, mockSupabase, signIn } from './fixtures'

test('Hosted login form rejects an invalid password', async ({ page }) => {
  await mockSupabase(page, 'viewer')
  await page.goto('/')
  await expect(page.getByLabel('Email')).toBeVisible()
  await expect(page.getByRole('textbox', { name: 'Mật Khẩu' })).toBeVisible()
  await page.getByLabel('Email').fill('viewer@example.test')
  await page.getByRole('textbox', { name: 'Mật Khẩu' }).fill('wrong-password')
  await page.getByRole('button', { name: 'Đăng nhập' }).click()
  await expect(page.getByText('Email hoặc mật khẩu chưa đúng.')).toBeVisible()
})

test('Viewer sees the no-QR fallback and cannot open payment without a configured image', async ({ page }) => {
  await mockSupabase(page, 'viewer')
  await page.goto('/')
  await signIn(page, 'viewer')

  const card = page.locator('.overview-debt-card')
  await expect(card.getByRole('heading', { name: 'Công nợ Shopee' })).toBeVisible()
  await expect(card.getByText('Hiện không còn dư nợ Shopee.')).toBeVisible()
  await expect(card.getByRole('img', { name: 'Ảnh QR thanh toán' })).toHaveCount(0)
  await expect(card.getByRole('button', { name: 'Mở mã QR thanh toán dư nợ Shopee' })).toBeDisabled()
  await expect(page.getByRole('dialog', { name: 'Thanh toán' })).toHaveCount(0)
  await expect(page.getByText('Chưa cấu hình tên người nhận')).toHaveCount(0)
  await expect(page.getByText(/Chưa cấu hình số tài khoản/)).toHaveCount(0)
})
