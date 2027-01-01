import { describe, it, expect } from 'vitest'
import { AUDIO_KEYS, AUDIO_MANIFEST, IN_GAME_MUSIC_KEYS } from '@/constants/audio.js'

describe('audio manifest', () => {
  it('maps every key to a public audio path', () => {
    for (const key of Object.values(AUDIO_KEYS)) {
      expect(AUDIO_MANIFEST[key], `missing manifest entry for ${key}`).toBeDefined()
      expect(AUDIO_MANIFEST[key].path).toMatch(/^audio\//)
      expect(AUDIO_MANIFEST[key].path).toMatch(/\.mp3$/)
    }
  })

  it('lists three in-game mining tracks for undock rotation', () => {
    expect(IN_GAME_MUSIC_KEYS).toEqual([
      AUDIO_KEYS.MUSIC_MINING_RUN,
      AUDIO_KEYS.MUSIC_QUIET_BELT_EXTRACTION,
      AUDIO_KEYS.MUSIC_QUIET_BELT_OPERATIONS
    ])

    for (const key of IN_GAME_MUSIC_KEYS) {
      expect(AUDIO_MANIFEST[key].loop).toBe(true)
      expect(AUDIO_MANIFEST[key].path).toMatch(/^audio\/music\//)
    }
  })
})
