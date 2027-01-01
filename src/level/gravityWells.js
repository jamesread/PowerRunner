import { PLAYER_MAX_SPEED } from '../constants/player.js'
import { GRAVITY_WELL_SLINGSHOT_SPEED_MULT, GRAVITY_WELL_ASTEROID_PULL_MULT } from '../constants/gravityWells.js'
import {
  getGravityWellFieldConfig,
  pickGravityWellPositions,
  applyGravityWellsToVelocity
} from '../utils/gravityWells.js'
import { createGravityWellVisual, drawGravityWellVisual } from '../render/gravityWell.js'

export const gravityWellMethods = {
  initGravityWells () {
    this.clearGravityWells()

    const config = getGravityWellFieldConfig(this.level)
    if (config.count <= 0 || !config.wellParams) {
      this.gravityWells = []
      this.gravityWellInfluence = 0
      return
    }

    const positions = pickGravityWellPositions({
      count: config.count,
      worldWidth: this.worldWidth,
      worldHeight: this.worldHeight,
      avoidX: this.dockingPortX ?? this.worldCenterX,
      avoidY: this.dockingPortY ?? this.worldCenterY
    })

    this.gravityWells = positions.map((position, index) => ({
      x: position.x,
      y: position.y,
      influenceRadius: config.wellParams.influenceRadius,
      pullStrength: config.wellParams.pullStrength,
      crushRadius: config.wellParams.crushRadius,
      crushDps: config.wellParams.crushDps,
      phase: index * 1.7,
      graphics: createGravityWellVisual(this, position)
    }))
    this.gravityWellInfluence = 0
  },

  clearGravityWells () {
    if (!this.gravityWells?.length) {
      this.gravityWells = []
      this.gravityWellInfluence = 0
      return
    }

    for (const well of this.gravityWells) {
      well.graphics?.destroy()
    }

    this.gravityWells = []
    this.gravityWellInfluence = 0
  },

  updateGravityWells (delta) {
    if (!this.gravityWells?.length || !this.player?.body || this.isShipDestroying) {
      return
    }

    const result = applyGravityWellsToVelocity({
      velocityX: this.player.body.velocity.x,
      velocityY: this.player.body.velocity.y,
      playerX: this.player.x,
      playerY: this.player.y,
      playerSpeed: window.gameState.playerSpeed ?? 70,
      wells: this.gravityWells,
      deltaMs: delta
    })

    this.player.body.velocity.x = result.velocityX
    this.player.body.velocity.y = result.velocityY
    this.gravityWellInfluence = result.inInfluence

    if (result.crushDamage > 0) {
      if (result.crushDamage >= 1) {
        this.triggerShipDamageFeedback()
      }
      this.changeHealth(-result.crushDamage)
    }

    for (const asteroid of this.asteroids) {
      if (!asteroid?.active || !asteroid.body) {
        continue
      }

      const asteroidResult = applyGravityWellsToVelocity({
        velocityX: asteroid.body.velocity.x,
        velocityY: asteroid.body.velocity.y,
        playerX: asteroid.x,
        playerY: asteroid.y,
        playerSpeed: 0,
        wells: this.gravityWells,
        deltaMs: delta,
        pullStrengthMult: GRAVITY_WELL_ASTEROID_PULL_MULT,
        crushDamageEnabled: false
      })

      asteroid.body.velocity.x = asteroidResult.velocityX
      asteroid.body.velocity.y = asteroidResult.velocityY
    }

    const time = this.game.loop.time
    for (const well of this.gravityWells) {
      drawGravityWellVisual(well.graphics, well, time)
    }

    const speed = Math.hypot(this.player.body.velocity.x, this.player.body.velocity.y)
    const maxSpeed = this.getPlayerSpeedCap()
    if (speed > maxSpeed) {
      const scale = maxSpeed / speed
      this.player.body.velocity.x *= scale
      this.player.body.velocity.y *= scale
    }
  },

  getPlayerSpeedCap () {
    let cap = PLAYER_MAX_SPEED

    if ((this.gravityWellInfluence ?? 0) > 0.08) {
      cap = Math.max(cap, PLAYER_MAX_SPEED * GRAVITY_WELL_SLINGSHOT_SPEED_MULT)
    }

    return cap
  }
}
