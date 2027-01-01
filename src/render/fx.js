import { Phaser } from '../phaser.js'
import {
  FX_SHAKE_MAX_INTENSITY,
  FX_SHAKE_MAX_MS,
  HUD_DANGER_COLOR,
  HUD_TEXT_STROKE_COLOR
} from '../constants/theme.js'
import { uiBoldTextStyle } from '../ui/textStyle.js'
import { blendHexColor } from '../ui/hud.js'
import { createDotTexture } from './textures.js'
import { RESOURCE_TYPES, RESOURCE_COLORS } from '../constants/resources.js'
import { getViewSize } from '../ui/viewport.js'

// Soft round particles, generated once per game. Each is pre-coloured (hot
// centre fading to a cooler edge) rather than tinted, because the Canvas
// renderer, which Phaser falls back to without WebGL, ignores tints.
const FX_DOT_SIZE = 16
const FX_TEXTURES = {
  flame: { key: 'fx-flame', inner: 0xfff4c8, outer: 0xf36b2b },
  emergency: { key: 'fx-emergency', inner: 0xf0f8ff, outer: 0x5aa9e6 },
  debris: { key: 'fx-debris', inner: 0xffffff, outer: 0xff7a2a }
}
const FX_GLOW_TEXTURE = 'fx-glow'
const FX_GLOW_SIZE = 96

// Milliseconds between exhaust puffs; emergency (battery) thrust is sparser.
const EXHAUST_INTERVAL_MS = 16
const EMERGENCY_EXHAUST_INTERVAL_MS = 34
const DRILL_SPARK_INTERVAL_MS = 45

function makeDotTexture (scene, key, inner, outer) {
  createDotTexture(scene, key, FX_DOT_SIZE, inner, outer)
}

// A wide, faint blue halo so the small ship stands out against the field.
function makeGlowTexture (scene) {
  createDotTexture(scene, FX_GLOW_TEXTURE, FX_GLOW_SIZE, 0x8fcbe8, 0x5aa9e6, 0.22)
}

function getSparkTextureKey (resourceType) {
  return 'fx-spark-' + (RESOURCE_COLORS[resourceType] === undefined ? 'none' : resourceType)
}

function ensureFxTextures (scene) {
  makeGlowTexture(scene)
  for (const { key, inner, outer } of Object.values(FX_TEXTURES)) {
    makeDotTexture(scene, key, inner, outer)
  }

  for (const resourceType of [...RESOURCE_TYPES, null]) {
    const base = RESOURCE_COLORS[resourceType] ?? 0xffb347
    makeDotTexture(scene, getSparkTextureKey(resourceType), 0xffffff, blendHexColor(base, 0xffffff, 0.35))
  }
}

function addEmitter (scene, depth, texture, config) {
  const emitter = scene.add.particles(0, 0, texture, {
    emitting: false,
    blendMode: 'ADD',
    ...config
  })
  emitter.setDepth(depth)
  return emitter
}

/**
 * Creates the level's particle emitters and the screen-edge damage vignette.
 * Every emitter is capped (maxAliveParticles) so a busy field stays cheap.
 */
function createLevelFx (scene) {
  ensureFxTextures(scene)

  const fx = {
    exhaust: addEmitter(scene, -2, FX_TEXTURES.flame.key, {
      lifespan: { min: 220, max: 380 },
      speed: { min: 70, max: 130 },
      scale: { start: 0.95, end: 0.15 },
      alpha: { start: 0.9, end: 0 },
      maxAliveParticles: 90
    }),
    emergencyExhaust: addEmitter(scene, -2, FX_TEXTURES.emergency.key, {
      lifespan: { min: 160, max: 280 },
      speed: { min: 50, max: 100 },
      scale: { start: 0.7, end: 0.1 },
      alpha: { start: 0.6, end: 0 },
      maxAliveParticles: 50
    }),
    // One spark emitter per mineral, so sparks match what is being drilled.
    sparks: Object.fromEntries([...RESOURCE_TYPES, null].map((resourceType) => [
      String(resourceType),
      addEmitter(scene, 6, getSparkTextureKey(resourceType), {
        lifespan: { min: 140, max: 320 },
        speed: { min: 90, max: 210 },
        scale: { start: 0.45, end: 0 },
        alpha: { start: 1, end: 0 },
        maxAliveParticles: 30
      })
    ])),
    debris: addEmitter(scene, 8, FX_TEXTURES.debris.key, {
      lifespan: { min: 380, max: 820 },
      speed: { min: 120, max: 340 },
      scale: { start: 0.8, end: 0 },
      alpha: { start: 1, end: 0 },
      maxAliveParticles: 140
    }),
    vignette: scene.add.graphics(),
    shipGlow: scene.add.image(0, 0, FX_GLOW_TEXTURE),
    exhaustMs: 0,
    sparkMs: 0
  }

  fx.shipGlow.setDepth(-1.5)
  fx.shipGlow.setBlendMode(Phaser.BlendModes.ADD)
  fx.shipGlow.setVisible(false)

  // Follow the ship on every step, including the dock/undock animations,
  // when the scene's own update() is suspended.
  const followShip = () => {
    const player = scene.player
    const visible = !!player?.active && player.visible && !scene.isShipDestroying
    fx.shipGlow.setVisible(visible)
    if (visible) {
      fx.shipGlow.setPosition(player.x, player.y)
    }
  }
  scene.events.on(Phaser.Scenes.Events.POST_UPDATE, followShip)
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
    scene.events.off(Phaser.Scenes.Events.POST_UPDATE, followShip)
  })

  fx.vignette.setScrollFactor(0)
  fx.vignette.setDepth(590)
  fx.vignette.setAlpha(0)
  layoutDamageVignette(scene, fx)

  return fx
}

