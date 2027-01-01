import { describe, it, expect } from 'vitest'
import { getDockZoomTransform, getDockZoomHullBlend } from '@/utils/dockZoom.js'

const ship = { x: 1000, y: 450 }
const view = { x: 640, y: 400 }
const apply = (t, p) => ({ x: t.x + (p.x * t.scale), y: t.y + (p.y * t.scale) })

describe('getDockZoomTransform', () => {
  it('is the identity at the start', () => {
    expect(getDockZoomTransform(ship, view, 0.45, 0)).toEqual({ x: 0, y: 0, scale: 1 })
  })

  it('centres the ship at the zoomed scale at the end', () => {
    const t = getDockZoomTransform(ship, view, 0.45, 1)
    expect(t.scale).toBeCloseTo(0.45)
    const p = apply(t, ship)
    expect(p.x).toBeCloseTo(view.x)
    expect(p.y).toBeCloseTo(view.y)
  })

  it('moves the ship centre in a straight line', () => {
    const p = apply(getDockZoomTransform(ship, view, 0.45, 0.5), ship)
    expect(p.x).toBeCloseTo(820)
    expect(p.y).toBeCloseTo(425)
  })

  it('clamps progress', () => {
    expect(getDockZoomTransform(ship, view, 0.45, 2)).toEqual(getDockZoomTransform(ship, view, 0.45, 1))
  })
})

describe('getDockZoomHullBlend', () => {
  it('shows only the screen hull early on and only the field view at the end', () => {
    expect(getDockZoomHullBlend(0.5)).toEqual({ screenAlpha: 1, fieldAlpha: 0 })
    expect(getDockZoomHullBlend(1)).toEqual({ screenAlpha: 0, fieldAlpha: 1 })
    const mid = getDockZoomHullBlend(0.85)
    expect(mid.fieldAlpha).toBeCloseTo(0.5)
  })
})
