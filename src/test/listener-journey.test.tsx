import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { renderAt } from '@/test/render'

describe('listener journey', () => {
  it('shows the home promise and opens Discover', async () => {
    const user = userEvent.setup()
    renderAt('/')
    expect(await screen.findByRole('heading', { name: 'Find the sound.' })).toBeInTheDocument()
    expect(screen.getAllByText(/Hear the message/i).length).toBeGreaterThan(0)
    await user.click(screen.getAllByRole('link', { name: 'Discover' })[0]!)
    expect(await screen.findByRole('heading', { name: 'Discover' })).toBeInTheDocument()
  })

  it('finds a hymn from a lyric fragment', async () => {
    const user = userEvent.setup()
    renderAt('/search')
    await user.type(await screen.findByRole('searchbox', { name: 'Search' }), 'when the water')
    expect(await screen.findByText(/Lyric match/)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Quiet Harbor' })).toBeInTheDocument()
  })

  it('shows a clear empty state when nothing matches', async () => {
    const user = userEvent.setup()
    renderAt('/search')
    await user.type(await screen.findByRole('searchbox', { name: 'Search' }), 'zzzzqqq')
    expect(await screen.findByRole('heading', { name: 'No matches' })).toBeInTheDocument()
  })

  it('opens a sermon and seeks to a chapter', async () => {
    const user = userEvent.setup()
    renderAt('/listen/a-word-for-weary-hearts')
    expect(await screen.findByRole('heading', { name: 'Summary' }, { timeout: 3000 })).toBeInTheDocument()
    expect(screen.getByText('Approved')).toBeInTheDocument()
    expect(screen.getByText(/You have been carrying this longer/)).toBeInTheDocument()
    expect(screen.getByText('In this message')).toBeInTheDocument()
    expect(screen.getByText('For further reading')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /A promise to stay/ }))
    expect((await screen.findAllByRole('button', { name: 'Pause A Word for Weary Hearts' })).length).toBeGreaterThan(0)
  })

  it('starts playback from a track page', async () => {
    const user = userEvent.setup()
    renderAt('/listen/quiet-harbor')
    await user.click(await screen.findByRole('button', { name: 'Play Quiet Harbor' }))
    expect((await screen.findAllByRole('button', { name: 'Pause Quiet Harbor' })).length).toBeGreaterThan(0)
  })

  it('saves a track and lists it in the library', async () => {
    const user = userEvent.setup()
    renderAt('/listen/morning-mercy')
    await user.click(await screen.findByRole('button', { name: 'Save Morning Mercy' }))
    await user.click(screen.getAllByRole('link', { name: 'Library' })[0]!)
    expect(await screen.findByRole('heading', { name: 'Saved' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Morning Mercy' })).toBeInTheDocument()
  })

  it('creates a playlist', async () => {
    const user = userEvent.setup()
    renderAt('/library')
    await user.click(await screen.findByRole('button', { name: 'New playlist' }))
    await user.type(screen.getByLabelText('Playlist name'), 'Sunday morning')
    await user.click(screen.getByRole('button', { name: 'Create playlist' }))
    expect(await screen.findByRole('link', { name: 'Sunday morning' })).toBeInTheDocument()
  })

  it('keeps listening available when accounts are not connected', async () => {
    const user = userEvent.setup()
    renderAt('/sign-in')
    expect(await screen.findByLabelText('Email')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Sign in with Google' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Sign up with Google' })).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Forgot password?' })).toBeInTheDocument()
    await user.type(screen.getByLabelText('Email'), 'listener@example.com')
    await user.type(screen.getByLabelText('Password'), 'quiet-harbor')
    await user.click(screen.getByRole('button', { name: 'Sign in' }))
    expect(await screen.findByRole('alert')).toHaveTextContent(/not connected/i)
  })

  it('switches between sign in and creating an account', async () => {
    const user = userEvent.setup()
    renderAt('/sign-in')
    await user.click(await screen.findByRole('button', { name: 'Create an account' }))
    expect(screen.getByRole('heading', { name: 'Create account' })).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Forgot password?' })).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Already have an account? Sign in' }))
    expect(screen.getByRole('heading', { name: 'Sign in' })).toBeInTheDocument()
  })

  it('opens the password reset form', async () => {
    const user = userEvent.setup()
    renderAt('/reset-password')
    expect(await screen.findByRole('heading', { name: 'Reset password' })).toBeInTheDocument()
    await user.type(screen.getByLabelText('Email'), 'listener@example.com')
    await user.click(screen.getByRole('button', { name: 'Send reset link' }))
    expect(await screen.findByRole('alert')).toHaveTextContent(/not connected/i)
  })
})
