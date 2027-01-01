const TECH_TREE_ORIGIN_X = 138
const TECH_TREE_ORIGIN_Y = 188
const TECH_TREE_COL_WIDTH = 274
const TECH_TREE_ROW_HEIGHT = 92
// On short screens rows inside a category close up by up to this much (the
// row starting a category keeps its full height, for the category label).
const TECH_TREE_ROW_COMPACT_MAX = 18
const TECH_TREE_CATEGORY_GAP_ROWS = 0
const TECH_TREE_CATEGORY_LABEL_X = 10
const TECH_TREE_SHOP_BUTTON_HEIGHT = 64
const TECH_TREE_SHOP_BUTTON_WIDTH = 235
const TECH_TREE_CATEGORY_LABEL_FONT_SIZE = 16
const TECH_TREE_CATEGORY_LABEL_GAP = 12
const TECH_TREE_CATEGORY_DIVIDER_COLOR = 0x9aa8b5
const TECH_TREE_CATEGORY_DIVIDER_ALPHA = 0.55
const TECH_TREE_CATEGORY_DIVIDER_WIDTH = 2

const TECH_TREE_CATEGORIES = [
  { id: 'survey', label: 'Survey', row: 0 },
  { id: 'hullIntegrity', label: 'Hull Integrity', row: 1 },
  { id: 'drilling', label: 'Drilling', row: 4 },
  { id: 'power', label: 'Power', row: 6 }
]

const TECH_TREE_EDGES = [
  { from: 'scanner', to: 'endGirder' },
  { from: 'health', to: 'repair' },
  { from: 'health', to: 'nanobots' },
  { from: 'health', to: 'cargo' },
  { from: 'drill', to: 'drillYield' },
  { from: 'drill', to: 'pulseLaser' },
  { from: 'speed', to: 'fuel' },
  { from: 'speed', to: 'grapple' },
  { from: 'speed', to: 'tractor' },
  { from: 'speed', to: 'battery' },
  { from: 'battery', to: 'supercap' },
  { from: 'tractor', to: 'explosive' }
]

const TECH_TREE_LAYOUT = {
  scanner: { col: 0, row: 0 },
  endGirder: { col: 1, row: 0 },
  health: { col: 0, row: 1 },
  repair: { col: 1, row: 1 },
  nanobots: { col: 1, row: 2 },
  cargo: { col: 1, row: 3 },
  drill: { col: 0, row: 4 },
  drillYield: { col: 1, row: 4 },
  pulseLaser: { col: 1, row: 5 },
  speed: { col: 0, row: 6 },
  fuel: { col: 1, row: 6 },
  battery: { col: 2, row: 6 },
  supercap: { col: 3, row: 6 },
  grapple: { col: 1, row: 7 },
  tractor: { col: 2, row: 7 },
  explosive: { col: 3, row: 7 }
}

function getTechTreeRightEdge () {
  const maxCol = Math.max(...Object.values(TECH_TREE_LAYOUT).map((node) => node.col))

  return TECH_TREE_ORIGIN_X + (maxCol * TECH_TREE_COL_WIDTH) + (TECH_TREE_SHOP_BUTTON_WIDTH / 2)
}

function isTechTreeCategoryRow (row) {
  return TECH_TREE_CATEGORIES.some((category) => category.row === row)
}

/**
 * Centre y of a tech tree row. compact (0 to 1) closes up the rows inside a
 * category, for short screens.
 */
function getTechTreeRowY (row, compact = 0) {
  let y = TECH_TREE_ORIGIN_Y

  for (let r = 1; r <= row; r++) {
    y += isTechTreeCategoryRow(r)
      ? TECH_TREE_ROW_HEIGHT
      : TECH_TREE_ROW_HEIGHT - (TECH_TREE_ROW_COMPACT_MAX * compact)
  }

  return y
}

function getTechTreeCategoryLabelPosition (category, compact = 0) {
  const firstNodeY = getTechTreeRowY(category.row, compact)
  const firstNodeTop = firstNodeY - (TECH_TREE_SHOP_BUTTON_HEIGHT / 2)

  return {
    x: TECH_TREE_CATEGORY_LABEL_X,
    y: firstNodeTop - TECH_TREE_CATEGORY_LABEL_GAP - TECH_TREE_CATEGORY_LABEL_FONT_SIZE
  }
}

function getTechTreeCategoryDividerSegments (compact = 0) {
  const rightX = getTechTreeRightEdge()
  const leftX = TECH_TREE_CATEGORY_LABEL_X

  return TECH_TREE_CATEGORIES.slice(1).map((category) => ({
    y: getTechTreeRowY(category.row, compact) - (TECH_TREE_ROW_HEIGHT / 2) + 5,
    leftX,
    rightX
  }))
}

export {
  TECH_TREE_ORIGIN_X,
  TECH_TREE_ORIGIN_Y,
  TECH_TREE_COL_WIDTH,
  TECH_TREE_ROW_HEIGHT,
  TECH_TREE_CATEGORY_GAP_ROWS,
  TECH_TREE_CATEGORY_LABEL_X,
  TECH_TREE_SHOP_BUTTON_HEIGHT,
  TECH_TREE_SHOP_BUTTON_WIDTH,
  TECH_TREE_CATEGORY_LABEL_GAP,
  TECH_TREE_CATEGORY_DIVIDER_COLOR,
  TECH_TREE_CATEGORY_DIVIDER_ALPHA,
  TECH_TREE_CATEGORY_DIVIDER_WIDTH,
  TECH_TREE_CATEGORIES,
  TECH_TREE_EDGES,
  TECH_TREE_LAYOUT,
  TECH_TREE_ROW_COMPACT_MAX,
  getTechTreeRowY,
  getTechTreeCategoryLabelPosition,
  getTechTreeCategoryDividerSegments,
  getTechTreeRightEdge
}