/** Redraws the vignette at the current screen size. */
function layoutDamageVignette (scene, fx) {
  if (!fx?.vignette) {
    return
  }

  const width = getViewSize(scene).width
  const height = getViewSize(scene).height
  const bands = 10
  const band = 7

  fx.vignette.clear()
  for (let i = 0; i < bands; i++) {
    const inset = (i * band) + (band / 2)
    const fade = 1 - (i / bands)
    fx.vignette.lineStyle(band, HUD_DANGER_COLOR, 0.55 * fade * fade)
    fx.vignette.strokeRect(inset, inset, width - (inset * 2), height - (inset * 2))
  }
}

/**
 * Exhaust puffs from a nozzle at (x, y), blowing towards angleRad. Call each
 * frame while thrusting; puffs are spaced in time, not per frame.
 */
function emitExhaust (fx, x, y, angleRad, delta, isEmergency = false) {
  if (!fx) {
    return
  }

  const emitter = isEmergency ? fx.emergencyExhaust : fx.exhaust
  const interval = isEmergency ? EMERGENCY_EXHAUST_INTERVAL_MS : EXHAUST_INTERVAL_MS
  const angle = Phaser.Math.RadToDeg(angleRad)

  emitter.setEmitterAngle({ min: angle - 12, max: angle + 12 })
  fx.exhaustMs += delta
  while (fx.exhaustMs >= interval) {
    fx.exhaustMs -= interval
    emitter.emitParticleAt(x, y, 1)
  }
}

/** Sparks thrown back from the drill bit, in the mineral's colour. */
function emitDrillSparks (fx, x, y, angleRad, resourceType, delta) {
  const emitter = fx?.sparks[String(resourceType ?? null)] ?? fx?.sparks.null
  if (!emitter) {
    return
  }

  const angle = Phaser.Math.RadToDeg(angleRad)
  emitter.setEmitterAngle({ min: angle - 70, max: angle + 70 })
  fx.sparkMs += delta
  while (fx.sparkMs >= DRILL_SPARK_INTERVAL_MS) {
    fx.sparkMs -= DRILL_SPARK_INTERVAL_MS
    emitter.emitParticleAt(x, y, 2)
  }
}

/** A short white flash and a burst of debris. */
function emitExplosion (scene, fx, x, y) {
  if (fx) {
    fx.debris.explode(28, x, y)
  }

  const flash = scene.add.circle(x, y, 26, 0xffffff, 0.85)
  flash.setDepth(8)
  flash.setBlendMode(Phaser.BlendModes.ADD)
  scene.tweens.add({
    targets: flash,
    scale: 2.2,
    alpha: 0,
    duration: 160,
    ease: 'Quad.easeOut',
    onComplete: () => flash.destroy()
  })
}

/**
 * A subtle camera shake. strength (0-1) scales both intensity and duration up
 * to FX_SHAKE_MAX_INTENSITY and FX_SHAKE_MAX_MS. A shake already in progress
 * is left to finish.
 */
function shakeCamera (scene, strength = 1) {
  const s = Phaser.Math.Clamp(strength, 0, 1)
  if (s <= 0) {
    return
  }

  scene.cameras.main.shake(FX_SHAKE_MAX_MS * (0.5 + (s * 0.5)), FX_SHAKE_MAX_INTENSITY * s)
}

/** Flashes the red screen-edge vignette; strength (0-1) sets how strongly. */
function flashDamageVignette (scene, fx, strength = 1) {
  if (!fx?.vignette) {
    return
  }

  const s = Phaser.Math.Clamp(strength, 0, 1)
  scene.tweens.killTweensOf(fx.vignette)
  fx.vignette.setAlpha(0.35 + (s * 0.65))
  scene.tweens.add({
    targets: fx.vignette,
    alpha: 0,
    duration: 260 + (s * 220),
    ease: 'Quad.easeOut'
  })
}

/**
 * Floating text (such as "+1 Iron") that rises and fades out. An optional
 * icon (a display object drawn around its own origin) sits to the left of
 * the text and rises with it.
 */
function floatText (scene, x, y, text, color, icon = null) {
  const label = scene.add.text(0, 0, text, uiBoldTextStyle(14, {
    color,
    stroke: HUD_TEXT_STROKE_COLOR,
    strokeThickness: 3
  }))
  const popup = scene.add.container(x, y)
  popup.setDepth(14)

  if (icon) {
    const iconSize = 12
    const gap = 5
    const left = -(iconSize + gap + label.width) / 2
    icon.setPosition(left + (iconSize / 2), -label.height / 2)
    label.setOrigin(0, 1)
    label.setPosition(left + iconSize + gap, 0)
    popup.add([icon, label])
  } else {
    label.setOrigin(0.5, 1)
    popup.add(label)
  }

  scene.tweens.add({
    targets: popup,
    y: y - 34,
    alpha: 0,
    duration: 760,
    ease: 'Cubic.easeOut',
    onComplete: () => popup.destroy()
  })

  return popup
}

export {
  createLevelFx,
  layoutDamageVignette,
  emitExhaust,
  emitDrillSparks,
  emitExplosion,
  shakeCamera,
  flashDamageVignette,
  floatText
}
