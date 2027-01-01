import { Phaser } from '../phaser.js'
import { getMiningFieldParams, shouldSmallAsteroidDeflectOffLarge, getFieldAsteroidSpawnRadius, canAsteroidFracture, getFractureChildCount } from '../utils/asteroids.js'
import { clampPointOutsideCircle } from '../utils/geometry.js'
import {
  ASTEROID_SAFE_RADIUS,
  MOTHERSHIP_SAFE_RADIUS,
  MEDIUM_RADIUS,
  MEDIUM_ASTEROID_RADIUS_MAX,
  LARGE_RADIUS,
  FRAGMENT_RADIUS,
  SMALL_ASTEROID_RADIUS_MAX,
  DEPLETED_ASTEROID_COLORS,
  ASTEROID_COLLISION_FRACTURE_COOLDOWN_MS,
  ASTEROID_FRACTURE_IMPACT_SPEED_MIN,
  ASTEROID_SPAWN_SETTLE_MS,
  ASTEROID_SPAWN_MIN_GAP,
  HUGE_ASTEROID_FRACTURE_IMPACT_MIN,
  ASTEROID_FIELD_MAX_COUNT
} from '../constants/asteroids.js'
import {
  drawAsteroid,
  blendAsteroidColors,
  getAsteroidColorsForResource,
  UNIDENTIFIED_ASTEROID_COLORS,
  getRandomAsteroidResourceType,
  getAsteroidMineralCapacity,
  getAsteroidHullRadius,
  getAsteroidInteractionRadius,
  getAsteroidMaxHullRadius
} from '../render/asteroid.js'
import { getAudio } from '../audio/AudioManager.js'
import { AUDIO_KEYS } from '../constants/audio.js'
import { destroyColliders } from '../utils/physics.js'
import { HUD_TEXT_STROKE_COLOR } from '../constants/theme.js'
import { getResourceTextColor } from '../ui/resourceHud.js'
import { uiBoldTextStyle } from '../ui/textStyle.js'

// How long an asteroid takes to fade into its revealed or depleted colours.
const ASTEROID_COLOR_FADE_MS = 900
// A mined-out asteroid's pieces hold this share of what it held, between them.
const MINED_OUT_PIECE_YIELD = 0.5
// Each piece is at least this much smaller in radius than its parent.
const MINED_OUT_PIECE_SHRINK = 6
const MINED_OUT_PIECE_SPEED_MIN = 20
const MINED_OUT_PIECE_SPEED_MAX = 55

