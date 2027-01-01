import {
  getNebulaFieldConfig,
  pickNebulaPositions,
  createNebulaShape,
  applyNebulaEffects
} from '../utils/nebulae.js'
import { createNebulaVisual, drawNebulaVisual } from '../render/nebula.js'

export const nebulaMethods = {
  initNebulae () {
    this.clearNebulae()

    const config = getNebulaFieldConfig(this.level)
    if (config.count <= 0 || !config.nebulaParams) {
      this.nebulae = []
      this.nebulaInfluence = 0
      this.nebulaBatteryDrainPerSec = 0
      return
    }

    const positions = pickNebulaPositions({
      count: config.count,
      worldWidth: this.worldWidth,
      worldHeight: this.worldHeight,
      avoidX: this.dockingPortX ?? this.worldCenterX,
      avoidY: this.dockingPortY ?? this.worldCenterY
    })

    this.nebulae = positions.map((position, index) => {
      const shape = createNebulaShape(config.nebulaParams, index)
      return {
        x: position.x,
        y: position.y,
        ...shape,
        phase: index * 1.7,
        graphics: createNebulaVisual(this)
      }
    })
    this.nebulaInfluence = 0
    this.nebulaBatteryDrainPerSec = 0
  },

  clearNebulae () {
    if (!this.nebulae?.length) {
      this.nebulae = []
      this.nebulaInfluence = 0
      this.nebulaBatteryDrainPerSec = 0
      return
    }

    for (const nebula of this.nebulae) {
      nebula.graphics?.destroy()
    }

    this.nebulae = []
    this.nebulaInfluence = 0
    this.nebulaBatteryDrainPerSec = 0
  },

  updateNebulae (delta) {
    if (!this.nebulae?.length || !this.player || this.isShipDestroying) {
      this.nebulaInfluence = 0
      this.nebulaBatteryDrainPerSec = 0
      return
    }

    const result = applyNebulaEffects({
      playerX: this.player.x,
      playerY: this.player.y,
      nebulae: this.nebulae,
      deltaMs: delta
    })

    this.nebulaInfluence = result.inNebula
    this.nebulaBatteryDrainPerSec = result.batteryDrainPerSec

    const time = this.game.loop.time
    for (const nebula of this.nebulae) {
      drawNebulaVisual(nebula.graphics, nebula, time)
    }
  }
}
