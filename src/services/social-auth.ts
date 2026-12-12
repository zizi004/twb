import { Auth0Client } from '@auth0/auth0-spa-js'
import { auth0Config, isAuth0Configured } from '@/lib/config'
import { getSupabase } from '@/lib/supabase'
import type { AuthResult } from '@/services/auth-store'

const unavailable = 'Accounts are not connected on this site yet. You can keep listening.'
const unfinished = 'Google sign-in did not finish. Try again.'

let client: Auth0Client | null = null
let pending: Promise<AuthResult> | null = null

function getAuth0(): Auth0Client | null {
  if (!isAuth0Configured()) return null
  if (!client) {
    client = new Auth0Client({
      domain: auth0Config.domain,
      clientId: auth0Config.clientId,
      cacheLocation: 'memory',
      useRefreshTokens: false,
      authorizationParams: {
        redirect_uri: `${window.location.origin}/sign-in`,
        scope: 'openid profile email',
      },
    })
  }
  return client
}

export async function startGoogleSignIn(): Promise<void> {
  const auth0 = getAuth0()
  if (!auth0) throw new Error(unavailable)
  pending = null
  await auth0.loginWithRedirect({
    authorizationParams: { connection: 'google-oauth2' },
  })
}

async function finishOnce(): Promise<AuthResult> {
  const auth0 = getAuth0()
  const supabase = getSupabase()
  if (!auth0 || !supabase) return { ok: false, message: unavailable }
  try {
    await auth0.handleRedirectCallback()
    const accessToken = await auth0.getTokenSilently()
    if (!accessToken) return { ok: false, message: unfinished }
    const response = await fetch('/.netlify/functions/social-session', {
      method: 'POST',
      headers: { authorization: `Bearer ${accessToken}` },
    })
    const payload = await response.json() as { token_hash?: string; message?: string }
    if (!response.ok || !payload.token_hash) {
      return { ok: false, message: payload.message || unfinished }
    }
    const { error } = await supabase.auth.verifyOtp({
      token_hash: payload.token_hash,
      type: 'magiclink',
    })
    if (error) return { ok: false, message: 'This Google account could not be signed in.' }
    await auth0.logout({ openUrl: false })
    return { ok: true }
  } catch {
    return { ok: false, message: unfinished }
  }
}

/** One shared attempt, so a repeated render cannot spend the same Google code twice. */
export function finishSocialSignIn(): Promise<AuthResult> {
  pending ??= finishOnce()
  return pending
}
