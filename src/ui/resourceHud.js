import { RESOURCE_TYPES, RESOURCE_COLORS, RESOURCE_LABELS } from '../constants/resources.js'
import { getResourceAmount } from '../state/economy.js'
import { createHudText, syncHudTextBox, setHudPanelStyle, blendHexColor } from './hud.js'
import { HUD_PANEL_COLOR, HUD_PANEL_ALPHA, HUD_TEXT_COLOR } from '../constants/theme.js'
import { uiTextStyle } from './textStyle.js'

// Vertical padding inside each resource label's box.
const RESOURCE_HUD_PADDING_Y = 4

function formatCargoWithBankedLabel (resourceKey, cargoAmount) {
  const banked = getResourceAmount(resourceKey)
  const cargo = cargoAmount ?? 0

  if (banked > 0) {
    return RESOURCE_LABELS[resourceKey] + ': ' + cargo + ' (' + banked + ')'
  }

  return RESOURCE_LABELS[resourceKey] + ': ' + cargo
}

function createResourceIcon (scene, resourceKey, x, y, size = 5) {
  const icon = scene.add.graphics()
  const color = RESOURCE_COLORS[resourceKey]

  icon.lineStyle(1.2, 0x1b2230, 0.9)
  icon.fillStyle(color, 1)

  if (resourceKey === 'iron') {
    icon.fillRect(-size, -size, size * 2, size * 2)
    icon.strokeRect(-size, -size, size * 2, size * 2)
  } else if (resourceKey === 'helium3') {
    icon.fillCircle(0, 0, size)
    icon.strokeCircle(0, 0, size)
  } else {
    const diamond = [
      { x: 0, y: -size - 1 },
      { x: size + 1, y: 0 },
      { x: 0, y: size + 1 },
      { x: -size - 1, y: 0 }
    ]
    icon.fillPoints(diamond, true)
    icon.strokePoints(diamond, true)
  }

  icon.setPosition(x, y)
  return icon
}

function createResourceHudBoxes (scene, x, y, options = {}) {
  const gap = options.gap ?? 10
  const iconOffsetX = options.iconOffsetX ?? 12
  const iconOffsetY = options.iconOffsetY ?? 11
  const paddingX = options.paddingX ?? 22
  const paddingY = options.paddingY ?? RESOURCE_HUD_PADDING_Y
  const style = options.style ?? uiTextStyle(16, { color: HUD_TEXT_COLOR })
  const items = {}
  let xOffset = x

  for (const resourceKey of RESOURCE_TYPES) {
    const label = createHudText(
      scene,
      xOffset + paddingX,
      y,
      RESOURCE_LABELS[resourceKey] + ': 0',
      style,
      { paddingX, paddingY }
    )
    const icon = createResourceIcon(scene, resourceKey, label.hudBox.x + iconOffsetX, y + iconOffsetY, 5)
    icon.setDepth(label.depth)

    items[resourceKey] = { label, icon }
    xOffset = label.hudBox.x + label.hudBox.width + gap
  }

  return {
    items,
    x,
    y,
    gap,
    paddingX,
    iconOffsetX,
    iconOffsetY
  }
}

function formatResourceHudLabel (resourceKey, amount) {
  return RESOURCE_LABELS[resourceKey] + ': ' + amount
}

function layoutResourceHudLeft (resourceHudBoxes, x, y) {
  resourceHudBoxes.x = x
  resourceHudBoxes.y = y
  resourceHudBoxes.rightX = null
  let xOffset = x

  for (const resourceKey of RESOURCE_TYPES) {
    const hudItem = resourceHudBoxes.items[resourceKey]
    if (!hudItem) {
      continue
    }

    hudItem.label.setOrigin(0, 0)
    hudItem.label.setPosition(xOffset + resourceHudBoxes.paddingX, y)
    syncHudTextBox(hudItem.label)
    hudItem.icon.setPosition(hudItem.label.hudBox.x + resourceHudBoxes.iconOffsetX, y + resourceHudBoxes.iconOffsetY)

    xOffset = hudItem.label.hudBox.x + hudItem.label.hudBox.width + resourceHudBoxes.gap
  }
}

