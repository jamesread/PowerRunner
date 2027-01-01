import { describe, expect, it } from 'vitest'
import {
  getGasCloudFieldConfig,
  getGasCloudOverlap,
  applyGasCloudEffects
} from '../../src/utils/gasClouds.js'

describe('getGasCloudFieldConfig', () => {
  it('spawns no clouds on early levels', () => {
    expect(getGasCloudFieldConfig(1).count).toBe(0)
    expect(getGasCloudFieldConfig(8).count).toBe(0)
  })

  it('ramps cloud count and damage on later levels', () => {
    const mid = getGasCloudFieldConfig(12)
    const late = getGasCloudFieldConfig(24)

    expect(mid.count).toBeGreaterThan(0)
    expect(late.count).toBeGreaterThan(mid.count)
    expect(late.cloudParams.damageDps).toBeGreaterThan(mid.cloudParams.damageDps)
  })
})

describe('applyGasCloudEffects', () => {
  const clouds = [{
    x: 0,
    y: 0,
    radius: 200,
    damageDps: 40
  }]

  it('damages the player inside a cloud', () => {
    const result = applyGasCloudEffects({
      playerX: 20,
      playerY: 0,
      velocityX: 100,
      velocityY: 0,
      clouds,
      deltaMs: 1000
    })

    expect(result.damage).toBeGreaterThan(0)
    expect(result.inCloud).toBeGreaterThan(0)
    expect(result.velocityX).toBeLessThan(100)
  })

  it('ignores players outside clouds', () => {
    const result = applyGasCloudEffects({
      playerX: 500,
      playerY: 0,
      velocityX: 100,
      velocityY: 0,
      clouds,
      deltaMs: 1000
    })

    expect(result.damage).toBe(0)
    expect(getGasCloudOverlap(500, 0, clouds[0])).toBe(0)
  })
})
