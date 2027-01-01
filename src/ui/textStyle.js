import { UI_FONT_FAMILY, UI_FONT_WEIGHT_BOLD } from '../constants/theme.js'
import { getRenderScale } from './viewport.js'

/**
 * A Phaser text style in the UI font, rasterised at the screen's pixel
 * density so it stays sharp when the camera zooms for high-DPI screens.
 */
function uiTextStyle (fontSize, overrides = {}) {
  return { fontFamily: UI_FONT_FAMILY, fontSize, resolution: getRenderScale(), ...overrides }
}

/** As uiTextStyle, in the semibold weight, for titles and emphasis. */
function uiBoldTextStyle (fontSize, overrides = {}) {
  return uiTextStyle(fontSize, { fontStyle: UI_FONT_WEIGHT_BOLD, ...overrides })
}

export { uiTextStyle, uiBoldTextStyle }
