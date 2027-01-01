import { describe, it, expect } from 'vitest'
import {
  TECH_TREE_MIN_SCALE,
  getTechTreeAnchor,
  scaleTechTreePoint,
  getTechTreeNodeRects,
  fitTechTreeLayout
} from '@/shop/techTreeLayout.js'

function treeBounds (scale, compact) {
  const rects = getTechTreeNodeRects(scale, compact)

  return {
    right: Math.max(...rects.map((r) => r.right)),
    bottom: Math.max(...rects.map((r) => r.bottom))
  }
}

function overlaps (a, b) {
  return a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top
}

describe('tech tree scale to fit', () => {
  it('keeps the anchor fixed when scaling', () => {
    const anchor = getTechTreeAnchor()

    expect(scaleTechTreePoint(anchor, 0.5)).toEqual(anchor)
    expect(scaleTechTreePoint({ x: anchor.x + 100, y: anchor.y + 40 }, 0.5)).toEqual({ x: anchor.x + 50, y: anchor.y + 20 })
  })

  it('uses full size on a tall screen', () => {
    expect(fitTechTreeLayout({ right: 1920, bottom: 1200 })).toEqual({ scale: 1, compact: 0 })
  })

  it('closes up rows before shrinking the buttons', () => {
    const layout = fitTechTreeLayout({ right: 1920, bottom: 840 })

    expect(layout.scale).toBe(1)
    expect(layout.compact).toBeGreaterThan(0)
    expect(treeBounds(1, layout.compact).bottom).toBeLessThanOrEqual(840)
  })

  it('shrinks to stay on a short screen and clear of the bottom buttons', () => {
    // A 1280x657 view with Options bottom-left and Undock bottom-right.
    const options = { left: 10, top: 585, right: 230, bottom: 647 }
    const undock = { left: 950, top: 585, right: 1270, bottom: 647 }
    const { scale, compact } = fitTechTreeLayout({ right: 1280, bottom: 657, obstacles: [options, undock] })

    expect(scale).toBeLessThan(1)
    expect(scale).toBeGreaterThan(TECH_TREE_MIN_SCALE)
    expect(compact).toBe(1)
    expect(treeBounds(scale, compact).bottom).toBeLessThanOrEqual(657)
    for (const rect of getTechTreeNodeRects(scale, compact)) {
      expect(overlaps(rect, options)).toBe(false)
      expect(overlaps(rect, undock)).toBe(false)
    }
  })

  it('never goes below the minimum readable scale', () => {
    expect(fitTechTreeLayout({ right: 400, bottom: 300 }).scale).toBe(TECH_TREE_MIN_SCALE)
  })
})
