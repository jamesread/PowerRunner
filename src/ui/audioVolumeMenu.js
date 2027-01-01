import { Phaser } from '../phaser.js'
import { createSimpleMenuButton } from '../shop/menu.js'
import { getAudio } from '../audio/AudioManager.js'
import { AUDIO_KEYS, AUDIO_DEFAULTS } from '../constants/audio.js'

const AUDIO_VOLUME_STEP = 0.05

function formatVolumeLabel (prefix, value) {
  const percent = Math.round(Phaser.Math.Clamp(value, 0, 1) * 100)
  return `${prefix}: ${percent}%`
}

function createAudioVolumeMenuControls (scene, options = {}) {
  const width = options.width ?? 300
  const depth = options.depth ?? 10

  const musicRow = createSimpleMenuButton(scene, 0, 0, 'Music Volume', () => {}, { width })
  const sfxRow = createSimpleMenuButton(scene, 0, 0, 'SFX Volume', () => {}, { width })

  for (const row of [musicRow, sfxRow]) {
    row.btn.isVolumeRow = true
    row.btn.setScrollFactor(0)
    row.text.setScrollFactor(0)
    row.shadow.setScrollFactor(0)
    row.btn.setDepth(depth + 2)
    row.text.setDepth(depth + 3)
    row.shadow.setDepth(depth + 1)
  }

  musicRow.btn.volumeKind = 'music'
  sfxRow.btn.volumeKind = 'sfx'

  const rows = [musicRow, sfxRow]

  const refreshLabels = () => {
    const audio = getAudio(scene)
    audio?.syncSettingsFromGameState()

    const musicVolume = window.gameState?.musicVolume ?? AUDIO_DEFAULTS.musicVolume
    const sfxVolume = window.gameState?.sfxVolume ?? AUDIO_DEFAULTS.sfxVolume

    musicRow.text.setText(formatVolumeLabel('Music Volume', musicVolume))
    sfxRow.text.setText(formatVolumeLabel('SFX Volume', sfxVolume))
  }

  refreshLabels()

  return {
    rows,
    buttons: rows.map((row) => row.btn),
    menuItems: rows.flatMap((row) => [row.shadow, row.btn, row.text]),
    refreshLabels
  }
}

function layoutAudioVolumeRows (rows, cx, startY, rowGap = 52) {
  for (let index = 0; index < rows.length; index++) {
    const row = rows[index]
    const y = startY + (index * rowGap)

    row.btn.setPosition(cx, y)
    row.text.setPosition(cx, y)
    row.shadow.setPosition(cx + 2, y + 3)
  }
}

function tryAdjustAudioVolume (scene, button, direction) {
  if ((direction !== 'left' && direction !== 'right') || !button?.volumeKind) {
    return false
  }

  const audio = getAudio(scene)
  if (!audio) {
    return false
  }

  const delta = direction === 'left' ? -AUDIO_VOLUME_STEP : AUDIO_VOLUME_STEP
  audio.adjustVolume(button.volumeKind, delta)
  audio.playSfx(AUDIO_KEYS.UI_SELECT)
  return true
}

function isVolumeMenuButton (button) {
  return !!button?.volumeKind
}

export {
  AUDIO_VOLUME_STEP,
  formatVolumeLabel,
  createAudioVolumeMenuControls,
  layoutAudioVolumeRows,
  tryAdjustAudioVolume,
  isVolumeMenuButton
}
