import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { rememberDownloadRecord } from '@/services/downloads'
import { renderAt } from '@/test/render'

describe('downloads and studio', () => {
  it('lists a track kept on this device', async () => {
    const user = userEvent.setup()
    rememberDownloadRecord({
      trackId: 'quiet-harbor',
      audioSrc: '/audio/quiet-harbor.wav',
      title: 'Quiet Harbor',
      savedAt: '2026-12-12T00:00:00.000Z',
    })
    renderAt('/library')
    expect(await screen.findByRole('heading', { name: 'Downloads' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Quiet Harbor' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Remove' }))
    expect(screen.getByRole('heading', { name: 'No downloads' })).toBeInTheDocument()
  })

  it('does not pretend a submission worked when accounts are disconnected', async () => {
    renderAt('/studio')
    expect(await screen.findByRole('heading', { name: 'Studio' })).toBeInTheDocument()
    expect(screen.getByText(/not connected/i)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Submit for review' })).not.toBeInTheDocument()
  })

  it('says chart lists are stored counts', async () => {
    renderAt('/charts')
    expect(await screen.findByText(/stored with the catalogue/i)).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Recorded play starts' })).toBeInTheDocument()
    expect(screen.getByText(/No play starts have been recorded yet/i)).toBeInTheDocument()
  })

  it('offers a download from a track page', async () => {
    renderAt('/listen/quiet-harbor')
    expect(await screen.findByRole('button', { name: 'Download' })).toBeInTheDocument()
  })
})
