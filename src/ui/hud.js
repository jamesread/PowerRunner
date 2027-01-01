import {
  HUD_PANEL_COLOR,
  HUD_PANEL_ALPHA,
  HUD_PANEL_BORDER_COLOR,
  HUD_PANEL_BORDER_ALPHA,
  HUD_TEXT_COLOR,
  HUD_METER_HEIGHT,
  HUD_METER_GAP,
  HUD_HULL_COLOR,
  HUD_FUEL_COLOR,
  HUD_BATTERY_COLOR,
  HUD_WARNING_COLOR,
  HUD_DANGER_COLOR
} from '../constants/theme.js'
import {
  FUEL_LOW_THRESHOLD,
  CARGO_WARN_FILL_RATIO,
  PLAYER_FUEL_MAX_DEFAULT
} from '../constants/player.js'
import { getBatteryChargePercent, getMeterRatio, getMeterLevel } from '../utils/hudFormat.js'

const HUD_LINE_SPACING = Math.round(24 * 1.2 * 1.3)

// Hull below this many HP is critical, whatever the ship's maximum.
const HULL_CRITICAL_HP = 30

function setHudPanelStyle (box) {
  box.setFillStyle(HUD_PANEL_COLOR, HUD_PANEL_ALPHA)
  box.setStrokeStyle(1, HUD_PANEL_BORDER_COLOR, HUD_PANEL_BORDER_ALPHA)
}

/**
 * Creates a HUD label on a dark panel. With options.meter the panel also gets
 * a gauge bar along its bottom edge, set with applyMeterHudStyle().
 */
