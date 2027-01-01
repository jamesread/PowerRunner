import { describe, expect, it } from 'vitest'
import {
  formatScore,
  formatExactScore,
  getLevelScoreHudLabel,
  getResourceMinedScore,
  getResourceDeliveredScore,
  getPurchaseScoreFromCost,
  getLevelCompleteScore,
  addScore,
  getScore,
  awardResourceMinedScore,
  awardResourceDeliveredScore
} from '../../src/utils/score.js'

describe('formatScore', () => {
  it('formats compact human-readable values', () => {
    expect(formatScore(0)).toBe('0')
    expect(formatScore(900)).toBe('900')
    expect(formatScore(9000)).toBe('9k')
    expect(formatScore(47000)).toBe('47k')
    expect(formatScore(1250000)).toBe('1.2M')
    expect(formatScore(10000000)).toBe('10M')
  })
})

describe('formatExactScore', () => {
  it('shows the full score with thousands separators', () => {
    expect(formatExactScore(0)).toBe('0')
    expect(formatExactScore(900)).toBe('900')
    expect(formatExactScore(47000)).toBe('47,000')
    expect(formatExactScore(1250000)).toBe('1,250,000')
  })
})

describe('getLevelScoreHudLabel', () => {
  it('includes level and formatted score', () => {
    window.gameState.score = 47000

    expect(getLevelScoreHudLabel(12)).toBe('Level: 12  Score: 47k')
  })
})

describe('score awards', () => {
  it('adds mined and delivered resource points', () => {
    window.gameState.score = 0

    awardResourceMinedScore('iron', 2)
    awardResourceDeliveredScore('crystal', 1)

    expect(getScore()).toBe(
      getResourceMinedScore('iron', 2) + getResourceDeliveredScore('crystal', 1)
    )
  })

  it('values purchases and level completion for long-run totals', () => {
    const purchase = getPurchaseScoreFromCost({ iron: 5, crystal: 2 })
    const level20 = getLevelCompleteScore(20)

    expect(purchase).toBeGreaterThan(1000)
    expect(level20).toBeGreaterThan(7500)
    expect(addScore(purchase + level20)).toBeGreaterThan(8500)
  })
})
