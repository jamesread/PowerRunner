import {
  AUDIO_KEYS,
  AUDIO_MANIFEST,
  AUDIO_DEFAULTS,
  IN_GAME_MUSIC_KEYS,
  HAZARD_MUSIC_FUEL_RATIO,
  HAZARD_MUSIC_HULL_RATIO
} from '../constants/audio.js'

const AUDIO_UNLOCK_TIMEOUT_MS = 500

const POSITIONAL_AUDIO_FULL_VOLUME_RADIUS = 220
const POSITIONAL_AUDIO_SILENCE_RADIUS = 1600
const POSITIONAL_AUDIO_MIN_ATTENUATION = 0.05

function computePositionalVolumeScale (listener, source) {
  if (!listener || !source || typeof source.x !== 'number' || typeof source.y !== 'number') {
    return 1
  }

  const dx = source.x - listener.x
  const dy = source.y - listener.y
  const dist = Math.hypot(dx, dy)

  if (dist <= POSITIONAL_AUDIO_FULL_VOLUME_RADIUS) {
    return 1
  }

  if (dist >= POSITIONAL_AUDIO_SILENCE_RADIUS) {
    return 0
  }

  const span = POSITIONAL_AUDIO_SILENCE_RADIUS - POSITIONAL_AUDIO_FULL_VOLUME_RADIUS
  const t = 1 - ((dist - POSITIONAL_AUDIO_FULL_VOLUME_RADIUS) / span)
  return Math.max(POSITIONAL_AUDIO_MIN_ATTENUATION, t * t)
}

export class AudioManager {
  constructor (game) {
    this.game = game
    this.loadedKeys = new Set()
    this.loops = new Map()
    this.activeMusic = null
    this.activeMusicKey = null
    this.activeMiningMusicKey = null
    this.musicPaused = false
    this.loopsPaused = false
    this.hazardMusicActive = false
    this.pendingMusic = null
    this.settings = { ...AUDIO_DEFAULTS }
    this.listenerPosition = null
    this.syncSettingsFromGameState()
  }

  isMiningMusicKey (key) {
    return IN_GAME_MUSIC_KEYS.includes(key)
  }

  getLoadedMiningMusicKeys () {
    return IN_GAME_MUSIC_KEYS.filter((key) => this.isLoaded(key))
  }

  pickMiningMusicKey (options = {}) {
    const loaded = this.getLoadedMiningMusicKeys()
    if (loaded.length === 0) {
      return null
    }

    let pool = loaded
    if (options.avoidRepeat !== false && loaded.length > 1 && this.activeMiningMusicKey) {
      pool = loaded.filter((key) => key !== this.activeMiningMusicKey)
      if (pool.length === 0) {
        pool = loaded
      }
    }

    return pool[Math.floor(Math.random() * pool.length)]
  }

  playRandomMiningMusic (options = {}) {
    const key = this.pickMiningMusicKey(options)
    if (!key) {
      return null
    }

    this.activeMiningMusicKey = key
    this.playMusic(key, options)
    return key
  }

  isMiningMusicAudible () {
    if (!this.isMiningMusicKey(this.activeMusicKey) || !this.activeMusic) {
      return false
    }

    if (!this.activeMusic.isPlaying || this.musicPaused) {
      return false
    }

    if (!this.isSoundUsable(this.activeMusic)) {
      return false
    }

    return this.activeMusic.volume > 0.01
  }

  setListenerPosition (x, y) {
    if (typeof x !== 'number' || typeof y !== 'number') {
      this.listenerPosition = null
      return
    }

    if (!this.listenerPosition) {
      this.listenerPosition = { x, y }
      return
    }

    this.listenerPosition.x = x
    this.listenerPosition.y = y
  }

  clearListenerPosition () {
    this.listenerPosition = null
  }

