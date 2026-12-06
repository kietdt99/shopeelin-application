import { renderReportEmail } from './report-email-content.ts'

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
  })

  for (const expected of [
    'Số liệu đã tải lúc 06 tháng 12, 2026 09:00',
    'Tổng dư nợ Shopee chưa thanh toán',
    'Tổng dư nợ có thể khác tổng các kỳ nếu sổ có điều chỉnh đã ghi nhận.',
    '12.2026 (21/11/2026 – 20/12/2026)',
    'Tổng góp: 21.599.000 ₫ · Đã góp: 3.599.000 ₫ · Còn lại: <strong>18.000.000 ₫</strong>',
    'Mở ShopeeLin để xem chi tiết',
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
  })

  if (!html.includes('&lt;img src=x onerror=alert(1)&gt;')) throw new Error('Plan name was not HTML escaped')
  if (html.includes('<img src=x onerror=alert(1)>')) throw new Error('Unescaped plan name was included in email HTML')
})
