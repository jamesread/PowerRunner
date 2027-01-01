import { describe, it, expect } from 'vitest'
import { getCachedAssetUrl, ASSET_CACHE_VERSION } from '@/load/assetUrls.js'

describe('asset URL caching', () => {
  it('appends a stable cache version query param', () => {
    expect(getCachedAssetUrl('audio/music/mining-run.mp3'))
      .toBe(`audio/music/mining-run.mp3?v=${ASSET_CACHE_VERSION}`)
  })

  it('preserves existing query strings', () => {
    expect(getCachedAssetUrl('audio/sfx/ui-select.mp3?format=mp3'))
      .toBe(`audio/sfx/ui-select.mp3?format=mp3&v=${ASSET_CACHE_VERSION}`)
  })

  it('strips leading slashes', () => {
    expect(getCachedAssetUrl('/audio/sfx/drill-loop.mp3'))
      .toBe(`audio/sfx/drill-loop.mp3?v=${ASSET_CACHE_VERSION}`)
  })
})
