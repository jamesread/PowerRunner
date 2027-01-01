import { describe, expect, it } from 'vitest'
import { getBatteryChargePercent, getMeterRatio, getMeterLevel } from '@/utils/hudFormat.js'

describe('getBatteryChargePercent', () => {
  it('reports a full upgraded battery as 100%', () => {
    expect(getBatteryChargePercent(120, 120)).toBe(100)
  })

  it('scales charge against the upgraded capacity', () => {
    expect(getBatteryChargePercent(90, 120)).toBe(75)
    expect(getBatteryChargePercent(50, 100)).toBe(50)
  })

  it('never goes above 100% or below 0%', () => {
    expect(getBatteryChargePercent(130, 120)).toBe(100)
    expect(getBatteryChargePercent(-5, 120)).toBe(0)
  })

  it('defaults to a 100-unit battery', () => {
    expect(getBatteryChargePercent(40)).toBe(40)
    expect(getBatteryChargePercent(undefined, undefined)).toBe(0)
  })
})

describe('getMeterRatio', () => {
  it('clamps to the 0-1 range', () => {
    expect(getMeterRatio(50, 200)).toBe(0.25)
    expect(getMeterRatio(-5, 100)).toBe(0)
    expect(getMeterRatio(150, 100)).toBe(1)
  })

  it('treats missing values as empty', () => {
    expect(getMeterRatio(undefined, 100)).toBe(0)
    expect(getMeterRatio(10, 0)).toBe(1)
  })
})

describe('getMeterLevel', () => {
  it('is ok above the low threshold', () => {
    expect(getMeterLevel(0.5, 0.2, 0.05)).toBe('ok')
  })

  it('is low at or below the low threshold', () => {
    expect(getMeterLevel(0.2, 0.2, 0.05)).toBe('low')
    expect(getMeterLevel(0.1, 0.2, 0.05)).toBe('low')
  })

  it('is critical at or below the critical threshold, and when empty', () => {
    expect(getMeterLevel(0.05, 0.2, 0.05)).toBe('critical')
    expect(getMeterLevel(0, 0.2, 0)).toBe('critical')
  })
})