function createHudText (scene, x, y, text, style, options = {}) {
  const paddingX = options.paddingX ?? 6
  const paddingY = options.paddingY ?? 4
  const minWidth = options.minWidth ?? 0
  const depth = options.depth ?? 5
  const bottom = paddingY + (options.meter ? HUD_METER_HEIGHT + HUD_METER_GAP - 2 : 0)

  const box = scene.add.rectangle(x - paddingX, y - paddingY, 0, 0, HUD_PANEL_COLOR, HUD_PANEL_ALPHA)
  box.setOrigin(0, 0)
  setHudPanelStyle(box)
  box.setDepth(depth - 1)

  let meter = null
  if (options.meter) {
    meter = scene.add.rectangle(0, 0, 0, HUD_METER_HEIGHT, 0xffffff, 1)
    meter.setOrigin(0, 0)
    meter.setDepth(depth - 1)
  }

  const label = scene.add.text(x, y, text, { color: HUD_TEXT_COLOR, ...style })
  label.hudBox = box
  label.hudMeter = meter
  label.hudMeterRatio = 1
  label.hudPadding = { x: paddingX, y: paddingY, bottom, minWidth }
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
  const boxHeight = label.height + label.hudPadding.y + (label.hudPadding.bottom ?? label.hudPadding.y)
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

  if (label.hudMeter) {
    const inset = 3
    const trackWidth = Math.max(0, boxWidth - (inset * 2))
    label.hudMeter.setPosition(label.hudBox.x + inset, label.hudBox.y + boxHeight - inset - HUD_METER_HEIGHT)
    label.hudMeter.setSize(trackWidth * (label.hudMeterRatio ?? 1), HUD_METER_HEIGHT)
    label.hudMeter.setVisible(label.visible)
  }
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

/**
 * Positions a HUD label so that its box's top-left corner is at (boxX, boxY).
 * Pass width to give the box a fixed width (e.g. to line up a column).
 */
function placeHudBox (label, boxX, boxY, width = null) {
  if (!label?.hudBox || !label.hudPadding) {
    return
  }

  if (width !== null) {
    label.hudPadding.minWidth = width
  }

  label.setOrigin(0, 0)
  label.setPosition(boxX + label.hudPadding.x, boxY + label.hudPadding.y)
  syncHudTextBox(label)
}

/** Places a label so its box's right edge sits at boxRight. */
function placeHudBoxRight (label, boxRight, boxY, width = null) {
  if (!label?.hudBox || !label.hudPadding) {
    return
  }

  if (width !== null) {
    label.hudPadding.minWidth = width
  }

  syncHudTextBox(label)
  placeHudBox(label, boxRight - label.hudBox.width, boxY)
}

/** Natural width of a HUD label's box, ignoring any fixed column width. */
function getHudBoxNaturalWidth (label) {
  return label.width + (label.hudPadding.x * 2)
}

function getHudBoxBottom (label) {
  return label.hudBox.y + label.hudBox.height
}

/**
 * Moves a centred element of half-size (halfW, halfH) at (x, y) straight
 * down until it no longer overlaps any of the given HUD boxes. Returns the
 * adjusted y.
 */
function getYClearOfHudBoxes (boxes, x, y, halfW, halfH, gap = 6) {
  let adjustedY = y

  for (let pass = 0; pass < 2; pass++) {
    for (const box of boxes) {
      if (!box?.visible) {
        continue
      }

      const overlapsX = (x + halfW) > box.x && (x - halfW) < (box.x + box.width)
      const overlapsY = (adjustedY + halfH) > box.y && (adjustedY - halfH) < (box.y + box.height)

      if (overlapsX && overlapsY) {
        adjustedY = box.y + box.height + gap + halfH
      }
    }
  }

  return adjustedY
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

const METER_LEVEL_COLORS = {
  low: HUD_WARNING_COLOR,
  critical: HUD_DANGER_COLOR
}

/**
 * Styles a gauge panel: fills its bar to value/max and colours it by level.
 * Low turns the bar amber; critical turns it red and pulses the border.
 * options.alert pulses the border quickly even when not critical (used when
 * an empty battery has just cut out a tool). label.hudFlash (0-1, set by
 * the "value changed" tweens) briefly brightens the panel.
 */
function applyMeterHudStyle (scene, label, options) {
  if (!label?.hudBox) {
    return
  }

  const ratio = getMeterRatio(options.value, options.max)
  const level = getMeterLevel(ratio, options.lowRatio, options.criticalRatio)
  const barColor = METER_LEVEL_COLORS[level] ?? options.color
  const time = scene.game.loop.time

  label.hudMeterRatio = ratio
  if (label.hudMeter) {
    label.hudMeter.setFillStyle(barColor, 1)
  }
  syncHudTextBox(label)

  let fillColor = HUD_PANEL_COLOR
  let borderColor = HUD_PANEL_BORDER_COLOR
  let borderAlpha = HUD_PANEL_BORDER_ALPHA
  let borderWidth = 1

  if (options.alert || level === 'critical') {
    const speed = options.alert ? 0.03 : 0.012
    const pulse = (Math.sin(time * speed) + 1) / 2
    fillColor = blendHexColor(HUD_PANEL_COLOR, HUD_DANGER_COLOR, 0.12 + (pulse * 0.18))
    borderColor = blendHexColor(HUD_DANGER_COLOR, 0xffc4c4, pulse * 0.5)
    borderAlpha = 1
    borderWidth = 2
  } else if (level === 'low') {
    borderColor = HUD_WARNING_COLOR
  }

  if (label.hudFlash) {
    fillColor = blendHexColor(fillColor, options.color, label.hudFlash * 0.35)
  }

  label.hudBox.setFillStyle(fillColor, HUD_PANEL_ALPHA)
  label.hudBox.setStrokeStyle(borderWidth, borderColor, borderAlpha)
}

function applyHullIntegrityHudStyle (scene, label, currentHealth, maxHealth) {
  const max = Math.max(1, maxHealth)
  applyMeterHudStyle(scene, label, {
    value: currentHealth,
    max,
    color: HUD_HULL_COLOR,
    lowRatio: 0.35,
    criticalRatio: HULL_CRITICAL_HP / max
  })
}

function applyFuelHudStyle (scene, label, currentFuel, maxFuel) {
  const max = Math.max(1, maxFuel)
  applyMeterHudStyle(scene, label, {
    value: currentFuel,
    max,
    color: HUD_FUEL_COLOR,
    lowRatio: FUEL_LOW_THRESHOLD / max,
    criticalRatio: (FUEL_LOW_THRESHOLD / 2) / max
  })
}

function applyBatteryHudStyle (scene, label, currentBattery, maxBattery, options = {}) {
  applyMeterHudStyle(scene, label, {
    value: currentBattery,
    max: maxBattery,
    color: HUD_BATTERY_COLOR,
    lowRatio: 0.2,
    criticalRatio: 0.05,
    alert: options.alert
  })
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

function formatBatteryHudLabel (batteryCurrent, batteryMax) {
  return 'Battery: ' + getBatteryChargePercent(batteryCurrent, batteryMax) + '%'
}

/**
 * Styles the cargo panel: the dark panel while there is room, an amber border
 * once the hold is past CARGO_WARN_FILL_RATIO, and a pulsing red border when
 * it is full.
 */
function applyCargoHudStyle (scene, label, currentCargo, maxCargo) {
  if (!label?.hudBox) {
    return
  }

  const fillRatio = getMeterRatio(currentCargo, maxCargo)

  if (fillRatio <= CARGO_WARN_FILL_RATIO) {
    setHudPanelStyle(label.hudBox)
    return
  }

  if (fillRatio < 1) {
    label.hudBox.setFillStyle(HUD_PANEL_COLOR, HUD_PANEL_ALPHA)
    label.hudBox.setStrokeStyle(1, HUD_WARNING_COLOR, 1)
    return
  }

  const pulse = (Math.sin(scene.game.loop.time * 0.012) + 1) / 2
  label.hudBox.setFillStyle(blendHexColor(HUD_PANEL_COLOR, HUD_DANGER_COLOR, 0.12 + (pulse * 0.18)), HUD_PANEL_ALPHA)
  label.hudBox.setStrokeStyle(2, blendHexColor(HUD_DANGER_COLOR, 0xffc4c4, pulse * 0.5), 1)
}

export {
  createHudText,
  syncHudTextBox,
  placeHudBox,
  placeHudBoxRight,
  getHudBoxNaturalWidth,
  getHudBoxBottom,
  getYClearOfHudBoxes,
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
  setHudPanelStyle,
  applyMeterHudStyle,
  applyHullIntegrityHudStyle,
  applyFuelHudStyle,
  applyBatteryHudStyle,
  applyCargoHudStyle
}
