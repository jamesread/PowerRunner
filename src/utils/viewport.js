/**
 * Pure maths for high-DPI rendering (see src/ui/viewport.js).
 */

/** Upper limit on device pixels per CSS pixel, to bound the fill cost. */
export const MAX_RENDER_SCALE = 2

/** Device pixels per CSS pixel to render at, from window.devicePixelRatio. */
export function getRenderScaleFor (devicePixelRatio) {
  const ratio = Number(devicePixelRatio)
  if (!Number.isFinite(ratio) || ratio <= 1) {
    return 1
  }

  return Math.min(ratio, MAX_RENDER_SCALE)
}

/**
 * Follow offset that keeps a followed target centred on a camera whose
 * origin is its top-left corner. Phaser's follow sets
 * scroll = target - offset - origin, and with origin 0 the view's left edge
 * is the scroll, so the offset is half the view.
 */
export function getFollowOffset (view) {
  return { x: view.width / 2, y: view.height / 2 }
}

/**
 * Phaser clamps a zoomed camera's scroll as if its origin were the centre,
 * which shifts the limits by (cameraSize - viewSize) / 2. With a top-left
 * origin the bounds must be moved by that amount to clamp the view to the
 * real world edges. cameraSize is view * zoom.
 */
export function getZoomedBoundsOffset (view, zoom) {
  return {
    x: (view.width * (zoom - 1)) / 2,
    y: (view.height * (zoom - 1)) / 2
  }
}

/**
 * Phaser's clamp for a camera's horizontal scroll (BaseCamera#clampX), so
 * the tests can check the offset against it.
 */
export function clampScrollLikePhaser (scroll, boundsStart, boundsSize, cameraSize, zoom) {
  const displaySize = cameraSize / zoom
  const min = boundsStart + ((displaySize - cameraSize) / 2)
  const max = Math.max(min, min + boundsSize - displaySize)
  return Math.min(Math.max(scroll, min), max)
}
