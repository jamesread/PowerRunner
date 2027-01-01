/**
 * Smooth radial-gradient textures drawn with the 2D canvas API. Unlike
 * stacked Graphics circles they don't band, and they render the same under
 * WebGL and Canvas. Each texture is created once per game and then reused.
 */

function rgba (color, alpha) {
  const r = (color >> 16) & 0xff
  const g = (color >> 8) & 0xff
  const b = color & 0xff
  return `rgba(${r}, ${g}, ${b}, ${alpha})`
}

/**
 * Draws soft circles onto a new canvas texture.
 * blobs: [{ x, y, r, stops: [[offset 0-1, color, alpha], ...] }], with x, y
 * and r as fractions of the texture size.
 */
function createGradientTexture (scene, key, width, height, blobs) {
  if (scene.textures.exists(key)) {
    return
  }

  const texture = scene.textures.createCanvas(key, width, height)
  const ctx = texture.getContext()
  const size = Math.max(width, height)

  for (const blob of blobs) {
    const cx = blob.x * width
    const cy = blob.y * height
    const radius = blob.r * size
    const gradient = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius)
    for (const [offset, color, alpha] of blob.stops) {
      gradient.addColorStop(offset, rgba(color, alpha))
    }
    ctx.fillStyle = gradient
    ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2)
  }

  texture.refresh()
}

/** A single soft dot, hot colour at the centre fading to a transparent edge. */
function createDotTexture (scene, key, size, inner, outer, peakAlpha = 1) {
  createGradientTexture(scene, key, size, size, [{
    x: 0.5,
    y: 0.5,
    r: 0.5,
    stops: [[0, inner, peakAlpha], [0.4, outer, peakAlpha * 0.55], [1, outer, 0]]
  }])
}

export { createGradientTexture, createDotTexture }
