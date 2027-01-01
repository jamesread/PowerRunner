import { describe, expect, it } from 'vitest'
import {
  getActiveDrillHead,
  cycleDrillHead,
  getEffectiveDrillMsPerUnit,
  getDrillHeatPerMs,
  applyDrillHeat,
  isDrillOverheated,
  DRILL_HEAT_MAX
} from '../../src/utils/drillHeads.js'
import { DRILL_HEAD_BASIC, DRILL_HEAD_PULSE } from '../../src/constants/drillHeads.js'

describe('drill heads', () => {
  it('defaults to basic drill', () => {
    window.gameState.activeDrillHead = 'basic'
    window.gameState.pulseLaserUnlocked = false

    expect(getActiveDrillHead()).toBe(DRILL_HEAD_BASIC)
  })

  it('cycles between heads when pulse laser is unlocked', () => {
    window.gameState.pulseLaserUnlocked = true
    window.gameState.activeDrillHead = DRILL_HEAD_BASIC

    expect(cycleDrillHead()).toBe(DRILL_HEAD_PULSE)
    expect(cycleDrillHead()).toBe(DRILL_HEAD_BASIC)
  })

  it('makes pulse laser faster than basic', () => {
    const basic = getEffectiveDrillMsPerUnit(0, DRILL_HEAD_BASIC)
    const pulse = getEffectiveDrillMsPerUnit(0, DRILL_HEAD_PULSE)

    expect(pulse).toBeLessThan(basic)
  })

  it('overheats crystal asteroids instantly with pulse laser', () => {
    const heat = applyDrillHeat(0, 16, DRILL_HEAD_PULSE, 'crystal')

    expect(heat).toBe(DRILL_HEAT_MAX)
    expect(isDrillOverheated(heat)).toBe(true)
  })

  it('heats the pulse laser at half the original rate', () => {
    expect(getDrillHeatPerMs(DRILL_HEAD_PULSE)).toBe(0.0425)
    expect(applyDrillHeat(0, 1000, DRILL_HEAD_PULSE, 'iron')).toBe(42.5)
  })
})
