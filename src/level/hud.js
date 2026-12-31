import { Phaser } from '../phaser.js'
import { RESOURCE_TYPES } from '../constants/resources.js'
import { getCargoAmount } from '../state/economy.js'
import {
  createHudText,
  placeHudBox,
  getHudBoxNaturalWidth,
  getHudBoxBottom,
  getYClearOfHudBoxes
} from '../ui/hud.js'
import { HUD_MARGIN, HUD_ROW_GAP, HUD_COLUMN_GAP, HUD_RIGHT_COLUMN_MIN_WIDTH } from '../constants/theme.js'
import { createResourceHudBoxes, updateResourceHudBoxes } from '../ui/resourceHud.js'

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

  getResourceHudEndX () {
    let xOffset = this.resourceHudBoxes?.x ?? 10

    if (this.resourceHudBoxes?.items) {
      for (const resourceKey of RESOURCE_TYPES) {
        const hudItem = this.resourceHudBoxes.items[resourceKey]
        if (hudItem?.label?.hudBox) {
          xOffset = hudItem.label.hudBox.x + hudItem.label.hudBox.width + this.resourceHudBoxes.gap
        }
      }
    }

    return xOffset
  },

  updateLevelHudLayout () {
    if (!this.txtHp || !this.txtCargo || !this.txtLevel) {
      return
    }

    const width = this.scale.width || this.sys.game.canvas.width
    const left = HUD_MARGIN
    const top = HUD_MARGIN

    // Left, row 1: resources (laid out by updateResourceHudBoxes), then level.
    placeHudBox(this.txtLevel, this.getResourceHudEndX(), top)

    // Left, row 2: cargo and charges, flush with the left edge of row 1.
    const row2Top = getHudBoxBottom(this.txtLevel) + HUD_ROW_GAP
    placeHudBox(this.txtCargo, left, row2Top)

    if (this.txtCharges) {
      placeHudBox(this.txtCharges, this.txtCargo.hudBox.x + this.txtCargo.hudBox.width + HUD_COLUMN_GAP, row2Top)
    }

    // Right column: hull, fuel, battery, one width, flush with the right edge.
    const column = [this.txtHp, this.txtFuel, this.txtBattery].filter(Boolean)
    const columnWidth = Math.max(HUD_RIGHT_COLUMN_MIN_WIDTH, ...column.map(getHudBoxNaturalWidth))
    const columnX = width - HUD_MARGIN - columnWidth
    let rowTop = top

    for (const label of column) {
      placeHudBox(label, columnX, rowTop, columnWidth)
      rowTop = getHudBoxBottom(label) + HUD_ROW_GAP
    }
  },

  getHudBoxes () {
    const labels = [
      ...(this.resourceHudBoxes ? Object.values(this.resourceHudBoxes.items).map((item) => item.label) : []),
      this.txtLevel,
      this.txtCargo,
      this.txtCharges,
      this.txtHp,
      this.txtFuel,
      this.txtBattery
    ]

    return labels.filter((label) => label?.hudBox).map((label) => label.hudBox)
  },

  // Keeps floating screen-space markers (dock label, nav arrows) off the HUD.
  getYClearOfHud (x, y, halfW, halfH) {
    return getYClearOfHudBoxes(this.getHudBoxes(), x, y, halfW, halfH)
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

    this.resourceHudBoxes = createResourceHudBoxes(this, HUD_MARGIN, HUD_MARGIN + 4, { gap: HUD_COLUMN_GAP, style: textStyle })
    this.txtHp = createHudText(this, 0, 10, 'hull', textStyle, { minWidth: 160 })
    this.txtFuel = createHudText(this, 0, 34, 'fuel', textStyle, { minWidth: 160 })
    this.txtBattery = createHudText(this, 0, 58, 'battery', textStyle, { minWidth: 160 })
    this.txtLevel = createHudText(this, 0, 10, 'lvl', textStyle, { minWidth: 92 })
    this.txtCargo = createHudText(this, 0, 34, 'cargo', textStyle, { minWidth: 110 })
    this.txtCharges = createHudText(this, 0, 34, 'charges', textStyle, { minWidth: 140 })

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

    updateResourceHudBoxes(this.resourceHudBoxes, getCargoAmount)
    this.updateLevelHudLayout()
  }
}
