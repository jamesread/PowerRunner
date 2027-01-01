import { UI_FONT_FAMILY, UI_FONT_WEIGHT_BOLD } from '../constants/theme.js'

/** A Phaser text style in the UI font. */
function uiTextStyle (fontSize, overrides = {}) {
  return { fontFamily: UI_FONT_FAMILY, fontSize, ...overrides }
}

/** As uiTextStyle, in the semibold weight, for titles and emphasis. */
function uiBoldTextStyle (fontSize, overrides = {}) {
  return uiTextStyle(fontSize, { fontStyle: UI_FONT_WEIGHT_BOLD, ...overrides })
}

export { uiTextStyle, uiBoldTextStyle }
