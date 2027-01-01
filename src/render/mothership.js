import {
  DOCK_ARM_LENGTH,
  DOCK_ARM_HALF_HEIGHT,
  DOCK_COLLAR_FRAME_WIDTH,
  DOCK_COLLAR_FRAME_HALF_HEIGHT
} from '../constants/asteroids.js'

// Gunmetal hull palette, lit from the top left.
const HULL_COLORS = {
  outline: 0x0f1720,
  base: 0x4b525b,
  light: 0x626a74,
  dark: 0x363b42,
  seam: 0x2c3137,
  inset: 0x3e444c,
  window: 0x9fd3ea,
  windowWarm: 0xf2c97a,
  windowOff: 0x2c3137,
  glass: 0x8fcbe8,
  hazard: 0xe8a84a,
  red: 0xd35d5d,
  green: 0x6fcf97
}

// The player ship icon (src/render/player.js) is drawn in a 70x70 box with
// its nose at (35, 0) and its right wing tip at (69, 60). The collar mouth is
// angled to sit flush against that right-hand hull edge.
const SHIP_ICON_CENTER = 35
const SHIP_EDGE_SLOPE = (69 - 35) / 60
const SHIP_MATE_LOCAL_Y = 42
const SHIP_MATE_LOCAL_X = SHIP_ICON_CENTER + (SHIP_MATE_LOCAL_Y * SHIP_EDGE_SLOPE)
const LEVEL_SHIP_SCALE = 0.45

function getShipDockPosition (mateX, mateY, shipScale, shipCentered) {
  if (shipCentered) {
    return {
      x: mateX - ((SHIP_MATE_LOCAL_X - SHIP_ICON_CENTER) * shipScale),
      y: mateY - ((SHIP_MATE_LOCAL_Y - SHIP_ICON_CENTER) * shipScale)
    }
  }

  return {
    x: mateX - (SHIP_MATE_LOCAL_X * shipScale),
    y: mateY - (SHIP_MATE_LOCAL_Y * shipScale)
  }
}

// The mining barge, in its own units (the level draws it at scale 1, the
// mothership screen at 1 / LEVEL_SHIP_SCALE). Its origin is the hull's centre
// and its bow points up, the way the player's ship flies.
const BARGE = {
  left: -50,
  right: 50,
  top: -118,
  bottom: 100,
  armTip: -140,
  finRight: 58,
  bellBottom: 112,
  flameBottom: 126,
  dockY: 6,
  engineXs: [-26, 0, 26]
}

const BARGE_HULL_POINTS = [
  [-50, -92], [-42, -110], [-24, -118], [24, -118], [42, -110], [50, -92],
  [50, 88], [40, 100], [-40, 100], [-50, 88]
]

function buildBargeLayout ({ centerX, centerY, scale = 1, shipScale, shipCentered }) {
  const s = scale
  const leftHullX = centerX + (BARGE.left * s)
  const rightHullX = centerX + (BARGE.right * s)
  const mateY = centerY + (BARGE.dockY * s)
  const collarHalfHeight = DOCK_ARM_HALF_HEIGHT * s
  const frameWidth = DOCK_COLLAR_FRAME_WIDTH * s
  const frameHalfHeight = DOCK_COLLAR_FRAME_HALF_HEIGHT * s
  const mouthLean = frameHalfHeight * SHIP_EDGE_SLOPE
  const collarInnerX = leftHullX - (DOCK_ARM_LENGTH * s)
  const mateX = collarInnerX - frameWidth - mouthLean
  const dockPort = getShipDockPosition(mateX, mateY, shipScale, shipCentered)

  return {
    scale: s,
    centerX,
    centerY,
    topY: centerY + (BARGE.top * s),
    bottomY: centerY + (BARGE.bottom * s),
    leftHullX,
    rightHullX,
    extentTopY: centerY + (BARGE.armTip * s),
    extentBottomY: centerY + (BARGE.flameBottom * s),
    extentRightX: centerX + (BARGE.finRight * s),
    collar: {
      scale: s,
      innerX: collarInnerX,
      halfHeight: collarHalfHeight,
      frameHalfHeight,
      mouthLean,
      mateX,
      mateY
    },
    dockPortX: dockPort.x,
    dockPortY: dockPort.y
  }
}