function layoutResourceHudRight (resourceHudBoxes, rightX, y) {
  resourceHudBoxes.y = y
  let xEnd = rightX

  for (let i = RESOURCE_TYPES.length - 1; i >= 0; i--) {
    const resourceKey = RESOURCE_TYPES[i]
    const hudItem = resourceHudBoxes.items[resourceKey]
    if (!hudItem) {
      continue
    }

    syncHudTextBox(hudItem.label)
    const boxWidth = hudItem.label.hudBox.width
    const boxLeft = xEnd - boxWidth

    hudItem.label.setOrigin(0, 0)
    hudItem.label.setPosition(boxLeft + resourceHudBoxes.paddingX, y)
    syncHudTextBox(hudItem.label)
    hudItem.icon.setPosition(hudItem.label.hudBox.x + resourceHudBoxes.iconOffsetX, y + resourceHudBoxes.iconOffsetY)

    xEnd = boxLeft - resourceHudBoxes.gap
  }

  resourceHudBoxes.rightX = rightX
}

function getResourceHudLeftX (resourceHudBoxes) {
  const firstItem = resourceHudBoxes.items?.[RESOURCE_TYPES[0]]

  if (firstItem?.label?.hudBox) {
    return firstItem.label.hudBox.x
  }

  return resourceHudBoxes.x
}

function updateResourceHudBoxes (resourceHudBoxes, amountGetter = getResourceAmount, labelFormatter = formatResourceHudLabel, layout) {
  for (const resourceKey of RESOURCE_TYPES) {
    const hudItem = resourceHudBoxes.items[resourceKey]
    if (!hudItem) {
      continue
    }

    hudItem.label.setText(labelFormatter(resourceKey, amountGetter(resourceKey)))
    syncHudTextBox(hudItem.label)
  }

  const y = layout?.y ?? resourceHudBoxes.y

  if (layout?.rightX != null) {
    layoutResourceHudRight(resourceHudBoxes, layout.rightX, y)
    return
  }

  if (layout?.x == null && resourceHudBoxes.rightX != null) {
    layoutResourceHudRight(resourceHudBoxes, resourceHudBoxes.rightX, y)
    return
  }

  layoutResourceHudLeft(resourceHudBoxes, layout?.x ?? resourceHudBoxes.x, y)
}

function setResourceHudCostHighlight (resourceHudBoxes, cost = null) {
  const hasCost = !!cost

  for (const resourceKey of RESOURCE_TYPES) {
    const hudItem = resourceHudBoxes.items[resourceKey]
    if (!hudItem) {
      continue
    }

    const isHighlighted = hasCost && (cost[resourceKey] ?? 0) > 0
    if (isHighlighted) {
      hudItem.label.hudBox.setFillStyle(RESOURCE_COLORS[resourceKey], 0.25)
      hudItem.label.hudBox.setStrokeStyle(2, RESOURCE_COLORS[resourceKey], 1)
      hudItem.icon.setScale(1.3)
      hudItem.label.setColor('#ffffff')
    } else {
      setHudPanelStyle(hudItem.label.hudBox)
      hudItem.icon.setScale(1)
      hudItem.label.setColor(HUD_TEXT_COLOR)
    }
  }
}

/** A resource's colour lightened so text in it reads on the black sky. */
function getResourceTextColor (resourceKey) {
  const base = RESOURCE_COLORS[resourceKey]
  if (base === undefined) {
    return HUD_TEXT_COLOR
  }

  return '#' + blendHexColor(base, 0xffffff, 0.68).toString(16).padStart(6, '0')
}

/** Tints a resource panel towards its resource colour; amount 0 restores it. */
function flashResourceHudBox (hudItem, resourceKey, amount) {
  const color = blendHexColor(HUD_PANEL_COLOR, RESOURCE_COLORS[resourceKey], amount * 0.45)
  hudItem.label.hudBox.setFillStyle(color, HUD_PANEL_ALPHA)
  hudItem.icon.setScale(1 + (amount * 0.3))
}

export {
  RESOURCE_HUD_PADDING_Y,
  getResourceTextColor,
  flashResourceHudBox,
  createResourceIcon,
  createResourceHudBoxes,
  formatResourceHudLabel,
  formatCargoWithBankedLabel,
  layoutResourceHudLeft,
  layoutResourceHudRight,
  getResourceHudLeftX,
  updateResourceHudBoxes,
  setResourceHudCostHighlight
}
