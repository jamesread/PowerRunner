import { isDrillableAsteroid, isCollectOnlyAsteroid } from '../utils/asteroids.js'
import { addToCargo } from '../state/economy.js'
import { getAsteroidInteractionRadius } from '../render/asteroid.js'
import {
  getActiveDrillHead,
  cycleDrillHead,
  getEffectiveDrillMsPerUnit,
  getEffectiveDrillUnitsPerCycle,
  applyDrillHeat,
  decayDrillHeat,
  isDrillOverheated,
  getDrillHeadLabel,
  DRILL_HEAT_MAX
} from '../utils/drillHeads.js'
import {
  DRILL_HEAD_PULSE,
  DRILL_OVERHEAT_BLAST_RADIUS,
  DRILL_OVERHEAT_DAMAGE_MIN,
  DRILL_OVERHEAT_DAMAGE_MAX,
  DRILL_STALL_POPUP_MS,
  DRILL_STALL_TEXT,
  DRILL_STALL_TEXT_COLOR
} from '../constants/drillHeads.js'
import { getAudio } from '../audio/AudioManager.js'
import { AUDIO_KEYS } from '../constants/audio.js'
import { emitDrillSparks, shakeCamera, floatText } from '../render/fx.js'

export const drillingMethods = {
  cycleDrillHead () {
    if (!window.gameState.pulseLaserUnlocked || this.isDrilling) {
      return getActiveDrillHead()
    }

    return cycleDrillHead()
  },

  getDrillHudLabel () {
    if (!window.gameState.pulseLaserUnlocked) {
      return ''
    }

    return 'Drill: ' + getDrillHeadLabel() + ' (C)'
  },

  // Asteroids the drill runs against but cannot cut: hazards.
  isDrillTooWeakFor (asteroid) {
    return !!asteroid?.active && asteroid.isHazard && !isCollectOnlyAsteroid(asteroid)
  },

  startDrilling () {
    const asteroid = this.grappleTarget
    if (!isDrillableAsteroid(asteroid)) {
      this.isDrilling = false
      this.isDrillStalled = this.isDrillTooWeakFor(asteroid)
      // The first "Drill too weak" shows straight away.
      this.drillStallPopupMs = DRILL_STALL_POPUP_MS
      return
    }

    this.isDrilling = true
    this.drillProgressMs = 0
    asteroid.drillHeat = asteroid.drillHeat ?? 0

    const drillHead = getActiveDrillHead()
    if (drillHead === DRILL_HEAD_PULSE && asteroid.resourceType === 'crystal') {
      asteroid.drillHeat = DRILL_HEAT_MAX
      getAudio(this)?.playSfx(AUDIO_KEYS.DRILL_PULSE_BURST, {
        source: { x: asteroid.x, y: asteroid.y }
      })
      this.triggerAsteroidOverheatExplosion(asteroid)
    }
  },

  stopDrilling () {
    this.isDrilling = false
    this.isDrillStalled = false
    this.drillProgressMs = 0
    getAudio(this)?.stopLoop(AUDIO_KEYS.DRILL_LOOP)

    if (this.drillArm) {
      this.drillArm.clear()
    }
  },

  applyOverheatBurstDamage (blastX, blastY) {
    if (!this.player?.active) {
      return
    }

    const dx = this.player.x - blastX
    const dy = this.player.y - blastY
    const dist = Math.hypot(dx, dy)

    if (dist > DRILL_OVERHEAT_BLAST_RADIUS) {
      return
    }

    const falloff = 1 - (dist / DRILL_OVERHEAT_BLAST_RADIUS)
    const damage = Math.round(
      DRILL_OVERHEAT_DAMAGE_MIN + ((DRILL_OVERHEAT_DAMAGE_MAX - DRILL_OVERHEAT_DAMAGE_MIN) * falloff)
    )

    this.triggerShipDamageFeedback()
    this.changeHealth(-damage)
    if (this.isShipDestroying) {
      return
    }

    const push = 120 * falloff
    const pushDist = Math.max(1, dist)
    this.player.body.velocity.x += (dx / pushDist) * push
    this.player.body.velocity.y += (dy / pushDist) * push
  },

  spawnOverheatBlastFx (x, y) {
    const ring = this.add.circle(x, y, DRILL_OVERHEAT_BLAST_RADIUS, 0xff6644, 0.45)
    ring.setDepth(7)
    ring.setScale(0.08)

    this.tweens.add({
      targets: ring,
      scale: 1,
      alpha: 0,
      duration: 380,
      ease: 'Cubic.easeOut',
      onComplete: () => {
        ring.destroy()
      }
    })

    shakeCamera(this, 1)
  },

  // A mined-out asteroid breaks into smaller pieces that can be mined again.
  // If the field is too full for more pieces, it stays whole and fades to the
  // depleted colour instead.
  finishMinedOutAsteroid (asteroid) {
    asteroid.mineralsRemaining = 0
    getAudio(this)?.playSfx(AUDIO_KEYS.MINERAL_DEPLETED, {
      source: { x: asteroid.x, y: asteroid.y }
    })
    this.stopDrilling()

    const awayFromShip = Math.atan2(asteroid.y - this.player.y, asteroid.x - this.player.x)
    if (this.breakMinedOutAsteroid(asteroid, awayFromShip)) {
      shakeCamera(this, 0.4)
      this.renderDrillArm()
      return
    }

    asteroid.isDepleted = true
    this.fadeAsteroidVisual(asteroid)
    this.removeScannedAsteroidMarker(asteroid)
    this.updateAsteroidMineralLabel(asteroid)
    this.renderDrillArm()
  },

  triggerAsteroidOverheatExplosion (asteroid) {
    if (!asteroid?.active) {
      this.stopDrilling()
      return
    }

    const blastX = asteroid.x
    const blastY = asteroid.y
    getAudio(this)?.playSfx(AUDIO_KEYS.DRILL_OVERHEAT, {
      source: { x: blastX, y: blastY }
    })

    if (this.grappleTarget === asteroid) {
      this.releaseGrapple()
    }

    this.stopDrilling()
    this.spawnOverheatBlastFx(blastX, blastY)
    this.applyOverheatBurstDamage(blastX, blastY)

    if (asteroid.isScanned) {
      this.scannedAsteroids = (this.scannedAsteroids ?? []).filter((entry) => entry !== asteroid)
    }

    const hitAngle = Math.atan2(asteroid.y - this.player.y, asteroid.x - this.player.x)
    this.fractureAsteroid(asteroid, hitAngle, {
      speedMin: 70,
      speedMax: 150
    })
  },

  renderDrillArm (delta = 0) {
    if (!this.drillArm) {
      return
    }

    this.drillArm.clear()
    const drillRunning = this.isDrilling || this.isDrillStalled
    if (!drillRunning || this.grappleState !== 'attached' || !this.grappleTarget?.active) {
      return
    }

    const asteroid = this.grappleTarget
    const drillHead = getActiveDrillHead()
    const angle = Math.atan2(asteroid.y - this.player.y, asteroid.x - this.player.x)
    const noseOffset = this.playerShipMetrics.noseOffset
    const armStartX = this.player.x + (Math.cos(angle) * noseOffset * 0.35)
    const armStartY = this.player.y + (Math.sin(angle) * noseOffset * 0.35)
    const fullReach = Math.min(getAsteroidInteractionRadius(asteroid) * 0.72, Math.hypot(asteroid.x - armStartX, asteroid.y - armStartY) - 4)
    // A stalled bit judders against the surface instead of biting in.
    const reach = this.isDrillStalled
      ? fullReach - 2 - (Math.abs(Math.sin(this.drillPulseTimer * 0.045)) * 3)
      : fullReach
    const armEndX = armStartX + (Math.cos(angle) * reach)
    const armEndY = armStartY + (Math.sin(angle) * reach)
    const pulse = (Math.sin(this.drillPulseTimer * 0.02) + 1) / 2
    const heatRatio = (asteroid.drillHeat ?? 0) / DRILL_HEAT_MAX

    if (heatRatio > 0.05) {
      const heatRadius = getAsteroidInteractionRadius(asteroid) + (heatRatio * 10)
      this.drillArm.fillStyle(0xff5533, 0.08 + (heatRatio * 0.22))
      this.drillArm.fillCircle(asteroid.x, asteroid.y, heatRadius)
      this.drillArm.lineStyle(2, 0xff8866, 0.25 + (heatRatio * 0.45))
      this.drillArm.strokeCircle(asteroid.x, asteroid.y, heatRadius)
    }

    if (drillHead === DRILL_HEAD_PULSE) {
      this.drillArm.lineStyle(4, 0x1a4a66, 1)
      this.drillArm.beginPath()
      this.drillArm.moveTo(armStartX, armStartY)
      this.drillArm.lineTo(armEndX, armEndY)
      this.drillArm.strokePath()

      this.drillArm.lineStyle(2, 0x6fd4ff, 0.95)
      this.drillArm.beginPath()
      this.drillArm.moveTo(armStartX, armStartY)
      this.drillArm.lineTo(armEndX, armEndY)
      this.drillArm.strokePath()

      const bitSize = 4 + (pulse * 3)
      this.drillArm.fillStyle(0x9be8ff, 0.85 + (pulse * 0.15))
      this.drillArm.fillCircle(armEndX, armEndY, bitSize)
      this.drillArm.lineStyle(1.5, 0xd6f7ff, 1)
      this.drillArm.strokeCircle(armEndX, armEndY, bitSize + 2)
      return
    }

    this.drillArm.lineStyle(4, 0x2f4257, 1)
    this.drillArm.beginPath()
    this.drillArm.moveTo(armStartX, armStartY)
    this.drillArm.lineTo(armEndX, armEndY)
    this.drillArm.strokePath()

    this.drillArm.lineStyle(2, 0x9fb0bf, 0.95)
    this.drillArm.beginPath()
    this.drillArm.moveTo(armStartX, armStartY)
    this.drillArm.lineTo(armEndX, armEndY)
    this.drillArm.strokePath()

    const bitSize = 5 + (pulse * 2)
    this.drillArm.fillStyle(0xd35d5d, 1)
    this.drillArm.fillCircle(armEndX, armEndY, bitSize)
    this.drillArm.lineStyle(1.5, 0x0f1720, 1)
    this.drillArm.strokeCircle(armEndX, armEndY, bitSize)

    const sparkX = armEndX + (Math.cos(angle + (Math.PI / 2)) * (3 + (pulse * 2)))
    const sparkY = armEndY + (Math.sin(angle + (Math.PI / 2)) * (3 + (pulse * 2)))
    this.drillArm.fillStyle(0xffd36d, 0.55 + (pulse * 0.35))
    this.drillArm.fillCircle(sparkX, sparkY, 2)
    this.drillArm.fillCircle(armEndX - (Math.cos(angle) * 3), armEndY - (Math.sin(angle) * 3), 1.5)

    if (delta > 0 && !this.isDrillStalled) {
      emitDrillSparks(this.fx, armEndX, armEndY, angle + Math.PI, asteroid.resourceType, delta)
    }
  },

  updateDrillHeatDecay (delta) {
    for (const asteroid of this.asteroids) {
      if (!asteroid?.active || (asteroid.drillHeat ?? 0) <= 0) {
        continue
      }

      if (this.isDrilling && this.grappleTarget === asteroid) {
        continue
      }

      asteroid.drillHeat = decayDrillHeat(asteroid.drillHeat, delta)
    }
  },

  // The drill runs but cuts nothing: a repeating "Drill too weak" popup.
  updateStalledDrill (delta) {
    if (!this.grappleTarget?.active) {
      this.stopDrilling()
      return
    }

    this.drillStallPopupMs = (this.drillStallPopupMs ?? 0) + delta
    if (this.drillStallPopupMs >= DRILL_STALL_POPUP_MS && this.player?.active) {
      this.drillStallPopupMs = 0
      floatText(this, this.player.x, this.player.y - 22, DRILL_STALL_TEXT, DRILL_STALL_TEXT_COLOR)
    }

    this.renderDrillArm(delta)
  },

  updateDrilling (delta) {
    this.updateDrillHeatDecay(delta)

    if (this.grappleState !== 'attached') {
      this.stopDrilling()
      return
    }

    this.drillPulseTimer += delta

    if (this.isDrillStalled) {
      this.updateStalledDrill(delta)
      return
    }

    if (!this.isDrilling) {
      this.renderDrillArm()
      return
    }

    const asteroid = this.grappleTarget
    if (!asteroid?.active || asteroid.isDepleted || asteroid.mineralsRemaining <= 0) {
      this.stopDrilling()
      return
    }

    const drillHead = getActiveDrillHead()
    asteroid.drillHeat = applyDrillHeat(
      asteroid.drillHeat ?? 0,
      delta,
      drillHead,
      asteroid.resourceType
    )

    if (isDrillOverheated(asteroid.drillHeat)) {
      this.triggerAsteroidOverheatExplosion(asteroid)
      return
    }

    this.drillProgressMs += delta
    const drillMsPerUnit = getEffectiveDrillMsPerUnit(window.gameState.drillSpeedLevel ?? 0, drillHead)
    const unitsPerCycle = getEffectiveDrillUnitsPerCycle(window.gameState.drillYieldLevel ?? 0, drillHead)

    while (this.drillProgressMs >= drillMsPerUnit && asteroid.mineralsRemaining > 0) {
      this.drillProgressMs -= drillMsPerUnit
      const resourceType = asteroid.resourceType ?? 'iron'
      let extracted = 0

      for (let unit = 0; unit < unitsPerCycle && asteroid.mineralsRemaining > 0; unit++) {
        if (!addToCargo(resourceType, 1)) {
          this.stopDrilling()
          break
        }

        asteroid.mineralsRemaining -= 1
        extracted += 1
      }

      if (extracted <= 0) {
        break
      }

      this.activeResourcePulseKey = resourceType
      if (this.tweenResourcesChanged) {
        this.tweenResourcesChanged.restart()
      }
      this.showCargoPickup(resourceType, extracted)

      if (asteroid.mineralsRemaining <= 0) {
        this.finishMinedOutAsteroid(asteroid)
        return
      }

      this.updateAsteroidMineralLabel(asteroid)
    }

    this.renderDrillArm(delta)
  }
}