// The field mothership sits inside its shield, with the docked ship inside too.
function buildLevelMothershipLayout (centerX, centerY) {
  return buildBargeLayout({ centerX, centerY, scale: 1, shipScale: LEVEL_SHIP_SCALE, shipCentered: true })
}

// The field mothership laid out so that its docked ship's centre is at (0, 0).
// fieldCenterX/Y is the point the level centres the mothership (and its
// shield) on.
function buildLevelMothershipLayoutAroundDock () {
  const probe = buildLevelMothershipLayout(0, 0)
  const fieldCenterX = -probe.dockPortX
  const fieldCenterY = -probe.dockPortY
  return {
    ...buildLevelMothershipLayout(fieldCenterX, fieldCenterY),
    fieldCenterX,
    fieldCenterY
  }
}

// On the mothership screen the same barge is drawn at the level-to-screen
// ship scale (so the screen zooms out to exactly the level's view), against
// the right edge and centred between topLimit and bottomLimit, with the ship
// (drawn at full size from its top-left corner) docked to it.
function buildScreenMothershipLayout (width, height, options = {}) {
  const scale = 1 / LEVEL_SHIP_SCALE
  const topLimit = options.topLimit ?? 120
  const bottomLimit = options.bottomLimit ?? (height - 38)
  const rightMargin = options.rightMargin ?? 24
  const centerX = width - rightMargin - (BARGE.finRight * scale)
  const centerY = (topLimit - (BARGE.armTip * scale) + bottomLimit - (BARGE.flameBottom * scale)) / 2

  return buildBargeLayout({ centerX, centerY, scale, shipScale: 1, shipCentered: false })
}

function bargePoint (layout, x, y) {
  return { x: layout.centerX + (x * layout.scale), y: layout.centerY + (y * layout.scale) }
}

function bargePoints (layout, points) {
  return points.map(([x, y]) => bargePoint(layout, x, y))
}

function fillBargeRect (graphics, layout, x, y, w, h, stroke = false) {
  const p = bargePoint(layout, x, y)
  const s = layout.scale
  graphics.fillRect(p.x, p.y, w * s, h * s)
  if (stroke) {
    graphics.strokeRect(p.x, p.y, w * s, h * s)
  }
}

function bargeLine (graphics, layout, x1, y1, x2, y2) {
  const a = bargePoint(layout, x1, y1)
  const b = bargePoint(layout, x2, y2)
  graphics.lineBetween(a.x, a.y, b.x, b.y)
}

function getOutlineWidth (layout) {
  return 2 * Math.sqrt(layout.scale)
}

function getDetailWidth (layout) {
  return Math.max(1, Math.sqrt(layout.scale))
}

function drawEngineBells (graphics, layout) {
  for (const x of BARGE.engineXs) {
    const bell = bargePoints(layout, [[x - 8, 96], [x + 8, 96], [x + 10, BARGE.bellBottom], [x - 10, BARGE.bellBottom]])
    graphics.fillStyle(HULL_COLORS.seam, 1)
    graphics.fillPoints(bell, true)
    graphics.strokePoints(bell, true)
    graphics.lineStyle(getDetailWidth(layout) * 1.5, HULL_COLORS.glass, 0.55)
    bargeLine(graphics, layout, x - 8, BARGE.bellBottom - 1.5, x + 8, BARGE.bellBottom - 1.5)
    graphics.lineStyle(getOutlineWidth(layout), HULL_COLORS.outline, 1)
  }
}

