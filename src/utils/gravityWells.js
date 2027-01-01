import { Phaser } from '../phaser.js'
import { getMiningFieldProgress } from './asteroids.js'
import {
  GRAVITY_WELL_MIN_LEVEL_PROGRESS,
  GRAVITY_WELL_BASE_PLAYER_SPEED,
  GRAVITY_WELL_SPAWN_MIN_DIST_FROM_MOTHERSHIP,
  GRAVITY_WELL_MIN_SEPARATION,
  GRAVITY_WELL_CRUSH_MIN_PROGRESS,
  GRAVITY_WELL_RADIAL_BOOST_FACTOR
} from '../constants/gravityWells.js'

function getGravityWellFieldConfig (level) {
  const progress = getMiningFieldProgress(level)

  if (progress < GRAVITY_WELL_MIN_LEVEL_PROGRESS) {
    return { count: 0, progress, wellParams: null }
  }

  const threatT = Phaser.Math.Clamp(
    (progress - GRAVITY_WELL_MIN_LEVEL_PROGRESS) / (1 - GRAVITY_WELL_MIN_LEVEL_PROGRESS),
    0,
    1
  )
  const crushT = Phaser.Math.Clamp(
    (progress - GRAVITY_WELL_CRUSH_MIN_PROGRESS) / (1 - GRAVITY_WELL_CRUSH_MIN_PROGRESS),
    0,
    1
  )

  return {
    progress,
    count: Math.round(Phaser.Math.Linear(1, 4, threatT)),
    wellParams: {
      influenceRadius: Math.round(Phaser.Math.Linear(260, 430, threatT)),
      pullStrength: Phaser.Math.Linear(140, 340, threatT),
      crushRadius: Math.round(Phaser.Math.Linear(30, 78, threatT)),
      crushDps: Phaser.Math.Linear(0, 140, crushT)
    }
  }
}

function getGravityWellEscapeFactor (playerSpeed) {
  const thrustRating = Math.max(0, playerSpeed) / GRAVITY_WELL_BASE_PLAYER_SPEED
  return 1 / (1 + (thrustRating * 0.18))
}

function getGravityWellInfluence (playerX, playerY, well) {
  const dx = well.x - playerX
  const dy = well.y - playerY
  const dist = Math.hypot(dx, dy)

  if (dist >= well.influenceRadius) {
    return 0
  }

  const edgeT = 1 - (dist / well.influenceRadius)
  return edgeT * edgeT
}

function pickGravityWellPositions ({
  count,
  worldWidth,
  worldHeight,
  avoidX,
  avoidY,
  minSeparation = GRAVITY_WELL_MIN_SEPARATION,
  rng = Math.random
}) {
  const positions = []
  const centerX = worldWidth / 2
  const centerY = worldHeight / 2
  const halfDiag = Math.hypot(worldWidth, worldHeight) / 2

  for (let i = 0; i < count; i++) {
    for (let attempt = 0; attempt < 40; attempt++) {
      const angle = rng() * Math.PI * 2
      const dist = halfDiag * Phaser.Math.Linear(0.32, 0.9, rng())
      const x = centerX + (Math.cos(angle) * dist)
      const y = centerY + (Math.sin(angle) * dist)

      if (Math.hypot(x - avoidX, y - avoidY) < GRAVITY_WELL_SPAWN_MIN_DIST_FROM_MOTHERSHIP) {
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

function applyGravityWellsToVelocity ({
  velocityX,
  velocityY,
  playerX,
  playerY,
  playerSpeed,
  wells,
  deltaMs,
  pullStrengthMult = 1,
  crushDamageEnabled = true
}) {
  if (!wells?.length) {
    return {
      velocityX,
      velocityY,
      crushDamage: 0,
      inInfluence: 0
    }
  }

  const dt = deltaMs / 1000
  const escapeFactor = getGravityWellEscapeFactor(playerSpeed)
  let dvx = 0
  let dvy = 0
  let crushDamage = 0
  let inInfluence = 0

  for (const well of wells) {
    const dx = well.x - playerX
    const dy = well.y - playerY
    const dist = Math.max(1, Math.hypot(dx, dy))
    const influence = getGravityWellInfluence(playerX, playerY, well)

    if (influence <= 0) {
      continue
    }

    inInfluence = Math.max(inInfluence, influence)
    const dirX = dx / dist
    const dirY = dy / dist
    const inwardSpeed = Math.max(0, (velocityX * dirX) + (velocityY * dirY))
    const radialBoost = 1 + (inwardSpeed * GRAVITY_WELL_RADIAL_BOOST_FACTOR)
    const accel = well.pullStrength * influence * escapeFactor * pullStrengthMult * radialBoost * dt
    dvx += dirX * accel
    dvy += dirY * accel

    if (crushDamageEnabled && well.crushDps > 0 && dist < well.crushRadius) {
      const crushT = 1 - (dist / well.crushRadius)
      crushDamage += well.crushDps * crushT * crushT * dt
    }
  }

  return {
    velocityX: velocityX + dvx,
    velocityY: velocityY + dvy,
    crushDamage,
    inInfluence
  }
}

export {
  getGravityWellFieldConfig,
  getGravityWellEscapeFactor,
  getGravityWellInfluence,
  pickGravityWellPositions,
  applyGravityWellsToVelocity
}
