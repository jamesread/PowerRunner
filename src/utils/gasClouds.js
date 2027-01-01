import { Phaser } from '../phaser.js'
import { getMiningFieldProgress } from './asteroids.js'
import {
  GAS_CLOUD_MIN_LEVEL_PROGRESS,
  GAS_CLOUD_SPAWN_MIN_DIST_FROM_MOTHERSHIP,
  GAS_CLOUD_MIN_SEPARATION,
  GAS_CLOUD_VELOCITY_DRAG
} from '../constants/gasClouds.js'

function getGasCloudFieldConfig (level) {
  const progress = getMiningFieldProgress(level)

  if (progress < GAS_CLOUD_MIN_LEVEL_PROGRESS) {
    return { count: 0, progress, cloudParams: null }
  }

  const threatT = Phaser.Math.Clamp(
    (progress - GAS_CLOUD_MIN_LEVEL_PROGRESS) / (1 - GAS_CLOUD_MIN_LEVEL_PROGRESS),
    0,
    1
  )

  return {
    progress,
    count: Math.round(Phaser.Math.Linear(1, 3, threatT)),
    cloudParams: {
      radius: Math.round(Phaser.Math.Linear(180, 320, threatT)),
      damageDps: Phaser.Math.Linear(18, 55, threatT)
    }
  }
}

function pickGasCloudPositions ({
  count,
  worldWidth,
  worldHeight,
  avoidX,
  avoidY,
  minSeparation = GAS_CLOUD_MIN_SEPARATION,
  rng = Math.random
}) {
  const positions = []
  const centerX = worldWidth / 2
  const centerY = worldHeight / 2
  const halfDiag = Math.hypot(worldWidth, worldHeight) / 2

  for (let i = 0; i < count; i++) {
    for (let attempt = 0; attempt < 40; attempt++) {
      const angle = rng() * Math.PI * 2
      const dist = halfDiag * Phaser.Math.Linear(0.28, 0.88, rng())
      const x = centerX + (Math.cos(angle) * dist)
      const y = centerY + (Math.sin(angle) * dist)

      if (Math.hypot(x - avoidX, y - avoidY) < GAS_CLOUD_SPAWN_MIN_DIST_FROM_MOTHERSHIP) {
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

function getGasCloudOverlap (playerX, playerY, cloud) {
  const dist = Math.hypot(cloud.x - playerX, cloud.y - playerY)

  if (dist >= cloud.radius) {
    return 0
  }

  const edgeT = 1 - (dist / cloud.radius)
  return edgeT * edgeT
}

function applyGasCloudEffects ({
  playerX,
  playerY,
  velocityX,
  velocityY,
  clouds,
  deltaMs
}) {
  if (!clouds?.length) {
    return {
      velocityX,
      velocityY,
      damage: 0,
      inCloud: 0
    }
  }

  const dt = deltaMs / 1000
  let damage = 0
  let inCloud = 0
  let dragMult = 1

  for (const cloud of clouds) {
    const overlap = getGasCloudOverlap(playerX, playerY, cloud)

    if (overlap <= 0) {
      continue
    }

    inCloud = Math.max(inCloud, overlap)
    damage += cloud.damageDps * overlap * dt
    dragMult = Math.min(dragMult, 1 - (GAS_CLOUD_VELOCITY_DRAG * overlap))
  }

  return {
    velocityX: velocityX * dragMult,
    velocityY: velocityY * dragMult,
    damage,
    inCloud
  }
}

export {
  getGasCloudFieldConfig,
  pickGasCloudPositions,
  getGasCloudOverlap,
  applyGasCloudEffects
}
