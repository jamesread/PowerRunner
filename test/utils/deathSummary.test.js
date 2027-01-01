import { describe, expect, it } from 'vitest'
import { getDeathSummary } from '@/utils/deathSummary.js'

describe('getDeathSummary', () => {
  it('describes a hull breach', () => {
    const text = getDeathSummary({ reason: 'hull', level: 7, cargoLost: 12 })
    expect(text.title).toBe('GAME OVER')
    expect(text.cause).toBe('Hull breached')
    expect(text.summary).toBe('Reached level 7  ·  12 units of cargo lost')
  })

  it('describes being lost in space', () => {
    const text = getDeathSummary({ reason: 'lost', level: 3 })
    expect(text.title).toBe('LOST IN SPACE')
    expect(text.cause).toMatch(/fuel/)
  })

  it('handles one unit and no cargo', () => {
    expect(getDeathSummary({ reason: 'hull', level: 1, cargoLost: 1 }).summary).toMatch(/1 unit of cargo lost$/)
    expect(getDeathSummary({ reason: 'hull', level: 1, cargoLost: 0 }).summary).toMatch(/No cargo lost$/)
  })
})
