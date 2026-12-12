import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach, vi } from 'vitest'
import { resetDownloadsForTests } from '@/services/downloads'
import { resetLibraryForTests } from '@/services/library-store'
import { resetPlayerForTests } from '@/services/player-store'

class MockAudio {
  src = ''
  currentTime = 0
  duration = 8
  playbackRate = 1
  volume = 1
  preload = 'metadata'
  readyState = 1
  paused = true
  ended = false

  play() {
    this.paused = false
    return Promise.resolve()
  }

  pause() {
    this.paused = true
  }

  addEventListener() {}
  removeEventListener() {}
}

vi.stubGlobal('Audio', MockAudio)

afterEach(() => {
  cleanup()
  resetPlayerForTests()
  resetLibraryForTests()
  resetDownloadsForTests()
  localStorage.clear()
})
