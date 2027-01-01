import { Phaser } from '../phaser.js'
import { createSimpleMenuButton, findMenuSelectionInDirection } from '../shop/menu.js'
import { getActiveGamepad, isGamepadPausePressed } from '../input/gamepad.js'
import {
  pollDirectionalMenuGamepad,
  pollDirectionalMenuGamepadAction
} from '../input/menuNavigation.js'
import { SPACE_BG_COLOR } from '../constants/theme.js'
import { getAudio } from '../audio/AudioManager.js'
import { AUDIO_KEYS } from '../constants/audio.js'
import {
  createAudioVolumeMenuControls,
  layoutAudioVolumeRows,
  tryAdjustAudioVolume,
  isVolumeMenuButton
} from '../ui/audioVolumeMenu.js'
import { uiTextStyle, uiBoldTextStyle } from '../ui/textStyle.js'
import { getViewSize } from '../ui/viewport.js'

export const pauseMethods = {
  createPauseMenu () {
    this.selectedPauseButtonIndex = 0
    this.pauseGamepadNavState = { holdMs: 0, lastDirection: null, actionWasDown: false }
    this.gamepadPauseWasDown = false

    const depth = 900
    this.pauseOverlay = this.add.rectangle(0, 0, 10, 10, SPACE_BG_COLOR, 0.74)
    this.pauseOverlay.setScrollFactor(0)
    this.pauseOverlay.setDepth(depth)

    this.pauseTitle = this.add.text(0, 0, 'PAUSED', uiBoldTextStyle(38, {
      color: '#dee3e7'
    }))
    this.pauseTitle.setOrigin(0.5)
    this.pauseTitle.setScrollFactor(0)
    this.pauseTitle.setDepth(depth + 1)

    this.pauseHint = this.add.text(0, 0, 'Left / Right adjusts volume  |  Esc / P / Start / Select to resume', uiTextStyle(14, {
      color: '#aeb9c6'
    }))
    this.pauseHint.setOrigin(0.5)
    this.pauseHint.setScrollFactor(0)
    this.pauseHint.setDepth(depth + 1)

    this.pauseAudioVolume = createAudioVolumeMenuControls(this, { depth, width: 300 })

    this.pauseBtnResume = createSimpleMenuButton(this, 0, 0, 'Resume', () => {
      this.setPaused(false)
    }, { width: 300 })

    for (const item of [this.pauseBtnResume]) {
      item.btn.setScrollFactor(0)
      item.text.setScrollFactor(0)
      item.shadow.setScrollFactor(0)
      item.btn.setDepth(depth + 2)
      item.text.setDepth(depth + 3)
      item.shadow.setDepth(depth + 1)
    }

    this.pauseMenuButtons = [
      ...this.pauseAudioVolume.buttons,
      this.pauseBtnResume.btn
    ]
    this.pauseMenuItems = [
      this.pauseOverlay,
      this.pauseTitle,
      this.pauseHint,
      ...this.pauseAudioVolume.menuItems,
      this.pauseBtnResume.shadow,
      this.pauseBtnResume.btn,
      this.pauseBtnResume.text
    ]

    this.pauseMenuKeys = this.input.keyboard.addKeys({
      up: Phaser.Input.Keyboard.KeyCodes.UP,
      down: Phaser.Input.Keyboard.KeyCodes.DOWN,
      left: Phaser.Input.Keyboard.KeyCodes.LEFT,
      right: Phaser.Input.Keyboard.KeyCodes.RIGHT,
      w: Phaser.Input.Keyboard.KeyCodes.W,
      a: Phaser.Input.Keyboard.KeyCodes.A,
      s: Phaser.Input.Keyboard.KeyCodes.S,
      d: Phaser.Input.Keyboard.KeyCodes.D,
      action: Phaser.Input.Keyboard.KeyCodes.ENTER,
      space: Phaser.Input.Keyboard.KeyCodes.SPACE
    })

    this.setPauseMenuVisible(false)
    this.layoutPauseMenu()
    this.applyPauseButtonSelection(this.pauseMenuButtons[this.selectedPauseButtonIndex], true)
  },

  layoutPauseMenu () {
    if (!this.pauseOverlay) {
      return
    }

    const width = getViewSize(this).width
    const height = getViewSize(this).height
    const cx = width / 2
    const cy = height / 2

    this.pauseOverlay.setPosition(cx, cy)
    this.pauseOverlay.setSize(width, height)
    this.pauseTitle.setPosition(cx, cy - 142)
    layoutAudioVolumeRows(this.pauseAudioVolume.rows, cx, cy - 58, 52)
    this.pauseBtnResume.btn.setPosition(cx, cy + 46)
    this.pauseBtnResume.text.setPosition(cx, cy + 46)
    this.pauseBtnResume.shadow.setPosition(cx + 2, cy + 49)
    this.pauseHint.setPosition(cx, cy + 112)
  },

  setPauseMenuVisible (visible) {
    for (const item of this.pauseMenuItems ?? []) {
      item.setVisible(visible)
    }

    if (visible) {
      this.pauseAudioVolume?.refreshLabels()
    }
  },

  applyPauseButtonSelection (btn, selected) {
    if (selected) {
      btn.setStrokeStyle(3, 0xd6ecff, 1)
      btn.setFillStyle(0x3f7b49)
      return
    }

    btn.setStrokeStyle(2, 0x3f7b49, 0.9)
    btn.setFillStyle(0x2b5e35)
  },

  movePauseSelectionDirection (direction) {
    const nextIndex = findMenuSelectionInDirection(
      this.pauseMenuButtons,
      this.selectedPauseButtonIndex,
      direction
    )

    if (nextIndex < 0 || nextIndex === this.selectedPauseButtonIndex) {
      return
    }

    this.applyPauseButtonSelection(this.pauseMenuButtons[this.selectedPauseButtonIndex], false)
    this.selectedPauseButtonIndex = nextIndex
    this.applyPauseButtonSelection(this.pauseMenuButtons[this.selectedPauseButtonIndex], true)
  },

  activatePauseSelection () {
    const selectedBtn = this.pauseMenuButtons[this.selectedPauseButtonIndex]

    if (isVolumeMenuButton(selectedBtn)) {
      return
    }

    this.setPaused(false)
  },

  pollPauseGamepad (delta, pad) {
    pollDirectionalMenuGamepad(delta, pad, this.pauseGamepadNavState, (direction) => {
      const selectedBtn = this.pauseMenuButtons[this.selectedPauseButtonIndex]
      if (tryAdjustAudioVolume(this, selectedBtn, direction)) {
        this.pauseAudioVolume?.refreshLabels()
        return
      }

      if (direction === 'left' || direction === 'right') {
        return
      }

      this.movePauseSelectionDirection(direction)
    })

    pollDirectionalMenuGamepadAction(pad, this.pauseGamepadNavState, () => {
      this.activatePauseSelection()
    })
  },

  updatePauseMenu (delta, pad) {
    if (Phaser.Input.Keyboard.JustDown(this.pauseMenuKeys.up) || Phaser.Input.Keyboard.JustDown(this.pauseMenuKeys.w)) {
      this.movePauseSelectionDirection('up')
    }
    if (Phaser.Input.Keyboard.JustDown(this.pauseMenuKeys.down) || Phaser.Input.Keyboard.JustDown(this.pauseMenuKeys.s)) {
      this.movePauseSelectionDirection('down')
    }
    if (Phaser.Input.Keyboard.JustDown(this.pauseMenuKeys.left) || Phaser.Input.Keyboard.JustDown(this.pauseMenuKeys.a)) {
      const selectedBtn = this.pauseMenuButtons[this.selectedPauseButtonIndex]
      if (tryAdjustAudioVolume(this, selectedBtn, 'left')) {
        this.pauseAudioVolume?.refreshLabels()
        return
      }
    }
    if (Phaser.Input.Keyboard.JustDown(this.pauseMenuKeys.right) || Phaser.Input.Keyboard.JustDown(this.pauseMenuKeys.d)) {
      const selectedBtn = this.pauseMenuButtons[this.selectedPauseButtonIndex]
      if (tryAdjustAudioVolume(this, selectedBtn, 'right')) {
        this.pauseAudioVolume?.refreshLabels()
        return
      }
    }
    if (Phaser.Input.Keyboard.JustDown(this.pauseMenuKeys.action) || Phaser.Input.Keyboard.JustDown(this.pauseMenuKeys.space)) {
      this.activatePauseSelection()
    }

    this.pollPauseGamepad(delta, pad)
  },

  setPaused (paused) {
    if (this.isReturningToMothership || this.isShipDestroying || this.isPaused === paused) {
      return
    }

    this.isPaused = paused
    this.setPauseMenuVisible(paused)

    if (paused) {
      getAudio(this)?.playSfx(AUDIO_KEYS.UI_PAUSE_OPEN)
      getAudio(this)?.pauseMusicAndLoops()
      this.physics.world.pause()
      this.tweens.pauseAll()
      for (const btn of this.pauseMenuButtons) {
        this.applyPauseButtonSelection(btn, false)
      }
      this.selectedPauseButtonIndex = 0
      this.applyPauseButtonSelection(this.pauseMenuButtons[this.selectedPauseButtonIndex], true)
      const pad = getActiveGamepad(this)
      this.gamepadPauseWasDown = isGamepadPausePressed(pad)
      return
    }

    getAudio(this)?.playSfx(AUDIO_KEYS.UI_PAUSE_CLOSE)
    getAudio(this)?.resumeMusicAndLoops()
    this.physics.world.resume()
    this.tweens.resumeAll()
  },

  togglePause () {
    if (this.isReturningToMothership || this.isShipDestroying) {
      return
    }

    this.setPaused(!this.isPaused)
  }
}
