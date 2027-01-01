import { RESOURCE_COLORS } from '../constants/resources.js'
import {
  MEDIUM_RADIUS,
  SMALL_ASTEROID_RADIUS_MAX,
  LARGE_RADIUS
} from '../constants/asteroids.js'

function getRandomAsteroidResourceType () {
  const roll = Math.random()
  if (roll < 0.38) {
    return 'iron'
  }

  if (roll < 0.9) {
    return 'helium3'
  }

  return 'crystal'
}

function shadeHexColor (hexColor, factor) {
  const clamp255 = (value) => Math.max(0, Math.min(255, Math.round(value)))
  const r = (hexColor >> 16) & 0xff
  const g = (hexColor >> 8) & 0xff
  const b = hexColor & 0xff

  const shadeChannel = (channel) => {
    if (factor >= 1) {
      return clamp255(channel + ((255 - channel) * (factor - 1)))
    }

    return clamp255(channel * factor)
  }

  const sr = shadeChannel(r)
  const sg = shadeChannel(g)
  const sb = shadeChannel(b)

  return ((sr << 16) | (sg << 8) | sb) >>> 0
}

function getAsteroidColorsForResource (resourceType) {
  const key = RESOURCE_COLORS[resourceType] ? resourceType : 'iron'
  const resourceColor = RESOURCE_COLORS[key]

  return {
    base: shadeHexColor(resourceColor, 0.92),
    edge: shadeHexColor(resourceColor, 0.42),
    crater: shadeHexColor(resourceColor, 1.3)
  }
}

const UNIDENTIFIED_ASTEROID_COLORS = {
  base: 0x636970,
  edge: 0x42464c,
  crater: 0x7a8088
}

const ASTEROID_WOBBLE_MIN = 0.78
const ASTEROID_WOBBLE_AMPLITUDE = 0.42

function getAsteroidPointCount (radius) {
  return radius >= LARGE_RADIUS ? 12 : 9
}

function getAsteroidWobble (pointIndex, seedOffset = 0) {
  return ASTEROID_WOBBLE_MIN + (Math.abs(Math.sin((pointIndex + 1 + seedOffset) * 1.9)) * ASTEROID_WOBBLE_AMPLITUDE)
}

function getAsteroidOutlinePoints (x, y, radius, seedOffset = 0) {
  const pointCount = getAsteroidPointCount(radius)
  const points = []

  for (let i = 0; i < pointCount; i++) {
    const angle = ((Math.PI * 2) / pointCount) * i
    const wobble = getAsteroidWobble(i, seedOffset)
    points.push({
      x: x + (Math.cos(angle) * radius * wobble),
      y: y + (Math.sin(angle) * radius * wobble)
    })
  }

  return points
}

function getAsteroidHullRadius (radius, seedOffset = 0) {
  if (radius <= 0) {
    return 0
  }

  let hullRadius = 0

  for (const point of getAsteroidOutlinePoints(0, 0, radius, seedOffset)) {
    const dist = Math.hypot(point.x, point.y)
    if (dist > hullRadius) {
      hullRadius = dist
    }
  }

  return hullRadius
}

function getAsteroidMaxHullRadius (radius) {
  if (radius <= 0) {
    return 0
  }

  return radius * (ASTEROID_WOBBLE_MIN + ASTEROID_WOBBLE_AMPLITUDE)
}

function getAsteroidInteractionRadius (asteroid) {
  if (!asteroid) {
    return 0
  }

  if (typeof asteroid.hullRadius === 'number' && asteroid.hullRadius > 0) {
    return asteroid.hullRadius
  }

  return getAsteroidHullRadius(asteroid.radius ?? 0, asteroid.seedOffset ?? 0)
}

function getAsteroidMineralCapacity (radius, isHazard, isFragment) {
  if (isHazard || isFragment || radius <= SMALL_ASTEROID_RADIUS_MAX) {
    return 0
  }

  const scaled = radius * 0.38

  if (radius >= LARGE_RADIUS) {
    return Math.max(10, Math.round(scaled * 1.35))
  }

  if (radius >= MEDIUM_RADIUS) {
    return Math.max(4, Math.round(scaled))
  }

  return Math.max(2, Math.round(scaled * 0.85))
}

