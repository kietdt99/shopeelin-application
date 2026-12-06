import { renderReportEmail, reportEmailSubject } from './report-email-content.ts'
import { isReportSnapshot, stableJson } from './report-snapshot.ts'
import { isAllowedReportOrigin } from './report-origin.ts'

Deno.test('report CORS allows the production origin and this project previews only', () => {
  for (const origin of [
    'https://shopeelin.vercel.app',
    'https://shopeelin-git-feature-release-2a67bc-kiet-dos-projects-5487deb1.vercel.app',
    'http://localhost:5173',
    'http://127.0.0.1:5173',
  ]) {
    if (!isAllowedReportOrigin(origin)) throw new Error(`Expected report origin to be allowed: ${origin}`)
  }
})

Deno.test('report CORS rejects legacy shared Pages and unrelated hosts', () => {
  for (const origin of [
    'https://kietdt99.github.io',
    'https://evil.vercel.app',
    'https://shopeelin-preview.attacker.example',
    'http://shopeelin-git-feature-2a67bc-kiet-dos-projects-5487deb1.vercel.app',
  ]) {
    if (isAllowedReportOrigin(origin)) throw new Error(`Unexpected report origin allow: ${origin}`)
  }
})

Deno.test('email subject includes the report date in Vietnam time', () => {
  const subject = reportEmailSubject('2026-12-05T18:00:00.000Z')
  if (subject !== 'ShopeeLin · Báo cáo dư nợ 06/12/2026') {
    throw new Error(`Unexpected dated subject: ${subject}`)
  }
})

Deno.test('report snapshot comparison ignores JSON object key order', () => {
  const preview = { outstanding: 100, cycles: [{ id: 'c1', label: '12.2026', amount: 100 }], plans: [] }
  const database = { plans: [], cycles: [{ amount: 100, label: '12.2026', id: 'c1' }], outstanding: 100 }
  if (stableJson(preview) !== stableJson(database)) throw new Error('Equivalent snapshots compared as different')
})

Deno.test('report snapshot validation rejects non-integer VND values', () => {
  const candidate = {
    timestamp: '2026-12-06T01:00:00Z',
    content: { outstanding: 1.5, cycles: [], plans: [] },
  }
  if (isReportSnapshot(candidate)) throw new Error('Fractional VND passed snapshot validation')
})

Deno.test('email report copy matches the approved preview content', () => {
  const html = renderReportEmail({
    outstanding: 2_920_769,
    cycles: [{
      label: '12.2026',
      starts_on: '2026-11-21',
      ends_on: '2026-12-20',
      amount: 2_920_769,
    }],
    plans: [{
      name: 'Samsung Galaxy S25 Ultra',
      total_amount: 21_599_000,
      total_paid: 3_599_000,
      remaining: 18_000_000,
      progress: 17,
    }],
    timestampLabel: '06 tháng 12, 2026 09:00',
    appUrl: 'https://shopeelin-git-feature-release-2a67bc-kiet-dos-projects-5487deb1.vercel.app/?tab=installments',
  })

  for (const expected of [
    'Số liệu đã tải lúc 06 tháng 12, 2026 09:00',
    'Tổng dư nợ Shopee chưa thanh toán',
    'Tổng dư nợ có thể khác tổng các kỳ nếu sổ có điều chỉnh đã ghi nhận.',
    '12.2026 (21/11/2026 – 20/12/2026)',
    'Tổng góp: 21.599.000 ₫ · Đã góp: 3.599.000 ₫ · Còn lại: <strong>18.000.000 ₫</strong>',
    'bgcolor="#c43c7a" width="17%"',
    '<table role="presentation" width="100%"',
    'Mở ShopeeLin để xem chi tiết',
    'href="https://shopeelin-git-feature-release-2a67bc-kiet-dos-projects-5487deb1.vercel.app/?tab=installments"',
  ]) {
    if (!html.includes(expected)) throw new Error(`Expected email preview content: ${expected}`)
  }
})

Deno.test('email report escapes database-provided plan names', () => {
  const html = renderReportEmail({
    outstanding: 0,
    cycles: [],
    plans: [{
      name: '<img src=x onerror=alert(1)>',
      total_amount: 100,
      total_paid: 0,
      remaining: 100,
      progress: 0,
    }],
    timestampLabel: '06 tháng 12, 2026 09:00',
    appUrl: 'https://shopeelin.vercel.app/?tab=installments',
  })

  if (!html.includes('&lt;img src=x onerror=alert(1)&gt;')) throw new Error('Plan name was not HTML escaped')
  if (html.includes('<img src=x onerror=alert(1)>')) throw new Error('Unescaped plan name was included in email HTML')
})
