import { Phaser } from '../phaser.js'
import { getCargoAmount } from '../state/economy.js'
import {
  createHudText,
  syncHudTextBox,
  placeHudBox,
  placeHudBoxRight,
  getHudBoxNaturalWidth,
  getHudBoxBottom,
  getYClearOfHudBoxes
} from '../ui/hud.js'
import { HUD_MARGIN, HUD_ROW_GAP, HUD_COLUMN_GAP, HUD_RIGHT_COLUMN_MIN_WIDTH } from '../constants/theme.js'
import {
  createResourceHudBoxes,
  updateResourceHudBoxes,
  formatCargoWithBankedLabel
} from '../ui/resourceHud.js'

// Resource labels carry 4px of vertical padding inside their boxes.
const RESOURCE_HUD_PADDING_Y = 4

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
    let maxRight = HUD_MARGIN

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
    const height = this.scale.height || this.sys.game.canvas.height
    const left = HUD_MARGIN
    const right = width - HUD_MARGIN
    const top = HUD_MARGIN

    // Left column: hull, fuel, battery, one width, flush with the left edge.
    const column = [this.txtHp, this.txtFuel, this.txtBattery].filter(Boolean)
    const columnWidth = Math.max(HUD_RIGHT_COLUMN_MIN_WIDTH, ...column.map(getHudBoxNaturalWidth))
    let leftTop = top

    for (const label of column) {
      placeHudBox(label, left, leftTop, columnWidth)
      leftTop = getHudBoxBottom(label) + HUD_ROW_GAP
    }

    // Right: resources flush with the right edge, cargo and charges below.
    updateResourceHudBoxes(
      this.resourceHudBoxes,
      getCargoAmount,
      formatCargoWithBankedLabel,
      { rightX: right, y: top + RESOURCE_HUD_PADDING_Y }
    )

    const resourceBoxes = Object.values(this.resourceHudBoxes.items).map((item) => item.label)
    const rightColumn = [this.txtCargo, this.txtCharges].filter(Boolean)
    const rightColumnWidth = Math.max(...rightColumn.map(getHudBoxNaturalWidth))
    let rightTop = Math.max(...resourceBoxes.map(getHudBoxBottom)) + HUD_ROW_GAP

    for (const label of rightColumn) {
      placeHudBoxRight(label, right, rightTop, rightColumnWidth)
      rightTop = getHudBoxBottom(label) + HUD_ROW_GAP
    }

    // Centre: level.
    syncHudTextBox(this.txtLevel)
    placeHudBox(this.txtLevel, Math.round((width - this.txtLevel.hudBox.width) / 2), top)

    // Bottom left: the fitted drill head, when there is one.
    if (this.txtDrill?.active) {
      const drillLabel = this.getDrillHudLabel?.() ?? ''
      const showDrill = drillLabel.length > 0
      this.txtDrill.setVisible(showDrill)
      this.txtDrill.hudBox?.setVisible(showDrill)

      if (showDrill) {
        syncHudTextBox(this.txtDrill)
        placeHudBox(this.txtDrill, left, height - HUD_MARGIN - this.txtDrill.hudBox.height)
      }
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
      this.txtBattery,
      this.txtDrill?.visible ? this.txtDrill : null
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

    this.resourceHudBoxes = createResourceHudBoxes(this, HUD_MARGIN, HUD_MARGIN + RESOURCE_HUD_PADDING_Y, { gap: HUD_COLUMN_GAP, style: textStyle })
    this.txtHp = createHudText(this, 0, HUD_MARGIN, 'hull', textStyle, { minWidth: 160 })
    this.txtFuel = createHudText(this, 0, HUD_MARGIN, 'fuel', textStyle, { minWidth: 160 })
    this.txtBattery = createHudText(this, 0, HUD_MARGIN, 'battery', textStyle, { minWidth: 160 })
    this.txtLevel = createHudText(this, 0, HUD_MARGIN, 'lvl', textStyle, { minWidth: 190 })
    this.txtCargo = createHudText(this, 0, HUD_MARGIN, 'cargo', textStyle, { minWidth: 110 })
    this.txtCharges = createHudText(this, 0, HUD_MARGIN, 'charges', textStyle, { minWidth: 140 })
    this.txtDrill = createHudText(this, 0, HUD_MARGIN, 'drill', textStyle, { minWidth: 170 })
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
