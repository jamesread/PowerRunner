import { beforeEach, describe, expect, it } from 'vitest'
import {
  HIGH_SCORES_STORAGE_KEY,
  MAX_HIGH_SCORES,
  loadHighScores,
  recordHighScore,
  formatOrdinal,
  saveHighScores
} from '../../src/utils/highScores.js'

describe('high scores', () => {
  beforeEach(() => {
    window.localStorage?.clear?.()
    saveHighScores([])
  })

  it('formats ordinal ranks', () => {
    expect(formatOrdinal(1)).toBe('1st')
    expect(formatOrdinal(2)).toBe('2nd')
    expect(formatOrdinal(3)).toBe('3rd')
    expect(formatOrdinal(4)).toBe('4th')
    expect(formatOrdinal(11)).toBe('11th')
    expect(formatOrdinal(21)).toBe('21st')
  })

  it('records scores and ranks the latest run', () => {
    recordHighScore({ score: 100, level: 2 })
    recordHighScore({ score: 300, level: 4 })
    const result = recordHighScore({ score: 200, level: 3 })

    expect(result.rank).toBe(2)
    expect(result.onBoard).toBe(true)
    expect(result.scores.map((entry) => entry.score)).toEqual([300, 200, 100])
    expect(loadHighScores().map((entry) => entry.score)).toEqual([300, 200, 100])
  })

  it('keeps only the top ten scores', () => {
    for (let score = 1; score <= 12; score++) {
      recordHighScore({ score: score * 10, level: score })
    }

    const scores = loadHighScores()
    expect(scores).toHaveLength(MAX_HIGH_SCORES)
    expect(scores[0].score).toBe(120)
    expect(scores[9].score).toBe(30)

    if (window.localStorage) {
      expect(window.localStorage.getItem(HIGH_SCORES_STORAGE_KEY)).toContain('120')
    }
  })

  it('reports ranks outside the stored table', () => {
    for (let score = 100; score <= 190; score += 10) {
      recordHighScore({ score, level: 1 })
    }

    const result = recordHighScore({ score: 50, level: 1 })
    expect(result.rank).toBe(11)
    expect(result.onBoard).toBe(false)
    expect(result.scores).toHaveLength(MAX_HIGH_SCORES)
    expect(result.scores.some((entry) => entry.score === 50)).toBe(false)
  })
})
