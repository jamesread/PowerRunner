import '../../res/fonts/fonts.css'
import { UI_FONT_NAME, UI_FONT_WEIGHT_REGULAR, UI_FONT_WEIGHT_BOLD } from '../constants/theme.js'

const FONT_LOAD_TIMEOUT_MS = 3000

/**
 * Resolves once the UI font is ready, so Phaser never draws text in the
 * fallback font first (canvas text is not redrawn when a font arrives).
 * Gives up after a timeout, and the game starts with the fallback font.
 */
function loadUiFonts () {
  if (typeof document === 'undefined' || !document.fonts?.load) {
    return Promise.resolve()
  }

  const loads = [UI_FONT_WEIGHT_REGULAR, UI_FONT_WEIGHT_BOLD]
    .map((weight) => document.fonts.load(`${weight} 16px '${UI_FONT_NAME}'`))
  const timeout = new Promise((resolve) => setTimeout(resolve, FONT_LOAD_TIMEOUT_MS))

  return Promise.race([Promise.all(loads), timeout]).catch(() => {})
}

export { loadUiFonts }