// Ore drills on arms reaching forward either side of the intake.
function drawMiningArms (graphics, layout) {
  for (const x of [-34, 34]) {
    graphics.fillStyle(HULL_COLORS.dark, 1)
    fillBargeRect(graphics, layout, x - 6, -126, 12, 26, true)
    const bit = bargePoints(layout, [[x - 7, -126], [x + 7, -126], [x, BARGE.armTip]])
    graphics.fillStyle(0x9aa3ad, 1)
    graphics.fillPoints(bit, true)
    graphics.strokePoints(bit, true)
    graphics.lineStyle(getDetailWidth(layout), HULL_COLORS.seam, 1)
    bargeLine(graphics, layout, x - 5, -128, x + 4, -131)
    bargeLine(graphics, layout, x - 3, -133, x + 2, -135)
    graphics.lineStyle(getOutlineWidth(layout), HULL_COLORS.outline, 1)
  }
}

// Radiator fins along the starboard side.
function drawRadiatorFins (graphics, layout) {
  for (const y of [-58, 10]) {
    graphics.fillStyle(HULL_COLORS.dark, 1)
    fillBargeRect(graphics, layout, 48, y, BARGE.finRight - 48, 40, true)
    graphics.lineStyle(getDetailWidth(layout), HULL_COLORS.light, 0.6)
    for (let slat = y + 5; slat < y + 40; slat += 5) {
      bargeLine(graphics, layout, 51, slat, BARGE.finRight - 1, slat)
    }
    graphics.lineStyle(getOutlineWidth(layout), HULL_COLORS.outline, 1)
  }
}

function drawHullBody (graphics, layout) {
  const hull = bargePoints(layout, BARGE_HULL_POINTS)
  graphics.fillStyle(HULL_COLORS.base, 1)
  graphics.fillPoints(hull, true)

  // Lit bow and port rim, shaded starboard rim and stern.
  graphics.fillStyle(HULL_COLORS.light, 1)
  graphics.fillPoints(bargePoints(layout, [
    [-50, -92], [-42, -110], [-24, -118], [24, -118], [22, -112],
    [-21, -112], [-37, -105], [-44, -90], [-44, 86], [-50, 88]
  ]), true)
  graphics.fillStyle(HULL_COLORS.dark, 1)
  graphics.fillPoints(bargePoints(layout, [
    [50, -92], [50, 88], [40, 100], [-40, 100], [-38, 94], [37, 94], [44, 85], [44, -90]
  ]), true)
  fillBargeRect(graphics, layout, -36, 74, 72, 16)

  graphics.strokePoints(hull, true)
}

function drawHullPlating (graphics, layout) {
  graphics.lineStyle(getDetailWidth(layout), HULL_COLORS.seam, 0.9)
  for (let y = -66; y <= 66; y += 22) {
    bargeLine(graphics, layout, -44, y, 44, y)
  }
  bargeLine(graphics, layout, -38, -70, -38, 70)
  bargeLine(graphics, layout, 38, -70, 38, 70)

  // A column of cabin windows down each side.
  let index = 0
  for (let y = -68; y <= 66; y += 9, index++) {
    for (const x of [-42.5, 39.5]) {
      const pattern = ((index * 7) + (x < 0 ? 0 : 4)) % 9
      const color = pattern === 0
        ? HULL_COLORS.windowWarm
        : (pattern < 6 ? HULL_COLORS.window : HULL_COLORS.windowOff)
      graphics.fillStyle(color, pattern < 6 ? 0.85 : 1)
      fillBargeRect(graphics, layout, x, y, 3, 5)
    }
  }

  // Engine mounts across the stern block.
  graphics.fillStyle(HULL_COLORS.seam, 1)
  for (const x of BARGE.engineXs) {
    fillBargeRect(graphics, layout, x - 6, 78, 12, 8)
  }
  graphics.lineStyle(getOutlineWidth(layout), HULL_COLORS.outline, 1)
}

