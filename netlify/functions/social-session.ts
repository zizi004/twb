/**
 * Turns a checked Google sign-in into a Supabase session.
 * The secret key stays on the server. The browser only receives a one-time token hash.
 */

export type SocialSessionEnv = {
  supabaseUrl?: string
  serviceRoleKey?: string
  auth0Domain?: string
}

export type SocialSessionResult = {
  statusCode: number
  body: string
}

type NetlifyEvent = {
  httpMethod: string
  headers: Record<string, string | string[] | undefined>
}

const allowedOrigins = new Set([
  'https://twbsound.netlify.app',
  'http://localhost:5173',
  'http://127.0.0.1:5173',
])

function reply(statusCode: number, message: string): SocialSessionResult {
  return { statusCode, body: JSON.stringify({ message }) }
}

function bearer(authorization: string | undefined): string | null {
  if (!authorization) return null
  const match = /^Bearer\s+(\S+)$/i.exec(authorization.trim())
  const token = match?.[1]
  if (!token || token.length < 20 || token.length > 12000) return null
  return token
}

function auth0Host(domain: string | undefined): string | null {
  const host = domain?.trim().replace(/^https?:\/\//, '').replace(/\/.*$/, '').toLowerCase() ?? ''
  if (!/^[a-z0-9][a-z0-9.-]*\.auth0\.com$/.test(host)) return null
  return host
}

function displayName(value: unknown, email: string): string {
  const raw = typeof value === 'string' ? value : ''
  let cleaned = ''
  for (const char of raw) {
    const code = char.charCodeAt(0)
    if (code < 32 || char === '<' || char === '>') continue
    cleaned += char
  }
  const name = cleaned.trim().slice(0, 80)
  if (name) return name
  return email.split('@')[0] || 'Listener'
}

function header(headers: NetlifyEvent['headers'], name: string): string | undefined {
  const value = headers[name] ?? headers[name.toLowerCase()]
  if (Array.isArray(value)) return value[0]
  return value
}

function corsHeaders(origin: string | undefined): Record<string, string> {
  const headers: Record<string, string> = {
    'content-type': 'application/json',
    'cache-control': 'no-store',
  }
  if (origin && allowedOrigins.has(origin)) {
    headers['access-control-allow-origin'] = origin
    headers['access-control-allow-headers'] = 'authorization, content-type'
    headers['access-control-allow-methods'] = 'POST, OPTIONS'
    headers.vary = 'Origin'
  }
  return headers
}

async function authAdmin(url: string, serviceRole: string, path: string, body: unknown): Promise<Response> {
  return fetch(`${url}/auth/v1${path}`, {
    method: 'POST',
    headers: {
      apikey: serviceRole,
      'content-type': 'application/json',
      'user-agent': 'twbsound-social-session',
    },
    body: JSON.stringify(body),
  })
}

export async function exchangeSocialAccessToken(
  authorization: string | undefined,
  env: SocialSessionEnv,
): Promise<SocialSessionResult> {
  const token = bearer(authorization)
  if (!token) return reply(401, 'Google sign-in did not include a token.')

  const domain = auth0Host(env.auth0Domain)
  const supabaseUrl = env.supabaseUrl?.trim().replace(/\/$/, '')
  const serviceRole = env.serviceRoleKey?.trim()
  if (!domain || !supabaseUrl || !serviceRole) {
    return reply(503, 'Accounts are not connected on this site yet. You can keep listening.')
  }

  let profile: { email?: string; email_verified?: boolean; name?: string; given_name?: string }
  try {
    const userInfo = await fetch(`https://${domain}/userinfo`, {
      headers: { authorization: `Bearer ${token}`, accept: 'application/json' },
      signal: AbortSignal.timeout(8000),
    })
    if (!userInfo.ok) return reply(401, 'Google sign-in could not be checked.')
    profile = await userInfo.json() as typeof profile
  } catch {
    return reply(401, 'Google sign-in could not be checked.')
  }

  const email = profile.email?.trim().toLowerCase() ?? ''
  if (!/^[^\s@]+@[^\s@]+$/.test(email) || email.length > 320) {
    return reply(400, 'Google did not share an email address for this account.')
  }
  if (profile.email_verified === false) {
    return reply(400, 'Google has not confirmed this email address.')
  }

  const name = displayName(profile.name ?? profile.given_name, email)
  // A magic link signs in the existing person, or creates one, and does not change a password.
  const linked = await authAdmin(supabaseUrl, serviceRole, '/admin/generate_link', {
    type: 'magiclink',
    email,
    data: { display_name: name },
  })
  if (!linked.ok) return reply(502, 'This Google account could not be signed in.')
  const link = await linked.json() as { hashed_token?: string; properties?: { hashed_token?: string } }
  const tokenHash = link.hashed_token ?? link.properties?.hashed_token
  if (!tokenHash) return reply(502, 'This Google account could not be signed in.')
  return { statusCode: 200, body: JSON.stringify({ token_hash: tokenHash }) }
}

export const handler = async (event: NetlifyEvent) => {
  const origin = header(event.headers, 'origin')
  const headers = corsHeaders(origin)
  if (event.httpMethod === 'OPTIONS') return { statusCode: 204, headers, body: '' }
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, headers, body: JSON.stringify({ message: 'Use POST.' }) }
  }
  const result = await exchangeSocialAccessToken(header(event.headers, 'authorization'), {
    supabaseUrl: process.env.VITE_SUPABASE_URL,
    serviceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY,
    auth0Domain: process.env.VITE_AUTH0_DOMAIN,
  })
  return { statusCode: result.statusCode, headers, body: result.body }
}
