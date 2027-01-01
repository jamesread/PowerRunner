import { Phaser } from '../phaser.js'
import { prepareShipForUndock } from '../state/ship.js'
import { getAudio } from '../audio/AudioManager.js'
import { AUDIO_KEYS } from '../constants/audio.js'
import {
  SCENE_CROSSFADE_MS,
  SHIP_UNDOCK_TRANSITION_MS,
  SHIP_DOCK_APPROACH_MS,
  SHIP_TRANSITION_LAUNCH_DISTANCE
} from '../constants/transitions.js'

// The ship sits upright in the collar (heading straight up the screen).
const DOCKED_SHIP_HEADING = -Math.PI / 2

export const shipTransitionMethods = {
  setLevelHudAlpha (alpha) {
    const hudItems = [
      ...(this.resourceHudBoxes ? Object.values(this.resourceHudBoxes.items).flatMap((item) => [item.label, item.icon, item.label.hudBox]) : []),
      this.txtHp,
      this.txtHp?.hudBox,
      this.txtHp?.hudMeter,
      this.txtFuel,
      this.txtFuel?.hudBox,
      this.txtFuel?.hudMeter,
      this.txtBattery,
      this.txtBattery?.hudBox,
      this.txtBattery?.hudMeter,
      this.txtCargo,
      this.txtCargo?.hudBox,
      this.txtLevel,
      this.txtLevel?.hudBox,
      this.txtCharges,
      this.txtCharges?.hudBox,
      this.txtDrill,
      this.txtDrill?.hudBox,
      this.dockNavArrow,
      this.dockNavDistanceBg,
      this.dockNavDistanceText,
      this.scanTargetNav,
      this.scannerChargeBg,
      this.scannerChargeFill,
      this.scannerChargeText
    ]

    for (const item of hudItems) {
      if (item?.setAlpha) {
        item.setAlpha(alpha)
      }
    }
  },

  finishShipTransition () {
    this.isShipTransitionActive = false
    this.playerThrusters?.clear()
    if (this.player) {
      this.player.setAlpha(1)
    }
    this.setLevelHudAlpha(1)
    this.refreshScannerHudVisibility?.()
    this.startLevelMusic?.()
  },

  // The mothership screen has just zoomed out to this exact view of the docked
  // ship and is fading out over it. Hold still until it has gone, then launch
  // straight out of the collar while the HUD fades in.
  beginUndockTransition () {
    if (!this.player) {
      return
    }

    this.isShipTransitionActive = true
    this.canAutoDock = false
    this.player.body.setVelocity(0, 0)
    this.player.setPosition(this.dockingPortX, this.dockingPortY)
    this.shipHeading = DOCKED_SHIP_HEADING
    this.player.setRotation(this.shipHeading + (Math.PI / 2))
    this.refreshLevelHudReadouts()
    this.setLevelHudAlpha(0)

    const launchX = this.player.x + (Math.cos(this.shipHeading) * SHIP_TRANSITION_LAUNCH_DISTANCE)
    const launch = { t: 0 }

    this.tweens.add({
      targets: this.player,
      x: launchX,
      y: this.player.y + (Math.sin(this.shipHeading) * SHIP_TRANSITION_LAUNCH_DISTANCE),
      delay: SCENE_CROSSFADE_MS,
      duration: SHIP_UNDOCK_TRANSITION_MS,
      ease: 'Sine.InOut',
      onStart: () => {
        getAudio(this)?.playSfx(AUDIO_KEYS.UNDOCK_LAUNCH)
      },
      onUpdate: (tween) => {
        // Main engine for the push out of the collar, then coast to a stop.
        this.renderPlayerThrusters(tween.progress < 0.6, false)
      }
    })

    this.tweens.add({
      targets: launch,
      t: 1,
      delay: SCENE_CROSSFADE_MS,
      duration: SHIP_UNDOCK_TRANSITION_MS,
      ease: 'Sine.Out',
      onUpdate: () => {
        this.setLevelHudAlpha(launch.t)
      },
      onComplete: () => {
        this.finishShipTransition()
      }
    })
  },

  // Glide into the collar, turn upright and fade the HUD, so the last frame
  // matches the mothership screen zoomed out on the docked ship. onComplete
  // then crossfades to that screen, which zooms back in.
  beginReturnShipTransition (onComplete) {
    if (!this.player || this.isShipTransitionActive) {
      return
    }

    this.isShipTransitionActive = true
    this.isReturningToMothership = true
    this.canAutoDock = false
    prepareShipForUndock()
    this.fuelLostGraceMs = 0
    this.releaseGrapple()
    this.clearPlacedCharges()
    this.resetScannerState()
    this.player.body.setVelocity(0, 0)
    this.playerThrusters?.clear()

    const uprightRotation = DOCKED_SHIP_HEADING + (Math.PI / 2)
    const rotationDelta = Phaser.Math.Angle.Wrap(uprightRotation - this.player.rotation)
    const approach = { t: 0 }

    this.tweens.add({
      targets: this.player,
      x: this.dockingPortX,
      y: this.dockingPortY,
      rotation: this.player.rotation + rotationDelta,
      duration: SHIP_DOCK_APPROACH_MS,
      ease: 'Sine.InOut',
      onComplete: () => {
        this.shipHeading = DOCKED_SHIP_HEADING
        this.player.setRotation(uprightRotation)
      }
    })

    this.tweens.add({
      targets: approach,
      t: 1,
      duration: SHIP_DOCK_APPROACH_MS,
      ease: 'Sine.In',
      onUpdate: () => {
        this.setLevelHudAlpha(1 - approach.t)
      },
      onComplete: () => {
        onComplete()
      }
    })
  }
}
