import {
  getGasCloudFieldConfig,
  pickGasCloudPositions,
  applyGasCloudEffects
} from '../utils/gasClouds.js'
import { createGasCloudVisual, drawGasCloudVisual } from '../render/gasCloud.js'

export const gasCloudMethods = {
  initGasClouds () {
    this.clearGasClouds()

    const config = getGasCloudFieldConfig(this.level)
    if (config.count <= 0 || !config.cloudParams) {
      this.gasClouds = []
      this.gasCloudInfluence = 0
      return
    }

    const positions = pickGasCloudPositions({
      count: config.count,
      worldWidth: this.worldWidth,
      worldHeight: this.worldHeight,
      avoidX: this.dockingPortX ?? this.worldCenterX,
      avoidY: this.dockingPortY ?? this.worldCenterY
    })

    this.gasClouds = positions.map((position, index) => ({
      x: position.x,
      y: position.y,
      radius: config.cloudParams.radius,
      damageDps: config.cloudParams.damageDps,
      phase: index * 2.1,
      graphics: createGasCloudVisual(this)
    }))
    this.gasCloudInfluence = 0
  },

  clearGasClouds () {
    if (!this.gasClouds?.length) {
      this.gasClouds = []
      this.gasCloudInfluence = 0
      return
    }

    for (const cloud of this.gasClouds) {
      cloud.graphics?.destroy()
    }

    this.gasClouds = []
    this.gasCloudInfluence = 0
  },

  updateGasClouds (delta) {
    if (!this.gasClouds?.length || !this.player?.body || this.isShipDestroying) {
      return
    }

    const result = applyGasCloudEffects({
      playerX: this.player.x,
      playerY: this.player.y,
      velocityX: this.player.body.velocity.x,
      velocityY: this.player.body.velocity.y,
      clouds: this.gasClouds,
      deltaMs: delta
    })

    this.player.body.velocity.x = result.velocityX
    this.player.body.velocity.y = result.velocityY
    this.gasCloudInfluence = result.inCloud

    if (result.damage > 0) {
      if (result.damage >= 1) {
        this.triggerShipDamageFeedback()
      }
      this.changeHealth(-result.damage)
    }

    const time = this.game.loop.time
    for (const cloud of this.gasClouds) {
      drawGasCloudVisual(cloud.graphics, cloud, time)
    }
  }
}
