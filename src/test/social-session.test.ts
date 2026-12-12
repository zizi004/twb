import { describe, expect, it } from 'vitest'
import { exchangeSocialAccessToken } from '../../netlify/functions/social-session.ts'

describe('social session', () => {
  it('rejects a call that does not bring a Google token', async () => {
    const result = await exchangeSocialAccessToken(undefined, {})
    expect(result.statusCode).toBe(401)
    expect(result.body).not.toMatch(/sb_secret|eyJ/)
  })

  it('does not call another host when Auth0 is not configured', async () => {
    const result = await exchangeSocialAccessToken('Bearer abcdefghijabcdefghij', {
      auth0Domain: 'https://evil.example',
      supabaseUrl: 'https://example.supabase.co',
      serviceRoleKey: 'present',
    })
    expect(result.statusCode).toBe(503)
  })
})
