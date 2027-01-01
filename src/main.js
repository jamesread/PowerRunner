import { Phaser } from './phaser.js'

import { GameState } from './state/GameState.js'
import { BootScene } from './scenes/BootScene.js'
import { MothershipScene } from './scenes/MothershipScene.js'
import { LevelScene } from './scenes/LevelScene.js'
import { DeathScene } from './scenes/DeathScene.js'
import { loadUiFonts } from './ui/fonts.js'

export function main () {
  const config = {
    type: Phaser.AUTO,
    parent: 'gamearea',
    backgroundColor: '#05070d',
    scene: [BootScene, MothershipScene, LevelScene, DeathScene],
    scale: {
      mode: Phaser.Scale.RESIZE,
      autoCenter: Phaser.Scale.CENTER_BOTH
    },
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
    window.phaserGame = new Phaser.Game(config)
  })
}
