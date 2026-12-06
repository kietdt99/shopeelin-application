import { createHash, randomBytes } from 'node:crypto'
import { createServer } from 'node:http'

const clientId = process.env.GMAIL_CLIENT_ID
const clientSecret = process.env.GMAIL_CLIENT_SECRET
const expectedAdminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase()
if (!clientId || !clientSecret || !expectedAdminEmail) {
  throw new Error('Set GMAIL_CLIENT_ID, GMAIL_CLIENT_SECRET, and ADMIN_EMAIL in this terminal first.')
}

const port = 53682
const redirectUri = `http://127.0.0.1:${port}/callback`
const state = randomBytes(24).toString('hex')
const verifier = randomBytes(48).toString('base64url')
const challenge = createHash('sha256').update(verifier).digest('base64url')
const scopes = ['openid', 'email', 'https://www.googleapis.com/auth/gmail.send']
const authorizeUrl = new URL('https://accounts.google.com/o/oauth2/v2/auth')
authorizeUrl.search = new URLSearchParams({
  client_id: clientId,
  redirect_uri: redirectUri,
  response_type: 'code',
  scope: scopes.join(' '),
  access_type: 'offline',
  prompt: 'consent',
  state,
  code_challenge: challenge,
  code_challenge_method: 'S256',
}).toString()

console.log('Open this URL in a browser signed in as the Admin Gmail account:')
console.log(authorizeUrl.toString())
console.log(`Waiting for Google OAuth callback on ${redirectUri} ...`)

const server = createServer(async (request, response) => {
  const callback = new URL(request.url ?? '/', redirectUri)
  if (callback.pathname !== '/callback') {
    response.writeHead(404).end()
    return
  }
  if (callback.searchParams.get('state') !== state) {
    response.writeHead(400).end('OAuth state mismatch. Close this page and retry.')
    return
  }
  const code = callback.searchParams.get('code')
  if (!code) {
    response.writeHead(400).end('Google did not return an authorization code.')
    server.close()
    return
  }
  try {
    const tokenResponse = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        client_id: clientId,
        client_secret: clientSecret,
        code,
        code_verifier: verifier,
        redirect_uri: redirectUri,
        grant_type: 'authorization_code',
      }),
    })
    const tokenData = await tokenResponse.json()
    if (!tokenResponse.ok || typeof tokenData.access_token !== 'string' || typeof tokenData.refresh_token !== 'string') {
      throw new Error('Google did not return a refresh token. Revoke prior consent and retry with prompt=consent.')
    }
    const identityResponse = await fetch('https://openidconnect.googleapis.com/v1/userinfo', {
      headers: { Authorization: `Bearer ${tokenData.access_token}` },
    })
    const identity = await identityResponse.json()
    if (!identityResponse.ok || identity.email_verified !== true || identity.email?.toLowerCase() !== expectedAdminEmail) {
      throw new Error('The authorized Google account does not match ADMIN_EMAIL.')
    }
    response.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' })
      .end(`Admin identity verified: ${identity.email}. You may close this page and return to the terminal.`)
    console.log(`Authorized account: ${identity.email}`)
    console.log('Copy this refresh token directly into Supabase Function Secrets. Do not paste it in chat or commit it:')
    console.log(tokenData.refresh_token)
  } catch (error) {
    response.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' })
      .end(error instanceof Error ? error.message : 'OAuth token setup failed.')
    console.error(error instanceof Error ? error.message : 'OAuth token setup failed.')
  } finally {
    server.close()
  }
})

server.listen(port, '127.0.0.1')
