import {
  TECH_TREE_CATEGORIES,
  TECH_TREE_LAYOUT,
  TECH_TREE_SHOP_BUTTON_WIDTH,
  TECH_TREE_SHOP_BUTTON_HEIGHT,
  getTechTreeCategoryLabelPosition
} from '../constants/techTree.js'
import { getTechTreeNodePosition } from './menu.js'

// The tech tree is laid out at a natural size, then shrunk towards its
// top-left corner to fit short or narrow screens. Scales below this get hard
// to read, so a tiny window keeps this scale and lets the tree overlap.
const TECH_TREE_MIN_SCALE = 0.6
const TECH_TREE_SCALE_STEP = 0.02
// Room left between the tree and other buttons or the screen edge.
const TECH_TREE_FIT_PADDING = 8
// The button shadow sits this far below and right of the button.
const TECH_TREE_SHADOW_OFFSET = 3

// The tree shrinks towards the top-left of its first category label.
function getTechTreeAnchor () {
  const label = getTechTreeCategoryLabelPosition(TECH_TREE_CATEGORIES[0])

  return { x: label.x, y: label.y }
}

function scaleTechTreePoint (point, scale, anchor = getTechTreeAnchor()) {
  return {
    x: anchor.x + ((point.x - anchor.x) * scale),
    y: anchor.y + ((point.y - anchor.y) * scale)
  }
}

// Screen rectangle of each tech tree button (shadow included) at a scale
// and row compaction.
function getTechTreeNodeRects (scale, compact = 0, anchor = getTechTreeAnchor()) {
  const width = TECH_TREE_SHOP_BUTTON_WIDTH * scale
  const height = TECH_TREE_SHOP_BUTTON_HEIGHT * scale
  const shadow = TECH_TREE_SHADOW_OFFSET * scale

  return Object.keys(TECH_TREE_LAYOUT).map((techId) => {
    const center = scaleTechTreePoint(getTechTreeNodePosition(techId, compact), scale, anchor)

    return {
      techId,
      left: center.x - (width / 2),
      top: center.y - (height / 2),
      right: center.x + (width / 2) + shadow,
      bottom: center.y + (height / 2) + shadow
    }
  })
}

function rectsOverlap (a, b, padding) {
  return a.left < b.right + padding &&
    a.right > b.left - padding &&
    a.top < b.bottom + padding &&
    a.bottom > b.top - padding
}

// Layouts to try, best first: full size with rows closing up, then shrinking.
function getTechTreeFitCandidates () {
  const candidates = []

  for (let compact = 0; compact <= 1; compact += 0.25) {
    candidates.push({ scale: 1, compact })
  }

  const steps = Math.round((1 - TECH_TREE_MIN_SCALE) / TECH_TREE_SCALE_STEP)
  for (let step = 1; step <= steps; step++) {
    candidates.push({ scale: Math.round((1 - (step * TECH_TREE_SCALE_STEP)) * 100) / 100, compact: 1 })
  }

  return candidates
}

/**
 * Largest layout ({ scale, compact }) at which every tech tree button stays
 * inside the screen (right, bottom) and clear of the obstacle rectangles
 * ({ left, top, right, bottom }), such as the Options and Undock buttons.
 * Rows close up first; the buttons only shrink once they cannot.
 */
function fitTechTreeLayout ({ right, bottom, obstacles = [] }) {
  const padding = TECH_TREE_FIT_PADDING

  for (const candidate of getTechTreeFitCandidates()) {
    const fits = getTechTreeNodeRects(candidate.scale, candidate.compact).every((rect) =>
      rect.right <= right - padding &&
      rect.bottom <= bottom - padding &&
      !obstacles.some((obstacle) => rectsOverlap(rect, obstacle, padding))
    )

    if (fits) {
      return candidate
    }
  }

  return { scale: TECH_TREE_MIN_SCALE, compact: 1 }
}

export {
  TECH_TREE_MIN_SCALE,
  getTechTreeAnchor,
  scaleTechTreePoint,
  getTechTreeNodeRects,
  fitTechTreeLayout
}
