import { Phaser } from './phaser.js'

import { GameState } from './state/GameState.js'
import { BootScene } from './scenes/BootScene.js'
import { MothershipScene } from './scenes/MothershipScene.js'
import { LevelScene } from './scenes/LevelScene.js'
import { DeathScene } from './scenes/DeathScene.js'
import { loadUiFonts } from './ui/fonts.js'
import { createViewportScaleConfig, installViewport } from './ui/viewport.js'

export function main () {
  const config = {
    type: Phaser.AUTO,
    parent: 'gamearea',
    backgroundColor: '#05070d',
    scene: [BootScene, MothershipScene, LevelScene, DeathScene],
    input: {
      gamepad: true
    },
    autoRound: true,
    physics: {
      default: 'arcade',
      arcade: {
        debug: false
      }
    }
  }

  window.gameState = new GameState()

  // Wait for the UI font, so no text is drawn in the fallback font first.
  return loadUiFonts().then(() => {
    // Rendered at the screen's pixel density; see src/ui/viewport.js.
    config.scale = createViewportScaleConfig(config.parent)
    window.phaserGame = new Phaser.Game(config)
    installViewport(window.phaserGame)
  })
}
