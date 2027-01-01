import { Phaser } from '../phaser.js'
import { getRenderScaleFor, getFollowOffset, getZoomedBoundsOffset } from '../utils/viewport.js'

/**
 * High-DPI rendering.
 *
 * Phaser sizes its canvas in CSS pixels, so on a screen with display scaling
 * (a 4K monitor at 150% or 200%) the browser upscales it and everything looks
 * soft. Instead the canvas is made devicePixelRatio times larger than the
 * window, shown at the window's size, and every scene's main camera is zoomed
 * by the same ratio from its top-left corner.
 *
 * Game code keeps working in CSS pixels ("view" units): read the screen size
 * with getViewSize(scene), never scene.scale.width/height, which are now
 * device pixels. Objects with setScrollFactor(0) are placed in view units too.
 */

let renderScale = 1

/** Device pixels per view (CSS) pixel. */
function getRenderScale () {
  return renderScale
}

/** The visible screen size in view (CSS) pixels. */
function getViewSize (scene) {
  const scale = scene.scale
  return {
    width: (scale.width || scene.sys.game.canvas.width) / renderScale,
    height: (scale.height || scene.sys.game.canvas.height) / renderScale
  }
}

function readParentSize (parent) {
  return {
    width: Math.max(1, parent?.clientWidth || window.innerWidth),
    height: Math.max(1, parent?.clientHeight || window.innerHeight)
  }
}

/**
 * The initial scale config: call before new Phaser.Game(), so the first
 * frame is already sharp.
 */
function createViewportScaleConfig (parentId) {
  renderScale = getRenderScaleFor(window.devicePixelRatio)
  const view = readParentSize(document.getElementById(parentId))

  return {
    mode: Phaser.Scale.NONE,
    autoCenter: Phaser.Scale.CENTER_BOTH,
    width: Math.round(view.width * renderScale),
    height: Math.round(view.height * renderScale),
    zoom: 1 / renderScale
  }
}

/**
 * Keeps a camera zoomed to the render scale from its top-left corner, so
 * view-unit positions land on the right device pixels. Following and world
 * bounds are adjusted for the top-left origin (Phaser assumes a centred one).
 */
function applyViewCamera (scene, camera = scene.cameras.main) {
  const view = getViewSize(scene)

  if (camera.originX !== 0 || camera.originY !== 0) {
    camera.setOrigin(0, 0)
  }

  if (camera.zoom !== renderScale) {
    camera.setZoom(renderScale)
  }

  if (camera._follow) {
    const offset = getFollowOffset(view)
    if (camera.followOffset.x !== offset.x || camera.followOffset.y !== offset.y) {
      camera.setFollowOffset(offset.x, offset.y)
    }
  }

  const base = camera.viewBounds
  if (base && camera.useBounds) {
    const offset = getZoomedBoundsOffset(view, renderScale)
    const bounds = camera.getBounds()
    const x = base.x + offset.x
    const y = base.y + offset.y

    if (bounds.x !== x || bounds.y !== y || bounds.width !== base.width || bounds.height !== base.height) {
      camera.setBounds(x, y, base.width, base.height)
    }
  }
}

/** As camera.setBounds(), in world units, kept right by applyViewCamera(). */
function setViewBounds (scene, x, y, width, height, camera = scene.cameras.main) {
  camera.viewBounds = { x, y, width, height }
  camera.setBounds(x, y, width, height)
  applyViewCamera(scene, camera)
}

function syncCanvasSize (game) {
  const scale = game.scale
  const view = readParentSize(scale.parent)

  renderScale = getRenderScaleFor(window.devicePixelRatio)

  const width = Math.round(view.width * renderScale)
  const height = Math.round(view.height * renderScale)

  if (scale.zoom !== 1 / renderScale) {
    scale.setZoom(1 / renderScale)
  }

  if (scale.width !== width || scale.height !== height) {
    scale.resize(width, height)
  }

  // Phaser floors the display size and skips it when the zoom is 1, so set
  // the exact size here to fill the window after any change.
  scale.canvas.style.width = `${view.width}px`
  scale.canvas.style.height = `${view.height}px`
  scale.refresh()
}

/**
 * Tracks window, fullscreen and pixel-ratio changes (dragging the window to
 * another monitor, browser zoom) and keeps every scene's camera zoomed.
 */
function installViewport (game) {
  const sync = () => syncCanvasSize(game)

  const parent = game.scale.parent
  if (window.ResizeObserver && parent) {
    new window.ResizeObserver(sync).observe(parent)
  } else {
    window.addEventListener('resize', sync)
  }

  const watchPixelRatio = () => {
    const query = window.matchMedia?.(`(resolution: ${window.devicePixelRatio}dppx)`)
    query?.addEventListener('change', () => {
      sync()
      watchPixelRatio()
    }, { once: true })
  }
  watchPixelRatio()

  // Scenes create (and restart) their cameras on their own; check them just
  // before each frame is drawn. applyViewCamera only writes on a change.
  game.events.on(Phaser.Core.Events.PRE_RENDER, () => {
    for (const scene of game.scene.getScenes(false)) {
      if (scene.sys.isActive() || scene.sys.isVisible()) {
        applyViewCamera(scene)
      }
    }
  })
}

export {
  applyViewCamera,
  createViewportScaleConfig,
  getRenderScale,
  getViewSize,
  installViewport,
  setViewBounds
}
