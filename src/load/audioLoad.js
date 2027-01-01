export function bindAudioLoadHandlers (scene, audio) {
  scene.load.on('filecomplete', (key, type) => {
    if (type === 'audio') {
      audio.markLoaded(key)
    }
  })
}

export function syncLoadedAudioKeys (game, audio) {
  const keys = game?.cache?.audio?.getKeys?.() ?? []

  for (const key of keys) {
    audio.markLoaded(key)
  }

  return keys.length
}
