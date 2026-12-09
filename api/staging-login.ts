import { createClient } from '@supabase/supabase-js'

declare const process: {
  env: Record<string, string | undefined>
}

type HeaderValue = string | string[] | undefined

type VercelRequest = {
  method?: string
  headers: Record<string, HeaderValue>
  body?: unknown
}

type VercelResponse = {
  setHeader: (name: string, value: string) => void
  status: (code: number) => VercelResponse
  json: (body: unknown) => void
  end: () => void
}

type LoginRole = 'admin' | 'viewer'
type StagingLoginRejectionReason = 'origin_host_mismatch' | 'profile_read_error' | 'role_mismatch'

const stagingProjectHost = 'ipxmczbyrcwlturnevbv.supabase.co'
const maxRequestBytes = 1024

function logRejectedStagingLogin(reason: StagingLoginRejectionReason): void {
  console.warn(`[staging-login] ${reason}`)
}

function getHeader(headers: Record<string, HeaderValue>, name: string): string | undefined {
  const value = headers[name]
  return Array.isArray(value) ? value[0] : value
}

function respond(res: VercelResponse, status: number, body?: { error: string } | { access_token: string; refresh_token: string }) {
  res.setHeader('Cache-Control', 'no-store, max-age=0')
  res.setHeader('Pragma', 'no-cache')
  res.setHeader('X-Content-Type-Options', 'nosniff')

  if (body) {
    res.setHeader('Content-Type', 'application/json; charset=utf-8')
    res.status(status).json(body)
    return
  }

  res.status(status).end()
}

function getBodyByteLength(body: unknown): number | null {
  try {
    const serializedBody = typeof body === 'string' ? body : JSON.stringify(body)
    if (typeof serializedBody !== 'string') return null
    return new TextEncoder().encode(serializedBody).byteLength
  } catch {
    return null
  }
}

function parseRole(body: unknown): LoginRole | null {
  let parsedBody = body

  if (typeof body === 'string') {
    try {
      parsedBody = JSON.parse(body)
    } catch {
      return null
    }
  }

  if (!parsedBody || typeof parsedBody !== 'object' || Array.isArray(parsedBody)) return null

  const input = parsedBody as Record<string, unknown>
  if (Object.keys(input).length !== 1 || (input.role !== 'admin' && input.role !== 'viewer')) return null
  return input.role
}

function getOriginHost(origin: string | undefined): string | null | undefined {
  if (!origin) return undefined
  try {
    const parsedOrigin = new URL(origin)
    if (parsedOrigin.protocol !== 'https:' || parsedOrigin.username || parsedOrigin.password) return null
    return parsedOrigin.host.toLowerCase()
  } catch {
    return null
  }
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (process.env.VERCEL_ENV !== 'preview') {
    respond(res, 404, { error: 'Quick login is unavailable.' })
    return
  }

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST')
    respond(res, 405, { error: 'Quick login is unavailable.' })
    return
  }

  const host = getHeader(req.headers, 'host')?.toLowerCase()
  const originHost = getOriginHost(getHeader(req.headers, 'origin'))
  if (!host || originHost === null || (originHost !== undefined && originHost !== host)) {
    logRejectedStagingLogin('origin_host_mismatch')
    respond(res, 403, { error: 'Quick login is unavailable.' })
    return
  }

  const contentType = getHeader(req.headers, 'content-type')?.split(';', 1)[0].trim().toLowerCase()
  if (contentType !== 'application/json') {
    respond(res, 400, { error: 'Quick login is unavailable.' })
    return
  }

  const contentLength = getHeader(req.headers, 'content-length')
  if (contentLength !== undefined && (!/^\d+$/.test(contentLength) || Number(contentLength) > maxRequestBytes)) {
    respond(res, 413, { error: 'Quick login is unavailable.' })
    return
  }

  const bodyByteLength = getBodyByteLength(req.body)
  if (bodyByteLength === null || bodyByteLength > maxRequestBytes) {
    respond(res, 413, { error: 'Quick login is unavailable.' })
    return
  }

  const role = parseRole(req.body)
  if (!role) {
    respond(res, 400, { error: 'Quick login is unavailable.' })
    return
  }

  const supabaseUrl = process.env.VITE_SUPABASE_URL?.trim()
  const publishableKey = process.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim()
  let supabaseHost = ''
  try {
    const parsedUrl = new URL(supabaseUrl ?? '')
    if (parsedUrl.protocol !== 'https:' || parsedUrl.username || parsedUrl.password || parsedUrl.pathname !== '/' || parsedUrl.search || parsedUrl.hash) {
      respond(res, 503, { error: 'Quick login is unavailable.' })
      return
    }
    supabaseHost = parsedUrl.hostname.toLowerCase()
  } catch {
    respond(res, 503, { error: 'Quick login is unavailable.' })
    return
  }

  if (supabaseHost !== stagingProjectHost || !publishableKey) {
    respond(res, 503, { error: 'Quick login is unavailable.' })
    return
  }

  const accountPrefix = role === 'admin' ? 'STAGING_ADMIN' : 'STAGING_VIEWER'
  const email = process.env[`${accountPrefix}_EMAIL`]?.trim()
  const password = process.env[`${accountPrefix}_PASSWORD`]
  if (!email || !password) {
    respond(res, 503, { error: 'Quick login is unavailable.' })
    return
  }

  try {
    const supabase = createClient(supabaseUrl!, publishableKey, {
      auth: {
        autoRefreshToken: false,
        detectSessionInUrl: false,
        persistSession: false,
      },
    })

    const { data: authData, error: authError } = await supabase.auth.signInWithPassword({ email, password })
    const session = authData.session
    const userId = authData.user?.id
    if (authError || !session || !userId) {
      respond(res, 401, { error: 'Quick login is unavailable.' })
      return
    }

    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', userId)
      .maybeSingle()

    if (profileError) {
      logRejectedStagingLogin('profile_read_error')
      respond(res, 403, { error: 'Quick login is unavailable.' })
      return
    }

    if (profile?.role !== role) {
      logRejectedStagingLogin('role_mismatch')
      respond(res, 403, { error: 'Quick login is unavailable.' })
      return
    }

    respond(res, 200, {
      access_token: session.access_token,
      refresh_token: session.refresh_token,
    })
  } catch {
    respond(res, 503, { error: 'Quick login is unavailable.' })
  }
}
