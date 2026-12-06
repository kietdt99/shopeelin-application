import { createClient } from 'npm:@supabase/supabase-js@2'
import { renderReportEmail } from './report-email-content.ts'

const supabaseUrl = Deno.env.get('SUPABASE_URL')!
const publishableKey = Deno.env.get('SUPABASE_ANON_KEY')!
const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
const allowedOrigins = new Set([
  'http://127.0.0.1:5173',
  'http://localhost:5173',
  'https://kietdt99.github.io',
])
const viewerEmailHash = '254bb54268f25f0d0c645b64f13a4ce69ddfefad8a8320b98fc7e40113a7fe1d'

type RecipientRole = 'admin' | 'viewer'
type Cycle = { id: string; label: string; starts_on: string; ends_on: string }
type Order = { id: string; amount: number; status: string; billing_cycle_id: string; deleted_at: string | null }
type Allocation = { order_id: string; amount: number }
type Plan = { id: string; name: string; total_amount: number; total_paid: number }

if (import.meta.main) Deno.serve(async (request) => {
  const origin = request.headers.get('Origin') ?? ''
  if (!allowedOrigins.has(origin)) return Response.json({ error: 'Origin not allowed' }, { status: 403 })
  const corsHeaders = {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Vary': 'Origin',
  }
  if (request.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  if (request.method !== 'POST') return Response.json({ error: 'Method not allowed' }, { status: 405, headers: corsHeaders })

  let activeRequestId: string | null = null
  let activeAdminClient: ReturnType<typeof createClient<any>> | null = null
  try {
    const authorization = request.headers.get('Authorization')
    if (!authorization?.startsWith('Bearer ')) return json({ error: 'Authentication required' }, 401, corsHeaders)
    const userClient = createClient<any>(supabaseUrl, publishableKey, {
      global: { headers: { Authorization: authorization } },
      auth: { autoRefreshToken: false, persistSession: false },
    })
    const { data: { user: requester }, error: authError } = await userClient.auth.getUser()
    if (authError || !requester) return json({ error: 'Invalid session' }, 401, corsHeaders)

    const adminClient = createClient<any>(supabaseUrl, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    })
    activeAdminClient = adminClient
    const { data: requesterProfile, error: profileError } = await adminClient
      .from('profiles').select('email,full_name,role').eq('id', requester.id).single()
    if (profileError || !requesterProfile || requesterProfile.role !== 'admin') {
      return json({ error: 'Admin access required' }, 403, corsHeaders)
    }

    const body = await request.json()
    const requestId = typeof body.requestId === 'string' ? body.requestId : ''
    const requestedRoles = parseRecipientRoles(body.recipientRoles)
    const previewSnapshot = body.previewSnapshot
    if (!isUuid(requestId) || !requestedRoles || !isReportSnapshot(previewSnapshot)) {
      return json({ error: 'Invalid request, recipients, or report preview' }, 400, corsHeaders)
    }

    const clientId = Deno.env.get('GMAIL_CLIENT_ID')
    const clientSecret = Deno.env.get('GMAIL_CLIENT_SECRET')
    const refreshToken = Deno.env.get('GMAIL_REFRESH_TOKEN')
    if (!clientId || !clientSecret || !refreshToken) {
      return json({ status: 'not_configured', error: 'Admin Gmail is not configured' }, 503, corsHeaders)
    }

    const accessToken = await refreshGoogleAccessToken(clientId, clientSecret, refreshToken)
    const sender = await getGmailSender(accessToken)
    if (sender.email.toLowerCase() !== requesterProfile.email.toLowerCase()) {
      return json({ status: 'sender_mismatch', error: 'Authorized Gmail does not match the Admin account' }, 409, corsHeaders)
    }

    const recipients = await resolveRecipients(adminClient, requesterProfile.email, requestedRoles)
    if ('error' in recipients) return json({ status: 'recipient_unavailable', error: recipients.error }, 409, corsHeaders)
    const report = await loadReport(adminClient, previewSnapshot.timestamp)
    const previewAge = Date.now() - Date.parse(previewSnapshot.timestamp)
    if (!Number.isFinite(previewAge) || previewAge < 0 || previewAge > 5 * 60_000
      || JSON.stringify(previewSnapshot.content) !== JSON.stringify(report.content)) {
      return json({ status: 'stale_preview', error: 'Refresh the report preview before sending' }, 409, corsHeaders)
    }

    // Repeated POSTs with one request UUID cannot send the same report twice.
    const { error: reserveError } = await adminClient.from('report_email_send_requests').insert({
      request_id: requestId,
      created_by: requester.id,
      selected_recipients: requestedRoles,
      delivered_recipients: [],
      status: 'sending',
    })
    if (reserveError?.code === '23505') {
      const { data: prior } = await adminClient.from('report_email_send_requests')
        .select('status,selected_recipients,delivered_recipients').eq('request_id', requestId).maybeSingle()
      return json({
        status: 'duplicate',
        previousStatus: prior?.status ?? 'unknown',
        deliveredRoles: prior?.delivered_recipients ?? [],
        error: 'This send request was already processed; no duplicate was sent',
      }, 409, corsHeaders)
    }
    if (reserveError) return json({ status: 'not_sent', error: 'Could not reserve a send request' }, 500, corsHeaders)
    activeRequestId = requestId

    // Keep only role metadata for 90 days; no recipient address or report content is stored.
    await adminClient.from('report_email_send_requests').delete()
      .lt('created_at', new Date(Date.now() - 90 * 24 * 60 * 60 * 1000).toISOString())

    const delivered: RecipientRole[] = []
    let deliveryUnknown = false
    let providerRejected = false
    for (const recipient of recipients) {
      try {
        const sent = await sendGmailMessage(accessToken, sender, recipient.email, report.html)
        if (!sent.ok) {
          if (sent.ambiguous) {
            deliveryUnknown = true
            break
          }
          providerRejected = true
          continue
        }
        delivered.push(recipient.role)
        await adminClient.from('report_email_send_requests').update({
          delivered_recipients: delivered,
          status: 'sending',
          updated_at: new Date().toISOString(),
        }).eq('request_id', requestId)
      } catch {
        deliveryUnknown = true
        break
      }
    }

    const status = deliveryUnknown ? 'unknown'
      : delivered.length === requestedRoles.length ? 'sent'
      : delivered.length ? 'partial'
      : 'failed'
    const errorCode = deliveryUnknown ? 'delivery_unknown' : providerRejected ? 'provider_rejected' : null
    const { error: updateError } = await adminClient.from('report_email_send_requests').update({
      delivered_recipients: delivered,
      status,
      error_code: errorCode,
      updated_at: new Date().toISOString(),
    }).eq('request_id', requestId)
    if (updateError) return json({ status: 'unknown', deliveredRoles: delivered, error: 'Could not confirm delivery status' }, 502, corsHeaders)

    return json({ status, deliveredRoles: delivered }, status === 'sent' || status === 'partial' ? 200 : 502, corsHeaders)
  } catch (error) {
    // Do not log provider responses, OAuth values, email addresses, or report data.
    if (activeRequestId && activeAdminClient) {
      try {
        await activeAdminClient.from('report_email_send_requests').update({
          status: 'unknown', error_code: 'delivery_unknown', updated_at: new Date().toISOString(),
        }).eq('request_id', activeRequestId)
      } catch { /* preserve the original outcome if the send log is unavailable */ }
    }
    return json({ status: activeRequestId ? 'unknown' : 'not_sent', error: safeErrorCode(error) }, 502, corsHeaders)
  } finally {
    activeRequestId = null
    activeAdminClient = null
  }
})