export const asteroidFieldMethods = {
  initMiningField () {
    const balance = this.getDirectorWaveBalance()
    const fieldParams = getMiningFieldParams(this.level)
    this.miningFieldParams = fieldParams
    this.currentBadChance = balance.badChance

    for (let i = 0; i < fieldParams.asteroidCount; i++) {
      const radius = getFieldAsteroidSpawnRadius(fieldParams.minRadius, fieldParams.maxRadius)
      const pos = this.pickAsteroidSpawnPosition(radius + 8, fieldParams, radius)
      const isHazard = Math.random() < balance.badChance
      this.spawnAsteroid(pos.x, pos.y, radius, {
        isHazard,
        resourceType: isHazard ? null : getRandomAsteroidResourceType(),
        spinDurationMin: fieldParams.spinDurationMin,
        spinDurationMax: fieldParams.spinDurationMax
      })
    }
  },

  isAsteroidSpawnPositionClear (x, y, radius) {
    const hullRadius = getAsteroidMaxHullRadius(radius)

    for (const asteroid of this.asteroids) {
      if (!asteroid?.active) {
        continue
      }

      const minDist = hullRadius + getAsteroidInteractionRadius(asteroid) + ASTEROID_SPAWN_MIN_GAP
      const dx = x - asteroid.x
      const dy = y - asteroid.y

      if ((dx * dx) + (dy * dy) < minDist * minDist) {
        return false
      }
    }

    return true
  },

  pickAsteroidSpawnPosition (padding, fieldParams = null, spawnRadius = padding) {
    const params = fieldParams ?? getMiningFieldParams(this.level ?? 1)
    const avoidX = this.dockingPortX ?? this.worldCenterX
    const avoidY = this.dockingPortY ?? this.worldCenterY
    const safeRadius = Math.max(ASTEROID_SAFE_RADIUS, MOTHERSHIP_SAFE_RADIUS)
    const halfDiag = Math.hypot(this.worldWidth, this.worldHeight) / 2
    const maxDist = halfDiag * params.maxSpawnDistFraction
    const minDist = Math.max(params.minSpawnDistFromOrigin, safeRadius + padding)

    for (let attempt = 0; attempt < 50; attempt++) {
      const angle = Phaser.Math.FloatBetween(0, Math.PI * 2)
      const distSpan = Math.max(40, maxDist - minDist)
      const dist = minDist + (Math.random() * distSpan * params.clusterTightness)
      let x = avoidX + (Math.cos(angle) * dist)
      let y = avoidY + (Math.sin(angle) * dist)
      x = Phaser.Math.Clamp(x, padding, this.worldWidth - padding)
      y = Phaser.Math.Clamp(y, padding, this.worldHeight - padding)

      const dx = x - avoidX
      const dy = y - avoidY
      if ((dx * dx) + (dy * dy) >= safeRadius * safeRadius &&
          this.isAsteroidSpawnPositionClear(x, y, spawnRadius)) {
        return { x, y }
      }
    }

    return {
      x: Phaser.Math.Between(padding, this.worldWidth - padding),
      y: Phaser.Math.Between(padding, this.worldHeight - padding)
    }
  },

  clearAsteroids () {
    const asteroids = this.asteroids
    this.asteroids = []
    for (const asteroid of asteroids) {
      if (asteroid?.destroy) {
        asteroid.destroy()
      }
    }
  },

  registerAsteroidAsteroidColliders (asteroid) {
    if (!asteroid?.body) {
      return
    }

    for (const other of this.asteroids) {
      if (other === asteroid || !other?.active || !other.body) {
        continue
      }

      const collider = this.physics.add.collider(asteroid, other, (a, b) => {
        this.onAsteroidsCollide(a, b)
      })
      asteroid.colliders.push(collider)
      other.colliders?.push(collider)
    }
  },

  onAsteroidsCollide (asteroidA, asteroidB) {
    if (!asteroidA?.active || !asteroidB?.active) {
      return
    }

    const dvx = (asteroidA.body?.velocity?.x ?? 0) - (asteroidB.body?.velocity?.x ?? 0)
    const dvy = (asteroidA.body?.velocity?.y ?? 0) - (asteroidB.body?.velocity?.y ?? 0)
    const impactSpeed = Math.hypot(dvx, dvy)

    if (impactSpeed < ASTEROID_FRACTURE_IMPACT_SPEED_MIN) {
      return
    }

    if (shouldSmallAsteroidDeflectOffLarge(asteroidA, asteroidB)) {
      this.repelAsteroidFromCollision(asteroidA, asteroidB)
      return
    }

    if (shouldSmallAsteroidDeflectOffLarge(asteroidB, asteroidA)) {
      this.repelAsteroidFromCollision(asteroidB, asteroidA)
      return
    }

    const fractureTarget = asteroidA.radius <= asteroidB.radius ? asteroidA : asteroidB
    const other = fractureTarget === asteroidA ? asteroidB : asteroidA
    this.tryFractureAsteroidFromCollision(fractureTarget, other, impactSpeed)
  },

  tryFractureAsteroidFromCollision (asteroid, other, impactSpeed = null) {
    if (!asteroid?.active || !other?.active) {
      return
    }

    if ((asteroid.collisionFractureCooldownMs ?? 0) > 0 ||
        (asteroid.spawnSettleMs ?? 0) > 0 ||
        asteroid.isFragment) {
      return
    }

    if (!canAsteroidFracture(asteroid, this.asteroids?.length ?? 0, ASTEROID_FIELD_MAX_COUNT)) {
      return
    }

    if (shouldSmallAsteroidDeflectOffLarge(other, asteroid)) {
      return
    }

    const resolvedImpactSpeed = impactSpeed ?? Math.hypot(
      (asteroid.body?.velocity?.x ?? 0) - (other.body?.velocity?.x ?? 0),
      (asteroid.body?.velocity?.y ?? 0) - (other.body?.velocity?.y ?? 0)
    )

    if (asteroid.radius > LARGE_RADIUS + 8 && resolvedImpactSpeed < HUGE_ASTEROID_FRACTURE_IMPACT_MIN) {
      return
    }

    asteroid.collisionFractureCooldownMs = ASTEROID_COLLISION_FRACTURE_COOLDOWN_MS
    const hitAngle = Math.atan2(asteroid.y - other.y, asteroid.x - other.x)
    const fractureImpactSpeed = resolvedImpactSpeed

    this.fractureAsteroid(asteroid, hitAngle, {
      speedMin: Phaser.Math.Clamp(35 + (fractureImpactSpeed * 0.2), 35, 85),
      speedMax: Phaser.Math.Clamp(70 + (fractureImpactSpeed * 0.35), 70, 150)
    })
  },

  getFractureChildSpawnPoint (centerX, centerY, parentRadius, childRadius, hitAngle, index, count) {
    const spread = hitAngle + ((index - ((count - 1) / 2)) * 0.7)
    const separation = (parentRadius * 0.48) + childRadius + 12

    return {
      x: centerX + (Math.cos(spread) * separation),
      y: centerY + (Math.sin(spread) * separation),
      angle: spread
    }
  },

  resolveFractureSpawnPoint (spawn, childRadius, options = {}) {
    if (!options.shieldCenter || options.shieldRadius == null) {
      return spawn
    }

    const clamped = clampPointOutsideCircle(
      spawn.x,
      spawn.y,
      childRadius,
      options.shieldCenter.x,
      options.shieldCenter.y,
      options.shieldRadius,
      16
    )

    return {
      ...spawn,
      x: clamped.x,
      y: clamped.y
    }
  },

  removeAsteroidFromField (asteroid) {
    const idx = this.asteroids.indexOf(asteroid)
    if (idx >= 0) {
      this.asteroids.splice(idx, 1)
    }
  },

  prepareAsteroidForFracture (asteroid) {
    if (this.grappleTarget === asteroid && (this.grappleState === 'attached' || this.grappleState === 'pulling')) {
      this.releaseGrapple()
    }

    if (asteroid.isScanned) {
      this.scannedAsteroids = this.scannedAsteroids.filter((entry) => entry !== asteroid)
    }

    if (this.placedCharges?.length) {
      for (let i = this.placedCharges.length - 1; i >= 0; i--) {
        if (this.placedCharges[i].asteroid === asteroid) {
          this.removePlacedCharge(this.placedCharges[i])
        }
      }
    }
  },

  registerGrappleOverlap (asteroid) {
    if (this.grappleHook?.active && this.grappleState === 'flying') {
      const hook = this.grappleHook
      const overlap = this.physics.add.overlap(hook, asteroid, () => {
        this.onGrappleHitAsteroid(hook, asteroid)
      })
      asteroid.colliders.push(overlap)
      hook.colliders?.push(overlap)
    }
  },

  spawnAsteroid (x, y, radius, options = {}) {
    const isHazard = options.isHazard === true
    const isFragment = options.isFragment === true
    const resourceType = options.resourceType ?? null
    const resourceUnits = options.resourceUnits ?? (isFragment ? 1 : 0)
    const seedOffset = options.seedOffset ?? Math.random() * 10
    const resourceColors = isHazard
      ? { base: 0xb63a2f, edge: 0x4b0f0f, crater: 0xe06a3d }
      : getAsteroidColorsForResource(resourceType ?? 'iron')
    // Pieces of an asteroid the player has already identified stay known.
    const isIdentified = options.identified === true
    const colors = isIdentified ? resourceColors : UNIDENTIFIED_ASTEROID_COLORS

    const asteroid = this.add.graphics()
    asteroid.radius = radius
    asteroid.isHazard = isHazard
    asteroid.isFragment = isFragment
    asteroid.resourceType = resourceType
    asteroid.resourceUnits = resourceUnits
    // Colliders/overlaps involving this asteroid, destroyed with it.
    asteroid.colliders = []
    asteroid.collisionDamage = isHazard
      ? Math.max(8, Math.round(radius * 0.55))
      : Math.max(4, Math.round(radius * 0.35))
    asteroid.seedOffset = seedOffset
    asteroid.hullRadius = getAsteroidHullRadius(radius, seedOffset)
    asteroid.resourceColors = resourceColors
    asteroid.asteroidColors = colors
    const capacity = getAsteroidMineralCapacity(radius, isHazard, isFragment)
    asteroid.mineralsTotal = capacity > 0 && options.mineralsTotal != null
      ? Math.max(1, Math.min(capacity, Math.round(options.mineralsTotal)))
      : capacity
    asteroid.mineralsRemaining = asteroid.mineralsTotal
    asteroid.isDepleted = false
    asteroid.isScanned = false
    asteroid.isIdentified = isIdentified
    asteroid.mineralsRevealed = false
    asteroid.drillHeat = 0

    const shownColors = isIdentified ? this.getAsteroidTargetColors(asteroid) : colors
    drawAsteroid(asteroid, 0, 0, radius, shownColors, seedOffset)
    asteroid.displayedColors = shownColors
    this.physics.world.enable(asteroid)
    asteroid.setPosition(x, y)
    asteroid.body.setCircle(asteroid.hullRadius, -asteroid.hullRadius, -asteroid.hullRadius)
    asteroid.body.setBounce(1, 1)
    asteroid.body.setCollideWorldBounds(true)

    const speed = options.speed ?? Phaser.Math.Between(18, 52)
    const angle = options.angle ?? Phaser.Math.FloatBetween(0, Math.PI * 2)
    asteroid.body.setVelocity(Math.cos(angle) * speed, Math.sin(angle) * speed)
    asteroid.spawnSettleMs = options.spawnSettleMs ?? ASTEROID_SPAWN_SETTLE_MS

    const spinDirection = Math.random() < 0.5 ? -1 : 1
    const spinDurationMin = options.spinDurationMin ?? 2600
    const spinDurationMax = options.spinDurationMax ?? 4800
    const spinDuration = Phaser.Math.Between(spinDurationMin, spinDurationMax)
    const spinTween = this.tweens.add({
      targets: asteroid,
      angle: spinDirection > 0 ? '+=360' : '-=360',
      duration: spinDuration,
      repeat: -1,
      ease: 'Linear'
    })
    asteroid.spinTween = spinTween
    asteroid.spinDirection = spinDirection
    asteroid.once('destroy', () => {
      spinTween.stop()
      destroyColliders(asteroid.colliders)
      // Collected fragments are destroyed without going through
      // fractureAsteroid; drop them so they don't count toward the field cap.
      this.removeAsteroidFromField(asteroid)
      if (asteroid.mineralLabel?.active) {
        asteroid.mineralLabel.destroy()
      }
      if (asteroid.tractorSlowdownLabel?.active) {
        asteroid.tractorSlowdownLabel.destroy()
      }
    })

    if (isFragment) {
      asteroid.colliders.push(this.physics.add.overlap(this.player, asteroid, () => {
        if (asteroid?.active && !asteroid.isCollecting) {
          this.collectFragment(asteroid)
        }
      }))
    } else {
      asteroid.colliders.push(this.physics.add.collider(this.player, asteroid, () => {
        if (asteroid?.active) {
          this.onAsteroidHitPlayer(asteroid)
        }
      }, () => this.shouldPlayerPhysicsCollideWithAsteroid(asteroid)))
    }

    this.registerGrappleOverlap(asteroid)
    this.registerShieldOverlap(asteroid)

    this.asteroids.push(asteroid)
    this.registerAsteroidAsteroidColliders(asteroid)

    if (isIdentified) {
      this.revealAsteroidMinerals(asteroid)
    }

    return asteroid
  },

  fractureAsteroid (asteroid, hitAngle, options = {}) {
    if (!asteroid?.active) {
      return false
    }

    const radius = asteroid.radius
    const isHazard = asteroid.isHazard
    const childCount = getFractureChildCount(
      radius,
      isHazard,
      this.asteroids.length,
      ASTEROID_FIELD_MAX_COUNT
    )

    if (childCount <= 0) {
      return false
    }

    this.prepareAsteroidForFracture(asteroid)

    const x = asteroid.x
    const y = asteroid.y
    const resourceType = asteroid.resourceType
    const identified = asteroid.isIdentified === true
    const speedMin = options.speedMin ?? 40
    const speedMax = options.speedMax ?? 120
    const fractureSettleMs = 900
    const spinOpts = this.miningFieldParams
      ? {
          spinDurationMin: this.miningFieldParams.spinDurationMin,
          spinDurationMax: this.miningFieldParams.spinDurationMax
        }
      : {}

    this.removeAsteroidFromField(asteroid)
    getAudio(this)?.playSfx(AUDIO_KEYS.ASTEROID_FRACTURE, { source: { x, y } })
    asteroid.destroy()

    if (radius > LARGE_RADIUS + 8) {
      for (let i = 0; i < childCount; i++) {
        const childRadius = Phaser.Math.Between(LARGE_RADIUS - 8, LARGE_RADIUS + 6)
        const spawn = this.resolveFractureSpawnPoint(
          this.getFractureChildSpawnPoint(x, y, radius, childRadius, hitAngle, i, childCount),
          childRadius,
          options
        )
        this.spawnAsteroid(spawn.x, spawn.y, childRadius, {
          isHazard,
          resourceType,
          angle: spawn.angle,
          speed: Phaser.Math.Between(speedMin, speedMax),
          spawnSettleMs: fractureSettleMs,
          identified,
          ...spinOpts
        })
      }
      return true
    }

    if (radius > MEDIUM_ASTEROID_RADIUS_MAX) {
      for (let i = 0; i < childCount; i++) {
        const childRadius = Phaser.Math.Between(MEDIUM_RADIUS - 2, MEDIUM_ASTEROID_RADIUS_MAX)
        const spawn = this.resolveFractureSpawnPoint(
          this.getFractureChildSpawnPoint(x, y, radius, childRadius, hitAngle, i, childCount),
          childRadius,
          options
        )
        this.spawnAsteroid(spawn.x, spawn.y, childRadius, {
          isHazard,
          resourceType,
          angle: spawn.angle,
          speed: Phaser.Math.Between(speedMin, speedMax),
          spawnSettleMs: fractureSettleMs,
          identified,
          ...spinOpts
        })
      }
      return true
    }

    if (radius > SMALL_ASTEROID_RADIUS_MAX) {
      const maxChildRadius = Math.max(SMALL_ASTEROID_RADIUS_MAX + 1, radius - 4)

      for (let i = 0; i < childCount; i++) {
        if (maxChildRadius <= SMALL_ASTEROID_RADIUS_MAX) {
          const fragmentRadius = Phaser.Math.Between(FRAGMENT_RADIUS - 2, FRAGMENT_RADIUS + 3)
          const spawn = this.resolveFractureSpawnPoint(
            this.getFractureChildSpawnPoint(x, y, radius, fragmentRadius, hitAngle, i, childCount),
            fragmentRadius,
            options
          )
          this.spawnAsteroid(spawn.x, spawn.y, fragmentRadius, {
            isFragment: !isHazard,
            isHazard: false,
            resourceType: isHazard ? null : (resourceType ?? getRandomAsteroidResourceType()),
            resourceUnits: isHazard ? 0 : 1,
            angle: spawn.angle,
            speed: Phaser.Math.Between(speedMin, speedMax),
            spawnSettleMs: fractureSettleMs,
            identified,
            ...spinOpts
          })
          continue
        }

        const childRadius = Phaser.Math.Between(SMALL_ASTEROID_RADIUS_MAX + 1, maxChildRadius)
        const spawn = this.resolveFractureSpawnPoint(
          this.getFractureChildSpawnPoint(x, y, radius, childRadius, hitAngle, i, childCount),
          childRadius,
          options
        )
        this.spawnAsteroid(spawn.x, spawn.y, childRadius, {
          isHazard,
          resourceType,
          angle: spawn.angle,
          speed: Phaser.Math.Between(speedMin, speedMax),
          spawnSettleMs: fractureSettleMs,
          identified,
          ...spinOpts
        })
      }
      return true
    }

    if (radius > FRAGMENT_RADIUS + 3) {
      for (let i = 0; i < childCount; i++) {
        const childRadius = Phaser.Math.Between(FRAGMENT_RADIUS - 2, FRAGMENT_RADIUS + 3)
        const spawn = this.resolveFractureSpawnPoint(
          this.getFractureChildSpawnPoint(x, y, radius, childRadius, hitAngle, i, childCount),
          childRadius,
          options
        )
        this.spawnAsteroid(spawn.x, spawn.y, childRadius, {
          isFragment: !isHazard,
          isHazard: false,
          resourceType: isHazard ? null : (resourceType ?? getRandomAsteroidResourceType()),
          resourceUnits: isHazard ? 0 : 1,
          angle: spawn.angle,
          speed: Phaser.Math.Between(speedMin, speedMax),
          spawnSettleMs: fractureSettleMs,
          identified,
          ...spinOpts
        })
      }
      return true
    }

    const spawn = this.resolveFractureSpawnPoint(
      { x, y, angle: hitAngle },
      FRAGMENT_RADIUS,
      options
    )
    this.spawnAsteroid(spawn.x, spawn.y, FRAGMENT_RADIUS, {
      isFragment: true,
      resourceType: resourceType ?? getRandomAsteroidResourceType(),
      resourceUnits: 1,
      angle: spawn.angle,
      speed: Phaser.Math.Between(Math.min(speedMin, 60), Math.min(speedMax, 100)),
      spawnSettleMs: fractureSettleMs,
      identified
    })
    return true
  },

  /**
   * Breaks a mined-out asteroid into smaller pieces that can be mined again.
   * Bigger asteroids leave small drillable rocks, each holding a share of
   * what the parent held; small ones leave fragments to fly through and
   * collect. Pieces keep the parent's resource, and stay identified if it
   * was. Returns false, leaving the asteroid alone, when the field is full.
   */
  breakMinedOutAsteroid (asteroid, hitAngle) {
    if (!asteroid?.active) {
      return false
    }

    const radius = asteroid.radius
    const count = getFractureChildCount(radius, false, this.asteroids.length, ASTEROID_FIELD_MAX_COUNT)
    if (count <= 0) {
      return false
    }

    this.prepareAsteroidForFracture(asteroid)

    const x = asteroid.x
    const y = asteroid.y
    const resourceType = asteroid.resourceType ?? 'iron'
    const identified = asteroid.isIdentified === true
    const pieceMinerals = (asteroid.mineralsTotal * MINED_OUT_PIECE_YIELD) / count
    const smallestDrillable = SMALL_ASTEROID_RADIUS_MAX + 1
    const largestPiece = Math.min(MEDIUM_RADIUS - 2, radius - MINED_OUT_PIECE_SHRINK)
    const drillablePieces = largestPiece >= smallestDrillable
    const spinOpts = this.miningFieldParams
      ? {
          spinDurationMin: this.miningFieldParams.spinDurationMin,
          spinDurationMax: this.miningFieldParams.spinDurationMax
        }
      : {}

    this.removeAsteroidFromField(asteroid)
    getAudio(this)?.playSfx(AUDIO_KEYS.ASTEROID_FRACTURE, { source: { x, y } })
    asteroid.destroy()

    for (let i = 0; i < count; i++) {
      const pieceRadius = drillablePieces
        ? Phaser.Math.Between(smallestDrillable, largestPiece)
        : Phaser.Math.Between(FRAGMENT_RADIUS - 2, FRAGMENT_RADIUS + 3)
      const spawn = this.getFractureChildSpawnPoint(x, y, radius, pieceRadius, hitAngle, i, count)
      this.spawnAsteroid(spawn.x, spawn.y, pieceRadius, {
        isFragment: !drillablePieces,
        resourceType,
        resourceUnits: 1,
        mineralsTotal: drillablePieces ? pieceMinerals : undefined,
        identified,
        angle: spawn.angle,
        speed: Phaser.Math.Between(MINED_OUT_PIECE_SPEED_MIN, MINED_OUT_PIECE_SPEED_MAX),
        spawnSettleMs: 900,
        ...spinOpts
      })
    }

    return true
  },

  // The colours an asteroid should show for what the player knows of it.
  getAsteroidTargetColors (asteroid) {
    if (asteroid.isDepleted) {
      return DEPLETED_ASTEROID_COLORS
    }

    if (!asteroid.isIdentified) {
      return UNIDENTIFIED_ASTEROID_COLORS
    }

    // A known rock with nothing in it, such as rubble from a hazard.
    if (!asteroid.isHazard && !asteroid.isFragment && asteroid.mineralsTotal <= 0) {
      return DEPLETED_ASTEROID_COLORS
    }

    if (asteroid.isHazard) {
      return asteroid.resourceColors ?? { base: 0xb63a2f, edge: 0x4b0f0f, crater: 0xe06a3d }
    }

    return asteroid.resourceColors ?? asteroid.asteroidColors
  },

  refreshAsteroidVisual (asteroid) {
    if (!asteroid?.active) {
      return
    }

    let colors = this.getAsteroidTargetColors(asteroid)
    if (asteroid.colorFade) {
      colors = blendAsteroidColors(asteroid.colorFade.from, colors, asteroid.colorFade.progress)
    }

    asteroid.displayedColors = colors
    asteroid.clear()
    drawAsteroid(asteroid, 0, 0, asteroid.radius, colors, asteroid.seedOffset ?? 0)
  },

  /**
   * Fades an asteroid from the colours it shows now into the ones it should
   * show, such as its resource colour once revealed or grey once depleted.
   * Call it after changing what the asteroid should look like.
   */
  fadeAsteroidVisual (asteroid, duration = ASTEROID_COLOR_FADE_MS) {
    if (!asteroid?.active) {
      return
    }

    if (asteroid.colorFade) {
      this.tweens.killTweensOf(asteroid.colorFade)
    }

    const fade = { from: asteroid.displayedColors ?? UNIDENTIFIED_ASTEROID_COLORS, progress: 0 }
    asteroid.colorFade = fade
    this.refreshAsteroidVisual(asteroid)

    this.tweens.add({
      targets: fade,
      progress: 1,
      duration,
      ease: 'Sine.easeInOut',
      onUpdate: () => {
        if (asteroid.colorFade === fade) {
          this.refreshAsteroidVisual(asteroid)
        }
      },
      onComplete: () => {
        if (asteroid.colorFade === fade) {
          asteroid.colorFade = null
          this.refreshAsteroidVisual(asteroid)
        }
      }
    })
  },

  /**
   * Reveals what an asteroid is. With { fade: true } its colours and mineral
   * count fade in rather than appearing at once.
   */
  identifyAsteroid (asteroid, options = {}) {
    if (!asteroid?.active || asteroid.isIdentified) {
      return
    }

    asteroid.isIdentified = true
    asteroid.isScanned = true
    getAudio(this)?.playSfx(AUDIO_KEYS.ASTEROID_IDENTIFIED, {
      source: { x: asteroid.x, y: asteroid.y }
    })
    asteroid.asteroidColors = asteroid.resourceColors ??
      (asteroid.isHazard
        ? { base: 0xb63a2f, edge: 0x4b0f0f, crater: 0xe06a3d }
        : getAsteroidColorsForResource(asteroid.resourceType ?? 'iron'))

    if (options.fade) {
      this.fadeAsteroidVisual(asteroid)
    } else {
      this.refreshAsteroidVisual(asteroid)
    }

    this.revealAsteroidMinerals(asteroid)

    if (options.fade && asteroid.mineralLabel?.active) {
      this.tweens.killTweensOf(asteroid.mineralLabel)
      asteroid.mineralLabel.setAlpha(0)
      this.tweens.add({
        targets: asteroid.mineralLabel,
        alpha: 1,
        duration: ASTEROID_COLOR_FADE_MS,
        ease: 'Sine.easeInOut'
      })
    }
  },

  ensureAsteroidMineralLabel (asteroid) {
    if (asteroid.mineralsTotal <= 0 || asteroid.mineralLabel?.active) {
      return
    }

    asteroid.mineralLabel = this.add.text(asteroid.x, asteroid.y - getAsteroidInteractionRadius(asteroid) - 16, '', uiBoldTextStyle(13, {
      color: getResourceTextColor(asteroid.resourceType),
      stroke: HUD_TEXT_STROKE_COLOR,
      strokeThickness: 3
    }))
    asteroid.mineralLabel.setOrigin(0.5, 1)
    asteroid.mineralLabel.setDepth(12)
    asteroid.mineralLabel.setVisible(false)
  },

  revealAsteroidMinerals (asteroid) {
    if (!asteroid || asteroid.mineralsTotal <= 0) {
      return
    }

    asteroid.mineralsRevealed = true
    this.ensureAsteroidMineralLabel(asteroid)
    this.updateAsteroidMineralLabel(asteroid)
  },

  shouldShowAsteroidMineralLabel (asteroid) {
    return asteroid.mineralsTotal > 0 &&
      !asteroid.isDepleted &&
      asteroid.mineralsRemaining > 0 &&
      asteroid.mineralsRevealed
  },

  shouldShowScannedAsteroidNav (asteroid) {
    if (!asteroid?.active || !asteroid.isScanned || !asteroid.isIdentified) {
      return false
    }

    if (asteroid.mineralsTotal > 0 && (asteroid.isDepleted || asteroid.mineralsRemaining <= 0)) {
      return false
    }

    return true
  },

  removeScannedAsteroidMarker (asteroid) {
    if (!asteroid) {
      return
    }

    asteroid.isScanned = false
    this.scannedAsteroids = (this.scannedAsteroids ?? []).filter((entry) => entry !== asteroid)
  },

  updateAsteroidMineralLabel (asteroid) {
    if (!this.shouldShowAsteroidMineralLabel(asteroid)) {
      if (asteroid?.mineralLabel?.active) {
        asteroid.mineralLabel.setVisible(false)
      }
      return
    }

    this.ensureAsteroidMineralLabel(asteroid)
    asteroid.mineralLabel.setPosition(asteroid.x, asteroid.y - getAsteroidInteractionRadius(asteroid) - 12)
    asteroid.mineralLabel.setText(String(Math.max(0, Math.ceil(asteroid.mineralsRemaining))))
    asteroid.mineralLabel.setVisible(true)
  },

  updateAsteroidMineralLabels () {
    for (const asteroid of this.asteroids) {
      if (asteroid?.mineralsTotal > 0) {
        this.updateAsteroidMineralLabel(asteroid)
      }
    }
  }
}
