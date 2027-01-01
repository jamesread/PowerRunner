import { describe, it, expect } from 'vitest'
import { getShieldCrossing } from '@/utils/shieldCrossing.js'

describe('getShieldCrossing', () => {
  it('takes the first reading without counting it as a crossing', () => {
    expect(getShieldCrossing(null, 100, 230, 6)).toEqual({ inside: true, crossed: false })
    expect(getShieldCrossing(null, 400, 230, 6)).toEqual({ inside: false, crossed: false })
  })

  it('crosses outward once past the dead band', () => {
    expect(getShieldCrossing(true, 234, 230, 6)).toEqual({ inside: true, crossed: false })
    expect(getShieldCrossing(true, 237, 230, 6)).toEqual({ inside: false, crossed: true })
  })

  it('crosses inward once past the dead band', () => {
    expect(getShieldCrossing(false, 226, 230, 6)).toEqual({ inside: false, crossed: false })
    expect(getShieldCrossing(false, 223, 230, 6)).toEqual({ inside: true, crossed: true })
  })
})
