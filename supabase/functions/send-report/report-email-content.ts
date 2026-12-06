type EmailCycle = { label: string; starts_on: string; ends_on: string; amount: number }
type EmailPlan = { name: string; total_amount: number; total_paid: number; remaining: number; progress: number }

export function reportEmailSubject(timestamp: string) {
  const date = new Date(timestamp)
  if (!Number.isFinite(date.getTime())) throw new Error('invalid_report_timestamp')
  const reportDate = new Intl.DateTimeFormat('vi-VN', {
    day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'Asia/Ho_Chi_Minh',
  }).format(date)
  return `ShopeeLin · Báo cáo dư nợ ${reportDate}`
}

export function renderReportEmail(report: {
  outstanding: number
  cycles: EmailCycle[]
  plans: EmailPlan[]
  timestampLabel: string
  appUrl: string
}) {
  const cycleRows = report.cycles.length
    ? report.cycles.map((cycle) => `<tr><td>${escapeHtml(cycle.label)} (${formatDate(cycle.starts_on)} – ${formatDate(cycle.ends_on)})</td><td style="text-align:right">${formatVnd(cycle.amount)}</td></tr>`).join('')
    : '<tr><td colspan="2">Hiện không còn kỳ Shopee nào có dư nợ.</td></tr>'
  const planRows = report.plans.length
    ? report.plans.map((plan) => `<tr><td colspan="2"><strong>${escapeHtml(plan.name)}</strong><br>Tổng góp: ${formatVnd(plan.total_amount)} · Đã góp: ${formatVnd(plan.total_paid)} · Còn lại: <strong>${formatVnd(plan.remaining)}</strong><br><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-top:8px;background:#f1d5e4;border-radius:999px"><tbody><tr><td bgcolor="#c43c7a" width="${plan.progress}%" height="8" style="height:8px;line-height:8px;font-size:0;border-radius:999px">&nbsp;</td><td width="${100 - plan.progress}%" height="8" style="height:8px;line-height:8px;font-size:0">&nbsp;</td></tr></tbody></table></td></tr>`).join('')
    : '<tr><td colspan="2">Hiện không còn khoản trả góp nào có dư nợ.</td></tr>'
  return `<!doctype html><html lang="vi"><body style="margin:0;background:#f2f7f5;color:#133b37;font-family:Arial,sans-serif"><main style="max-width:680px;margin:24px auto;padding:24px;background:#fff;border:1px solid #d6e8e2;border-radius:16px"><h1 style="font-size:22px">ShopeeLin · Báo cáo dư nợ</h1><p>Số liệu đã tải lúc ${escapeHtml(report.timestampLabel)}</p><section style="padding:18px;background:#e7f5ef;border-radius:12px"><div>Tổng dư nợ Shopee chưa thanh toán</div><strong style="font-size:28px">${formatVnd(report.outstanding)}</strong></section><p style="font-size:13px;color:#526964">Tổng dư nợ có thể khác tổng các kỳ nếu sổ có điều chỉnh đã ghi nhận.</p><h2 style="font-size:17px">Các kỳ Shopee còn dư nợ</h2><table style="width:100%;border-collapse:collapse"><tbody>${cycleRows}</tbody></table><h2 style="font-size:17px">Các khoản trả góp còn dư nợ</h2><table style="width:100%;border-collapse:collapse"><tbody>${planRows}</tbody></table><p><a href="${escapeHtml(report.appUrl)}" style="color:#087e70">Mở ShopeeLin để xem chi tiết</a></p></main></body></html>`
}

function formatVnd(amount: number) {
  return `${new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 0 }).format(amount)} ₫`
}

function formatDate(value: string) {
  const date = new Date(`${value}T00:00:00Z`)
  return new Intl.DateTimeFormat('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'UTC' }).format(date)
}

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]!)
}
