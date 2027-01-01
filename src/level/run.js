import { Phaser } from '../phaser.js'
import { resetCargo } from '../state/economy.js'
import { prepareShipForUndock } from '../state/ship.js'
import { awardLevelCompleteScore } from '../utils/score.js'
import { startMothershipTransition } from '../game/transitions.js'
import { getAudio } from '../audio/AudioManager.js'
import { AUDIO_KEYS } from '../constants/audio.js'
import { DIFFICULTY_PROGRESS_RATE } from '../constants/asteroids.js'
import { getDifficultyScaledLevel } from '../utils/asteroids.js'

export const runMethods = {
  initDirectorState () {
    const runProgress = Math.max(0, (window.gameState.level - 1) * 0.012 * DIFFICULTY_PROGRESS_RATE)
    const storedPressure = window.gameState.directorPressure
    const baseline = Phaser.Math.Clamp(0.22 + runProgress, 0.15, 0.82)
    this.directorPressure = Phaser.Math.Clamp(
      typeof storedPressure === 'number' ? storedPressure : baseline,
      0.1,
      0.88
    )
  },

  returnToMothership () {
    if (this.isReturningToMothership || this.isShipTransitionActive) {
      return
    }

    awardLevelCompleteScore(this.level)
    getAudio(this)?.playSfx(AUDIO_KEYS.SCORE_TICK)
    getAudio(this)?.playSfx(AUDIO_KEYS.DOCK_CLAMP)

    this.beginReturnShipTransition((mothershipStart) => {
      startMothershipTransition(this, 'level', {
        flyInStartX: mothershipStart.x,
        flyInStartY: mothershipStart.y
      })
    })
  },

  quitLevel () {
    this.returnToMothership()
  },

  initMiningRun () {
    resetCargo()
    prepareShipForUndock()
    this.isReturningToMothership = false
    this.canAutoDock = false
    this.fuelLostGraceMs = 0
    this.level = window.gameState.level
    window.gameState.level++

    if (this.starfield) {
      this.starfield.parallaxOffsetX = 0
      this.starfield.parallaxOffsetY = 0
    }

    this.clearAsteroids()
    this.clearGravityWells()
    this.clearGasClouds()
    this.clearNebulae()
    this.releaseGrapple()
    this.resetScannerState()
    this.clearPlacedCharges()
    this.initMiningField()
    this.initGravityWells()
    this.initGasClouds()
    this.initNebulae()
    this.fixHudToCamera()
    this._audioDockApproachPlayed = false
    getAudio(this)?.playSfx(AUDIO_KEYS.LEVEL_START)
  },

  getDirectorWaveBalance () {
    const difficultyLevel = getDifficultyScaledLevel(this.level)
    const levelPressure = 1 - Math.exp(-(difficultyLevel / 18))
    const pressure = Phaser.Math.Clamp((this.directorPressure * 0.65) + (levelPressure * 0.35), 0, 1)

    return {
      asteroidCount: Math.max(6, Math.round((difficultyLevel * 1.5) + (Math.sqrt(difficultyLevel) * 2) + (pressure * 8))),
      badChance: Phaser.Math.Clamp(0.2 + (pressure * 0.35), 0.18, 0.62)
    }
  },

  nudgeDirectorPressure (delta) {
    this.directorPressure = Phaser.Math.Clamp(this.directorPressure + delta, 0.1, 0.88)
    window.gameState.directorPressure = this.directorPressure
  }
}
