import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { DraftCorrector } from '@/features/studio/studio-page'
import { getTrack } from '@/services/catalogue'
import { formatStoredSize, getDownloads, rememberDownloadRecord, saveDownload } from '@/services/downloads'
import { setPeriodPlaysForTests } from '@/services/listen-counts'
import { renderAt } from '@/test/render'

describe('downloads and studio', () => {
  it('lists a track kept on this device', async () => {
    const user = userEvent.setup()
    rememberDownloadRecord({
      trackId: 'quiet-harbor',
      audioSrc: '/audio/quiet-harbor.wav',
      title: 'Quiet Harbor',
      savedAt: '2026-12-12T00:00:00.000Z',
      bytes: 2048,
    })
    renderAt('/library')
    expect(await screen.findByRole('heading', { name: 'Downloads' })).toBeInTheDocument()
    expect(screen.getByText(/2\.0 KB/i)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Quiet Harbor' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Remove' }))
    expect(screen.getByRole('heading', { name: 'No downloads' })).toBeInTheDocument()
  })

  it('does not pretend a waiting correction was saved when accounts are disconnected', async () => {
    const user = userEvent.setup()
    render(
      <DraftCorrector
        onSaved={() => undefined}
        row={{
          id: 'harbor',
          title: 'Quiet Harbor',
          kind: 'worship',
          status: 'draft',
          reviewStatus: 'pending',
          notes: '',
          description: 'A short song',
          language: 'English',
          speaker: '',
          topics: 'Peace',
          scripture: '',
          lyrics: '',
        }}
      />,
    )
    await user.click(screen.getByRole('button', { name: 'Correct details' }))
    await user.click(screen.getByRole('button', { name: 'Save details' }))
    expect(await screen.findByRole('alert')).toHaveTextContent(/not connected/i)
    expect(screen.queryByText(/Details saved/i)).not.toBeInTheDocument()
  })

  it('does not pretend a submission worked when accounts are disconnected', async () => {
    renderAt('/studio')
    expect(await screen.findByRole('heading', { name: 'Studio' })).toBeInTheDocument()
    expect(screen.getByText(/not connected/i)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Submit for review' })).not.toBeInTheDocument()
  })

  it('ranks the week from recorded play starts', async () => {
    setPeriodPlaysForTests({ weekly: { 'quiet-harbor': 2 }, monthly: {} })
    renderAt('/charts')
    expect(await screen.findAllByText('2')).not.toHaveLength(0)
    expect(screen.queryByText(/not loaded yet/i)).not.toBeInTheDocument()
  })

  it('shows week and month charts', async () => {
    renderAt('/charts')
    expect(await screen.findByRole('button', { name: 'This week' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'This month' })).toBeInTheDocument()
    expect(screen.queryByText(/one per person per day/i)).not.toBeInTheDocument()
  })

  it('offers a download from a track page', async () => {
    renderAt('/listen/quiet-harbor')
    expect(await screen.findByRole('button', { name: 'Download' })).toBeInTheDocument()
  })

  it('saves audio with progress and a stored size', async () => {
    const track = getTrack('quiet-harbor')
    expect(track).toBeDefined()
    const payload = new Uint8Array([1, 2, 3, 4])
    const previousFetch = globalThis.fetch
    const previousCaches = globalThis.caches
    const put = vi.fn(async () => undefined)
    vi.stubGlobal('fetch', vi.fn(async () => new Response(new ReadableStream({
      start(controller) {
        controller.enqueue(payload)
        controller.close()
      },
    }), { headers: { 'Content-Length': '4', 'Content-Type': 'audio/wav' } })))
    vi.stubGlobal('caches', { open: async () => ({ put }) })
    const steps: number[] = []
    try {
      const result = await saveDownload(track!, (progress) => steps.push(progress.loaded))
      expect(result).toEqual({ ok: true })
      expect(steps).toEqual([0, 4])
      expect(getDownloads()[0]?.bytes).toBe(4)
      expect(formatStoredSize(4)).toBe('4 B')
      expect(formatStoredSize(2048)).toBe('2.0 KB')
      expect(put).toHaveBeenCalledOnce()
    } finally {
      vi.stubGlobal('fetch', previousFetch)
      if (previousCaches === undefined) Reflect.deleteProperty(globalThis, 'caches')
      else vi.stubGlobal('caches', previousCaches)
    }
  })

  it('keeps the retry label when a save fails', async () => {
    const user = userEvent.setup()
    const previousFetch = globalThis.fetch
    const previousCaches = globalThis.caches
    vi.stubGlobal('fetch', vi.fn(async () => new Response(null, { status: 404 })))
    vi.stubGlobal('caches', { open: async () => ({ put: async () => undefined }) })
    try {
      renderAt('/listen/quiet-harbor')
      await user.click(await screen.findByRole('button', { name: 'Download' }))
      expect(await screen.findByRole('button', { name: 'Try again' })).toBeInTheDocument()
      expect(screen.getByRole('alert')).toHaveTextContent(/could not be saved/i)
    } finally {
      vi.stubGlobal('fetch', previousFetch)
      if (previousCaches === undefined) Reflect.deleteProperty(globalThis, 'caches')
      else vi.stubGlobal('caches', previousCaches)
    }
  })
})
