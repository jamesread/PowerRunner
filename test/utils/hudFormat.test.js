import { describe, expect, it } from 'vitest'
import { getBatteryChargePercent } from '@/utils/hudFormat.js'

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
