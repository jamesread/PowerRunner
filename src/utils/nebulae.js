import { Phaser } from '../phaser.js'
import { getMiningFieldProgress } from './asteroids.js'
import {
  NEBULA_MIN_LEVEL,
  NEBULA_SPAWN_MIN_DIST_FROM_MOTHERSHIP,
  NEBULA_MIN_SEPARATION
} from '../constants/nebulae.js'

function getNebulaFieldConfig (level) {
  if (level < NEBULA_MIN_LEVEL) {
    return { count: 0, progress: getMiningFieldProgress(level), nebulaParams: null }
  }

  const progress = getMiningFieldProgress(level)
  const startProgress = getMiningFieldProgress(NEBULA_MIN_LEVEL)
  const threatT = Phaser.Math.Clamp(
    (progress - startProgress) / Math.max(0.001, 1 - startProgress),
    0,
    1
  )

  return {
    progress,
    count: Math.round(Phaser.Math.Linear(1, 4, threatT)),
    nebulaParams: {
      radiusX: Math.round(Phaser.Math.Linear(220, 380, threatT)),
      radiusY: Math.round(Phaser.Math.Linear(110, 200, threatT)),
      // Full battery (100) empties in ~2s early / ~1s late at the core.
      batteryDrainPerSec: Phaser.Math.Linear(50, 95, threatT)
    }
  }
}

function pickNebulaPositions ({
  count,
  worldWidth,
  worldHeight,
  avoidX,
  avoidY,
  minSeparation = NEBULA_MIN_SEPARATION,
  rng = Math.random
}) {
  const positions = []
  const centerX = worldWidth / 2
  const centerY = worldHeight / 2
  const halfDiag = Math.hypot(worldWidth, worldHeight) / 2

  for (let i = 0; i < count; i++) {
    for (let attempt = 0; attempt < 40; attempt++) {
      const angle = rng() * Math.PI * 2
      const dist = halfDiag * Phaser.Math.Linear(0.3, 0.9, rng())
      const x = centerX + (Math.cos(angle) * dist)
      const y = centerY + (Math.sin(angle) * dist)

      if (Math.hypot(x - avoidX, y - avoidY) < NEBULA_SPAWN_MIN_DIST_FROM_MOTHERSHIP) {
        continue
      }

      let separated = true
      for (const existing of positions) {
        if (Math.hypot(x - existing.x, y - existing.y) < minSeparation) {
          separated = false
          break
        }
      }

      if (!separated) {
        continue
      }

      positions.push({ x, y })
      break
    }
  }

  return positions
}

function buildNebulaLobes (seed, radiusX, radiusY) {
  const lobeCount = 5 + (seed % 3)
  const lobes = []

  for (let i = 0; i < lobeCount; i++) {
    const t = i / lobeCount
    const angle = (t * Math.PI * 2) + (seed * 0.37)
    const stretch = 0.45 + (((Math.sin((seed + i) * 1.7) + 1) / 2) * 0.45)
    lobes.push({
      offsetX: Math.cos(angle) * radiusX * stretch * 0.42,
      offsetY: Math.sin(angle) * radiusY * stretch * 0.42,
      scaleX: 0.55 + (((Math.sin((seed + i) * 2.3) + 1) / 2) * 0.5),
      scaleY: 0.45 + (((Math.cos((seed + i) * 1.9) + 1) / 2) * 0.45)
    })
  }

  return lobes
}

function createNebulaShape (params, index, rng = Math.random) {
  const aspectJitter = Phaser.Math.Linear(0.72, 1.18, rng())
  const radiusX = Math.round(params.radiusX * Phaser.Math.Linear(0.85, 1.15, rng()))
  const radiusY = Math.round(params.radiusY * aspectJitter * Phaser.Math.Linear(0.8, 1.2, rng()))
  const seed = Math.floor(rng() * 1000) + (index * 17)
  const finalRadiusX = Math.max(radiusY + 40, radiusX)
  const finalRadiusY = Math.min(finalRadiusX - 30, radiusY)

  return {
    radiusX: finalRadiusX,
    radiusY: Math.max(60, finalRadiusY),
    rotation: rng() * Math.PI * 2,
    batteryDrainPerSec: params.batteryDrainPerSec,
    seed,
    lobes: buildNebulaLobes(seed, finalRadiusX, finalRadiusY)
  }
}

function getNebulaOverlap (playerX, playerY, nebula) {
  const dx = playerX - nebula.x
  const dy = playerY - nebula.y
  const cos = Math.cos(nebula.rotation)
  const sin = Math.sin(nebula.rotation)
  const localX = ((dx * cos) + (dy * sin)) / Math.max(1, nebula.radiusX)
  const localY = ((-dx * sin) + (dy * cos)) / Math.max(1, nebula.radiusY)
  const d2 = (localX * localX) + (localY * localY)

  if (d2 >= 1) {
    return 0
  }

  // Mild falloff so clipping the edge still drains hard.
  const edgeT = 1 - Math.sqrt(d2)
  return 0.35 + (edgeT * 0.65)
}

function applyNebulaEffects ({
  playerX,
  playerY,
  nebulae,
  deltaMs
}) {
  if (!nebulae?.length) {
    return {
      batteryDrainPerSec: 0,
      inNebula: 0
    }
  }

  let batteryDrainPerSec = 0
  let inNebula = 0

  for (const nebula of nebulae) {
    const overlap = getNebulaOverlap(playerX, playerY, nebula)

    if (overlap <= 0) {
      continue
    }

    inNebula = Math.max(inNebula, overlap)
    batteryDrainPerSec += nebula.batteryDrainPerSec * overlap
  }

  return {
    batteryDrainPerSec,
    inNebula,
    // retained for callers that want an absolute drain amount
    batteryDrain: batteryDrainPerSec * (deltaMs / 1000)
  }
}

export {
  getNebulaFieldConfig,
  pickNebulaPositions,
  createNebulaShape,
  buildNebulaLobes,
  getNebulaOverlap,
  applyNebulaEffects
}
