/**
 * Whether the ship is inside the mothership's shield, with a small dead band
 * either side of the edge so hovering on it doesn't flicker in and out.
 *
 * wasInside is the last answer, or null when there is none yet. Returns the
 * new answer and whether the ship has just crossed the edge.
 */
function getShieldCrossing (wasInside, distance, radius, margin = 0) {
  if (wasInside == null) {
    return { inside: distance < radius, crossed: false }
  }

  if (wasInside && distance > radius + margin) {
    return { inside: false, crossed: true }
  }

  if (!wasInside && distance < radius - margin) {
    return { inside: true, crossed: true }
  }

  return { inside: wasInside, crossed: false }
}

export { getShieldCrossing }
