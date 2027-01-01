import { Phaser } from '../phaser.js'
import { preloadGameAssets, getPreloadAssetCount } from '../load/preload.js'
import { bindAudioLoadHandlers } from '../load/audioLoad.js'
import { getAudio, initAudioManager } from '../audio/AudioManager.js'
import { AUDIO_KEYS } from '../constants/audio.js'
import { createLoadingScreen } from '../ui/loadingScreen.js'
import { getActiveGamepad } from '../input/gamepad.js'
import {
  LOADING_MIN_DISPLAY_MS,
  LOADING_FADE_OUT_MS
} from '../constants/loading.js'

class BootScene extends Phaser.Scene {
  constructor () {
    super({
      key: 'boot',
      active: true
    })

    this.loadingUi = null
    this.loadStartedAt = 0
    this.loadedAssetCount = 0
    this.totalAssetCount = 0
    this.awaitingEnter = false
    this.enterGamepadWasDown = false
  }

  preload () {
    this.loadStartedAt = Date.now()
    this.loadedAssetCount = 0
    this.totalAssetCount = getPreloadAssetCount()

    this.loadingUi = createLoadingScreen(this, {
      totalAssets: this.totalAssetCount
    })
    this.loadingUi.setLoadedCount(0, this.totalAssetCount)

    const audio = initAudioManager(this.game)

    bindAudioLoadHandlers(this, audio)

    this.load.on('progress', (value) => {
      this.loadingUi?.setProgress(value)
    })

    this.load.on('filecomplete', () => {
      this.loadedAssetCount += 1
      this.loadingUi?.setLoadedCount(this.loadedAssetCount, this.totalAssetCount)
    })

    this.load.on('loaderror', (file) => {
      console.warn('[load] Missing asset:', file.key, file.url)
      this.loadedAssetCount += 1
      this.loadingUi?.setLoadedCount(this.loadedAssetCount, this.totalAssetCount)
    })

    preloadGameAssets(this)
  }

  create () {
    const audio = getAudio(this)
    audio.syncLoadedFromGame()
    audio.syncSettingsFromGameState()
    this.loadingUi?.setProgress(1)

    this.enterKeys = this.input.keyboard.addKeys({
      enter: Phaser.Input.Keyboard.KeyCodes.ENTER,
      space: Phaser.Input.Keyboard.KeyCodes.SPACE
    })

    const elapsed = Date.now() - this.loadStartedAt
    const delay = Math.max(0, LOADING_MIN_DISPLAY_MS - elapsed)

    this.time.delayedCall(delay, () => {
      this.showEnterGate()
    })
  }

  showEnterGate () {
    if (!this.loadingUi) {
      this.scene.start('mothership')
      return
    }

    this.awaitingEnter = true
    this.enterGamepadWasDown = false
    this.loadingUi.showEnterPrompt(() => {
      this.activateEnter()
    })
  }

  async activateEnter () {
    if (!this.awaitingEnter) {
      return
    }

    this.awaitingEnter = false
    const audio = getAudio(this)
    if (audio) {
      await audio.tryUnlockAudioContext()
      audio.playMusic(AUDIO_KEYS.MUSIC_MOTHERSHIP, { fadeMs: 800, scene: this })
    }
    this.finishBoot()
  }

  finishBoot () {
    if (!this.loadingUi) {
      this.scene.start('mothership')
      return
    }

    this.loadingUi.fadeOut(LOADING_FADE_OUT_MS, () => {
      this.loadingUi.destroy()
      this.loadingUi = null
      this.scene.start('mothership')
    })
  }

  update () {
    if (!this.awaitingEnter) {
      return
    }

    if (Phaser.Input.Keyboard.JustDown(this.enterKeys.enter) ||
        Phaser.Input.Keyboard.JustDown(this.enterKeys.space)) {
      this.activateEnter()
      return
    }

    const pad = getActiveGamepad(this)
    const actionDown = !!(pad?.A || pad?.X)
    if (actionDown && !this.enterGamepadWasDown) {
      this.activateEnter()
    }
    this.enterGamepadWasDown = actionDown
  }
}

export { BootScene }
