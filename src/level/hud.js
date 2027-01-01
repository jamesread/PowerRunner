import { Phaser } from '../phaser.js'
import { getCargoAmount } from '../state/economy.js'
import {
  createHudText,
  syncHudTextBox,
  layoutHudTextLeft,
  layoutHudTextRight,
  layoutHudTextCenter,
  HUD_LEFT_MARGIN,
  HUD_RIGHT_MARGIN,
  HUD_LINE_SPACING
} from '../ui/hud.js'
import {
  createResourceHudBoxes,
  updateResourceHudBoxes,
  formatCargoWithBankedLabel
} from '../ui/resourceHud.js'

const HUD_ROW_Y = 10

export const hudMethods = {
  registerLevelResizeHandler () {
    this.scale.on('resize', this.onLevelResize, this)
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.scale.off('resize', this.onLevelResize, this)
    })
  },

  onLevelResize () {
    this.updateLevelHudLayout()
    this.updateScannerHudLayout()
    this.layoutPauseMenu()
  },

  getShipReadoutEndX () {
    let maxRight = HUD_LEFT_MARGIN

    for (const label of [this.txtHp, this.txtFuel, this.txtBattery]) {
      if (label?.hudBox) {
        maxRight = Math.max(maxRight, label.hudBox.x + label.hudBox.width)
      }
    }

    return maxRight
  },

  updateLevelHudLayout () {
    if (!this.txtHp || !this.txtCargo || !this.txtLevel) {
      return
    }

    const width = this.scale.width || this.sys.game.canvas.width
    const row1Y = HUD_ROW_Y
    const leftX = HUD_LEFT_MARGIN
    const rightX = width - HUD_RIGHT_MARGIN

    layoutHudTextLeft(this.txtHp, leftX, row1Y)

    if (this.txtFuel) {
      layoutHudTextLeft(this.txtFuel, leftX, row1Y + HUD_LINE_SPACING)
    }

    if (this.txtBattery) {
      layoutHudTextLeft(this.txtBattery, leftX, row1Y + (HUD_LINE_SPACING * 2))
    }

    updateResourceHudBoxes(
      this.resourceHudBoxes,
      getCargoAmount,
      formatCargoWithBankedLabel,
      { rightX, y: row1Y }
    )

    layoutHudTextCenter(this.txtLevel, width / 2, row1Y)
    syncHudTextBox(this.txtLevel)

    const cargoY = row1Y + HUD_LINE_SPACING
    layoutHudTextRight(this.txtCargo, rightX, cargoY)
    syncHudTextBox(this.txtCargo)

    const chargesY = cargoY + HUD_LINE_SPACING
    if (this.txtCharges) {
      layoutHudTextRight(this.txtCharges, rightX, chargesY)
      syncHudTextBox(this.txtCharges)
    }

    if (this.txtDrill?.active) {
      const drillLabel = this.getDrillHudLabel?.() ?? ''
      const showDrill = drillLabel.length > 0
      this.txtDrill.setVisible(showDrill)
      this.txtDrill.hudBox?.setVisible(showDrill)

      if (showDrill) {
        const height = this.scale.height || this.sys.game.canvas.height
        layoutHudTextLeft(this.txtDrill, leftX, height - 36)
      }
    }
  },

  fixHudToCamera () {
    const hudItems = [
      ...(this.resourceHudBoxes ? Object.values(this.resourceHudBoxes.items).flatMap((item) => [item.label, item.icon, item.label.hudBox]) : []),
      this.txtHp,
      this.txtHp?.hudBox,
      this.txtFuel,
      this.txtFuel?.hudBox,
      this.txtBattery,
      this.txtBattery?.hudBox,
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
      this.scannerChargeText,
      ...(this.devMenuItems ?? [])
    ]

    for (const item of hudItems) {
      if (item?.setScrollFactor) {
        item.setScrollFactor(0)
        item.setDepth(500)
      }
    }
  },

  createHud () {
    const textStyle = { color: '#000000', fontSize: 16, fontFamily: 'sans-serif' }

    this.resourceHudBoxes = createResourceHudBoxes(this, 10, 10, { gap: 16, style: textStyle })
    this.txtHp = createHudText(this, 0, HUD_ROW_Y, 'hull', textStyle, { minWidth: 160 })
    this.txtFuel = createHudText(this, 0, HUD_ROW_Y + HUD_LINE_SPACING, 'fuel', textStyle, { minWidth: 160 })
    this.txtBattery = createHudText(this, 0, HUD_ROW_Y + (HUD_LINE_SPACING * 2), 'battery', textStyle, { minWidth: 160 })
    this.txtLevel = createHudText(this, 0, HUD_ROW_Y, 'lvl', textStyle, { minWidth: 190 })
    this.txtCargo = createHudText(this, 0, HUD_ROW_Y + HUD_LINE_SPACING, 'cargo', textStyle, { minWidth: 110 })
    this.txtCharges = createHudText(this, 0, HUD_ROW_Y + HUD_LINE_SPACING, 'charges', textStyle, { minWidth: 140 })
    this.txtDrill = createHudText(this, 0, HUD_ROW_Y + HUD_LINE_SPACING, 'drill', textStyle, { minWidth: 170 })
    this.txtDrill.setVisible(false)
    this.txtDrill.hudBox.setVisible(false)

    this.tweenResourcesChanged = this.tweens.addCounter({
      from: 0,
      to: 1,
      yoyo: true,
      repeat: 0,
      persist: true,
      duration: 100,
      onUpdate: (tween) => {
        if (!this.activeResourcePulseKey || !this.resourceHudBoxes.items[this.activeResourcePulseKey]) {
          return
        }

        this.resourceHudBoxes.items[this.activeResourcePulseKey].label.setFontSize(16 + (3 * tween.getValue()))
      }
    })

    this.tweenHpChanged = this.tweens.addCounter({
      from: 0,
      to: 1,
      yoyo: true,
      repeat: 0,
      persist: true,
      duration: 100,
      onUpdate: (tween) => {
        this.txtHp.setFontSize(16 + (3 * tween.getValue()))

        let r = parseInt((window.gameState.playerCurrentHealth / window.gameState.playerMaxHealth) * 100)
        r = 100 - r
        r = Math.max(10, r)
        r = Math.min(99, r)
        r = '#' + r.toString() + '0000'

        this.txtHp.setColor(r)
      }
    })

    this.tweenFuelChanged = this.tweens.addCounter({
      from: 0,
      to: 1,
      yoyo: true,
      repeat: 0,
      persist: true,
      duration: 100,
      onUpdate: (tween) => {
        if (!this.txtFuel) {
          return
        }

        this.txtFuel.setFontSize(16 + (3 * tween.getValue()))
      }
    })

    this.tweenBatteryChanged = this.tweens.addCounter({
      from: 0,
      to: 1,
      yoyo: true,
      repeat: 0,
      persist: true,
      duration: 100,
      onUpdate: (tween) => {
        if (!this.txtBattery) {
          return
        }

        this.txtBattery.setFontSize(16 + (3 * tween.getValue()))
      }
    })

    this.createDockingNavHud()
    this.createScannerHud()

    updateResourceHudBoxes(this.resourceHudBoxes, getCargoAmount, formatCargoWithBankedLabel)
    this.updateLevelHudLayout()
  }
}
