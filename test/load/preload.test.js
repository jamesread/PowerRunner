import { describe, it, expect } from 'vitest'
import { getPreloadAssetCount, getAvailableAudioEntries } from '@/load/preload.js'
import availableAudioPaths from '@/generated/audioAssets.json'
import { AUDIO_MANIFEST } from '@/constants/audio.js'

describe('game preload', () => {
  it('only preloads MP3 files present under public/', () => {
    const available = getAvailableAudioEntries()
    expect(getPreloadAssetCount()).toBe(available.length)
    expect(getPreloadAssetCount()).toBe(availableAudioPaths.length)

    for (const [, entry] of available) {
      expect(availableAudioPaths).toContain(entry.path)
      expect(AUDIO_MANIFEST).toBeDefined()
    }
  })
})
