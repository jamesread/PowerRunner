const SPACE_BG_COLOR = 0x05070d
const SPACE_ACCENT_COLOR = 0xdee3e7
const GAMEPAD_DEAD_ZONE = 0.35
const GAMEPAD_MENU_REPEAT_MS = 180

// UI font (bundled in res/fonts, loaded before the game starts).
const UI_FONT_NAME = 'Exo 2'
const UI_FONT_FAMILY = `'${UI_FONT_NAME}', sans-serif`
const UI_FONT_WEIGHT_REGULAR = '400'
const UI_FONT_WEIGHT_BOLD = '600'

// Camera shake stays subtle: these are the ceilings for any single shake.
const FX_SHAKE_MAX_INTENSITY = 0.004
const FX_SHAKE_MAX_MS = 150

// HUD box layout: distance from the screen edge, and gaps between boxes.
const HUD_MARGIN = 10
const HUD_ROW_GAP = 6
const HUD_COLUMN_GAP = 16
const HUD_RIGHT_COLUMN_MIN_WIDTH = 160

// HUD panels: dark translucent boxes with a thin accent border.
const HUD_PANEL_COLOR = 0x0f1720
const HUD_PANEL_ALPHA = 0.82
const HUD_PANEL_BORDER_COLOR = 0x4f6a85
const HUD_PANEL_BORDER_ALPHA = 0.9
const HUD_TEXT_COLOR = '#e6edf3'
const HUD_TEXT_STROKE_COLOR = '#0f1720'

// HUD gauges (hull, fuel, battery): a thin fill bar along the box bottom.
const HUD_METER_HEIGHT = 3
const HUD_METER_GAP = 3
const HUD_HULL_COLOR = 0x6fcf97
const HUD_FUEL_COLOR = 0xe8a84a
const HUD_BATTERY_COLOR = 0x5aa9e6
const HUD_WARNING_COLOR = 0xf0b43c
const HUD_DANGER_COLOR = 0xff5a5a

export {
  FX_SHAKE_MAX_INTENSITY,
  FX_SHAKE_MAX_MS,
  UI_FONT_NAME,
  UI_FONT_FAMILY,
  UI_FONT_WEIGHT_REGULAR,
  UI_FONT_WEIGHT_BOLD,
  SPACE_BG_COLOR,
  SPACE_ACCENT_COLOR,
  GAMEPAD_DEAD_ZONE,
  GAMEPAD_MENU_REPEAT_MS,
  HUD_MARGIN,
  HUD_ROW_GAP,
  HUD_COLUMN_GAP,
  HUD_RIGHT_COLUMN_MIN_WIDTH,
  HUD_PANEL_COLOR,
  HUD_PANEL_ALPHA,
  HUD_PANEL_BORDER_COLOR,
  HUD_PANEL_BORDER_ALPHA,
  HUD_TEXT_COLOR,
  HUD_TEXT_STROKE_COLOR,
  HUD_METER_HEIGHT,
  HUD_METER_GAP,
  HUD_HULL_COLOR,
  HUD_FUEL_COLOR,
  HUD_BATTERY_COLOR,
  HUD_WARNING_COLOR,
  HUD_DANGER_COLOR
}
