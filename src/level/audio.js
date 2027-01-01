import { getAudio } from '../audio/AudioManager.js'
import { AUDIO_KEYS, AUDIO_MANIFEST } from '../constants/audio.js'
import { DRILL_STALL_RATE, DRILL_STALL_RATE_WOBBLE, DRILL_STALL_VOLUME_SCALE } from '../constants/drillHeads.js'
import {
  SCANNER_HOLD_MS
} from '../constants/tools.js'

export const audioMethods = {
  initLevelAudio () {
    this._audioFuelWarnMs = 0
    this._audioHullWarnMs = 0
    this._audioBatteryWarnMs = 0
    this._audioFuelLostPingMs = 0
    this._audioDockApproachPlayed = false
    this._audioScannerCharging = false
  },

  startLevelMusic () {
    const audio = getAudio(this)
    if (!audio) {
      return
    }

    audio.hazardMusicActive = false
    audio.syncLoadedFromGame()

    if (audio.isMiningMusicAudible()) {
      audio.ensureMusicLooping()
      return
    }

    audio.playRandomMiningMusic({ scene: this, fadeMs: 1400 })
  },

  stopLevelAudio () {
    const audio = getAudio(this)
    if (!audio) {
      return
    }

    audio.stopAllLoops()
    audio.hazardMusicActive = false
    audio.clearListenerPosition()
  },

  updateLevelAudio (delta) {
    const audio = getAudio(this)
    if (!audio) {
      return
    }

    if (this.player) {
      audio.setListenerPosition(this.player.x, this.player.y)
    }

    audio.ensureMusicLooping()

    if (this.isPaused || this.isShipDestroying || this.isShipTransitionActive) {
      return
    }

    const thrusting = !!(this.isThrusting || this.isReverseThrusting || this.isEmergencyThrusting)
    audio.setLoop(AUDIO_KEYS.THRUSTER_LOOP, thrusting)
    this.updateDrillLoopAudio(audio)
    audio.setLoop(AUDIO_KEYS.TRACTOR_LOOP, !!this.isTractorBeamActive)
    audio.setLoop(AUDIO_KEYS.GRAPPLE_REEL, this.grappleState === 'pulling')
    audio.setLoop(AUDIO_KEYS.NANOBOT_REPAIR, !!this.nanobotsActive)
    audio.setLoop(
      AUDIO_KEYS.GRAVITY_WELL_PULL,
      (this.gravityWellInfluence ?? 0) > 0.08
    )
    audio.setLoop(
      AUDIO_KEYS.GAS_CLOUD,
      (this.gasCloudInfluence ?? 0) > 0.08
    )
    audio.updateActiveLoops()

    this.updateLevelWarningBeeps(audio, delta)
    this.updateDockApproachAudio(audio)
    this.updateScannerChargeAudio(audio)
    audio.updateMiningHazardMusic(this)
  },

  // A stalled drill (on an asteroid it cannot cut) labours: the same loop,
  // slowed right down, quieter and wobbling in pitch.
  updateDrillLoopAudio (audio) {
    if (this.isDrillStalled) {
      const wobble = Math.sin((this.drillPulseTimer ?? 0) * 0.006) * DRILL_STALL_RATE_WOBBLE
      audio.setLoop(AUDIO_KEYS.DRILL_LOOP, true, {
        rate: DRILL_STALL_RATE + wobble,
        volume: (AUDIO_MANIFEST[AUDIO_KEYS.DRILL_LOOP]?.volume ?? 1) * DRILL_STALL_VOLUME_SCALE
      })
      return
    }

    audio.setLoop(AUDIO_KEYS.DRILL_LOOP, !!this.isDrilling, { rate: 1 })
  },

  updateLevelWarningBeeps (audio, delta) {
    const fuelMax = window.gameState.fuelMax ?? 1
    const fuel = window.gameState.fuelCurrent ?? 0
    const fuelRatio = fuel / Math.max(1, fuelMax)
    const hullMax = window.gameState.playerMaxHealth ?? 1
    const hull = window.gameState.playerCurrentHealth ?? 0
    const hullRatio = hull / Math.max(1, hullMax)
    const batteryMax = window.gameState.batteryMax ?? 1
    const battery = window.gameState.batteryCurrent ?? 0
    const batteryRatio = battery / Math.max(1, batteryMax)

    if (fuel <= 0 && (this.fuelLostGraceMs ?? 0) > 0) {
      this._audioFuelLostPingMs -= delta
      if (this._audioFuelLostPingMs <= 0) {
        audio.playSfx(AUDIO_KEYS.FUEL_LOST_PING)
        this._audioFuelLostPingMs = 2200
      }
    } else {
      this._audioFuelLostPingMs = 0
    }

    if (fuelRatio > 0 && fuelRatio <= 0.25) {
      this._audioFuelWarnMs -= delta
      if (this._audioFuelWarnMs <= 0) {
        audio.playSfx(AUDIO_KEYS.FUEL_LOW_BEEP)
        this._audioFuelWarnMs = 3500
      }
    } else {
      this._audioFuelWarnMs = 0
    }

    if (hullRatio > 0 && hullRatio <= 0.3) {
      this._audioHullWarnMs -= delta
      if (this._audioHullWarnMs <= 0) {
        audio.playSfx(AUDIO_KEYS.HULL_CRITICAL)
        this._audioHullWarnMs = 4000
      }
    } else {
      this._audioHullWarnMs = 0
    }

    if (batteryRatio > 0 && batteryRatio <= 0.25 && !this.isReturningToMothership) {
      this._audioBatteryWarnMs -= delta
      if (this._audioBatteryWarnMs <= 0) {
        audio.playSfx(AUDIO_KEYS.BATTERY_LOW)
        this._audioBatteryWarnMs = 4500
      }
    } else {
      this._audioBatteryWarnMs = 0
    }
  },

  updateDockApproachAudio (audio) {
    if (!this.player || this.isReturningToMothership || this._audioDockApproachPlayed) {
      return
    }

    const dx = (this.dockingPortX ?? 0) - this.player.x
    const dy = (this.dockingPortY ?? 0) - this.player.y
    const dist = Math.hypot(dx, dy)

    if (dist < 420 && dist > 80) {
      audio.playSfx(AUDIO_KEYS.DOCK_APPROACH)
      this._audioDockApproachPlayed = true
    }
  },

  updateScannerChargeAudio (audio) {
    const scannerLevel = window.gameState.scannerLevel ?? 0
    const charging = scannerLevel > 0 &&
      !this.scanPulseActive &&
      (this.keyQ?.isDown ?? false) &&
      (this.scannerHoldMs ?? 0) > 0 &&
      (this.scannerHoldMs ?? 0) < SCANNER_HOLD_MS

    if (charging) {
      if (!this._audioScannerCharging) {
        audio.startLoop(AUDIO_KEYS.SCANNER_CHARGE)
        this._audioScannerCharging = true
      }
      return
    }

    if (this._audioScannerCharging) {
      audio.stopLoop(AUDIO_KEYS.SCANNER_CHARGE)
      this._audioScannerCharging = false
    }
  }
}
