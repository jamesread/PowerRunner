import { SCENE_CROSSFADE_MS } from '../constants/transitions.js'

// Starts target underneath scene and fades scene's camera out over it, so the
// last frame of one scene dissolves into the first frame of the next.
function crossfadeToScene (scene, target, data = {}) {
  const camera = scene.cameras.main
  const started = scene.scene.transition({
    target,
    data,
    duration: SCENE_CROSSFADE_MS,
    moveBelow: true,
    onUpdate: (progress) => camera.setAlpha(1 - progress)
  })

  if (!started) {
    scene.scene.start(target, data)
  }
}

function startMothershipTransition (scene) {
  crossfadeToScene(scene, 'mothership', { dockZoomIn: true })
}

function startLevelTransition (scene) {
  crossfadeToScene(scene, 'level', { shipTransition: { type: 'undock' } })
}

export { crossfadeToScene, startMothershipTransition, startLevelTransition }
