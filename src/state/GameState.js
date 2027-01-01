import { PLAYER_FUEL_MAX_DEFAULT } from '../constants/player.js'

class GameState {
  constructor () {
    this.level = 1
    this.score = 0
    // Level of the run in progress (level has already moved on to the next).
    this.runLevel = null
    // A new pilot starts with nothing banked: the first run pays for the
    // first upgrades.
    this.resources = {
      iron: 0,
      helium3: 0,
      crystal: 0
    }
    this.endGirderCount = 1
    this.playerSpeed = 70
    this.playerMaxHealth = 100
    this.playerCurrentHealth = this.playerMaxHealth
    this.fuelMax = PLAYER_FUEL_MAX_DEFAULT
    this.fuelCurrent = this.fuelMax
    this.batteryMax = 100
    this.batteryCurrent = this.batteryMax
    this.deathReason = null
    // Cargo units in the hold when the last run ended in death.
    this.runCargoLost = 0
    this.cargoMaxUnits = 50
    this.cargo = {
      iron: 0,
      helium3: 0,
      crystal: 0
    }
    this.fuelCapacityLevel = 0
    this.batteryCapacityLevel = 0
    this.drillSpeedLevel = 0
    this.drillYieldLevel = 0
    this.cargoHoldLevel = 0
    this.activeDrillHead = 'basic'
    this.pulseLaserUnlocked = false
    this.supercapacitorLevel = 0
    this.grappleLevel = 0
    this.tractorBeamLevel = 0
    this.scannerLevel = 0
    this.nanobotLevel = 0
    this.explosiveCharges = 0
    this.musicVolume = 0.55
    this.sfxVolume = 0.85
    this.musicEnabled = true
    this.sfxEnabled = true
  }
}

export { GameState }
