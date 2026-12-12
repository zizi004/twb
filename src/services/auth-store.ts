import type { Session } from '@supabase/supabase-js'
import { isSupabaseConfigured } from '@/lib/config'
import { getSupabase } from '@/lib/supabase'

export type AccountRole = 'listener' | 'creator' | 'church' | 'admin'

export type AuthState = {
  status: 'local' | 'loading' | 'signed-out' | 'signed-in'
  userId: string | null
  email: string | null
  displayName: string | null
  role: AccountRole | null
  plan: 'free' | 'premium' | null
}

export type AuthResult = { ok: true; notice?: string } | { ok: false; message: string }

const unavailable = 'Accounts are not connected.'

const localState: AuthState = {
  status: 'local',
  userId: null,
  email: null,
  displayName: null,
  role: null,
  plan: null,
}

let state: AuthState = isSupabaseConfigured()
  ? { ...localState, status: 'loading' }
  : localState

const listeners = new Set<() => void>()

function emit() {
  listeners.forEach((listener) => listener())
}

function setState(next: AuthState) {
  state = next
  emit()
}

export function getAuth(): AuthState {
  return state
}

export function subscribeAuth(listener: () => void) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

function isRole(value: string): value is AccountRole {
  return value === 'listener' || value === 'creator' || value === 'church' || value === 'admin'
}

async function applySession(session: Session | null) {
  if (!session) {
    setState({ ...localState, status: 'signed-out' })
    return
  }
  const client = getSupabase()
  let displayName = session.user.email?.split('@')[0] ?? 'Listener'
  let role: AccountRole = 'listener'
  let plan: 'free' | 'premium' = 'free'
  if (client) {
    const profile = await client
      .from('profiles')
      .select('display_name, role, plan')
      .eq('id', session.user.id)
      .maybeSingle()
    if (profile.data && typeof profile.data.display_name === 'string' && profile.data.display_name) {
      displayName = profile.data.display_name
    }
    if (profile.data && typeof profile.data.role === 'string' && isRole(profile.data.role)) {
      role = profile.data.role
    }
    if (profile.data && profile.data.plan === 'premium') plan = 'premium'
  }
  setState({
    status: 'signed-in',
    userId: session.user.id,
    email: session.user.email ?? null,
    displayName,
    role,
    plan,
  })
}

export function startAuth(): () => void {
  const client = getSupabase()
  if (!client) {
    setState(localState)
    return () => undefined
  }
  let closed = false
  void client.auth.getSession().then(({ data }) => {
    if (!closed) void applySession(data.session)
  })
  const { data } = client.auth.onAuthStateChange((_event, session) => {
    if (!closed) void applySession(session)
  })
  return () => {
    closed = true
    data.subscription.unsubscribe()
  }
}

export async function signIn(email: string, password: string): Promise<AuthResult> {
  const client = getSupabase()
  if (!client) return { ok: false, message: unavailable }
  const { error } = await client.auth.signInWithPassword({ email, password })
  if (error) return { ok: false, message: error.message }
  return { ok: true }
}

export async function requestPasswordReset(email: string): Promise<AuthResult> {
  const client = getSupabase()
  if (!client) return { ok: false, message: unavailable }
  const redirectTo = `${window.location.origin}/reset-password`
  const { error } = await client.auth.resetPasswordForEmail(email, { redirectTo })
  if (error) {
    if (/redirect|not allowed/i.test(error.message)) {
      return { ok: false, message: 'Password reset is not open for this site address yet.' }
    }
    if (/rate|too many|once every/i.test(error.message)) {
      return { ok: false, message: 'Wait a moment, then try again.' }
    }
    return { ok: false, message: 'That reset link was not sent. Try again in a moment.' }
  }
  return { ok: true, notice: 'Check your email.' }
}

export async function updatePassword(password: string): Promise<AuthResult> {
  const client = getSupabase()
  if (!client) return { ok: false, message: unavailable }
  const { error } = await client.auth.updateUser({ password })
  if (error) return { ok: false, message: 'That password was not saved. Request a new reset link.' }
  return { ok: true }
}

export async function createAccount(email: string, password: string, displayName: string): Promise<AuthResult> {
  const client = getSupabase()
  if (!client) return { ok: false, message: unavailable }
  const { data, error } = await client.auth.signUp({
    email,
    password,
    options: { data: { display_name: displayName } },
  })
  if (error) return { ok: false, message: error.message }
  if (!data.session) return { ok: true, notice: 'Check your email to confirm this account.' }
  return { ok: true }
}

export async function updateDisplayName(displayName: string): Promise<AuthResult> {
  const client = getSupabase()
  if (!client || !state.userId) return { ok: false, message: unavailable }
  const { error } = await client.from('profiles').update({ display_name: displayName }).eq('id', state.userId)
  if (error) return { ok: false, message: error.message }
  setState({ ...state, displayName })
  return { ok: true }
}

export async function refreshAccount(): Promise<void> {
  const client = getSupabase()
  if (!client) return
  const { data } = await client.auth.getSession()
  await applySession(data.session)
}

export async function signOut(): Promise<void> {
  const client = getSupabase()
  if (!client) {
    setState(localState)
    return
  }
  await client.auth.signOut()
  setState({ ...localState, status: 'signed-out' })
}
