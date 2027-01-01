const TECH_TREE_ORIGIN_X = 138
const TECH_TREE_ORIGIN_Y = 188
const TECH_TREE_COL_WIDTH = 274
const TECH_TREE_ROW_HEIGHT = 92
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
  { id: 'hullIntegrity', label: 'Hull Integrity', row: 2 },
  { id: 'drilling', label: 'Drilling', row: 5 },
  { id: 'power', label: 'Power', row: 7 }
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
  health: { col: 0, row: 2 },
  repair: { col: 1, row: 2 },
  nanobots: { col: 1, row: 3 },
  cargo: { col: 1, row: 4 },
  drill: { col: 0, row: 5 },
  drillYield: { col: 1, row: 5 },
  pulseLaser: { col: 1, row: 6 },
  speed: { col: 0, row: 7 },
  fuel: { col: 1, row: 7 },
  battery: { col: 2, row: 7 },
  supercap: { col: 3, row: 7 },
  grapple: { col: 1, row: 8 },
  tractor: { col: 2, row: 8 },
  explosive: { col: 3, row: 8 }
}

function getTechTreeRightEdge () {
  const maxCol = Math.max(...Object.values(TECH_TREE_LAYOUT).map((node) => node.col))

  return TECH_TREE_ORIGIN_X + (maxCol * TECH_TREE_COL_WIDTH) + (TECH_TREE_SHOP_BUTTON_WIDTH / 2)
}

function getTechTreeCategoryLabelPosition (category) {
  const firstNodeY = TECH_TREE_ORIGIN_Y + (category.row * TECH_TREE_ROW_HEIGHT)
  const firstNodeTop = firstNodeY - (TECH_TREE_SHOP_BUTTON_HEIGHT / 2)

  return {
    x: TECH_TREE_CATEGORY_LABEL_X,
    y: firstNodeTop - TECH_TREE_CATEGORY_LABEL_GAP - TECH_TREE_CATEGORY_LABEL_FONT_SIZE
  }
}

function getTechTreeCategoryDividerSegments () {
  const rightX = getTechTreeRightEdge()
  const leftX = TECH_TREE_CATEGORY_LABEL_X

  return TECH_TREE_CATEGORIES.slice(1).map((category) => ({
    y: TECH_TREE_ORIGIN_Y + ((category.row - 0.5) * TECH_TREE_ROW_HEIGHT) + 5,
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
  getTechTreeCategoryLabelPosition,
  getTechTreeCategoryDividerSegments,
  getTechTreeRightEdge
}
