/**
 * Destroys Arcade colliders/overlaps that are still live. A collider shared
 * by two objects (e.g. an asteroid pair) may already have been destroyed via
 * the other one; Phaser's Collider.destroy throws if called twice, so those
 * are skipped. Empties the list.
 */
function destroyColliders (colliders) {
  if (!colliders) {
    return
  }

  for (const collider of colliders) {
    if (collider?.world) {
      collider.destroy()
    }
  }

  colliders.length = 0
}

export { destroyColliders }