// Ore intake at the bow, and the bridge behind it with its forward windows.
function drawBow (graphics, layout) {
  const intake = bargePoints(layout, [[-18, -117], [18, -117], [14, -103], [-14, -103]])
  graphics.fillStyle(HULL_COLORS.inset, 1)
  graphics.fillPoints(intake, true)
  graphics.fillStyle(HULL_COLORS.hazard, 0.9)
  fillBargeRect(graphics, layout, -14, -106, 28, 3)
  graphics.strokePoints(intake, true)

  const s = layout.scale
  const bridge = bargePoint(layout, -26, -98)
  graphics.fillStyle(HULL_COLORS.light, 1)
  graphics.fillRoundedRect(bridge.x, bridge.y, 52 * s, 24 * s, 4 * s)
  graphics.strokeRoundedRect(bridge.x, bridge.y, 52 * s, 24 * s, 4 * s)
  const glass = bargePoint(layout, -20, -95)
  graphics.fillStyle(HULL_COLORS.glass, 0.9)
  graphics.fillRoundedRect(glass.x, glass.y, 40 * s, 5 * s, 2 * s)
  graphics.fillStyle(HULL_COLORS.window, 0.8)
  for (let x = -18; x <= 14; x += 8) {
    fillBargeRect(graphics, layout, x, -84, 4, 3)
  }
}

const ORE_COLORS = [0x8a7a66, 0x7e6aa8, 0x5fa3a0]

// Open ore bays down the spine, with a gantry crane running over them.
function drawOreBays (graphics, layout) {
  const bays = [[-66, 38], [-22, 38], [22, 38]]

  bays.forEach(([top, height], bay) => {
    graphics.fillStyle(HULL_COLORS.inset, 1)
    fillBargeRect(graphics, layout, -32, top, 64, height)

    for (let i = 0; i < 16; i++) {
      const x = -28 + ((i * 37) % 56)
      const y = top + 5 + (((i * 23) + (bay * 11)) % (height - 10))
      const r = 2.5 + ((i % 3) * 0.6)
      const color = ORE_COLORS[(i + bay) % 5 === 0 ? (bay + 1) % 3 : bay]
      graphics.fillStyle(color, 1)
      graphics.fillPoints(bargePoints(layout, [[x, y - r], [x + r, y], [x, y + r], [x - r, y]]), true)
    }

    graphics.fillStyle(HULL_COLORS.hazard, 0.9)
    fillBargeRect(graphics, layout, -32, top, 64, 2.5)
    const p = bargePoint(layout, -32, top)
    graphics.strokeRect(p.x, p.y, 64 * layout.scale, height * layout.scale)
  })

  graphics.lineStyle(getDetailWidth(layout), HULL_COLORS.light, 0.8)
  bargeLine(graphics, layout, -35, -70, -35, 64)
  bargeLine(graphics, layout, 35, -70, 35, 64)
  graphics.lineStyle(getOutlineWidth(layout), HULL_COLORS.outline, 1)
  graphics.fillStyle(HULL_COLORS.dark, 1)
  fillBargeRect(graphics, layout, -38, 18, 76, 5, true)
  graphics.fillStyle(HULL_COLORS.hazard, 1)
  fillBargeRect(graphics, layout, -4, 17, 8, 7, true)
}

// Navigation lights: red to port (left), green to starboard (right).
function drawNavLights (graphics, layout) {
  for (const [x, color] of [[-43, HULL_COLORS.red], [43, HULL_COLORS.green]]) {
    const p = bargePoint(layout, x, -94)
    graphics.fillStyle(color, 0.25)
    graphics.fillCircle(p.x, p.y, 5 * layout.scale)
    graphics.fillStyle(color, 1)
    graphics.fillCircle(p.x, p.y, 2 * layout.scale)
  }
}

