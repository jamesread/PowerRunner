import { describe, it, expect } from 'vitest'
import {
  buildLevelMothershipLayout,
  buildScreenMothershipLayout,
  LEVEL_SHIP_SCALE,
  SHIP_EDGE_SLOPE,
  SHIP_MATE_LOCAL_X,
  SHIP_MATE_LOCAL_Y
} from '@/render/mothership.js'
import { MOTHERSHIP_SHIELD_RADIUS } from '@/constants/asteroids.js'

// Where the ship's right hull edge sits at a given world y, for a ship drawn
// at (x, y) with the given scale and origin.
function shipEdgeX (x, y, worldY, scale, centered) {
  const originX = centered ? x - (35 * scale) : x
  const originY = centered ? y - (35 * scale) : y
  const localY = (worldY - originY) / scale
  return originX + ((35 + (localY * SHIP_EDGE_SLOPE)) * scale)
}

describe('mothership layout', () => {
  it('puts the docked field ship flush against the collar mouth', () => {
    const layout = buildLevelMothershipLayout(1000, 800)
    const { mateX, mateY, mouthLean, frameHalfHeight } = layout.collar

    for (const dy of [-frameHalfHeight, 0, frameHalfHeight]) {
      const faceX = mateX + (dy / frameHalfHeight) * mouthLean
      expect(shipEdgeX(layout.dockPortX, layout.dockPortY, mateY + dy, 0.45, true)).toBeCloseTo(faceX, 6)
    }
  })

  it('puts the docked screen ship flush against the collar mouth', () => {
    const layout = buildScreenMothershipLayout(1280, 800)
    const { mateX, mateY } = layout.collar

    expect(layout.dockPortX).toBeCloseTo(mateX - SHIP_MATE_LOCAL_X, 6)
    expect(layout.dockPortY).toBeCloseTo(mateY - SHIP_MATE_LOCAL_Y, 6)
    expect(shipEdgeX(layout.dockPortX, layout.dockPortY, mateY, 1, false)).toBeCloseTo(mateX, 6)
  })

  it('keeps the whole field barge and docked ship inside the shield', () => {
    const cx = 1000
    const cy = 800
    const layout = buildLevelMothershipLayout(cx, cy)
    const corners = [
      [layout.leftHullX, layout.extentTopY],
      [layout.extentRightX, layout.extentTopY],
      [layout.leftHullX, layout.extentBottomY],
      [layout.extentRightX, layout.extentBottomY]
    ]

    for (const [x, y] of corners) {
      expect(Math.hypot(x - cx, y - cy)).toBeLessThan(MOTHERSHIP_SHIELD_RADIUS)
    }
    expect(Math.hypot(layout.dockPortX - cx, layout.dockPortY - cy) + 16).toBeLessThan(MOTHERSHIP_SHIELD_RADIUS)
  })

  it('points the barge forward with its engines at the stern', () => {
    const layout = buildLevelMothershipLayout(0, 0)
    expect(layout.extentTopY).toBeLessThan(layout.topY)
    expect(layout.extentBottomY).toBeGreaterThan(layout.bottomY)
    expect(layout.bottomY - layout.topY).toBeGreaterThan(layout.rightHullX - layout.leftHullX)
  })

  it('draws the screen barge as the field barge scaled up by the ship scale', () => {
    const field = buildLevelMothershipLayout(0, 0)
    const screen = buildScreenMothershipLayout(1280, 800)
    const k = 1 / LEVEL_SHIP_SCALE

    expect(screen.topY - screen.centerY).toBeCloseTo(field.topY * k, 6)
    expect(screen.leftHullX - screen.centerX).toBeCloseTo(field.leftHullX * k, 6)
    expect(screen.collar.mateX - screen.centerX).toBeCloseTo(field.collar.mateX * k, 6)
    expect(screen.collar.mateY - screen.centerY).toBeCloseTo(field.collar.mateY * k, 6)
  })

  it('fits the screen barge between its limits and inside the right edge', () => {
    const layout = buildScreenMothershipLayout(1920, 1080, { topLimit: 120, bottomLimit: 990 })
    expect(layout.extentTopY).toBeGreaterThanOrEqual(120)
    expect(layout.extentBottomY).toBeLessThanOrEqual(990)
    expect(layout.extentRightX).toBeLessThanOrEqual(1920)
  })
})
