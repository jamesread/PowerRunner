import {
  AUDIO_KEYS,
  AUDIO_MANIFEST,
  AUDIO_DEFAULTS,
  HAZARD_MUSIC_FUEL_RATIO,
  HAZARD_MUSIC_HULL_RATIO
} from '../constants/audio.js'

export class AudioManager {
  constructor (game) {
    this.game = game
    this.loadedKeys = new Set()
    this.loops = new Map()
    this.activeMusic = null
    this.activeMusicKey = null
    this.musicPaused = false
    this.loopsPaused = false
    this.hazardMusicActive = false
    this.settings = { ...AUDIO_DEFAULTS }
    this.syncSettingsFromGameState()
  }

  syncSettingsFromGameState () {
    const state = window.gameState
    if (!state) {
      return
    }

    this.settings.musicVolume = typeof state.musicVolume === 'number'
      ? state.musicVolume
      : AUDIO_DEFAULTS.musicVolume
    this.settings.sfxVolume = typeof state.sfxVolume === 'number'
      ? state.sfxVolume
      : AUDIO_DEFAULTS.sfxVolume
    this.settings.musicEnabled = state.musicEnabled !== false
    this.settings.sfxEnabled = state.sfxEnabled !== false
  }

  persistSettingsToGameState () {
    if (!window.gameState) {
      return
    }

    window.gameState.musicVolume = this.settings.musicVolume
    window.gameState.sfxVolume = this.settings.sfxVolume
    window.gameState.musicEnabled = this.settings.musicEnabled
    window.gameState.sfxEnabled = this.settings.sfxEnabled
  }

  markLoaded (key) {
    this.loadedKeys.add(key)
  }

  isLoaded (key) {
    return this.loadedKeys.has(key)
  }

  getActiveScene () {
    const scenes = this.game.scene.getScenes(true)
    return scenes.find((scene) => scene.sound) ?? this.game.scene.getScene('boot')
  }

  getMusicVolume (baseVolume = 1) {
    if (!this.settings.musicEnabled) {
      return 0
    }

    return (this.settings.musicVolume ?? AUDIO_DEFAULTS.musicVolume) * baseVolume
  }

  getSfxVolume (baseVolume = 1) {
    if (!this.settings.sfxEnabled) {
      return 0
    }

    return (this.settings.sfxVolume ?? AUDIO_DEFAULTS.sfxVolume) * baseVolume
  }

  playSfx (key, options = {}) {
    if (!this.isLoaded(key)) {
      return null
    }

    const scene = this.getActiveScene()
    if (!scene?.sound) {
      return null
    }

    const entry = AUDIO_MANIFEST[key] ?? {}
    const volume = this.getSfxVolume((options.volume ?? entry.volume ?? 1))

    if (volume <= 0) {
      return null
    }

    return scene.sound.play(key, {
      volume,
      rate: options.rate ?? 1,
      detune: options.detune ?? 0
    })
  }

  setLoop (key, active, options = {}) {
    if (active) {
      this.startLoop(key, options)
    } else {
      this.stopLoop(key)
    }
  }

  startLoop (key, options = {}) {
    if (!this.isLoaded(key)) {
      return null
    }

    const existing = this.loops.get(key)
    if (existing?.isPlaying) {
      return existing
    }

    const scene = this.getActiveScene()
    if (!scene?.sound) {
      return null
    }

    const entry = AUDIO_MANIFEST[key] ?? {}
    const volume = this.getSfxVolume((options.volume ?? entry.volume ?? 1))

    if (volume <= 0) {
      this.stopLoop(key)
      return null
    }

    this.stopLoop(key)

    const sound = scene.sound.add(key, {
      loop: true,
      volume: this.loopsPaused ? 0 : volume
    })
    sound.__baseVolume = volume
    sound.play()
    this.loops.set(key, sound)
    return sound
  }

  stopLoop (key) {
    const sound = this.loops.get(key)
    if (!sound) {
      return
    }

    sound.stop()
    sound.destroy()
    this.loops.delete(key)
  }

  stopAllLoops () {
    for (const key of [...this.loops.keys()]) {
      this.stopLoop(key)
    }
  }