function json(body: unknown, status: number, headers: Record<string, string>) {
  return Response.json(body, { status, headers: { ...headers, 'Cache-Control': 'no-store' } })
}

function parseRecipientRoles(value: unknown): RecipientRole[] | null {
  if (!Array.isArray(value) || value.length < 1 || value.length > 2) return null
  if (value.some((role) => role !== 'admin' && role !== 'viewer')) return null
  const roles = [...new Set(value as RecipientRole[])]
  return roles.length === value.length ? roles : null
}

function isUuid(value: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value)
}

async function resolveRecipients(
  db: ReturnType<typeof createClient<any>>,
  adminEmail: string,
  roles: RecipientRole[],
): Promise<Array<{ role: RecipientRole; email: string }> | { error: string }> {
  const result: Array<{ role: RecipientRole; email: string }> = []
  if (roles.includes('admin')) {
    if (!isSafeEmail(adminEmail)) return { error: 'Admin email is invalid' }
    result.push({ role: 'admin', email: adminEmail })
  }
  if (roles.includes('viewer')) {
    const { data, error } = await db.from('profiles').select('email,role').eq('role', 'viewer')
    if (error || !data) return { error: 'Could not resolve Viewer recipient' }
    const matching = []
    for (const profile of data) {
      if (await sha256(profile.email) === viewerEmailHash) matching.push(profile.email)
    }
    if (matching.length !== 1) return { error: 'Bé Lin recipient is missing or ambiguous' }
    if (!isSafeEmail(matching[0])) return { error: 'Bé Lin email is invalid' }
    result.push({ role: 'viewer', email: matching[0] })
  }
  return result
}

