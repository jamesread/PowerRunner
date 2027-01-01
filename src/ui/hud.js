import { Phaser } from '../phaser.js'

import { SPACE_ACCENT_COLOR } from '../constants/theme.js'
import {
  FUEL_LOW_THRESHOLD,
  BATTERY_LOW_THRESHOLD,
  CARGO_WARN_FILL_RATIO,
  PLAYER_FUEL_MAX_DEFAULT
} from '../constants/player.js'

const HUD_LINE_SPACING = Math.round(24 * 1.2 * 1.3)

function createHudText (scene, x, y, text, style, options = {}) {
  const paddingX = options.paddingX ?? 6
  const paddingY = options.paddingY ?? 4
  const minWidth = options.minWidth ?? 0
  const depth = options.depth ?? 5

  const box = scene.add.rectangle(x - paddingX, y - paddingY, 0, 0, SPACE_ACCENT_COLOR, 0.55)
  box.setOrigin(0, 0)
  box.setStrokeStyle(1, 0x000000, 0.25)
  box.setDepth(depth - 1)

  const label = scene.add.text(x, y, text, style)
  label.hudBox = box
  label.hudPadding = { x: paddingX, y: paddingY, minWidth }
  label.setDepth(depth)

  syncHudTextBox(label)

  return label
}

const HUD_LEFT_MARGIN = 10
const HUD_RIGHT_MARGIN = 10

function syncHudTextBox (label) {
  if (!label.hudBox || !label.hudPadding) {
    return
  }

  const boxWidth = Math.max(label.width + (label.hudPadding.x * 2), label.hudPadding.minWidth)
  const boxHeight = label.height + (label.hudPadding.y * 2)
  const originX = label.originX ?? 0
  let boxLeft

  if (originX === 1) {
    boxLeft = label.x - boxWidth + label.hudPadding.x
  } else if (originX === 0.5) {
    boxLeft = label.x - (boxWidth / 2)
  } else {
    boxLeft = label.x - label.hudPadding.x
  }

  label.hudBox.setSize(boxWidth, boxHeight)
  label.hudBox.setPosition(boxLeft, label.y - label.hudPadding.y)
}

function layoutHudTextLeft (label, leftX, y) {
  label.setOrigin(0, 0)
  label.setPosition(leftX, y)
  syncHudTextBox(label)
}

function layoutHudTextRight (label, rightX, y) {
  label.setOrigin(1, 0)
  label.setPosition(rightX, y)
  syncHudTextBox(label)
}

function layoutHudTextCenter (label, centerX, y) {
  label.setOrigin(0.5, 0)
  label.setPosition(centerX, y)
  syncHudTextBox(label)
}

function blendHexColor (colorA, colorB, t) {
  const r1 = (colorA >> 16) & 0xff
  const g1 = (colorA >> 8) & 0xff
  const b1 = colorA & 0xff
  const r2 = (colorB >> 16) & 0xff
  const g2 = (colorB >> 8) & 0xff
  const b2 = colorB & 0xff

  const r = Math.round(r1 + ((r2 - r1) * t))
  const g = Math.round(g1 + ((g2 - g1) * t))
  const b = Math.round(b1 + ((b2 - b1) * t))

  return ((r << 16) | (g << 8) | b) >>> 0
}

function applyHullIntegrityHudStyle (scene, label, currentHealth, maxHealth) {
  if (!label || !label.hudBox) {
    return
  }

  const maxHp = Math.max(1, maxHealth)
  const hp = Math.max(0, currentHealth)
  const ratio = Phaser.Math.Clamp(hp / maxHp, 0, 1)

  let bgColor = blendHexColor(0xd83030, SPACE_ACCENT_COLOR, ratio)
  let bgAlpha = Phaser.Math.Linear(0.86, 0.55, ratio)
  let borderColor = blendHexColor(0x701414, 0x000000, ratio)
  let borderAlpha = Phaser.Math.Linear(0.9, 0.25, ratio)
  let borderWidth = 1

  if (hp < 30) {
    const pulse = (Math.sin(scene.game.loop.time * 0.02) + 1) / 2
    bgColor = blendHexColor(bgColor, 0xff6868, pulse * 0.65)
    bgAlpha = 0.66 + (pulse * 0.26)
    borderColor = blendHexColor(0xb51f1f, 0xff9a9a, pulse * 0.55)
    borderAlpha = 0.92
    borderWidth = 2
  }

  label.hudBox.setFillStyle(bgColor, bgAlpha)
  label.hudBox.setStrokeStyle(borderWidth, borderColor, borderAlpha)
}

