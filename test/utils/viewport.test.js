import { describe, expect, it } from 'vitest'
import {
  MAX_RENDER_SCALE,
  clampScrollLikePhaser,
  getFollowOffset,
  getRenderScaleFor,
  getZoomedBoundsOffset
} from '@/utils/viewport.js'

describe('getRenderScaleFor', () => {
  it('uses the device pixel ratio on high-DPI screens', () => {
    expect(getRenderScaleFor(1.5)).toBe(1.5)
    expect(getRenderScaleFor(2)).toBe(2)
  })

  it('never renders below 1 or above the cap', () => {
    expect(getRenderScaleFor(1)).toBe(1)
    expect(getRenderScaleFor(0.8)).toBe(1)
    expect(getRenderScaleFor(3)).toBe(MAX_RENDER_SCALE)
  })

  it('falls back to 1 for missing or bad values', () => {
    expect(getRenderScaleFor(undefined)).toBe(1)
    expect(getRenderScaleFor(NaN)).toBe(1)
  })
})

describe('getFollowOffset', () => {
  it('is half the view, centring the target with a top-left origin', () => {
    const view = { width: 1280, height: 800 }
    const offset = getFollowOffset(view)
    const targetX = 3000
    // Phaser: scroll = target - offset - origin (origin 0)
    const scrollX = targetX - offset.x
    // With a top-left origin the view spans scroll .. scroll + view width
    expect(scrollX + (view.width / 2)).toBe(targetX)
  })
})

describe('getZoomedBoundsOffset', () => {
  const world = 4000
  const view = { width: 1280, height: 800 }

  for (const zoom of [1, 1.5, 2]) {
    it(`clamps the view to the world edges at zoom ${zoom}`, () => {
      const cameraWidth = view.width * zoom
      const offset = getZoomedBoundsOffset(view, zoom).x

      // With a top-left origin the view's left edge is the scroll.
      const left = clampScrollLikePhaser(-500, offset, world, cameraWidth, zoom)
      const right = clampScrollLikePhaser(99999, offset, world, cameraWidth, zoom)

      expect(left).toBeCloseTo(0)
      expect(right + view.width).toBeCloseTo(world)
    })
  }
})