async function sha256(value: string) {
  const bytes = new TextEncoder().encode(value.trim().toLowerCase())
  const digest = await crypto.subtle.digest('SHA-256', bytes)
  return [...new Uint8Array(digest)].map((part) => part.toString(16).padStart(2, '0')).join('')
}

function isSafeEmail(value: string) {
  return value.length <= 254 && /^[^\s<>@]+@[^\s<>@]+\.[^\s<>@]+$/.test(value)
}

async function refreshGoogleAccessToken(clientId: string, clientSecret: string, refreshToken: string) {
  const response = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ client_id: clientId, client_secret: clientSecret, refresh_token: refreshToken, grant_type: 'refresh_token' }),
  })
  const value = await response.json().catch(() => ({}))
  if (!response.ok || typeof value.access_token !== 'string') throw new Error('gmail_auth_failed')
  return value.access_token as string
}

async function getGmailSender(accessToken: string) {
  const response = await fetch('https://openidconnect.googleapis.com/v1/userinfo', {
    headers: { Authorization: `Bearer ${accessToken}` },
  })
  const value = await response.json().catch(() => ({}))
  if (!response.ok || typeof value.email !== 'string' || value.email_verified !== true) throw new Error('gmail_identity_failed')
  return { email: value.email as string }
}

type ReportSnapshot = {
  timestamp: string
  content: {
    outstanding: number
    cycles: Array<{ id: string; label: string; starts_on: string; ends_on: string; amount: number }>
    plans: Array<{ id: string; name: string; total_amount: number; total_paid: number }>
  }
}

function isReportSnapshot(value: unknown): value is ReportSnapshot {
  if (!value || typeof value !== 'object') return false
  const candidate = value as ReportSnapshot
  return typeof candidate.timestamp === 'string'
    && Boolean(candidate.content)
    && Number.isFinite(Date.parse(candidate.timestamp))
    && Number.isSafeInteger(candidate.content?.outstanding)
    && Array.isArray(candidate.content?.cycles)
    && candidate.content.cycles.every((cycle) => cycle
      && typeof cycle.id === 'string' && typeof cycle.label === 'string'
      && typeof cycle.starts_on === 'string' && typeof cycle.ends_on === 'string'
      && Number.isSafeInteger(cycle.amount))
    && Array.isArray(candidate.content?.plans)
    && candidate.content.plans.every((plan) => plan
      && typeof plan.id === 'string' && typeof plan.name === 'string'
      && Number.isSafeInteger(plan.total_amount) && Number.isSafeInteger(plan.total_paid))
}

