/** Bump when audio or other public assets change to bust browser cache. */
const ASSET_CACHE_VERSION = '3'

function getCachedAssetUrl (path) {
  const clean = String(path ?? '').replace(/^\//, '')
  if (!clean) {
    return clean
  }

  const separator = clean.includes('?') ? '&' : '?'
  return `${clean}${separator}v=${ASSET_CACHE_VERSION}`
}

export {
  ASSET_CACHE_VERSION,
  getCachedAssetUrl
}
