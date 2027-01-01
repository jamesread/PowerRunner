import { describe, it, expect } from 'vitest'
import { GameState } from '@/state/GameState.js'
import { canAffordCost, spendCost } from '@/state/economy.js'
import {
  ShopItemEndGirderCount,
  ShopItemRepair,
  ShopItemSpeed,
  ShopItemHealth,
  ShopItemTractorBeam,
  ShopItemShipScanner,
  ShopItemHullNanobots,
  ShopItemFuelCapacity,
  ShopItemBatteryCapacity,
  ShopItemSupercapacitors,
  ShopItemGrappleWinch,
  ShopItemDrillSpeed,
  ShopItemDrillYield,
  ShopItemPulseLaser,
  ShopItemCargoHold,
  ShopItemExplosiveCharge
} from '@/shop/items.js'

function createShop () {
  const items = [
    new ShopItemEndGirderCount(),
    new ShopItemRepair(),
    new ShopItemSpeed(),
    new ShopItemHealth(),
    new ShopItemTractorBeam(),
    new ShopItemShipScanner(),
    new ShopItemHullNanobots(),
    new ShopItemFuelCapacity(),
    new ShopItemBatteryCapacity(),
    new ShopItemSupercapacitors(),
    new ShopItemGrappleWinch(),
    new ShopItemDrillSpeed(),
    new ShopItemDrillYield(),
    new ShopItemPulseLaser(),
    new ShopItemCargoHold(),
    new ShopItemExplosiveCharge()
  ]
  const byTechId = Object.fromEntries(items.map((item) => [item.getTechId(), item]))

  return { items, byTechId }
}

// Most upgrades a player can buy, one after another, from what they have.
function countAffordableUpgrades (items, byTechId) {
  let bought = 0
  let progress = true

  while (progress) {
    progress = false
    const candidates = items
      .filter((item) => item.hasLevel() && item.isUnlocked(byTechId) && item.canBuy())
      .map((item) => ({ item, cost: item.getCost() }))
      .filter(({ cost }) => canAffordCost(cost))
      .sort((a, b) => total(a.cost) - total(b.cost))

    if (candidates.length > 0) {
      const { item, cost } = candidates[0]
      spendCost(cost)
      item.level++
      item.onBuy?.()
      bought++
      progress = true
    }
  }

  return bought
}

function total (cost) {
  return Object.values(cost).reduce((sum, n) => sum + n, 0)
}

describe('starting economy balance', () => {
  it('starts a new game unable to afford anything', () => {
    window.gameState = new GameState()
    const { items, byTechId } = createShop()

    const affordable = items.filter((item) => item.isUnlocked(byTechId) && canAffordCost(item.getCost()))
    expect(affordable).toEqual([])
  })

  // Asteroids are about 38% iron, 52% helium-3 and 10% crystal.
  it('affords at least two upgrades after a modest first run (30 units)', () => {
    window.gameState = new GameState()
    window.gameState.resources = { iron: 11, helium3: 16, crystal: 3 }
    const { items, byTechId } = createShop()

    expect(countAffordableUpgrades(items, byTechId)).toBeGreaterThanOrEqual(2)
  })

  it('does not buy out the tree after a full first hold (50 units)', () => {
    window.gameState = new GameState()
    window.gameState.resources = { iron: 19, helium3: 26, crystal: 5 }
    const { items, byTechId } = createShop()

    const bought = countAffordableUpgrades(items, byTechId)
    expect(bought).toBeGreaterThanOrEqual(2)
    expect(bought).toBeLessThanOrEqual(5)
  })
})
