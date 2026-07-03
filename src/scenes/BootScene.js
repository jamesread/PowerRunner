import { Phaser } from '../phaser.js'
import { preloadAudio } from '../audio/loader.js'
import { getAudio, initAudioManager } from '../audio/AudioManager.js'

class BootScene extends Phaser.Scene {
  constructor () {
    super({
      key: 'boot',
      active: true
    })
  }

  preload () {
    const audio = initAudioManager(this.game)

    this.load.on('filecomplete-audio', (key) => {
      audio.markLoaded(key)
    })

    this.load.on('loaderror', (file) => {
      console.warn('[audio] Missing asset:', file.key, file.url)
    })

    preloadAudio(this)
  }

  create () {
    getAudio(this).syncSettingsFromGameState()
    this.scene.start('mothership')
  }
}

export { BootScene }
