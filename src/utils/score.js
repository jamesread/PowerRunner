import { RESOURCE_TYPES } from '../constants/resources.js'
import {
  RESOURCE_MINED_SCORE,
  RESOURCE_DELIVERED_SCORE,
  PURCHASE_COST_SCORE,
  LEVEL_COMPLETE_BASE,
  LEVEL_COMPLETE_PER_LEVEL
} from '../constants/score.js'

function getScore () {
  return Math.max(0, Math.floor(window.gameState?.score ?? 0))
}

function addScore (amount) {
  if (!window.gameState || !Number.isFinite(amount) || amount <= 0) {
    return getScore()
  }

  window.gameState.score = getScore() + Math.floor(amount)
  return window.gameState.score
}

function formatScore (score) {
  const value = Math.max(0, Math.floor(score ?? 0))

  if (value >= 1_000_000) {
    const millions = value / 1_000_000
    const digits = value >= 10_000_000 ? 0 : 1
    const scaled = digits === 0
      ? Math.floor(millions)
      : Math.floor(millions * 10) / 10
    const formatted = String(scaled).replace(/\.0$/, '')
    return formatted + 'M'
  }

  if (value >= 1000) {
    const thousands = value / 1000
    const digits = value >= 10_000 ? 0 : 1
    const scaled = digits === 0
      ? Math.floor(thousands)
      : Math.floor(thousands * 10) / 10
    const formatted = String(scaled).replace(/\.0$/, '')
    return formatted + 'k'
  }

  return String(value)
}

function formatExactScore (score) {
  const value = Math.max(0, Math.floor(score ?? 0))
  return value.toLocaleString('en-US')
}

function getLevelScoreHudLabel (level, score = getScore()) {
  return 'Level: ' + level + '  Score: ' + formatScore(score)
}

function getResourceMinedScore (resourceKey, amount = 1) {
  return (RESOURCE_MINED_SCORE[resourceKey] ?? 0) * Math.max(1, amount)
}

function getResourceDeliveredScore (resourceKey, amount = 1) {
  return (RESOURCE_DELIVERED_SCORE[resourceKey] ?? 0) * Math.max(1, amount)
}

function getPurchaseScoreFromCost (cost = {}) {
  let total = 0

  for (const resourceKey of RESOURCE_TYPES) {
    total += (cost[resourceKey] ?? 0) * (PURCHASE_COST_SCORE[resourceKey] ?? 0)
  }

  return total
}

function getLevelCompleteScore (level) {
  const completedLevel = Math.max(1, level ?? 1)
  return LEVEL_COMPLETE_BASE + (completedLevel * LEVEL_COMPLETE_PER_LEVEL)
}

function awardResourceMinedScore (resourceKey, amount = 1) {
  return addScore(getResourceMinedScore(resourceKey, amount))
}

function awardResourceDeliveredScore (resourceKey, amount = 1) {
  return addScore(getResourceDeliveredScore(resourceKey, amount))
}

function awardPurchaseScore (cost) {
  return addScore(getPurchaseScoreFromCost(cost))
}

function awardLevelCompleteScore (level) {
  return addScore(getLevelCompleteScore(level))
}

export {
  getScore,
  addScore,
  formatScore,
  formatExactScore,
  getLevelScoreHudLabel,
  getResourceMinedScore,
  getResourceDeliveredScore,
  getPurchaseScoreFromCost,
  getLevelCompleteScore,
  awardResourceMinedScore,
  awardResourceDeliveredScore,
  awardPurchaseScore,
  awardLevelCompleteScore
}
