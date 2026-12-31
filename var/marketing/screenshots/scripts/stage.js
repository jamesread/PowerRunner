// Page-context helpers for staging repeatable game states before capture.
// Injected by scripts/stage.py; exposes window.__mkt.
//
// Repeatability comes from two things:
//  - Math.random is replaced by a seeded PRNG (Phaser's Between/FloatBetween
//    use Math.random), so asteroid fields are identical on every run.
//  - The real-time loop is put to sleep and the game is stepped with a fixed
//    frame delta, so physics and tweens land in the same place every time.
(function () {
  if (window.__mkt) {
    return
  }

  const FRAME_MS = 1000 / 60

  function mulberry32 (seed) {
    let a = seed >>> 0
    return function () {
      a = (a + 0x6D2B79F5) >>> 0
      let t = a
      t = Math.imul(t ^ (t >>> 15), t | 1)
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296
    }
  }

  const mkt = {
    time: 0,

    game () {
      return window.phaserGame
    },

    scene (key) {
      return window.phaserGame.scene.getScene(key)
    },

    seed (n) {
      Math.random = mulberry32(n)
    },

    freeze () {
      const game = this.game()
      game.loop.sleep()
      this.time = 100000
      // Phaser's TweenManager measures elapsed time with Date.now() rather
      // than the step delta (asteroid spin is a tween), so pin it to the
      // fixed clock too.
      const self = this
      const epoch = Date.now() - this.time
      Date.now = function () {
        return epoch + self.time
      }
    },

    advance (ms) {
      const game = this.game()
      const frames = Math.max(1, Math.round(ms / FRAME_MS))
      for (let i = 0; i < frames; i++) {
        this.time += FRAME_MS
        // Starfield twinkle and HUD pulses read game.loop.time directly.
        game.loop.time = this.time
        game.loop.now = this.time
        game.step(this.time, FRAME_MS)
      }
    },

    // Buys upgrades through each tech tree button's own activate() handler,
    // the same path a click takes, then sets the resources left over.
    applyProgression (p) {
      const gs = window.gameState
      const mothership = this.scene('mothership')
      const byTech = mothership.getShopItemsByTechId()

      gs.resources = { iron: 100000, helium3: 100000, crystal: 100000 }
      for (const techId of p.purchases) {
        const item = byTech[techId]
        if (!item || !item.button) {
          throw new Error('unknown tech id in progression: ' + techId)
        }
        item.button.activate()
      }

      gs.resources = Object.assign({}, p.resources)
      gs.level = p.level
      if (typeof p.hullCurrent === 'number') {
        gs.playerCurrentHealth = Math.min(p.hullCurrent, gs.playerMaxHealth)
      }
      mothership.refreshShopButtons()
      mothership.refreshLevelHud()
    },

    restartMothership () {
      this.scene('mothership').scene.restart()
      this.advance(200)
    },

    startLevel () {
      this.scene('mothership').scene.start('level')
      this.advance(200)
      return this.scene('level')
    },

    // Places the ship at a fixed screen offset from the field mothership.
    placePlayer (dx, dy, heading) {
      const level = this.scene('level')
      level.player.setPosition(level.mothershipCenterX + dx, level.mothershipCenterY + dy)
      level.player.body.setVelocity(0, 0)
      level.player.body.updateFromGameObject()
      level.shipHeading = heading
      level.cameras.main.centerOn(level.player.x, level.player.y)
    },

    nearestAsteroid (filter) {
      const level = this.scene('level')
      let best = null
      let bestDist = Infinity
      for (const a of level.asteroids) {
        if (!a || !a.active || (filter && !filter(a))) {
          continue
        }
        const d = Math.hypot(a.x - level.player.x, a.y - level.player.y)
        if (d < bestDist) {
          best = a
          bestDist = d
        }
      }
      return best
    },

    // The asteroid (matching filter) with the most neighbours within radius:
    // gives a busy, interesting frame around it.
    densestAsteroid (radius, filter) {
      const level = this.scene('level')
      const live = level.asteroids.filter(a => a && a.active)
      let best = null
      let bestCount = -1
      for (const a of live) {
        if (filter && !filter(a)) {
          continue
        }
        const count = live.filter(b => Math.hypot(a.x - b.x, a.y - b.y) < radius).length
        if (count > bestCount) {
          best = a
          bestCount = count
        }
      }
      return best
    },

    // Places the ship at an offset from a point, facing it.
    placeFacing (x, y, distance, angle) {
      const level = this.scene('level')
      const px = x - Math.cos(angle) * distance
      const py = y - Math.sin(angle) * distance
      level.player.setPosition(px, py)
      level.player.body.setVelocity(0, 0)
      level.player.body.updateFromGameObject()
      level.shipHeading = angle
      level.renderPlayerShip(0.45)
    },

    // Latches the ship onto an asteroid exactly as a grapple hit does, then
    // lets attach run (which reveals minerals and starts the drill).
    grapple (asteroid) {
      const level = this.scene('level')
      const hook = { active: true, x: level.player.x, y: level.player.y, destroy () {} }
      level.grappleState = 'flying'
      level.onGrappleHitAsteroid(hook, asteroid)
      level.attachToAsteroid()
    },

    hold (keyName, down) {
      const level = this.scene('level')
      level[keyName].isDown = down
    }
  }

  window.__mkt = mkt
})()
