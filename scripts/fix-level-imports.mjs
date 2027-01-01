import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const levelDir = path.join(ROOT, 'src/level')

const importsByFile = {
  'world.js': `import { Phaser } from '../phaser.js'
import { buildLevelMothershipLayout, drawMothershipHull } from '../render/mothership.js'
import { WORLD_SCALE } from '../constants/player.js'
import {
  MOTHERSHIP_SHIELD_RADIUS,
  SHIELD_HIT_COOLDOWN_MS,
  SHIELD_REPEL_SPEED_MIN,
  SHIELD_REPEL_SPEED_MAX,
  DOCK_AUTO_DISTANCE_PX
} from '../constants/asteroids.js'
import {
  applyGrappleDockAssist,
  getBodySpeed,
  getGrappleShieldRepelScale,
  shouldGrappleSoftDockShieldHit
} from '../utils/grappleDock.js'
import { shouldShieldDeflectOnly } from '../utils/asteroids.js'
`,
  'run.js': `import { Phaser } from '../phaser.js'
import { resetCargo } from '../state/economy.js'
import { prepareShipForUndock } from '../state/ship.js'
import { awardLevelCompleteScore } from '../utils/score.js'
import { startMothershipTransition } from '../game/transitions.js'
import { getAudio } from '../audio/AudioManager.js'
import { AUDIO_KEYS } from '../constants/audio.js'
import { DIFFICULTY_PROGRESS_RATE } from '../constants/asteroids.js'
import { getDifficultyScaledLevel } from '../utils/asteroids.js'
`,
  'asteroidField.js': `import { Phaser } from '../phaser.js'
import { getMiningFieldParams, shouldSmallAsteroidDeflectOffLarge, getFieldAsteroidSpawnRadius, canAsteroidFracture, getFractureChildCount } from '../utils/asteroids.js'
import { clampPointOutsideCircle } from '../utils/geometry.js'
import {
  ASTEROID_SAFE_RADIUS,
  MOTHERSHIP_SAFE_RADIUS,
  MEDIUM_RADIUS,
  MEDIUM_ASTEROID_RADIUS_MAX,
  LARGE_RADIUS,
  FRAGMENT_RADIUS,
  SMALL_ASTEROID_RADIUS_MAX,
  DEPLETED_ASTEROID_COLORS,
  ASTEROID_COLLISION_FRACTURE_COOLDOWN_MS,
  ASTEROID_FRACTURE_IMPACT_SPEED_MIN,
  ASTEROID_SPAWN_SETTLE_MS,
  ASTEROID_SPAWN_MIN_GAP,
  HUGE_ASTEROID_FRACTURE_IMPACT_MIN,
  ASTEROID_FIELD_MAX_COUNT
} from '../constants/asteroids.js'
import {
  drawAsteroid,
  getAsteroidColorsForResource,
  UNIDENTIFIED_ASTEROID_COLORS,
  getRandomAsteroidResourceType,
  getAsteroidMineralCapacity,
  getAsteroidHullRadius,
  getAsteroidInteractionRadius,
  getAsteroidMaxHullRadius
} from '../render/asteroid.js'
import { getAudio } from '../audio/AudioManager.js'
import { AUDIO_KEYS } from '../constants/audio.js'
import { destroyColliders } from '../utils/physics.js'
import { HUD_TEXT_STROKE_COLOR } from '../constants/theme.js'
import { getResourceTextColor } from '../ui/resourceHud.js'
import { uiBoldTextStyle } from '../ui/textStyle.js'
`,
  'grapple.js': `import {
  getGrappleMaxRange,
  getGrapplePullSpeed,
  getGrappleHookSpeed,
  getGrappleCooldownMs
} from '../utils/upgrades.js'
import { isCollectOnlyAsteroid } from '../utils/asteroids.js'
import { destroyColliders } from '../utils/physics.js'
import { getAsteroidInteractionRadius } from '../render/asteroid.js'
import { GRAPPLE_ATTACH_DISTANCE, GRAPPLE_DETACH_GRACE_MS } from '../constants/player.js'
import { rotateAsteroidLocalPoint, worldPointToAsteroidLocal } from '../utils/geometry.js'
import {
  applyGrappleDockAssist,
  getBodySpeed,
  shouldSkipGrappleDetachAsteroidPhysics,
  shouldSkipGrappleRideAsteroidPhysics
} from '../utils/grappleDock.js'
import { getAudio } from '../audio/AudioManager.js'
import { AUDIO_KEYS } from '../constants/audio.js'
`,
  'drilling.js': `import { isDrillableAsteroid } from '../utils/asteroids.js'
import { addToCargo } from '../state/economy.js'
import { getAsteroidInteractionRadius } from '../render/asteroid.js'
import {
  getActiveDrillHead,
  cycleDrillHead,
  getEffectiveDrillMsPerUnit,
  getEffectiveDrillUnitsPerCycle,
  applyDrillHeat,
  decayDrillHeat,
  isDrillOverheated,
  getDrillHeadLabel,
  DRILL_HEAT_MAX
} from '../utils/drillHeads.js'
import { DRILL_HEAD_PULSE, DRILL_OVERHEAT_BLAST_RADIUS, DRILL_OVERHEAT_DAMAGE_MIN, DRILL_OVERHEAT_DAMAGE_MAX } from '../constants/drillHeads.js'
import { getAudio } from '../audio/AudioManager.js'
import { AUDIO_KEYS } from '../constants/audio.js'
import { emitDrillSparks, shakeCamera } from '../render/fx.js'
`,
  'tractor.js': `import { Phaser } from '../phaser.js'
import {
  TRACTOR_BEAM_CONE_RADIANS,
  TRACTOR_SPIN_DAMP_PER_SEC,
  TRACTOR_THRUST_TRANSFER,
  TRACTOR_COLLECT_PULL_MULT,
  TRACTOR_COLLECT_FALLOFF_FLOOR,
  TRACTOR_HOLD_DAMP_MULT,
  TRACTOR_HOLD_REMOTE_DAMP_PER_SEC,
  TRACTOR_HOLD_SURFACE_GAP,
  TRACTOR_HOLD_SPRING_MULT,
  TRACTOR_VELOCITY_MATCH_RATE
} from '../constants/tools.js'
import {
  getTractorBeamRange,
  getTractorBeamPull,
  getTractorEffectiveness,
  getTractorMode,
  getTractorCollectForceMult,
  getTractorTargetPoint,
  getTractorCollectReach,
  isAsteroidInTractorCone
} from '../utils/tools.js'
import { getActiveGamepad, isGamepadTractorHeld } from '../input/gamepad.js'
import { drawTractorBeamCone } from '../render/tractorBeam.js'
import {
  getBodySpeed,
  computeTractorSlowdownPct,
  computeTractorBeamInfluencePct,
  formatTractorBeamLabel,
  smoothTractorDisplayValue
} from '../utils/tractorDisplay.js'
import { getAsteroidInteractionRadius } from '../render/asteroid.js'
import { hasBatteryCharge } from '../state/ship.js'
import { uiTextStyle } from '../ui/textStyle.js'
`,
  'scanner.js': `import {
  SCANNER_HOLD_MS,
  SCANNER_PULSE_MS
} from '../constants/tools.js'
import { getActiveGamepad, isGamepadScannerHeld } from '../input/gamepad.js'
import { getScannerRange, getScannerMarkerColor } from '../utils/tools.js'
import { worldToScreenPoint, isScreenPointVisible, getScreenEdgePointFromAngle } from '../utils/geometry.js'
import { HUD_PANEL_COLOR, HUD_PANEL_ALPHA, HUD_PANEL_BORDER_COLOR } from '../constants/theme.js'
import { getAudio } from '../audio/AudioManager.js'
import { AUDIO_KEYS } from '../constants/audio.js'
import { hasBatteryCharge } from '../state/ship.js'
import { uiTextStyle } from '../ui/textStyle.js'
`,
  'explosives.js': `import { Phaser } from '../phaser.js'
import {
  CHARGE_FUSE_MS,
  CHARGE_BLAST_RADIUS,
  CHARGE_BLAST_DAMAGE_MAX,
  CHARGE_BLAST_DAMAGE_MIN
} from '../constants/tools.js'
import { rotateAsteroidLocalPoint } from '../utils/geometry.js'
import { getAudio } from '../audio/AudioManager.js'
import { AUDIO_KEYS } from '../constants/audio.js'
import { emitExplosion, shakeCamera } from '../render/fx.js'
`,
  'player.js': `import { Phaser } from '../phaser.js'
import { addToCargo, resetCargo, getCargoTotal } from '../state/economy.js'
import {
  PLAYER_MAX_SPEED,
  PLAYER_ROT_SPEED,
  ATTACH_RELEASE_REVERSE_BOOST,
  EMERGENCY_THRUST_MULT,
  BATTERY_DRAIN_EMERGENCY_THRUST_PER_SEC
} from '../constants/player.js'
import { consumeShipFuel, consumeBattery } from '../state/ship.js'
import { GAMEPAD_DEAD_ZONE } from '../constants/theme.js'
import { drawPlayerShipIcon, getPlayerShipMetrics } from '../render/player.js'
import {
  getBodySpeed,
  getGrappleRideCollisionDamageScale
} from '../utils/grappleDock.js'
import { getAudio } from '../audio/AudioManager.js'
import { AUDIO_KEYS } from '../constants/audio.js'
import { emitExhaust, flashDamageVignette, shakeCamera, floatText } from '../render/fx.js'
import { RESOURCE_LABELS } from '../constants/resources.js'
import { getResourceTextColor } from '../ui/resourceHud.js'
`,
  'fuelBattery.js': `import {
  PLAYER_FUEL_MAX_DEFAULT,
  FUEL_LOST_GRACE_MS,
  BATTERY_DRAIN_TRACTOR_PER_SEC,
  BATTERY_SCAN_PULSE_DRAIN_MULT,
  BATTERY_RECHARGE_PCT_PER_SEC
} from '../constants/player.js'
import { MOTHERSHIP_SHIELD_RADIUS } from '../constants/asteroids.js'
import { consumeBattery, getScannerBatteryDrainRate, getNanobotBatteryDrainRate } from '../state/ship.js'
import { getBatteryRechargeFuelPerPct, getGrappleBatteryDrainRate } from '../utils/upgrades.js'
import {
  getDockClosureInfo,
  getFuelLostGraceDecayMultiplier,
  applyDistressTow
} from '../utils/fuelRescue.js'
import { formatFuelHudLabel, formatBatteryHudLabel } from '../ui/hud.js'
`,
  'nanobots.js': `import { getNanobotRepairRate } from '../state/ship.js'
`,
  'docking.js': `import {
  DOCK_AUTO_DISTANCE_PX,
  DOCK_ARRIVAL_METERS
} from '../constants/asteroids.js'
import { worldDistanceToMeters } from '../utils/tools.js'
import { worldToScreenPoint, isScreenPointVisible, getScreenEdgePointFromAngle } from '../utils/geometry.js'
import { HUD_PANEL_COLOR, HUD_PANEL_ALPHA, HUD_PANEL_BORDER_COLOR, HUD_TEXT_COLOR } from '../constants/theme.js'
import { uiTextStyle } from '../ui/textStyle.js'
`,
  'hud.js': `import { Phaser } from '../phaser.js'
import { getCargoAmount } from '../state/economy.js'
import {
  createHudText,
  syncHudTextBox,
  placeHudBox,
  placeHudBoxRight,
  getHudBoxNaturalWidth,
  getHudBoxBottom,
  getYClearOfHudBoxes
} from '../ui/hud.js'
import { HUD_MARGIN, HUD_ROW_GAP, HUD_COLUMN_GAP, HUD_RIGHT_COLUMN_MIN_WIDTH, HUD_TEXT_COLOR } from '../constants/theme.js'
import {
  createResourceHudBoxes,
  updateResourceHudBoxes,
  formatCargoWithBankedLabel,
  flashResourceHudBox,
  RESOURCE_HUD_PADDING_Y
} from '../ui/resourceHud.js'
import { uiTextStyle } from '../ui/textStyle.js'
import { layoutDamageVignette } from '../render/fx.js'
`,
  'pause.js': `import { Phaser } from '../phaser.js'
import { createSimpleMenuButton, findMenuSelectionInDirection } from '../shop/menu.js'
import { getActiveGamepad, isGamepadPausePressed } from '../input/gamepad.js'
import {
  pollDirectionalMenuGamepad,
  pollDirectionalMenuGamepadAction
} from '../input/menuNavigation.js'
import { SPACE_BG_COLOR } from '../constants/theme.js'
import { getAudio } from '../audio/AudioManager.js'
import { AUDIO_KEYS } from '../constants/audio.js'
import {
  createAudioVolumeMenuControls,
  layoutAudioVolumeRows,
  tryAdjustAudioVolume,
  isVolumeMenuButton
} from '../ui/audioVolumeMenu.js'
import { uiTextStyle, uiBoldTextStyle } from '../ui/textStyle.js'
`,
  'devMenu.js': `import { Phaser } from '../phaser.js'
import { toggleGameFullscreen, getFullscreenLabel, registerFullscreenRefresh } from '../ui/fullscreen.js'
import { uiTextStyle } from '../ui/textStyle.js'
`,
  'destruction.js': `import { Phaser } from '../phaser.js'
import { SHIP_DESTRUCTION_MS } from '../constants/player.js'
import { drawPlayerShipDebrisShard, SHIP_DEBRIS_SHARDS } from '../render/player.js'
import { getAudio } from '../audio/AudioManager.js'
import { AUDIO_KEYS } from '../constants/audio.js'
`,
  'core.js': `import { Phaser } from '../phaser.js'
import { createParallaxStarfield, renderParallaxStarfield } from '../render/starfield.js'
import { getActiveGamepad, isGamepadPausePressed } from '../input/gamepad.js'
import { getCargoAmount, getCargoTotal } from '../state/economy.js'
import {
  syncHudTextBox,
  applyHullIntegrityHudStyle,
  applyFuelHudStyle,
  applyBatteryHudStyle,
  applyCargoHudStyle
} from '../ui/hud.js'
import { updateResourceHudBoxes, formatCargoWithBankedLabel } from '../ui/resourceHud.js'
import { getLevelScoreHudLabel } from '../utils/score.js'
import { PLAYER_FUEL_MAX_DEFAULT } from '../constants/player.js'
import { createLevelFx } from '../render/fx.js'
`,
  'audio.js': `import { getAudio } from '../audio/AudioManager.js'
import { AUDIO_KEYS } from '../constants/audio.js'
import {
  SCANNER_HOLD_MS
} from '../constants/tools.js'
`,
  'gasClouds.js': `import {
  getGasCloudFieldConfig,
  pickGasCloudPositions,
  applyGasCloudEffects
} from '../utils/gasClouds.js'
import { createGasCloudVisual, drawGasCloudVisual } from '../render/gasCloud.js'
`,
  'gravityWells.js': `import { PLAYER_MAX_SPEED } from '../constants/player.js'
import { GRAVITY_WELL_SLINGSHOT_SPEED_MULT, GRAVITY_WELL_ASTEROID_PULL_MULT } from '../constants/gravityWells.js'
import {
  getGravityWellFieldConfig,
  pickGravityWellPositions,
  applyGravityWellsToVelocity
} from '../utils/gravityWells.js'
import { createGravityWellVisual, drawGravityWellVisual } from '../render/gravityWell.js'
`,
  'nebulae.js': `import {
  getNebulaFieldConfig,
  pickNebulaPositions,
  createNebulaShape,
  applyNebulaEffects
} from '../utils/nebulae.js'
import { createNebulaVisual, drawNebulaVisual } from '../render/nebula.js'
`
}

for (const [file, imports] of Object.entries(importsByFile)) {
  const full = path.join(levelDir, file)
  let body = fs.readFileSync(full, 'utf8')
  const exportIdx = body.indexOf('export const ')
  if (exportIdx < 0) {
    throw new Error('Missing export in ' + file)
  }
  body = imports + '\n' + body.slice(exportIdx)
  fs.writeFileSync(full, body)
}

console.log('Level imports fixed')
