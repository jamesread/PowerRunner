import { describe, expect, it } from 'vitest'
import {
  getNebulaFieldConfig,
  getNebulaOverlap,
  applyNebulaEffects,
  createNebulaShape
} from '../../src/utils/nebulae.js'

describe('getNebulaFieldConfig', () => {
  it('spawns no nebulae before level 2', () => {
    expect(getNebulaFieldConfig(1).count).toBe(0)
    expect(getNebulaFieldConfig(1).nebulaParams).toBeNull()
  })

  it('spawns nebulae from level 2 and ramps threat later', () => {
    const early = getNebulaFieldConfig(2)
    const late = getNebulaFieldConfig(24)

    expect(early.count).toBeGreaterThan(0)
    expect(early.nebulaParams.batteryDrainPerSec).toBeGreaterThan(0)
    expect(late.count).toBeGreaterThanOrEqual(early.count)
    expect(late.nebulaParams.batteryDrainPerSec).toBeGreaterThan(early.nebulaParams.batteryDrainPerSec)
    expect(early.nebulaParams.radiusX).toBeGreaterThan(early.nebulaParams.radiusY)
  })
})

describe('nebula shapes and effects', () => {
  it('creates elongated non-circular patches', () => {
    const shape = createNebulaShape({
      radiusX: 240,
      radiusY: 120,
      batteryDrainPerSec: 12
    }, 0, () => 0.4)

    expect(shape.radiusX).toBeGreaterThan(shape.radiusY)
    expect(shape.lobes.length).toBeGreaterThan(3)
  })

  it('drains battery inside an elliptical patch without velocity changes', () => {
    const nebulae = [{
      x: 0,
      y: 0,
      radiusX: 200,
      radiusY: 80,
      rotation: 0,
      batteryDrainPerSec: 20
    }]

    const inside = applyNebulaEffects({
      playerX: 20,
      playerY: 0,
      nebulae,
      deltaMs: 1000
    })

    expect(inside.inNebula).toBeGreaterThan(0)
    expect(inside.batteryDrainPerSec).toBeGreaterThan(0)
    expect(inside.batteryDrain).toBeGreaterThan(0)
    expect(getNebulaOverlap(20, 0, nebulae[0])).toBeGreaterThan(0)

    // Outside the long axis but within a circular radius of 200.
    expect(getNebulaOverlap(0, 150, nebulae[0])).toBe(0)

    const outside = applyNebulaEffects({
      playerX: 400,
      playerY: 0,
      nebulae,
      deltaMs: 1000
    })

    expect(outside.batteryDrainPerSec).toBe(0)
    expect(outside.inNebula).toBe(0)
  })
})