  getPositionalVolumeScale (source) {
    return computePositionalVolumeScale(this.listenerPosition, source)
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

  syncLoadedFromGame () {
    const keys = this.game?.cache?.audio?.getKeys?.() ?? []

    for (const key of keys) {
      this.loadedKeys.add(key)
    }

    return keys.length
  }

  async tryUnlockAudioContext () {
    const soundManager = this.getSoundManager()

    if (soundManager?.locked) {
      soundManager.unlock()
    }

    const context = soundManager?.context
    if (context?.state === 'suspended') {
      // Without a user gesture (a gamepad press is not one) resume() never
      // settles, so don't let it hold up the game: audio unlocks on the next
      // key press or click instead.
      await Promise.race([
        context.resume().catch(() => {}),
        new Promise((resolve) => setTimeout(resolve, AUDIO_UNLOCK_TIMEOUT_MS))
      ])
    }

    this.onAudioUnlocked()
  }

  onAudioUnlocked () {
    if (this.pendingMusic) {
      const pending = this.pendingMusic
      this.pendingMusic = null
      this.playMusic(pending.key, pending.options)
      return
    }

    if (this.activeMusic && !this.activeMusic.isPlaying && this.activeMusicKey) {
      this.activeMusic.play()
    }

    if (this.activeMusic?.setVolume && this.activeMusicKey && this.isSoundUsable(this.activeMusic)) {
      const entry = AUDIO_MANIFEST[this.activeMusicKey] ?? {}
      const targetVolume = this.getMusicVolume(entry.volume ?? 1)
      if (this.activeMusic.volume < 0.01 && targetVolume > 0) {
        this.activeMusic.setVolume(targetVolume)
      }
    }
  }

  isLoaded (key) {
    return this.loadedKeys.has(key)
  }

  getSoundManager () {
    return this.game?.sound ?? null
  }

  getActiveScene () {
    const scenes = this.game.scene.getScenes(true)
    return scenes.find((scene) => scene.sys?.isActive?.()) ??
      scenes.find((scene) => scene.sound) ??
      this.game.scene.getScene('boot')
  }

  disposeMusicSound (sound) {
    if (!sound) {
      return
    }

    this.cancelVolumeFade(sound)

    try {
      sound.stop?.()
      sound.destroy?.()
    } catch (_) {}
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

  setMusicVolume (value) {
    this.settings.musicVolume = Math.min(1, Math.max(0, value))
    this.persistSettingsToGameState()
    this.applyMusicVolume()
  }

  setSfxVolume (value) {
    this.settings.sfxVolume = Math.min(1, Math.max(0, value))
    this.persistSettingsToGameState()
    this.applySfxVolume()
  }

  adjustVolume (kind, delta) {
    if (kind === 'music') {
      this.setMusicVolume((this.settings.musicVolume ?? AUDIO_DEFAULTS.musicVolume) + delta)
      return
    }

    if (kind === 'sfx') {
      this.setSfxVolume((this.settings.sfxVolume ?? AUDIO_DEFAULTS.sfxVolume) + delta)
    }
  }

  getActiveMusicTargetVolume () {
    if (!this.activeMusicKey) {
      return 0
    }

    const entry = AUDIO_MANIFEST[this.activeMusicKey] ?? {}
    return this.getMusicVolume(entry.volume ?? 1)
  }

  applyMusicVolume () {
    if (!this.activeMusic || !this.isSoundUsable(this.activeMusic) || !this.activeMusicKey) {
      return
    }

    const targetVolume = this.getActiveMusicTargetVolume()
    this.activeMusic.__targetVolume = targetVolume

    if (this.activeMusic.__volumeFadeTween || this.activeMusic.__volumeFadeRetry) {
      return
    }

    this.activeMusic.setVolume(targetVolume)
  }

  applySfxVolume () {
    for (const [key, sound] of this.loops.entries()) {
      const entry = AUDIO_MANIFEST[key] ?? {}
      sound.__baseVolume = this.getSfxVolume(entry.volume ?? 1)
      this.syncLoopPlayback(sound)
    }
  }

  playSfx (key, options = {}) {
    if (!this.isLoaded(key)) {
      return null
    }

    const soundManager = this.getSoundManager()
    if (!soundManager) {
      return null
    }

    const entry = AUDIO_MANIFEST[key] ?? {}
    const baseVolume = this.getSfxVolume(options.volume ?? entry.volume ?? 1)
    const positionalScale = options.source
      ? this.getPositionalVolumeScale(options.source)
      : 1
    const volume = baseVolume * positionalScale

    if (volume <= 0) {
      return null
    }

    return soundManager.play(key, {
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

    const soundManager = this.getSoundManager()
    if (!soundManager) {
      return null
    }

    const entry = AUDIO_MANIFEST[key] ?? {}
    const volume = this.getSfxVolume(options.volume ?? entry.volume ?? 1)

    if (volume <= 0) {
      this.stopLoop(key)
      return null
    }

    // Keep a single loop instance — recreating every frame causes distortion.
    const existing = this.loops.get(key)
    if (existing) {
      existing.__baseVolume = volume
      if (typeof options.rate === 'number' && Math.abs((existing.rate ?? 1) - options.rate) > 0.001) {
        existing.setRate?.(options.rate)
      }
      this.syncLoopPlayback(existing)
      return existing
    }

    const sound = soundManager.add(key, {
      loop: true,
      volume: 0,
      rate: options.rate ?? 1
    })
    sound.loop = true
    sound.__baseVolume = volume
    sound.play()
    this.syncLoopPlayback(sound)
    this.loops.set(key, sound)
    return sound
  }

  syncLoopPlayback (sound) {
    if (!sound || typeof sound.setVolume !== 'function') {
      return
    }

    const targetVolume = this.loopsPaused ? 0 : (sound.__baseVolume ?? 0)

    if (this.loopsPaused) {
      if (sound.isPlaying) {
        sound.pause()
      }
      if (this.isSoundUsable(sound)) {
        sound.setVolume(0)
      }
      return
    }

    if (sound.isPaused) {
      sound.resume()
    } else if (!sound.isPlaying) {
      sound.play()
    }

    if (this.isSoundUsable(sound) && Math.abs((sound.volume ?? 0) - targetVolume) > 0.01) {
      sound.setVolume(targetVolume)
    }
  }

  updateActiveLoops () {
    for (const sound of this.loops.values()) {
      this.syncLoopPlayback(sound)
    }
  }

  stopLoop (key) {
    const sound = this.loops.get(key)
    if (!sound) {
      return
    }

    this.cancelVolumeFade(sound)

    try {
      sound.stop?.()
      sound.destroy?.()
    } catch (_) {}

    this.loops.delete(key)
  }

  stopAllLoops () {
    for (const key of [...this.loops.keys()]) {
      this.stopLoop(key)
    }
  }

  isSoundUsable (sound) {
    return !!(sound?.volumeNode && typeof sound.setVolume === 'function')
  }

  cancelVolumeFade (sound) {
    const tween = sound?.__volumeFadeTween
    if (tween) {
      tween.stop()
      sound.__volumeFadeTween = null
    }

    const retry = sound?.__volumeFadeRetry
    if (retry) {
      retry.remove?.(false)
      sound.__volumeFadeRetry = null
    }
  }

  fadeSoundVolume (sound, from, to, duration, scene) {
    if (!sound || typeof sound.setVolume !== 'function') {
      return
    }

    this.cancelVolumeFade(sound)

    const tweenScene = scene ?? this.getActiveScene()

    // WebAudioSound may not expose volumeNode until the source has started.
    if (!this.isSoundUsable(sound)) {
      if (tweenScene?.time) {
        sound.__volumeFadeRetry = tweenScene.time.delayedCall(50, () => {
          sound.__volumeFadeRetry = null
          this.fadeSoundVolume(sound, from, to, duration, tweenScene)
        })
        return
      }

      try {
        sound.setVolume(to)
      } catch (_) {}
      return
    }

    if (duration <= 0 || Math.abs(from - to) < 0.001) {
      sound.setVolume(to)
      return
    }

    const state = { volume: from }
    sound.setVolume(from)

    if (!tweenScene?.tweens) {
      sound.setVolume(to)
      return
    }

    const tween = tweenScene.tweens.add({
      targets: state,
      volume: to,
      duration,
      ease: 'Linear',
      onUpdate: () => {
        if (!this.isSoundUsable(sound)) {
          return
        }

        sound.setVolume(state.volume)
      },
      onComplete: () => {
        sound.__volumeFadeTween = null
        if (this.isSoundUsable(sound)) {
          sound.setVolume(to)
        }
      }
    })

    sound.__volumeFadeTween = tween
  }

  stopMusicImmediate () {
    const music = this.activeMusic
    if (!music) {
      this.activeMusic = null
      this.activeMusicKey = null
      return
    }

    this.disposeMusicSound(music)

    this.activeMusic = null
    this.activeMusicKey = null
    this.musicPaused = false
  }

  playMusic (key, options = {}) {
    if (!this.isLoaded(key)) {
      return
    }

    const soundManager = this.getSoundManager()
    const scene = options.scene ?? this.getActiveScene()
    if (!soundManager || !scene) {
      return
    }

    const entry = AUDIO_MANIFEST[key] ?? {}
    const targetVolume = this.getMusicVolume(options.volume ?? entry.volume ?? 1)
    const fadeMs = options.fadeMs ?? 1200

    if (this.activeMusicKey === key &&
        this.activeMusic?.isPlaying &&
        this.isSoundUsable(this.activeMusic)) {
      this.activeMusic.__targetVolume = targetVolume
      if (this.activeMusic.volume < targetVolume * 0.95) {
        this.fadeSoundVolume(this.activeMusic, this.activeMusic.volume, targetVolume, fadeMs, scene)
      } else {
        this.activeMusic.setVolume(targetVolume)
      }
      return
    }

    const outgoing = this.activeMusic

    if (targetVolume <= 0) {
      if (outgoing && this.isSoundUsable(outgoing)) {
        this.fadeSoundVolume(outgoing, outgoing.volume, 0, fadeMs, scene)
        scene.time.delayedCall(fadeMs, () => {
          if (this.activeMusic === outgoing) {
            this.activeMusic = null
            this.activeMusicKey = null
          }
          this.disposeMusicSound(outgoing)
        })
      }
      return
    }

    const music = soundManager.add(key, {
      loop: true,
      volume: 0
    })
    music.loop = true

    if (!music.play()) {
      if (soundManager.locked) {
        this.pendingMusic = { key, options }
      }

      music.destroy()
      return
    }

    music.on?.('complete', () => this.handleMusicComplete(music, key))
    music.on?.('ended', () => this.handleMusicComplete(music, key))

    this.activeMusic = music
    this.activeMusicKey = key
    this.musicPaused = false

    if (this.isMiningMusicKey(key)) {
      this.activeMiningMusicKey = key
    }

    music.__targetVolume = targetVolume

    // Start audible immediately, then ease up — avoids silent tracks when
    // volumeNode is not ready on the first frame of a scene transition.
    const startVolume = fadeMs > 0 ? Math.min(targetVolume * 0.35, targetVolume) : targetVolume
    if (this.isSoundUsable(music)) {
      music.setVolume(startVolume)
    }
    this.fadeSoundVolume(music, startVolume, targetVolume, fadeMs, scene)

    // Guarantee full volume after the fade window even if the tween stalls.
    if (fadeMs > 0 && scene.time) {
      scene.time.delayedCall(fadeMs + 50, () => {
        if (this.activeMusic !== music || this.musicPaused) {
          return
        }

        if (this.isSoundUsable(music)) {
          music.setVolume(music.__targetVolume ?? targetVolume)
        }
      })
    }

    if (outgoing && outgoing !== music) {
      if (this.isSoundUsable(outgoing)) {
        const startVol = outgoing.volume
        this.fadeSoundVolume(outgoing, startVol, 0, fadeMs, scene)
        scene.time.delayedCall(fadeMs, () => {
          this.disposeMusicSound(outgoing)
        })
      } else {
        this.disposeMusicSound(outgoing)
      }
    }
  }

  handleMusicComplete (music, key) {
    if (music !== this.activeMusic || key !== this.activeMusicKey) {
      return
    }

    if (this.musicPaused) {
      return
    }

    if (this.isSoundUsable(music) && typeof music.play === 'function') {
      music.loop = true
      music.play()
      return
    }

    this.playMusic(key, { fadeMs: 0 })
  }

  ensureMusicLooping () {
    const music = this.activeMusic
    if (!music || this.musicPaused || !this.activeMusicKey) {
      return
    }

    if (typeof music.setVolume !== 'function') {
      return
    }

    if (music.loop !== true) {
      music.loop = true
    }

    if (!music.isPlaying && !music.isPaused) {
      music.play()
    }

    if (!this.isSoundUsable(music)) {
      return
    }

    if (music.__volumeFadeTween || music.__volumeFadeRetry) {
      return
    }

    const targetVolume = music.__targetVolume ?? this.getActiveMusicTargetVolume()
    music.__targetVolume = targetVolume

    // Recover tracks that stalled mid-fade (common on undock scene transitions).
    if (targetVolume > 0 && music.volume < targetVolume * 0.95) {
      music.setVolume(targetVolume)
    }
  }

  stopMusic (fadeMs = 800) {
    const scene = this.getActiveScene()
    const music = this.activeMusic

    if (!music?.isPlaying || !scene) {
      this.stopMusicImmediate()
      return
    }

    this.fadeSoundVolume(music, music.volume, 0, fadeMs, scene)
    scene.time.delayedCall(fadeMs, () => {
      if (this.activeMusic !== music) {
        return
      }

      this.stopMusicImmediate()
    })
  }

  pauseMusicAndLoops () {
    if (this.activeMusic?.isPlaying && !this.musicPaused) {
      this.activeMusic.pause()
      this.musicPaused = true
    }

    if (!this.loopsPaused) {
      this.loopsPaused = true
      for (const sound of this.loops.values()) {
        this.syncLoopPlayback(sound)
      }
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
      this.loopsPaused = false
      for (const sound of this.loops.values()) {
        this.syncLoopPlayback(sound)
      }
    }
  }

  resumeMiningMusic (options = {}) {
    const key = this.activeMiningMusicKey ?? this.pickMiningMusicKey({ avoidRepeat: false })
    if (!key) {
      return
    }

    this.playMusic(key, options)
  }

  updateMiningHazardMusic (scene) {
    if (!scene || scene.isReturningToMothership) {
      if (this.hazardMusicActive) {
        this.hazardMusicActive = false
        this.resumeMiningMusic({ fadeMs: 900, scene })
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
      this.playMusic(AUDIO_KEYS.MUSIC_HAZARD, { fadeMs: 1400, scene })
    } else {
      this.resumeMiningMusic({ fadeMs: 1400, scene })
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
