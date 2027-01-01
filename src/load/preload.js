import { AUDIO_MANIFEST } from '../constants/audio.js'
import { getCachedAssetUrl } from './assetUrls.js'
import availableAudioPaths from '../generated/audioAssets.json'

function normalizeAudioPath (path) {
  return String(path ?? '').replace(/^\//, '')
}

function isAudioAssetAvailable (path) {
  return availableAudioPaths.includes(normalizeAudioPath(path))
}

export function getAvailableAudioEntries () {
  return Object.entries(AUDIO_MANIFEST).filter(([, entry]) => isAudioAssetAvailable(entry.path))
}

export function getPreloadAssetCount () {
  return getAvailableAudioEntries().length
}

export function preloadGameAssets (scene) {
  for (const [key, entry] of getAvailableAudioEntries()) {
    scene.load.audio(key, getCachedAssetUrl(entry.path))
  }
}