  playMusic (key, options = {}) {
    if (!this.isLoaded(key)) {
      return
    }

    if (this.activeMusicKey === key && this.activeMusic?.isPlaying) {
      return
    }

    const scene = this.getActiveScene()
    if (!scene?.sound) {
      return
    }

    const entry = AUDIO_MANIFEST[key] ?? {}
    const targetVolume = this.getMusicVolume(options.volume ?? entry.volume ?? 1)
    const fadeMs = options.fadeMs ?? 1200

    const previous = this.activeMusic
    const previousKey = this.activeMusicKey

    if (previous?.isPlaying) {
      scene.tweens.add({
        targets: previous,
        volume: 0,
        duration: fadeMs,
        ease: 'Linear',
        onComplete: () => {
          previous.stop()
          previous.destroy()
          if (this.activeMusicKey === previousKey && this.activeMusic === previous) {
            this.activeMusic = null
            this.activeMusicKey = null
          }
        }
      })
    }

    if (targetVolume <= 0) {
      this.activeMusic = null
      this.activeMusicKey = null
      this.musicPaused = false
      return
    }

    const music = scene.sound.add(key, {
      loop: true,
      volume: 0
    })
    music.play()
    this.activeMusic = music
    this.activeMusicKey = key
    this.musicPaused = false

    scene.tweens.add({
      targets: music,
      volume: targetVolume,
      duration: fadeMs,
      ease: 'Linear'
    })
  }

  stopMusic (fadeMs = 800) {
    const scene = this.getActiveScene()
    const music = this.activeMusic

    if (!music?.isPlaying || !scene) {
      this.activeMusic = null
      this.activeMusicKey = null
      return
    }

    scene.tweens.add({
      targets: music,
      volume: 0,
      duration: fadeMs,
      ease: 'Linear',
      onComplete: () => {
        music.stop()
        music.destroy()
        if (this.activeMusic === music) {
          this.activeMusic = null
          this.activeMusicKey = null
        }
      }
    })
  }

  pauseMusicAndLoops () {
    if (this.activeMusic?.isPlaying && !this.musicPaused) {
      this.activeMusic.pause()
      this.musicPaused = true
    }

    if (!this.loopsPaused) {
      for (const sound of this.loops.values()) {
        if (sound?.isPlaying) {
          sound.pause()
        }
      }
      this.loopsPaused = true
    }
  }

  resumeMusicAndLoops () {
    if (this.activeMusic?.isPlaying && this.musicPaused) {
      this.activeMusic.resume()
      this.musicPaused = false
    } else if (this.activeMusic && this.musicPaused) {
      this.activeMusic.play()
      this.musicPaused = false
    }

    if (this.loopsPaused) {
      for (const sound of this.loops.values()) {
        if (sound?.isPaused) {
          sound.resume()
        } else if (!sound?.isPlaying) {
          sound.play()
        }
      }
      this.loopsPaused = false
    }
  }

  updateMiningHazardMusic (scene) {
    if (!scene || scene.isReturningToMothership) {
      if (this.hazardMusicActive) {
        this.hazardMusicActive = false
        this.playMusic(AUDIO_KEYS.MUSIC_MINING_RUN, { fadeMs: 900 })
      }
      return
    }

    const fuelMax = window.gameState.fuelMax ?? 1
    const fuelRatio = (window.gameState.fuelCurrent ?? 0) / Math.max(1, fuelMax)
    const hullMax = window.gameState.playerMaxHealth ?? 1
    const hullRatio = (window.gameState.playerCurrentHealth ?? 0) / Math.max(1, hullMax)
    const fuelLost = (window.gameState.fuelCurrent ?? 0) <= 0 && (scene.fuelLostGraceMs ?? 0) > 0

    const wantHazard = fuelLost ||
      fuelRatio <= HAZARD_MUSIC_FUEL_RATIO ||
      hullRatio <= HAZARD_MUSIC_HULL_RATIO

    if (wantHazard === this.hazardMusicActive) {
      return
    }

    this.hazardMusicActive = wantHazard

    if (wantHazard && this.isLoaded(AUDIO_KEYS.MUSIC_HAZARD)) {
      this.playMusic(AUDIO_KEYS.MUSIC_HAZARD, { fadeMs: 1400 })
    } else if (this.isLoaded(AUDIO_KEYS.MUSIC_MINING_RUN)) {
      this.playMusic(AUDIO_KEYS.MUSIC_MINING_RUN, { fadeMs: 1400 })
    }
  }
}

let audioManager = null

export function initAudioManager (game) {
  audioManager = new AudioManager(game)
  game.registry.set('audio', audioManager)
  return audioManager
}

export function getAudio (sceneOrGame) {
  if (sceneOrGame?.registry?.has('audio')) {
    return sceneOrGame.registry.get('audio')
  }

  if (sceneOrGame?.game?.registry?.has('audio')) {
    return sceneOrGame.game.registry.get('audio')
  }

  return audioManager
}
