/**
 * The transform (position and uniform scale) that zooms a group of objects
 * drawn in mothership-screen coordinates about the docked ship.
 *
 * At progress 0 the group is untouched; at progress 1 it is scaled by zoom and
 * the ship's centre sits at viewCenter. In between, the ship's centre moves in
 * a straight line while the scale changes, so the ship never drifts sideways.
 */
function getDockZoomTransform (shipCenter, viewCenter, zoom, progress) {
  const t = Math.min(1, Math.max(0, progress))
  const scale = 1 + ((zoom - 1) * t)
  const shipX = shipCenter.x + ((viewCenter.x - shipCenter.x) * t)
  const shipY = shipCenter.y + ((viewCenter.y - shipCenter.y) * t)

  return {
    x: shipX - (shipCenter.x * scale),
    y: shipY - (shipCenter.y * scale),
    scale
  }
}

/**
 * How visible the screen hull and the field-view hull are at a point in the
 * zoom: the screen hull hands over to the field view over the last part.
 */
function getDockZoomHullBlend (progress, blendStart = 0.7) {
  const t = Math.min(1, Math.max(0, (progress - blendStart) / (1 - blendStart)))
  return { screenAlpha: 1 - t, fieldAlpha: t }
}

export { getDockZoomTransform, getDockZoomHullBlend }
