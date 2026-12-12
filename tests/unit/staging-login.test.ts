import { beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  createClient: vi.fn(),
  signInWithPassword: vi.fn(),
  from: vi.fn(),
  select: vi.fn(),
  eq: vi.fn(),
  maybeSingle: vi.fn(),
}))

vi.mock('@supabase/supabase-js', () => ({ createClient: mocks.createClient }))

import handler from '../../api/staging-login'

const previewHost = 'shopeelin-preview-test.vercel.app'

function makeResponse() {
  let statusCode = 200
  const headers = new Map<string, string>()
  let body: unknown
  const response = {
    setHeader: vi.fn((name: string, value: string) => headers.set(name, value)),
    status: vi.fn((code: number) => {
      statusCode = code
      return response
    }),
    json: vi.fn((value: unknown) => { body = value }),
    end: vi.fn(),
  }

  return { response, headers, get statusCode() { return statusCode }, get body() { return body } }
}

function makeRequest(role: unknown = 'viewer', overrides: Record<string, unknown> = {}) {
  return {
    method: 'POST',
    headers: {
      host: previewHost,
      origin: `https://${previewHost}`,
      'content-type': 'application/json',
    },
    body: { role },
    ...overrides,
  }
}

async function invoke(request: ReturnType<typeof makeRequest>) {
  const result = makeResponse()
  await handler(request as never, result.response as never)
  return result
}

describe('Staging quick-login API', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    process.env.VERCEL_ENV = 'preview'
    process.env.VITE_SUPABASE_URL = 'https://ipxmczbyrcwlturnevbv.supabase.co'
    process.env.VITE_SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_test_key'
    process.env.STAGING_VIEWER_EMAIL = 'viewer@example.test'
    process.env.STAGING_VIEWER_PASSWORD = 'viewer-test-password'
    process.env.STAGING_ADMIN_EMAIL = 'admin@example.test'
    process.env.STAGING_ADMIN_PASSWORD = 'admin-test-password'

    mocks.signInWithPassword.mockResolvedValue({
      data: { session: { access_token: 'test-access-token', refresh_token: 'test-refresh-token' }, user: { id: 'user-1' } },
      error: null,
    })
    mocks.maybeSingle.mockResolvedValue({ data: { role: 'viewer' }, error: null })
    mocks.select.mockReturnValue({ eq: mocks.eq })
    mocks.eq.mockReturnValue({ maybeSingle: mocks.maybeSingle })
    mocks.from.mockReturnValue({ select: mocks.select })
    mocks.createClient.mockReturnValue({
      auth: { signInWithPassword: mocks.signInWithPassword },
      from: mocks.from,
    })
  })

  it('keeps the shortcut unavailable outside Vercel Preview', async () => {
    process.env.VERCEL_ENV = 'production'
    const result = await invoke(makeRequest())
    expect(result.statusCode).toBe(404)
    expect(mocks.createClient).not.toHaveBeenCalled()
  })

  it('rejects non-POST requests', async () => {
    const result = await invoke(makeRequest('viewer', { method: 'GET' }))
    expect(result.statusCode).toBe(405)
    expect(result.headers.get('Allow')).toBe('POST')
  })

  it('rejects a cross-origin request before using Staging credentials', async () => {
    const result = await invoke(makeRequest('viewer', {
      headers: { host: previewHost, origin: 'https://attacker.example', 'content-type': 'application/json' },
    }))
    expect(result.statusCode).toBe(403)
    expect(mocks.createClient).not.toHaveBeenCalled()
  })

  it('rejects malformed, unexpected, and oversized request bodies', async () => {
    for (const [request, expectedStatus] of [
      [makeRequest('owner'), 400],
      [makeRequest('viewer', { body: { role: 'viewer', email: 'someone@example.test' } }), 400],
      [makeRequest('viewer', { body: 'x'.repeat(1025) }), 413],
      [makeRequest('viewer', { headers: { host: previewHost, origin: `https://${previewHost}`, 'content-type': 'text/plain' } }), 400],
    ] as const) {
      const result = await invoke(request)
      expect(result.statusCode).toBe(expectedStatus)
    }
    expect(mocks.createClient).not.toHaveBeenCalled()
  })

  it('fails closed when the Preview Supabase project is not the dedicated Staging project', async () => {
    process.env.VITE_SUPABASE_URL = 'https://production-project.supabase.co'
    const result = await invoke(makeRequest())
    expect(result.statusCode).toBe(503)
    expect(mocks.createClient).not.toHaveBeenCalled()
  })

  it('reports missing Admin Preview credentials without leaking configuration', async () => {
    delete process.env.STAGING_ADMIN_PASSWORD
    const result = await invoke(makeRequest('admin'))
    expect(result.statusCode).toBe(503)
    expect(result.body).toEqual({ error: 'Quick login is unavailable.' })
    expect(JSON.stringify(result.body)).not.toContain('admin-test-password')
    expect(mocks.createClient).not.toHaveBeenCalled()
  })

  it('returns only the selected role session after its Staging profile role matches', async () => {
    const result = await invoke(makeRequest('viewer'))
    expect(result.statusCode).toBe(200)
    expect(result.body).toEqual({ access_token: 'test-access-token', refresh_token: 'test-refresh-token' })
    expect(mocks.signInWithPassword).toHaveBeenCalledWith({ email: 'viewer@example.test', password: 'viewer-test-password' })
    expect(mocks.from).toHaveBeenCalledWith('profiles')
    expect(mocks.select).toHaveBeenCalledWith('role')
    expect(mocks.eq).toHaveBeenCalledWith('id', 'user-1')
  })

  it('rejects a credential whose Staging profile role does not match the requested role', async () => {
    mocks.maybeSingle.mockResolvedValue({ data: { role: 'admin' }, error: null })
    const result = await invoke(makeRequest('viewer'))
    expect(result.statusCode).toBe(403)
    expect(result.body).toEqual({ error: 'Quick login is unavailable.' })
    expect(JSON.stringify(result.body)).not.toContain('test-access-token')
  })

  it('fails closed when the profile role cannot be verified', async () => {
    mocks.maybeSingle.mockResolvedValue({ data: null, error: { code: 'synthetic-error' } })
    const result = await invoke(makeRequest('viewer'))
    expect(result.statusCode).toBe(403)
    expect(result.body).toEqual({ error: 'Quick login is unavailable.' })
    expect(JSON.stringify(result.body)).not.toContain('test-access-token')
  })
})
