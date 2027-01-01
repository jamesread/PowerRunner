export const AUDIO_KEYS = {
  MUSIC_MINING_RUN: 'musicMiningRun',
  MUSIC_QUIET_BELT_EXTRACTION: 'musicQuietBeltExtraction',
  MUSIC_QUIET_BELT_OPERATIONS: 'musicQuietBeltOperations',
  MUSIC_MOTHERSHIP: 'musicMothership',
  MUSIC_HAZARD: 'musicHazard',

  THRUSTER_LOOP: 'thrusterLoop',
  THRUSTER_IDLE: 'thrusterIdle',
  SHIP_ROTATE: 'shipRotate',

  GRAPPLE_FIRE: 'grappleFire',
  GRAPPLE_ATTACH: 'grappleAttach',
  GRAPPLE_REEL: 'grappleReel',
  GRAPPLE_RELEASE: 'grappleRelease',

  DRILL_LOOP: 'drillLoop',
  DRILL_PULSE_BURST: 'drillPulseBurst',
  DRILL_OVERHEAT: 'drillOverheat',
  MINERAL_DEPLETED: 'mineralDepleted',
  ASTEROID_FRACTURE: 'asteroidFracture',
  FRAGMENT_COLLECT: 'fragmentCollect',

  TRACTOR_LOOP: 'tractorLoop',
  TRACTOR_LOCK: 'tractorLock',
  SCANNER_CHARGE: 'scannerCharge',
  SCANNER_PULSE: 'scannerPulse',
  ASTEROID_IDENTIFIED: 'asteroidIdentified',

  EXPLOSIVE_PLACE: 'explosivePlace',
  EXPLOSIVE_DETONATE: 'explosiveDetonate',
  HULL_IMPACT: 'hullImpact',
  HAZARD_ASTEROID_HIT: 'hazardAsteroidHit',
  GRAVITY_WELL_PULL: 'gravityWellPull',
  GAS_CLOUD: 'gasCloud',

  FUEL_LOW_BEEP: 'fuelLowBeep',
  FUEL_LOST_PING: 'fuelLostPing',
  BATTERY_LOW: 'batteryLow',
  HULL_CRITICAL: 'hullCritical',
  NANOBOT_REPAIR: 'nanobotRepair',

  DOCK_APPROACH: 'dockApproach',
  DOCK_CLAMP: 'dockClamp',
  UNDOCK_LAUNCH: 'undockLaunch',
  CARGO_UNLOAD: 'cargoUnload',
  SHIELD_ENTER: 'shieldEnter',
  SHIELD_EXIT: 'shieldExit',
  MOTHERSHIP_AMBIENT: 'mothershipAmbient',

  UI_SELECT: 'uiSelect',
  UI_CONFIRM: 'uiConfirm',
  UI_LOCKED: 'uiLocked',
  UI_PAUSE_OPEN: 'uiPauseOpen',
  UI_PAUSE_CLOSE: 'uiPauseClose',
  SCORE_TICK: 'scoreTick',

  SHIP_DESTROYED: 'shipDestroyed',
  DEATH_STING: 'deathSting',
  LEVEL_START: 'levelStart'
}

/** @type {Record<string, { path: string, volume?: number, loop?: boolean }>} */
/** In-game mining tracks — one is chosen at random on each undock. */
export const IN_GAME_MUSIC_KEYS = [
  AUDIO_KEYS.MUSIC_MINING_RUN,
  AUDIO_KEYS.MUSIC_QUIET_BELT_EXTRACTION,
  AUDIO_KEYS.MUSIC_QUIET_BELT_OPERATIONS
]

