import { describe, expect, it } from 'vitest'
import {
  getGravityWellFieldConfig,
  getGravityWellEscapeFactor,
  getGravityWellInfluence,
  pickGravityWellPositions,
  applyGravityWellsToVelocity
} from '../../src/utils/gravityWells.js'

describe('getGravityWellFieldConfig', () => {
  it('spawns no wells on early levels', () => {
    expect(getGravityWellFieldConfig(1).count).toBe(0)
    expect(getGravityWellFieldConfig(4).count).toBe(0)
  })

  it('ramps wells and crush threat on later levels', () => {
    const mid = getGravityWellFieldConfig(12)
    const late = getGravityWellFieldConfig(24)

    expect(mid.count).toBeGreaterThan(0)
    expect(late.count).toBeGreaterThan(mid.count)
    expect(late.wellParams.pullStrength).toBeGreaterThan(mid.wellParams.pullStrength)
    expect(late.wellParams.crushDps).toBeGreaterThan(mid.wellParams.crushDps)
  })
})

describe('getGravityWellEscapeFactor', () => {
  it('reduces pull for higher thruster upgrades', () => {
    const stock = getGravityWellEscapeFactor(70)
    const upgraded = getGravityWellEscapeFactor(130)

    expect(upgraded).toBeLessThan(stock)
  })
})

describe('applyGravityWellsToVelocity', () => {
  const wells = [{
    x: 0,
    y: 0,
    influenceRadius: 200,
    pullStrength: 180,
    crushRadius: 40,
    crushDps: 80
  }]

  it('pulls the player toward a well', () => {
    const result = applyGravityWellsToVelocity({
      velocityX: 0,
      velocityY: 0,
      playerX: 120,
      playerY: 0,
      playerSpeed: 70,
      wells,
      deltaMs: 1000
    })

    expect(result.velocityX).toBeLessThan(0)
    expect(result.inInfluence).toBeGreaterThan(0)
  })

  it('preserves tangential velocity for slingshot passes', () => {
    const result = applyGravityWellsToVelocity({
      velocityX: 0,
      velocityY: 180,
      playerX: 120,
      playerY: 0,
      playerSpeed: 70,
      wells,
      deltaMs: 16
    })

    expect(result.velocityY).toBeGreaterThan(170)
    expect(result.velocityX).toBeLessThan(0)
  })

  it('pulls harder when already moving inward', () => {
    const slow = applyGravityWellsToVelocity({
      velocityX: 0,
      velocityY: 0,
      playerX: 120,
      playerY: 0,
      playerSpeed: 70,
      wells,
      deltaMs: 16
    })
    const fast = applyGravityWellsToVelocity({
      velocityX: -120,
      velocityY: 0,
      playerX: 120,
      playerY: 0,
      playerSpeed: 70,
      wells,
      deltaMs: 16
    })

    expect(Math.abs(fast.velocityX)).toBeGreaterThan(Math.abs(slow.velocityX))
  })

  it('deals crush damage near the core', () => {
    const result = applyGravityWellsToVelocity({
      velocityX: 0,
      velocityY: 0,
      playerX: 10,
      playerY: 0,
      playerSpeed: 70,
      wells,
      deltaMs: 1000
    })

    expect(result.crushDamage).toBeGreaterThan(0)
  })
})

describe('pickGravityWellPositions', () => {
  it('places wells away from the mothership', () => {
    let seed = 0
    const positions = pickGravityWellPositions({
      count: 2,
      worldWidth: 3000,
      worldHeight: 2000,
      avoidX: 1500,
      avoidY: 1000,
      rng: () => {
        seed += 0.17
        return seed % 1
      }
    })

    expect(positions.length).toBeGreaterThan(0)
    for (const position of positions) {
      expect(Math.hypot(position.x - 1500, position.y - 1000)).toBeGreaterThan(360)
    }
  })
})

describe('getGravityWellInfluence', () => {
  it('ramps influence toward the center', () => {
    const well = { x: 0, y: 0, influenceRadius: 100 }
    const edge = getGravityWellInfluence(95, 0, well)
    const center = getGravityWellInfluence(10, 0, well)

    expect(center).toBeGreaterThan(edge)
    expect(getGravityWellInfluence(120, 0, well)).toBe(0)
  })
})