function applyFuelHudStyle (scene, label, currentFuel, maxFuel) {
  if (!label || !label.hudBox) {
    return
  }

  const max = Math.max(1, maxFuel)
  const fuel = Math.max(0, currentFuel)
  const ratio = Phaser.Math.Clamp(fuel / max, 0, 1)

  let bgColor = blendHexColor(0xd83030, 0xc8943a, ratio)
  let bgAlpha = Phaser.Math.Linear(0.86, 0.55, ratio)
  let borderColor = blendHexColor(0x701414, 0x000000, ratio)
  let borderAlpha = Phaser.Math.Linear(0.9, 0.25, ratio)
  let borderWidth = 1

  if (fuel <= FUEL_LOW_THRESHOLD) {
    const pulse = (Math.sin(scene.game.loop.time * 0.02) + 1) / 2
    bgColor = blendHexColor(bgColor, 0xff6868, pulse * 0.65)
    bgAlpha = 0.66 + (pulse * 0.26)
    borderColor = blendHexColor(0xb51f1f, 0xff9a9a, pulse * 0.55)
    borderAlpha = 0.92
    borderWidth = 2
  }

  label.hudBox.setFillStyle(bgColor, bgAlpha)
  label.hudBox.setStrokeStyle(borderWidth, borderColor, borderAlpha)
}

function applyBatteryHudStyle (scene, label, currentBattery, maxBattery) {
  if (!label || !label.hudBox) {
    return
  }

  const max = Math.max(1, maxBattery)
  const charge = Math.max(0, currentBattery)
  const ratio = Phaser.Math.Clamp(charge / max, 0, 1)

  let bgColor = blendHexColor(0xd83030, 0x4a78a8, ratio)
  let bgAlpha = Phaser.Math.Linear(0.86, 0.55, ratio)
  let borderColor = blendHexColor(0x701414, 0x000000, ratio)
  let borderAlpha = Phaser.Math.Linear(0.9, 0.25, ratio)
  let borderWidth = 1

  if (charge <= BATTERY_LOW_THRESHOLD) {
    const pulse = (Math.sin(scene.game.loop.time * 0.02) + 1) / 2
    bgColor = blendHexColor(bgColor, 0xff6868, pulse * 0.65)
    bgAlpha = 0.66 + (pulse * 0.26)
    borderColor = blendHexColor(0xb51f1f, 0xff9a9a, pulse * 0.55)
    borderAlpha = 0.92
    borderWidth = 2
  }

  label.hudBox.setFillStyle(bgColor, bgAlpha)
  label.hudBox.setStrokeStyle(borderWidth, borderColor, borderAlpha)
}

function formatHullHudLabel (currentHealth, maxHealth) {
  return 'Hull Integrity: ' + Math.round(currentHealth) + ' / ' + Math.round(maxHealth)
}

function formatFuelHudLabel (fuelCurrent, fuelMax = PLAYER_FUEL_MAX_DEFAULT, suffix = '') {
  const fuel = Math.max(0, Math.round(fuelCurrent ?? 0))
  let label = 'Fuel: ' + fuel + ' / ' + fuelMax

  if (suffix) {
    label += suffix
  }

  return label
}

function formatBatteryHudLabel (batteryCurrent) {
  const charge = Math.max(0, Math.round(batteryCurrent ?? 0))

  return 'Battery: ' + charge + '%'
}

function applyCargoHudStyle (scene, label, currentCargo, maxCargo) {
  if (!label || !label.hudBox) {
    return
  }

  const max = Math.max(1, maxCargo)
  const cargo = Math.max(0, currentCargo)
  const fillRatio = Phaser.Math.Clamp(cargo / max, 0, 1)

  if (fillRatio <= CARGO_WARN_FILL_RATIO) {
    label.hudBox.setFillStyle(SPACE_ACCENT_COLOR, 0.55)
    label.hudBox.setStrokeStyle(1, 0x000000, 0.25)
    return
  }

  const statusT = Phaser.Math.Clamp(
    (fillRatio - CARGO_WARN_FILL_RATIO) / (1 - CARGO_WARN_FILL_RATIO),
    0,
    1
  )

  let bgColor = blendHexColor(0xc8943a, 0xd83030, statusT)
  let bgAlpha = Phaser.Math.Linear(0.55, 0.86, statusT)
  let borderColor = blendHexColor(0x000000, 0x701414, statusT)
  let borderAlpha = Phaser.Math.Linear(0.25, 0.9, statusT)
  let borderWidth = 1

  if (fillRatio >= 1) {
    const pulse = (Math.sin(scene.game.loop.time * 0.02) + 1) / 2
    bgColor = blendHexColor(bgColor, 0xff6868, pulse * 0.65)
    bgAlpha = 0.66 + (pulse * 0.26)
    borderColor = blendHexColor(0xb51f1f, 0xff9a9a, pulse * 0.55)
    borderAlpha = 0.92
    borderWidth = 2
  }

  label.hudBox.setFillStyle(bgColor, bgAlpha)
  label.hudBox.setStrokeStyle(borderWidth, borderColor, borderAlpha)
}

export {
  createHudText,
  syncHudTextBox,
  layoutHudTextLeft,
  layoutHudTextRight,
  layoutHudTextCenter,
  HUD_LEFT_MARGIN,
  HUD_RIGHT_MARGIN,
  HUD_LINE_SPACING,
  formatHullHudLabel,
  formatFuelHudLabel,
  formatBatteryHudLabel,
  blendHexColor,
  applyHullIntegrityHudStyle,
  applyFuelHudStyle,
  applyBatteryHudStyle,
  applyCargoHudStyle
}
