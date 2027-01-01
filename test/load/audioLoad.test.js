import { describe, it, expect, vi } from 'vitest'
import { bindAudioLoadHandlers, syncLoadedAudioKeys } from '@/load/audioLoad.js'

describe('audio load helpers', () => {
  it('marks audio keys on filecomplete events', () => {
    const handlers = {}
    const scene = {
      load: {
        on (event, handler) {
          handlers[event] = handler
        }
      }
    }
    const audio = { markLoaded: vi.fn() }

    bindAudioLoadHandlers(scene, audio)
    handlers.filecomplete('thrusterLoop', 'audio')
    handlers.filecomplete('favicon', 'image')

    expect(audio.markLoaded).toHaveBeenCalledTimes(1)
    expect(audio.markLoaded).toHaveBeenCalledWith('thrusterLoop')
  })

  it('syncs loaded keys from the game audio cache', () => {
    const audio = { markLoaded: vi.fn() }
    const game = {
      cache: {
        audio: {
          getKeys: () => ['musicMothership', 'thrusterLoop']
        }
      }
    }

    expect(syncLoadedAudioKeys(game, audio)).toBe(2)
    expect(audio.markLoaded).toHaveBeenCalledWith('musicMothership')
    expect(audio.markLoaded).toHaveBeenCalledWith('thrusterLoop')
  })
})
