import { describe, it, expect } from 'vitest'
import { AUDIO_KEYS, AUDIO_MANIFEST } from '@/constants/audio.js'

describe('audio manifest', () => {
  it('maps every key to a public audio path', () => {
    for (const key of Object.values(AUDIO_KEYS)) {
      expect(AUDIO_MANIFEST[key], `missing manifest entry for ${key}`).toBeDefined()
      expect(AUDIO_MANIFEST[key].path).toMatch(/^audio\//)
      expect(AUDIO_MANIFEST[key].path).toMatch(/\.mp3$/)
    }
  })
})
