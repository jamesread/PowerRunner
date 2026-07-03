import { AUDIO_MANIFEST } from '../constants/audio.js'

export function preloadAudio (scene) {
  for (const [key, entry] of Object.entries(AUDIO_MANIFEST)) {
    scene.load.audio(key, entry.path)
  }
}