async function loadReport(db: ReturnType<typeof createClient<any>>, snapshotTimestamp: string) {
  const results = await Promise.all([
    db.from('orders').select('id,amount,status,billing_cycle_id,deleted_at'),
    db.from('payment_allocations').select('order_id,amount'),
    db.from('ledger_entries').select('amount'),
    db.from('billing_cycles').select('id,label,starts_on,ends_on').order('starts_on', { ascending: false }),
    db.from('installment_summary').select('id,name,total_amount,total_paid'),
  ])
  const failed = results.find((result) => result.error)
  if (failed?.error) throw new Error('report_data_unavailable')
  const [orderResult, allocationResult, ledgerResult, cycleResult, planResult] = results
  const orders = (orderResult.data ?? []) as Order[]
  const allocations = (allocationResult.data ?? []) as Allocation[]
  const ledgers = (ledgerResult.data ?? []) as Array<{ amount: number }>
  const cycles = (cycleResult.data ?? []) as Cycle[]
  const plans = (planResult.data ?? []) as Plan[]
  const allocatedByOrder = new Map<string, number>()
  for (const allocation of allocations) {
    allocatedByOrder.set(allocation.order_id, (allocatedByOrder.get(allocation.order_id) ?? 0) + allocation.amount)
  }

  const notDeleted = orders.filter((order) => !order.deleted_at)
  const activeOrders = notDeleted.filter((order) => order.status !== 'cancelled')
  const retainedOrderIds = new Set(notDeleted.map((order) => order.id))
  const allocatedToRetainedOrders = allocations
    .filter((allocation) => retainedOrderIds.has(allocation.order_id))
    .reduce((total, allocation) => total + allocation.amount, 0)
  const outstanding = Math.max(0,
    activeOrders.reduce((total, order) => total + order.amount, 0)
    - allocatedToRetainedOrders
    + ledgers.reduce((total, entry) => total + entry.amount, 0),
  )
  const cyclesWithDebt = cycles.map((cycle) => ({
    ...cycle,
    amount: orders.filter((order) => !order.deleted_at && order.status === 'unpaid' && order.billing_cycle_id === cycle.id)
      .reduce((total, order) => total + Math.max(0, order.amount - (allocatedByOrder.get(order.id) ?? 0)), 0),
  })).filter((cycle) => cycle.amount > 0)
  const activePlans = plans.filter((plan) => plan.total_amount > plan.total_paid)
    .sort((left, right) => left.name.localeCompare(right.name, 'vi')).map((plan) => ({
    ...plan,
    remaining: Math.max(0, plan.total_amount - plan.total_paid),
    progress: Math.min(100, Math.round((plan.total_paid / plan.total_amount) * 100)),
  }))
  const timestamp = new Date(snapshotTimestamp)
  const timestampLabel = new Intl.DateTimeFormat('vi-VN', {
    dateStyle: 'long', timeStyle: 'short', timeZone: 'Asia/Ho_Chi_Minh',
  }).format(timestamp)
  const content = {
    outstanding,
    cycles: cyclesWithDebt.map(({ id, label, starts_on, ends_on, amount }) => ({ id, label, starts_on, ends_on, amount })),
    plans: activePlans.map(({ id, name, total_amount, total_paid }) => ({ id, name, total_amount, total_paid })),
  }
  if (![outstanding, ...cyclesWithDebt.map((cycle) => cycle.amount), ...activePlans.flatMap((plan) => [plan.total_amount, plan.total_paid])]
    .every(Number.isSafeInteger)) throw new Error('report_amount_out_of_range')
  const html = renderReportEmail({ outstanding, cycles: cyclesWithDebt, plans: activePlans, timestampLabel })
  return { html, content }
}

async function sendGmailMessage(accessToken: string, sender: { email: string }, recipient: string, html: string) {
  const subject = `=?UTF-8?B?${encodeBase64('ShopeeLin · Báo cáo dư nợ')}?=`
  const senderName = `=?UTF-8?B?${encodeBase64('ShopeeLin Admin')}?=`
  const mime = [
    `From: ${senderName} <${sender.email}>`,
    `To: ${recipient}`,
    `Subject: ${subject}`,
    'MIME-Version: 1.0',
    'Content-Type: text/html; charset=UTF-8',
    'Content-Transfer-Encoding: base64',
    '',
    encodeBase64(html),
  ].join('\r\n')
  const response = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/messages/send', {
    method: 'POST',
    headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ raw: base64UrlEncode(mime) }),
  })
  if (response.ok) return { ok: true, ambiguous: false }
  return { ok: false, ambiguous: response.status >= 500 || response.status === 429 }
}

function encodeBase64(value: string) {
  const bytes = new TextEncoder().encode(value)
  let binary = ''
  for (let offset = 0; offset < bytes.length; offset += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(offset, offset + 0x8000))
  }
  return btoa(binary)
}

function base64UrlEncode(value: string) {
  return encodeBase64(value).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '')
}

function safeErrorCode(error: unknown) {
  if (error instanceof Error && /^[a-z_]{1,48}$/.test(error.message)) return error.message
  return 'report_send_failed'
}