function drawDockingCollar (graphics, layout) {
  const { leftHullX: L } = layout
  const { scale: s, innerX, halfHeight, frameHalfHeight, mouthLean, mateX, mateY } = layout.collar
  const tubeTop = mateY - halfHeight
  const tubeHeight = halfHeight * 2

  // Mounting plate on the hull.
  const plateHalf = halfHeight + (6 * s)
  graphics.fillStyle(HULL_COLORS.dark, 1)
  graphics.fillRect(L - (4 * s), mateY - plateHalf, 10 * s, plateHalf * 2)
  graphics.strokeRect(L - (4 * s), mateY - plateHalf, 10 * s, plateHalf * 2)

  // Tube, shaded underneath, with stiffening rings.
  graphics.fillStyle(HULL_COLORS.light, 1)
  graphics.fillRect(innerX, tubeTop, L - (4 * s) - innerX, tubeHeight)
  graphics.fillStyle(HULL_COLORS.base, 1)
  graphics.fillRect(innerX, mateY + (halfHeight * 0.2), L - (4 * s) - innerX, halfHeight * 0.8)
  graphics.strokeRect(innerX, tubeTop, L - (4 * s) - innerX, tubeHeight)

  const ringWidth = 3 * s
  const ringHalf = halfHeight + (2 * s)
  graphics.fillStyle(HULL_COLORS.dark, 1)
  for (let x = innerX + (10 * s); x < L - (10 * s); x += 14 * s) {
    graphics.fillRect(x, mateY - ringHalf, ringWidth, ringHalf * 2)
    graphics.strokeRect(x, mateY - ringHalf, ringWidth, ringHalf * 2)
  }

  // Mouth frame, its outer face angled to meet the ship's hull.
  const top = mateY - frameHalfHeight
  const bottom = mateY + frameHalfHeight
  const faceTopX = mateX - mouthLean
  const faceBottomX = mateX + mouthLean
  const frame = [
    { x: innerX, y: top },
    { x: faceTopX, y: top },
    { x: faceBottomX, y: bottom },
    { x: innerX, y: bottom }
  ]
  graphics.fillStyle(HULL_COLORS.seam, 1)
  graphics.fillPoints(frame, true)

  const stripe = 3 * s
  graphics.fillStyle(HULL_COLORS.hazard, 0.95)
  graphics.fillPoints([
    { x: faceTopX, y: top },
    { x: faceTopX + stripe, y: top },
    { x: faceBottomX + stripe, y: bottom },
    { x: faceBottomX, y: bottom }
  ], true)
  graphics.strokePoints(frame, true)

  graphics.fillStyle(HULL_COLORS.green, 1)
  graphics.fillCircle(innerX - (3 * s), top + (3 * s), 1.6 * s)
}

function drawMothershipHull (graphics, layout) {
  graphics.clear()
  graphics.lineStyle(getOutlineWidth(layout), HULL_COLORS.outline, 1)

  drawEngineBells(graphics, layout)
  drawMiningArms(graphics, layout)
  drawRadiatorFins(graphics, layout)
  drawHullBody(graphics, layout)
  drawHullPlating(graphics, layout)
  drawBow(graphics, layout)
  drawOreBays(graphics, layout)
  drawNavLights(graphics, layout)
  graphics.lineStyle(getOutlineWidth(layout), HULL_COLORS.outline, 1)
  drawDockingCollar(graphics, layout)
}

// Engine flames out of the stern bells; call each frame for the flicker.
// strength scales the flame length (the field mothership idles).
function drawMothershipThrusters (graphics, layout, strength = 1) {
  graphics.clear()
  const y = BARGE.bellBottom
  for (const x of BARGE.engineXs) {
    const length = (10 + (Math.random() * 5)) * strength
    graphics.fillStyle(0xf36b2b, 0.92)
    graphics.fillPoints(bargePoints(layout, [[x - 8, y], [x + 8, y], [x, y + length]]), true)
    graphics.fillStyle(0xffd36d, 0.92)
    graphics.fillPoints(bargePoints(layout, [[x - 5, y], [x + 5, y], [x, y + Math.max(2, length - 5)]]), true)
  }
}

export {
  BARGE,
  buildLevelMothershipLayout,
  buildLevelMothershipLayoutAroundDock,
  buildScreenMothershipLayout,
  drawMothershipHull,
  drawMothershipThrusters,
  getShipDockPosition,
  LEVEL_SHIP_SCALE,
  SHIP_EDGE_SLOPE,
  SHIP_MATE_LOCAL_X,
  SHIP_MATE_LOCAL_Y
}