export const AUDIO_MANIFEST = {
  [AUDIO_KEYS.MUSIC_MINING_RUN]: { path: 'audio/music/mining-run.mp3', volume: 0.5, loop: true },
  [AUDIO_KEYS.MUSIC_QUIET_BELT_EXTRACTION]: { path: 'audio/music/quiet-belt-extraction.mp3', volume: 0.5, loop: true },
  [AUDIO_KEYS.MUSIC_QUIET_BELT_OPERATIONS]: { path: 'audio/music/quiet-belt-operations.mp3', volume: 0.5, loop: true },
  [AUDIO_KEYS.MUSIC_MOTHERSHIP]: { path: 'audio/music/mothership.mp3', volume: 0.48, loop: true },
  [AUDIO_KEYS.MUSIC_HAZARD]: { path: 'audio/music/hazard.mp3', volume: 0.42, loop: true },

  [AUDIO_KEYS.THRUSTER_LOOP]: { path: 'audio/sfx/thruster-loop.mp3', volume: 0.38, loop: true },
  [AUDIO_KEYS.THRUSTER_IDLE]: { path: 'audio/sfx/thruster-idle.mp3', volume: 0.18, loop: true },
  [AUDIO_KEYS.SHIP_ROTATE]: { path: 'audio/sfx/ship-rotate.mp3', volume: 0.35 },

  [AUDIO_KEYS.GRAPPLE_FIRE]: { path: 'audio/sfx/grappling-fire.mp3', volume: 0.7 },
  [AUDIO_KEYS.GRAPPLE_ATTACH]: { path: 'audio/sfx/grapple-attach.mp3', volume: 0.72 },
  [AUDIO_KEYS.GRAPPLE_REEL]: { path: 'audio/sfx/grapple-reel.mp3', volume: 0.4, loop: true },
  [AUDIO_KEYS.GRAPPLE_RELEASE]: { path: 'audio/sfx/grapple-release.mp3', volume: 0.65 },

  [AUDIO_KEYS.DRILL_LOOP]: { path: 'audio/sfx/drill-loop.mp3', volume: 0.105, loop: true },
  [AUDIO_KEYS.DRILL_PULSE_BURST]: { path: 'audio/sfx/drill-pulse-burst.mp3', volume: 0.75 },
  [AUDIO_KEYS.DRILL_OVERHEAT]: { path: 'audio/sfx/drill-overheat.mp3', volume: 0.8 },
  [AUDIO_KEYS.MINERAL_DEPLETED]: { path: 'audio/sfx/mineral-depleted.mp3', volume: 0.65 },
  [AUDIO_KEYS.ASTEROID_FRACTURE]: { path: 'audio/sfx/asteroid-fracture.mp3', volume: 0.72 },
  [AUDIO_KEYS.FRAGMENT_COLLECT]: { path: 'audio/sfx/fragment-collect.mp3', volume: 0.55 },

  [AUDIO_KEYS.TRACTOR_LOOP]: { path: 'audio/sfx/tractor-loop.mp3', volume: 0.34, loop: true },
  [AUDIO_KEYS.TRACTOR_LOCK]: { path: 'audio/sfx/tractor-lock.mp3', volume: 0.6 },
  [AUDIO_KEYS.SCANNER_CHARGE]: { path: 'audio/sfx/scanner-charge.mp3', volume: 0.3, loop: true },
  [AUDIO_KEYS.SCANNER_PULSE]: { path: 'audio/sfx/scanner-pulse.mp3', volume: 0.7 },
  [AUDIO_KEYS.ASTEROID_IDENTIFIED]: { path: 'audio/sfx/asteroid-identified.mp3', volume: 0.5 },

  [AUDIO_KEYS.EXPLOSIVE_PLACE]: { path: 'audio/sfx/explosive-place.mp3', volume: 0.68 },
  [AUDIO_KEYS.EXPLOSIVE_DETONATE]: { path: 'audio/sfx/explosive-detonate.mp3', volume: 0.82 },
  [AUDIO_KEYS.HULL_IMPACT]: { path: 'audio/sfx/hull-impact.mp3', volume: 0.78 },
  [AUDIO_KEYS.HAZARD_ASTEROID_HIT]: { path: 'audio/sfx/hazard-asteroid-hit.mp3', volume: 0.85 },
  [AUDIO_KEYS.GRAVITY_WELL_PULL]: { path: 'audio/sfx/gravity-well-pull.mp3', volume: 0.32, loop: true },
  [AUDIO_KEYS.GAS_CLOUD]: { path: 'audio/sfx/gas-cloud.mp3', volume: 0.3, loop: true },

  [AUDIO_KEYS.FUEL_LOW_BEEP]: { path: 'audio/sfx/fuel-low-beep.mp3', volume: 0.55 },
  [AUDIO_KEYS.FUEL_LOST_PING]: { path: 'audio/sfx/fuel-lost-ping.mp3', volume: 0.6 },
  [AUDIO_KEYS.BATTERY_LOW]: { path: 'audio/sfx/battery-low.mp3', volume: 0.55 },
  [AUDIO_KEYS.HULL_CRITICAL]: { path: 'audio/sfx/hull-critical.mp3', volume: 0.62 },
  [AUDIO_KEYS.NANOBOT_REPAIR]: { path: 'audio/sfx/nanobot-repair.mp3', volume: 0.28, loop: true },

  [AUDIO_KEYS.DOCK_APPROACH]: { path: 'audio/sfx/dock-approach.mp3', volume: 0.55 },
  [AUDIO_KEYS.DOCK_CLAMP]: { path: 'audio/sfx/dock-clamp.mp3', volume: 0.75 },
  [AUDIO_KEYS.UNDOCK_LAUNCH]: { path: 'audio/sfx/undock-launch.mp3', volume: 0.78 },
  [AUDIO_KEYS.CARGO_UNLOAD]: { path: 'audio/sfx/cargo-unload.mp3', volume: 0.62 },
  [AUDIO_KEYS.SHIELD_ENTER]: { path: 'audio/sfx/shield-enter.mp3', volume: 0.5 },
  [AUDIO_KEYS.SHIELD_EXIT]: { path: 'audio/sfx/shield-exit.mp3', volume: 0.5 },
  [AUDIO_KEYS.MOTHERSHIP_AMBIENT]: { path: 'audio/sfx/mothership-ambient.mp3', volume: 0.22, loop: true },

  [AUDIO_KEYS.UI_SELECT]: { path: 'audio/sfx/ui-select.mp3', volume: 0.45 },
  [AUDIO_KEYS.UI_CONFIRM]: { path: 'audio/sfx/ui-confirm.mp3', volume: 0.55 },
  [AUDIO_KEYS.UI_LOCKED]: { path: 'audio/sfx/ui-locked.mp3', volume: 0.5 },
  [AUDIO_KEYS.UI_PAUSE_OPEN]: { path: 'audio/sfx/ui-pause-open.mp3', volume: 0.5 },
  [AUDIO_KEYS.UI_PAUSE_CLOSE]: { path: 'audio/sfx/ui-pause-close.mp3', volume: 0.48 },
  [AUDIO_KEYS.SCORE_TICK]: { path: 'audio/sfx/score-tick.mp3', volume: 0.35 },

  [AUDIO_KEYS.SHIP_DESTROYED]: { path: 'audio/sfx/ship-destroyed.mp3', volume: 0.85 },
  [AUDIO_KEYS.DEATH_STING]: { path: 'audio/sfx/death-sting.mp3', volume: 0.65 },
  [AUDIO_KEYS.LEVEL_START]: { path: 'audio/sfx/level-start.mp3', volume: 0.62 }
}

export const AUDIO_DEFAULTS = {
  musicVolume: 0.55,
  sfxVolume: 0.85,
  musicEnabled: true,
  sfxEnabled: true
}

export const HAZARD_MUSIC_FUEL_RATIO = 0.25
export const HAZARD_MUSIC_HULL_RATIO = 0.3