// Deterministic 0-1 value from an asteroid's seed, so its look is stable.
function seededUnit (seedOffset, index, salt) {
  const v = Math.sin((seedOffset * 12.9898) + (index * 78.233) + (salt * 37.719)) * 43758.5453
  return v - Math.floor(v)
}

/**
 * Crater layout for an asteroid: 2 to 4 craters (1 to 2 when small), placed
 * from its seed so they differ between asteroids but never change.
 * Positions and radii are fractions of the asteroid radius.
 */
function getAsteroidCraters (radius, seedOffset = 0) {
  const isSmall = radius <= SMALL_ASTEROID_RADIUS_MAX
  const count = (isSmall ? 1 : 2) + Math.floor(seededUnit(seedOffset, 0, 1) * (isSmall ? 2 : 3))
  const craters = []

  for (let i = 0; i < count; i++) {
    const angle = seededUnit(seedOffset, i, 2) * Math.PI * 2
    const dist = 0.1 + (seededUnit(seedOffset, i, 3) * 0.38)
    craters.push({
      x: Math.cos(angle) * dist,
      y: Math.sin(angle) * dist,
      r: 0.1 + (seededUnit(seedOffset, i, 4) * 0.13)
    })
  }

  return craters
}

function blendChannel (a, b, shift, t) {
  const from = (a >> shift) & 0xff
  const to = (b >> shift) & 0xff

  return Math.round(from + ((to - from) * t)) << shift
}

/**
 * Colours part way (t from 0 to 1) between two asteroid palettes, for fading
 * an asteroid from one look to another. Keys only one palette has are taken
 * as they are.
 */
function blendAsteroidColors (from, to, t) {
  const amount = Math.max(0, Math.min(1, t))
  const blended = { ...from, ...to }

  for (const key of Object.keys(blended)) {
    const a = from?.[key]
    const b = to?.[key]

    if (typeof a === 'number' && typeof b === 'number') {
      blended[key] = (blendChannel(a, b, 16, amount) | blendChannel(a, b, 8, amount) | blendChannel(a, b, 0, amount)) >>> 0
    }
  }

  return blended
}

/**
 * Draws a shaded asteroid, lit from the top left: a lighter facet towards the
 * light, a dark rim, and seeded craters with a lit lower-right lip.
 */
function drawAsteroid (graphics, x, y, radius, colors, seedOffset = 0) {
  const points = getAsteroidOutlinePoints(x, y, radius, seedOffset)
  const highlight = colors.highlight ?? shadeHexColor(colors.base, 1.18)
  const craterFloor = colors.craterFloor ?? shadeHexColor(colors.base, 0.7)
  const craterLip = colors.craterLip ?? shadeHexColor(colors.base, 1.25)

  graphics.fillStyle(colors.base, 1)
  graphics.fillPoints(points, true)

  // Lit facet: the outline shrunk towards the top-left.
  const lit = points.map((p) => ({
    x: x + ((p.x - x) * 0.7) - (radius * 0.12),
    y: y + ((p.y - y) * 0.7) - (radius * 0.12)
  }))
  graphics.fillStyle(highlight, 0.35)
  graphics.fillPoints(lit, true)

  for (const crater of getAsteroidCraters(radius, seedOffset)) {
    const cx = x + (crater.x * radius)
    const cy = y + (crater.y * radius)
    const cr = crater.r * radius
    graphics.fillStyle(craterLip, 0.7)
    graphics.fillCircle(cx + (cr * 0.18), cy + (cr * 0.18), cr)
    graphics.fillStyle(craterFloor, 0.95)
    graphics.fillCircle(cx, cy, cr)
  }

  graphics.lineStyle(2.5, colors.edge, 1)
  graphics.strokePoints(points, true)
}

export {
  ASTEROID_WOBBLE_MIN,
  ASTEROID_WOBBLE_AMPLITUDE,
  getRandomAsteroidResourceType,
  shadeHexColor,
  getAsteroidColorsForResource,
  UNIDENTIFIED_ASTEROID_COLORS,
  getAsteroidPointCount,
  getAsteroidWobble,
  getAsteroidOutlinePoints,
  getAsteroidHullRadius,
  getAsteroidMaxHullRadius,
  getAsteroidInteractionRadius,
  getAsteroidMineralCapacity,
  getAsteroidCraters,
  blendAsteroidColors,
  drawAsteroid
}
