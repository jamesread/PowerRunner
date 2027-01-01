import { Phaser } from '../phaser.js'

import {
  ShopItemSpeed,
  ShopItemHealth,
  ShopItemTractorBeam,
  ShopItemShipScanner,
  ShopItemHullNanobots,
  ShopItemFuelCapacity,
  ShopItemBatteryCapacity,
  ShopItemSupercapacitors,
  ShopItemGrappleWinch,
  ShopItemDrillSpeed,
  ShopItemDrillYield,
  ShopItemPulseLaser,
  ShopItemCargoHold,
  ShopItemRepair,
  ShopItemExplosiveCharge,
  ShopItemEndGirderCount
} from '../shop/items.js'
import {
  getTechTreeNodePosition,
  findInitialMenuSelectionIndex,
  findMenuSelectionInDirection,
  isMenuButtonNavigable,
  isMenuButtonPurchasable,
  createSimpleMenuButton
} from '../shop/menu.js'
import { canAffordCost, spendCost, getCargoTotal, hasCargoRemaining, getResourceAmount, transferCargoToResources } from '../state/economy.js'
import { awardPurchaseScore, getLevelScoreHudLabel } from '../utils/score.js'
import {
  startCargoUnloadAnimation,
  updateCargoUnloadAnimation,
  finishCargoUnloadImmediate,
  isCargoUnloadActive,
  getCargoUnloadProgress
} from '../ui/cargoUnload.js'
import { TECH_TREE_EDGES, TECH_TREE_CATEGORIES, getTechTreeCategoryLabelPosition, getTechTreeCategoryDividerSegments, getTechTreeRightEdge, TECH_TREE_CATEGORY_DIVIDER_COLOR, TECH_TREE_CATEGORY_DIVIDER_ALPHA, TECH_TREE_CATEGORY_DIVIDER_WIDTH, TECH_TREE_SHOP_BUTTON_WIDTH, TECH_TREE_SHOP_BUTTON_HEIGHT } from '../constants/techTree.js'
import { RESOURCE_TYPES } from '../constants/resources.js'
import { createParallaxStarfield, renderParallaxStarfield } from '../render/starfield.js'
import { createResourceHudBoxes, updateResourceHudBoxes, setResourceHudCostHighlight, createResourceIcon, RESOURCE_HUD_PADDING_Y } from '../ui/resourceHud.js'
import { HUD_MARGIN, HUD_ROW_GAP, HUD_COLUMN_GAP, HUD_RIGHT_COLUMN_MIN_WIDTH, SPACE_BG_COLOR, HUD_TEXT_COLOR } from '../constants/theme.js'
import {
  createHudText,
  syncHudTextBox,
  placeHudBox,
  getHudBoxNaturalWidth,
  getHudBoxBottom,
  layoutHudTextRight,
  formatHullHudLabel,
  formatFuelHudLabel,
  formatBatteryHudLabel,
  applyHullIntegrityHudStyle,
  applyFuelHudStyle,
  applyBatteryHudStyle,
  applyCargoHudStyle
} from '../ui/hud.js'
import { PLAYER_FUEL_MAX_DEFAULT } from '../constants/player.js'

import { buildScreenMothershipLayout, buildLevelMothershipLayoutAroundDock, drawMothershipHull, drawMothershipThrusters, LEVEL_SHIP_SCALE } from '../render/mothership.js'
import { drawPlayerShipIcon } from '../render/player.js'
import { getActiveGamepad } from '../input/gamepad.js'
import {
  pollDirectionalMenuGamepad,
  pollDirectionalMenuGamepadAction
} from '../input/menuNavigation.js'
import { toggleGameFullscreen, getFullscreenLabel, registerFullscreenRefresh, isFullscreenAvailable } from '../ui/fullscreen.js'
import {
  createAudioVolumeMenuControls,
  layoutAudioVolumeRows,
  tryAdjustAudioVolume,
  isVolumeMenuButton
} from '../ui/audioVolumeMenu.js'
import { SHIP_DOCK_ZOOM_MS, SCENE_CROSSFADE_MS } from '../constants/transitions.js'
import { startLevelTransition } from '../game/transitions.js'
import { getDockZoomTransform, getDockZoomHullBlend } from '../utils/dockZoom.js'
import { MOTHERSHIP_SHIELD_RADIUS, DOCK_AUTO_DISTANCE_PX } from '../constants/asteroids.js'
import { getAudio } from '../audio/AudioManager.js'
import { AUDIO_KEYS } from '../constants/audio.js'
import { uiTextStyle, uiBoldTextStyle } from '../ui/textStyle.js'
import { getViewSize } from '../ui/viewport.js'
import { fitTechTreeLayout, scaleTechTreePoint } from '../shop/techTreeLayout.js'

class MothershipScene extends Phaser.Scene {
  constructor () {
    super({
      key: 'mothership',
      active: false
    })

    this.shopItems = []
    this.constructShopItem(new ShopItemSpeed())
    this.constructShopItem(new ShopItemHealth())
    this.constructShopItem(new ShopItemTractorBeam())
    this.constructShopItem(new ShopItemShipScanner())
    this.constructShopItem(new ShopItemHullNanobots())
    this.constructShopItem(new ShopItemFuelCapacity())
    this.constructShopItem(new ShopItemBatteryCapacity())
    this.constructShopItem(new ShopItemSupercapacitors())
    this.constructShopItem(new ShopItemGrappleWinch())
    this.constructShopItem(new ShopItemDrillSpeed())
    this.constructShopItem(new ShopItemDrillYield())
    this.constructShopItem(new ShopItemPulseLaser())
    this.constructShopItem(new ShopItemCargoHold())
    this.constructShopItem(new ShopItemRepair())
    this.constructShopItem(new ShopItemExplosiveCharge())
    this.constructShopItem(new ShopItemEndGirderCount())
  }

  getShopItemsByTechId () {
    const map = {}

    for (const item of this.shopItems) {
      const techId = item.getTechId()

      if (techId) {
        map[techId] = item
      }
    }

    return map
  }

  getTechTreeButtonPosition (item) {
    return scaleTechTreePoint(getTechTreeNodePosition(item.getTechId(), this.techTreeCompact ?? 0), this.techTreeScale ?? 1)
  }

  // Shrinks the tech tree, when the screen is short or narrow, until it is
  // clear of the Options and Undock buttons and inside the screen.
  updateTechTreeScale () {
    const view = getViewSize(this)
    const obstacles = [this.btnOptions, this.btnNextLevel]
      .filter((btn) => btn?.active)
      .map((btn) => ({
        left: btn.baseX - (btn.width / 2),
        top: btn.baseY - (btn.height / 2),
        right: btn.baseX + (btn.width / 2),
        bottom: btn.baseY + (btn.height / 2)
      }))

    const layout = fitTechTreeLayout({
      right: view.width,
      bottom: view.height,
      obstacles
    })
    this.techTreeScale = layout.scale
    this.techTreeCompact = layout.compact
  }

  constructShopItem (i) {
    this.shopItems.push(i)
  }

  create (data = {}) {
    // Nanobots repair in fractional HP; whole numbers for the HUD and Repair.
    window.gameState.playerCurrentHealth = Math.round(window.gameState.playerCurrentHealth)
    this.menuButtons = null
    this.selectedMenuButtonIndex = -1
    for (const item of this.shopItems) {
      item.button = null
    }

    this.starfield = createParallaxStarfield(this)
    renderParallaxStarfield(this, this.starfield)
    this.createStarbase()
    this.startMothershipThrusters()
    this.createDockedShip()
    this.isLaunching = false
    this.hoveredShopItem = null

    const textStyle = uiTextStyle(16, { color: HUD_TEXT_COLOR })
    const titleStyle = uiBoldTextStyle(30, { color: HUD_TEXT_COLOR })

    this.resourceHudBoxes = createResourceHudBoxes(this, HUD_MARGIN, HUD_MARGIN + RESOURCE_HUD_PADDING_Y, { gap: HUD_COLUMN_GAP, style: textStyle })
    this.txtLevel = createHudText(this, 280, 10, 'Level: 1', textStyle, { minWidth: 190 })
    this.txtHp = createHudText(this, 418, 10, 'hull', textStyle, { minWidth: 160, meter: true })
    this.txtFuel = createHudText(this, 0, 10, 'fuel', textStyle, { minWidth: 160, meter: true })
    this.txtBattery = createHudText(this, 0, 10, 'battery', textStyle, { minWidth: 160, meter: true })
    this.txtCargo = createHudText(this, 120, 44, 'cargo', textStyle, { minWidth: 150 })
    this.txtCargo.setDepth(6)
    this.txtCargo.hudBox.setDepth(5)
    this.cargoUnloadState = null
    this.cargoUnloadPending = hasCargoRemaining()

    this.txtMothershipTitle = createHudText(this, 30, 70, 'Tech Tree', titleStyle, { minWidth: 210, paddingX: 10, paddingY: 6 })

    this.techTreeLinks = this.add.graphics()
    this.techTreeLinks.setDepth(0)

    this.techTreeCategoryLabels = TECH_TREE_CATEGORIES.map((category) => {
      const label = this.add.text(0, 0, category.label, uiBoldTextStyle(16, {
        color: '#dee3e7'
      }))
      label.setOrigin(0, 0)
      label.setDepth(2)
      return { category, label }
    })

    this.btnNextLevel = this.createGuiButton('Undock', () => { this.onBtnNextLevelClicked() }, {
      region: 'br',
      style: 'good',
      subtitle: 'Next: Level ' + window.gameState.level,
      xOffset: -36,
      launchHover: true
    })

    this.btnOptions = this.createGuiButton('Options', () => {
      this.setOptionsMenuOpen(true)
    }, {
      region: 'bl',
      width: 220,
      subtitle: 'Settings',
      activateOnPointerUp: true
    })

    this.createOptionsMenu()
    this.createShopButtons()
    this.registerMothershipResizeHandler()
    this.setupMenuKeyboardControls()
    registerFullscreenRefresh(this, this.refreshOptionsMenu)
    setResourceHudCostHighlight(this.resourceHudBoxes, null)
    this.layoutMothershipHud()
    // Again, now the Options and Undock buttons have their final places.
    this.layoutShopTree()
    this.refreshLevelHud()

    this.cameras.main.setAlpha(1)
    this.ship.setPosition(this.shipDockX, this.shipDockY)
    this.stopShipBooster()
    if (!data.dockZoomIn) {
      this.beginCargoUnloadAnimation()
    }

    this.refreshCargoHud()

    const audio = getAudio(this)
    audio?.syncLoadedFromGame()
    audio?.stopAllLoops()
    audio?.playMusic(AUDIO_KEYS.MUSIC_MOTHERSHIP, { scene: this, fadeMs: 1400 })
    getAudio(this)?.startLoop(AUDIO_KEYS.MOTHERSHIP_AMBIENT)

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      getAudio(this)?.stopLoop(AUDIO_KEYS.MOTHERSHIP_AMBIENT)
    })

    if (this.techTreeLinks) {
      this.techTreeLinks.setAlpha(1)
    }

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.stopCargoUnloadAnimation()
      this.dockZoom = null
    })

    // Last, so the UI's settled alpha is what fades back in.
    if (data.dockZoomIn) {
      this.beginDockZoomIn()
    }
  }

  registerMothershipResizeHandler () {
    this.scale.on('resize', this.onMothershipResize, this)
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.scale.off('resize', this.onMothershipResize, this)
    })
  }

  onMothershipResize () {
    this.createStarbase()
    this.layoutMothershipHud()
    this.layoutShopTree()
    this.layoutOptionsMenu()
    if (!this.isLaunching && this.ship) {
      this.ship.setPosition(this.shipDockX, this.shipDockY)
    }
    this.layoutCargoHud()
    this.refreshCargoHud()
  }

  layoutMothershipHud () {
    const width = getViewSize(this).width
    const height = getViewSize(this).height

    this.layoutResourceHud()
    this.refreshShipReadoutHud()
    this.layoutLevelHud()
    this.layoutCargoHud()

    // Bottom buttons sit HUD_MARGIN in from their corners, like the HUD.
    if (this.btnNextLevel) {
      const x = width - HUD_MARGIN - (this.btnNextLevel.width / 2)
      const y = height - HUD_MARGIN - (this.btnNextLevel.height / 2)
      this.setButtonPosition(this.btnNextLevel, x, y)
    }

    if (this.btnOptions) {
      const x = HUD_MARGIN + (this.btnOptions.width / 2)
      const y = height - HUD_MARGIN - (this.btnOptions.height / 2)
      this.setButtonPosition(this.btnOptions, x, y)
    }

    this.layoutTechTreeTitle()
    this.layoutOptionsMenu()
  }

  layoutTechTreeTitle () {
    if (!this.txtMothershipTitle) {
      return
    }

    const rightEdge = scaleTechTreePoint({ x: getTechTreeRightEdge(), y: 0 }, this.techTreeScale ?? 1).x
    layoutHudTextRight(this.txtMothershipTitle, rightEdge, 70)
  }

  // Left column: hull, fuel, battery, one width, flush with the left edge.
  layoutShipReadoutHud () {
    const column = [this.txtHp, this.txtFuel, this.txtBattery].filter(Boolean)

    if (!column.length) {
      return
    }

    const columnWidth = Math.max(HUD_RIGHT_COLUMN_MIN_WIDTH, ...column.map(getHudBoxNaturalWidth))
    let rowTop = HUD_MARGIN

    for (const label of column) {
      placeHudBox(label, HUD_MARGIN, rowTop, columnWidth)
      rowTop = getHudBoxBottom(label) + HUD_ROW_GAP
    }
  }

  // Top right: resources, flush with the right edge.
  layoutResourceHud () {
    const width = getViewSize(this).width

    updateResourceHudBoxes(this.resourceHudBoxes, undefined, undefined, {
      rightX: width - HUD_MARGIN,
      y: HUD_MARGIN + RESOURCE_HUD_PADDING_Y
    })
  }

  layoutCargoHud () {
    if (!this.txtCargo) {
      return
    }

    const dockX = this.shipDockX ?? 120
    const dockY = this.shipDockY ?? 120
    const x = dockX - 24
    const y = dockY - 54

    this.txtCargo.setPosition(x, y)
    syncHudTextBox(this.txtCargo)
  }

  getShipReadoutEndX () {
    let maxRight = HUD_MARGIN

    for (const label of [this.txtHp, this.txtFuel, this.txtBattery]) {
      if (label?.hudBox) {
        maxRight = Math.max(maxRight, label.hudBox.x + label.hudBox.width)
      }
    }

    return maxRight
  }

  layoutLevelHud () {
    if (!this.txtLevel) {
      return
    }

    const width = getViewSize(this).width
    syncHudTextBox(this.txtLevel)
    placeHudBox(this.txtLevel, Math.round((width - this.txtLevel.hudBox.width) / 2), HUD_MARGIN)
  }

  refreshShipReadoutHud () {
    const gs = window.gameState

    this.txtHp.setText(formatHullHudLabel(gs.playerCurrentHealth, gs.playerMaxHealth))
    syncHudTextBox(this.txtHp)
    applyHullIntegrityHudStyle(this, this.txtHp, gs.playerCurrentHealth, gs.playerMaxHealth)

    if (this.txtFuel) {
      this.txtFuel.setText(formatFuelHudLabel(gs.fuelCurrent, gs.fuelMax ?? PLAYER_FUEL_MAX_DEFAULT))
      syncHudTextBox(this.txtFuel)
      applyFuelHudStyle(this, this.txtFuel, gs.fuelCurrent ?? 0, gs.fuelMax ?? PLAYER_FUEL_MAX_DEFAULT)
    }

    if (this.txtBattery) {
      this.txtBattery.setText(formatBatteryHudLabel(gs.batteryCurrent, gs.batteryMax))
      syncHudTextBox(this.txtBattery)
      applyBatteryHudStyle(this, this.txtBattery, gs.batteryCurrent ?? 0, gs.batteryMax ?? 100)
    }

    this.layoutShipReadoutHud()
  }

  refreshLevelHud () {
    if (!this.txtLevel) {
      return
    }

    this.txtLevel.setText(getLevelScoreHudLabel(window.gameState.level))
    this.refreshShipReadoutHud()
    this.layoutLevelHud()
  }

  refreshCargoHud () {
    if (!this.txtCargo) {
      return
    }

    const cargoTotal = getCargoTotal()
    const maxUnits = window.gameState.cargoMaxUnits
    const unloading = isCargoUnloadActive(this.cargoUnloadState)

    if (cargoTotal <= 0 && !unloading && !this.cargoUnloadPending) {
      this.txtCargo.setVisible(false)
      this.txtCargo.hudBox.setVisible(false)
      return
    }

    this.txtCargo.setVisible(true)
    this.txtCargo.hudBox.setVisible(true)

    if (unloading) {
      const progress = Math.round(getCargoUnloadProgress(this.cargoUnloadState) * 100)
      this.txtCargo.setText('Unloading cargo: ' + cargoTotal + ' / ' + maxUnits + '  (' + progress + '%)')
    } else if (cargoTotal > 0) {
      this.txtCargo.setText('Cargo hold: ' + cargoTotal + ' / ' + maxUnits)
    } else {
      this.txtCargo.setText('Cargo hold: empty')
    }

    syncHudTextBox(this.txtCargo)
    applyCargoHudStyle(this, this.txtCargo, cargoTotal, maxUnits)
    this.layoutCargoHud()
  }

  beginCargoUnloadAnimation () {
    if (!hasCargoRemaining()) {
      this.cargoUnloadPending = false
      this.refreshCargoHud()
      return
    }

    this.stopCargoUnloadAnimation()
    this.cargoUnloadPending = false
    getAudio(this)?.playSfx(AUDIO_KEYS.CARGO_UNLOAD)
    this.cargoUnloadState = startCargoUnloadAnimation(this, {
      resourceHudBoxes: this.resourceHudBoxes,
      onCargoHudUpdate: () => {
        this.refreshCargoHud()
        updateResourceHudBoxes(this.resourceHudBoxes)
        this.refreshShopButtons()
      },
      onComplete: () => {
        this.cargoUnloadState = null
        this.refreshCargoHud()
        updateResourceHudBoxes(this.resourceHudBoxes)
        this.refreshShopButtons()
      }
    })
    this.refreshCargoHud()
  }

  stopCargoUnloadAnimation () {
    if (!this.cargoUnloadState) {
      // Undocking during the fly-in, before the unload animation starts:
      // bank the cargo now, or the next run's resetCargo() would lose it.
      if (hasCargoRemaining()) {
        transferCargoToResources()
        this.cargoUnloadPending = false
        this.refreshCargoHud()
        updateResourceHudBoxes(this.resourceHudBoxes)
        this.refreshShopButtons()
      }
      return
    }

    finishCargoUnloadImmediate(this, this.cargoUnloadState)
    this.cargoUnloadState = null
    this.refreshCargoHud()
    updateResourceHudBoxes(this.resourceHudBoxes)
    this.refreshShopButtons()
  }

  refreshOptionsMenu () {
    if (!this.optionsBtnFullscreen) {
      return
    }

    const available = isFullscreenAvailable(this)
    const label = available
      ? 'Fullscreen: ' + getFullscreenLabel(this)
      : 'Fullscreen: Unavailable'

    this.optionsBtnFullscreen.text.setText(label)
    this.optionsBtnFullscreen.btn.isEnabled = available
    this.optionsBtnFullscreen.btn.isPurchasable = available
    this.optionsAudioVolume?.refreshLabels()
  }

  createOptionsMenu () {
    this.isOptionsMenuOpen = false
    this.selectedOptionsButtonIndex = 0
    this.optionsGamepadNavState = { holdMs: 0, lastDirection: null, actionWasDown: false }

    const depth = 850
    this.optionsOverlay = this.add.rectangle(0, 0, 10, 10, SPACE_BG_COLOR, 0.74)
    this.optionsOverlay.setScrollFactor(0)
    this.optionsOverlay.setDepth(depth)

    this.optionsTitle = this.add.text(0, 0, 'OPTIONS', uiBoldTextStyle(34, {
      color: '#dee3e7'
    }))
    this.optionsTitle.setOrigin(0.5)
    this.optionsTitle.setScrollFactor(0)
    this.optionsTitle.setDepth(depth + 1)

    this.optionsBtnFullscreen = createSimpleMenuButton(this, 0, 0, 'Fullscreen: Off', () => {
      if (!isFullscreenAvailable(this)) {
        return
      }

      toggleGameFullscreen(this)
      this.refreshOptionsMenu()
    }, { width: 300 })

    this.optionsAudioVolume = createAudioVolumeMenuControls(this, { depth, width: 300 })

    this.optionsBtnClose = createSimpleMenuButton(this, 0, 0, 'Close', () => {
      this.setOptionsMenuOpen(false)
    }, { width: 300 })

    for (const item of [this.optionsBtnFullscreen, this.optionsBtnClose]) {
      item.btn.setScrollFactor(0)
      item.text.setScrollFactor(0)
      item.shadow.setScrollFactor(0)
      item.btn.setDepth(depth + 2)
      item.text.setDepth(depth + 3)
      item.shadow.setDepth(depth + 1)
    }

    this.optionsMenuButtons = [
      this.optionsBtnFullscreen.btn,
      ...this.optionsAudioVolume.buttons,
      this.optionsBtnClose.btn
    ]
    this.optionsMenuItems = [
      this.optionsOverlay,
      this.optionsTitle,
      this.optionsBtnFullscreen.shadow,
      this.optionsBtnFullscreen.btn,
      this.optionsBtnFullscreen.text,
      ...this.optionsAudioVolume.menuItems,
      this.optionsBtnClose.shadow,
      this.optionsBtnClose.btn,
      this.optionsBtnClose.text
    ]

    this.optionsMenuKeys = this.input.keyboard.addKeys({
      esc: Phaser.Input.Keyboard.KeyCodes.ESC,
      up: Phaser.Input.Keyboard.KeyCodes.UP,
      down: Phaser.Input.Keyboard.KeyCodes.DOWN,
      left: Phaser.Input.Keyboard.KeyCodes.LEFT,
      right: Phaser.Input.Keyboard.KeyCodes.RIGHT,
      a: Phaser.Input.Keyboard.KeyCodes.A,
      d: Phaser.Input.Keyboard.KeyCodes.D,
      action: Phaser.Input.Keyboard.KeyCodes.ENTER,
      space: Phaser.Input.Keyboard.KeyCodes.SPACE
    })

    this.setOptionsMenuOpen(false)
    this.layoutOptionsMenu()
    this.applyOptionsButtonSelection(this.optionsMenuButtons[this.selectedOptionsButtonIndex], true)
  }

  layoutOptionsMenu () {
    if (!this.optionsOverlay) {
      return
    }

    const width = getViewSize(this).width
    const height = getViewSize(this).height
    const cx = width / 2
    const cy = height / 2

    this.optionsOverlay.setPosition(cx, cy)
    this.optionsOverlay.setSize(width, height)
    this.optionsTitle.setPosition(cx, cy - 128)
    this.optionsBtnFullscreen.btn.setPosition(cx, cy - 64)
    this.optionsBtnFullscreen.text.setPosition(cx, cy - 64)
    this.optionsBtnFullscreen.shadow.setPosition(cx + 2, cy - 61)
    layoutAudioVolumeRows(this.optionsAudioVolume.rows, cx, cy - 8, 52)
    this.optionsBtnClose.btn.setPosition(cx, cy + 96)
    this.optionsBtnClose.text.setPosition(cx, cy + 96)
    this.optionsBtnClose.shadow.setPosition(cx + 2, cy + 99)
  }

  setOptionsMenuOpen (open) {
    this.isOptionsMenuOpen = open

    for (const item of this.optionsMenuItems ?? []) {
      item.setVisible(open)
    }

    if (open) {
      this.refreshOptionsMenu()
      this.selectedOptionsButtonIndex = 0
      this.applyOptionsButtonSelection(this.optionsMenuButtons[this.selectedOptionsButtonIndex], true)
      return
    }

    this.ensureMenuSelectionValid()
  }

  applyOptionsButtonSelection (btn, selected) {
    if (selected) {
      btn.setStrokeStyle(3, 0xd6ecff, 1)
      btn.setFillStyle(0x3f7b49)
      return
    }

    btn.setStrokeStyle(2, 0x3f7b49, 0.9)
    btn.setFillStyle(0x2b5e35)
  }

  moveOptionsSelectionDirection (direction) {
    const nextIndex = findMenuSelectionInDirection(
      this.optionsMenuButtons,
      this.selectedOptionsButtonIndex,
      direction
    )

    if (nextIndex < 0 || nextIndex === this.selectedOptionsButtonIndex) {
      return
    }

    this.applyOptionsButtonSelection(this.optionsMenuButtons[this.selectedOptionsButtonIndex], false)
    this.selectedOptionsButtonIndex = nextIndex
    this.applyOptionsButtonSelection(this.optionsMenuButtons[this.selectedOptionsButtonIndex], true)
  }

  activateOptionsSelection () {
    const selectedBtn = this.optionsMenuButtons[this.selectedOptionsButtonIndex]

    if (isVolumeMenuButton(selectedBtn)) {
      return
    }

    if (selectedBtn === this.optionsBtnFullscreen.btn) {
      if (isFullscreenAvailable(this)) {
        toggleGameFullscreen(this)
        this.refreshOptionsMenu()
      }
      return
    }

    this.setOptionsMenuOpen(false)
  }

  updateOptionsMenu (delta) {
    if (Phaser.Input.Keyboard.JustDown(this.optionsMenuKeys.esc)) {
      this.setOptionsMenuOpen(false)
      return
    }

    if (Phaser.Input.Keyboard.JustDown(this.optionsMenuKeys.up)) {
      this.moveOptionsSelectionDirection('up')
    }
    if (Phaser.Input.Keyboard.JustDown(this.optionsMenuKeys.down)) {
      this.moveOptionsSelectionDirection('down')
    }
    if (Phaser.Input.Keyboard.JustDown(this.optionsMenuKeys.left) || Phaser.Input.Keyboard.JustDown(this.optionsMenuKeys.a)) {
      const selectedBtn = this.optionsMenuButtons[this.selectedOptionsButtonIndex]
      if (tryAdjustAudioVolume(this, selectedBtn, 'left')) {
        this.optionsAudioVolume?.refreshLabels()
        return
      }
    }
    if (Phaser.Input.Keyboard.JustDown(this.optionsMenuKeys.right) || Phaser.Input.Keyboard.JustDown(this.optionsMenuKeys.d)) {
      const selectedBtn = this.optionsMenuButtons[this.selectedOptionsButtonIndex]
      if (tryAdjustAudioVolume(this, selectedBtn, 'right')) {
        this.optionsAudioVolume?.refreshLabels()
        return
      }
    }
    if (Phaser.Input.Keyboard.JustDown(this.optionsMenuKeys.action) || Phaser.Input.Keyboard.JustDown(this.optionsMenuKeys.space)) {
      this.activateOptionsSelection()
    }

    const pad = getActiveGamepad(this)
    if (!pad) {
      return
    }

    pollDirectionalMenuGamepad(delta, pad, this.optionsGamepadNavState, (direction) => {
      const selectedBtn = this.optionsMenuButtons[this.selectedOptionsButtonIndex]
      if (tryAdjustAudioVolume(this, selectedBtn, direction)) {
        this.optionsAudioVolume?.refreshLabels()
        return
      }

      if (direction === 'left' || direction === 'right') {
        return
      }

      this.moveOptionsSelectionDirection(direction)
    })

    pollDirectionalMenuGamepadAction(pad, this.optionsGamepadNavState, () => {
      this.activateOptionsSelection()
    })
  }

  refreshFullscreenButton () {
    this.refreshOptionsMenu()
  }

  setButtonPosition (btn, x, y, options = {}) {
    this.layoutGuiButton(btn, x, y, options)
  }

  layoutGuiButton (btn, x, y, options = {}) {
    if (!btn) {
      return
    }

    const selected = options.selected === true
    const hover = options.hover === true
    // Tech tree buttons shrink with the tree on small screens.
    const s = btn.layoutScale ?? 1
    const lift = (selected ? 5 : (hover && btn.launchHover ? 1 : 0)) * s
    const cx = x
    const cy = y - lift
    const halfW = (btn.width * s) / 2
    const left = cx - halfW

    btn.setPosition(cx, cy)
    btn.baseX = x
    btn.baseY = y

    if (btn.shadow) {
      btn.shadow.setPosition(cx + ((selected ? 3 : 2) * s), cy + ((selected ? 6 : 3) * s))
      btn.shadow.setScale((selected ? 1.05 : 1) * s, (selected ? 1.06 : 1) * s)
    }

    if (selected) {
      btn.setScale(1.05 * s, 1.06 * s)
    } else {
      btn.setScale(s, s)
    }

    for (const label of [btn.titleLabel, btn.subtitleLabel, btn.levelLabel, btn.lockHintLabel]) {
      label?.setScale(s)
    }

    if (btn.titleLabel) {
      if (btn.showCost) {
        btn.titleLabel.setOrigin(0, 0)
        btn.titleLabel.setPosition(left + (14 * s), cy - (21 * s))
      } else if (btn.subtitleLabel) {
        btn.titleLabel.setOrigin(0.5, 0.5)
        btn.titleLabel.setPosition(cx, cy - 10)
      } else {
        btn.titleLabel.setOrigin(0.5, 0.5)
        btn.titleLabel.setPosition(cx, cy)
      }
    }

    if (btn.subtitleLabel) {
      btn.subtitleLabel.setOrigin(0.5, 0.5)
      btn.subtitleLabel.setPosition(cx, cy + 10)
    }

    if (btn.showCost && btn.costIcons) {
      let iconX = left + (18 * s)
      const costY = cy + (10 * s)

      for (const resourceKey of RESOURCE_TYPES) {
        const icon = btn.costIcons[resourceKey]
        const text = btn.costValueTexts[resourceKey]

        if (icon?.visible) {
          icon.setScale(s)
          icon.setPosition(iconX, costY)
          if (text) {
            text.setScale(s)
            text.setPosition(iconX + (9 * s), costY - (8 * s))
            iconX += (9 + text.width + 14) * s
          }
        }
      }
    }

    if (btn.levelLabel) {
      btn.levelLabel.setPosition(left + ((btn.width - 12) * s), cy + (10 * s))
    }

    if (btn.lockHintLabel) {
      const padX = 10
      const levelRoom = btn.levelLabel?.visible ? btn.levelLabel.width + 8 : 0
      const wrapWidth = Math.max(80, btn.width - (padX * 2) - levelRoom)
      btn.lockHintLabel.setOrigin(0, 0)
      btn.lockHintLabel.setPosition(left + (padX * s), cy + (4 * s))
      btn.lockHintLabel.setWordWrapWidth(wrapWidth, true)
      btn.lockHintLabel.setAlign('left')
    }
  }

  // Sets a button title's font size, shrinking it if needed so the title
  // always fits inside the button.
  fitButtonTitle (btn, preferredSize) {
    const label = btn.titleLabel
    const maxWidth = btn.width - 28
    let size = parseInt(preferredSize, 10) || 16

    label.setFontSize(size)
    while (label.width > maxWidth && size > 11) {
      size--
      label.setFontSize(size)
    }
  }

  setupMenuKeyboardControls () {
    this.menuButtons = this.shopItems.map((item) => item.button).concat([this.btnOptions, this.btnNextLevel])
    this.selectedMenuButtonIndex = -1

    for (const btn of this.menuButtons) {
      btn.on('pointerover', () => {
        const idx = this.menuButtons.indexOf(btn)
        if (idx >= 0) {
          this.setSelectedMenuButtonIndex(idx)
        }
      })
      btn.on('pointerout', () => {
        this.validateMenuSelection()
      })
    }

    this.menuKeys = this.input.keyboard.addKeys({
      up: Phaser.Input.Keyboard.KeyCodes.UP,
      down: Phaser.Input.Keyboard.KeyCodes.DOWN,
      left: Phaser.Input.Keyboard.KeyCodes.LEFT,
      right: Phaser.Input.Keyboard.KeyCodes.RIGHT,
      w: Phaser.Input.Keyboard.KeyCodes.W,
      a: Phaser.Input.Keyboard.KeyCodes.A,
      s: Phaser.Input.Keyboard.KeyCodes.S,
      d: Phaser.Input.Keyboard.KeyCodes.D,
      action: Phaser.Input.Keyboard.KeyCodes.SPACE
    })

    const moveUp = () => { this.moveMenuSelectionDirection('up') }
    const moveDown = () => { this.moveMenuSelectionDirection('down') }
    const moveLeft = () => { this.moveMenuSelectionDirection('left') }
    const moveRight = () => { this.moveMenuSelectionDirection('right') }
    this.menuKeys.up.on('down', moveUp)
    this.menuKeys.left.on('down', moveLeft)
    this.menuKeys.w.on('down', moveUp)
    this.menuKeys.a.on('down', moveLeft)
    this.menuKeys.down.on('down', moveDown)
    this.menuKeys.right.on('down', moveRight)
    this.menuKeys.s.on('down', moveDown)
    this.menuKeys.d.on('down', moveRight)
    this.menuKeys.action.on('down', () => {
      this.activateSelectedMenuButton()
    })

    this.menuGamepadNavState = { holdMs: 0, lastDirection: null, actionWasDown: false }
    this.selectInitialMenuButton()
  }

  pollMenuGamepad (delta) {
    if (this.isOptionsMenuOpen) {
      this.updateOptionsMenu(delta)
      return
    }

    const pad = getActiveGamepad(this)
    if (!pad || this.isLaunching) {
      this.menuGamepadNavState.lastDirection = null
      this.menuGamepadNavState.holdMs = 0
      this.menuGamepadNavState.actionWasDown = false
      return
    }

    pollDirectionalMenuGamepad(delta, pad, this.menuGamepadNavState, (direction) => {
      this.moveMenuSelectionDirection(direction)
    })

    pollDirectionalMenuGamepadAction(pad, this.menuGamepadNavState, () => {
      this.activateSelectedMenuButton()
    })
  }

  moveMenuSelectionDirection (direction) {
    if (this.isOptionsMenuOpen || !this.menuButtons || this.menuButtons.length === 0) {
      return
    }

    const nextIndex = findMenuSelectionInDirection(
      this.menuButtons,
      this.selectedMenuButtonIndex,
      direction
    )

    if (nextIndex >= 0 && nextIndex !== this.selectedMenuButtonIndex) {
      this.setSelectedMenuButtonIndex(nextIndex)
    }
  }

  setSelectedMenuButtonIndex (nextIndex) {
    if (!this.menuButtons || nextIndex < 0 || nextIndex >= this.menuButtons.length) {
      return
    }

    if (this.selectedMenuButtonIndex >= 0) {
      this.applyMenuSelectionVisual(this.menuButtons[this.selectedMenuButtonIndex], false)
    }

    this.selectedMenuButtonIndex = nextIndex
    const selectedBtn = this.menuButtons[this.selectedMenuButtonIndex]
    getAudio(this)?.playSfx(AUDIO_KEYS.UI_SELECT)
    this.applyMenuSelectionVisual(selectedBtn, true)
    this.updateSelectedMenuHighlight(selectedBtn)
    this.refreshPrerequisiteHighlights(selectedBtn)
  }

  selectInitialMenuButton () {
    if (!this.menuButtons?.length) {
      return
    }

    const initialIndex = findInitialMenuSelectionIndex(this.menuButtons)

    if (initialIndex >= 0) {
      this.setSelectedMenuButtonIndex(initialIndex)
    }
  }

  validateMenuSelection () {
    if (!this.menuButtons || this.menuButtons.length === 0) {
      return
    }

    this.menuButtons = this.menuButtons.filter((btn) => btn?.active && btn.titleLabel?.active)

    if (this.menuButtons.length === 0) {
      this.selectedMenuButtonIndex = -1
      setResourceHudCostHighlight(this.resourceHudBoxes, null)
      return
    }

    if (this.selectedMenuButtonIndex >= 0) {
      const current = this.menuButtons[this.selectedMenuButtonIndex]

      if (current && isMenuButtonNavigable(current) && current.active && current.titleLabel?.active) {
        this.applyMenuSelectionVisual(current, true)
        this.updateSelectedMenuHighlight(current)
        this.refreshPrerequisiteHighlights(current)
        return
      }
    }

    if (this.selectedMenuButtonIndex >= 0) {
      this.selectedMenuButtonIndex = -1
      setResourceHudCostHighlight(this.resourceHudBoxes, null)
    }
  }

  ensureMenuSelectionValid () {
    this.validateMenuSelection()

    if (this.selectedMenuButtonIndex < 0 && this.menuButtons?.length) {
      this.selectInitialMenuButton()
    }
  }

  updateSelectedMenuHighlight (button) {
    if (button && button.shopItem) {
      this.hoveredShopItem = button.shopItem
      setResourceHudCostHighlight(this.resourceHudBoxes, button.shopItem.getCost())
    } else {
      this.hoveredShopItem = null
      setResourceHudCostHighlight(this.resourceHudBoxes, null)
    }
  }

  refreshPrerequisiteHighlights (focusedBtn) {
    const shopItemsByTechId = this.getShopItemsByTechId()
    const missing = focusedBtn?.shopItem
      ? focusedBtn.shopItem.getMissingPrerequisites(shopItemsByTechId)
      : []
    const missingTechIds = new Set(missing.map((req) => req.techId))
    const focusedIndex = focusedBtn ? this.menuButtons?.indexOf(focusedBtn) ?? -1 : -1

    for (const item of this.shopItems) {
      const btn = item.button
      if (!btn?.active) {
        continue
      }

      const btnIndex = this.menuButtons?.indexOf(btn) ?? -1
      const isFocused = btnIndex === focusedIndex
      const isMissingPrerequisite = missingTechIds.has(item.getTechId())

      btn.isPrerequisiteHighlight = isMissingPrerequisite && !isFocused

      if (isFocused) {
        continue
      }

      if (btn.isPrerequisiteHighlight) {
        if (btn.selectionTween) {
          btn.selectionTween.stop()
          btn.selectionTween.remove()
          btn.selectionTween = null
        }

        btn.setStrokeStyle(3, 0xd83030, 1)
        continue
      }

      if (btnIndex !== focusedIndex && btn.palette) {
        btn.setFillStyle(btn.bgInactive)
        btn.setStrokeStyle(2, btn.palette.border, 0.9)
      }
    }

    if (focusedBtn?.lockHintLabel?.visible &&
        focusedBtn.lockHintLabel.text.startsWith('Requires')) {
      focusedBtn.lockHintLabel.setColor('#d83030')
    }
  }

  applyMenuSelectionVisual (button, isSelected) {
    if (!button?.active || !button.titleLabel?.active) {
      return
    }

    if (button.selectionTween) {
      button.selectionTween.stop()
      button.selectionTween.remove()
      button.selectionTween = null
    }

    const baseX = button.baseX ?? button.x
    const baseY = button.baseY ?? button.y
    const enabled = isMenuButtonPurchasable(button)

    if (isSelected) {
      if (button.palette) {
        button.setFillStyle(button.bgInactive)
      }

      button.setStrokeStyle(enabled ? 4 : 3, 0xffe08a, enabled ? 1 : 0.55)
      button.shadow.setFillStyle(0x121820, 0.35)
      button.shadow.setStrokeStyle(1, 0x000000, 0.25)
      this.layoutGuiButton(button, baseX, baseY, { selected: true })

      if (button.titleLabel) {
        this.fitButtonTitle(button, 18)
        button.titleLabel.setColor(enabled ? '#fff8e7' : '#d7dbe0')
      }

      if (button.subtitleLabel) {
        button.subtitleLabel.setColor(enabled ? '#f6f0c2' : '#d7dbe0')
      }

      if (button.lockHintLabel?.visible && button.lockHintLabel.text.startsWith('Requires')) {
        button.lockHintLabel.setColor('#d83030')
      }

      if (enabled) {
        button.selectionTween = this.tweens.addCounter({
          from: 0,
          to: 1,
          duration: 650,
          yoyo: true,
          repeat: -1,
          ease: 'Sine.InOut',
          onUpdate: (tween) => {
            const pulse = tween.getValue()
            button.setStrokeStyle(4, 0xffe08a, 0.78 + (pulse * 0.22))
          }
        })
      }

      return
    }

    this.layoutGuiButton(button, baseX, baseY)

    if (button.palette) {
      button.setFillStyle(button.bgInactive)
      button.setStrokeStyle(2, button.palette.border, 0.9)
    }

    button.shadow.setFillStyle(0x121820, 0.35)
    button.shadow.setStrokeStyle(1, 0x000000, 0.25)

    if (button.titleLabel) {
      this.fitButtonTitle(button, 16)
      button.titleLabel.setColor(button.palette?.text ?? '#ffffff')
    }

    if (button.subtitleLabel) {
      button.subtitleLabel.setColor(button.isEnabled ? '#d8e6f3' : '#d7dbe0')
    }

    if (button.lockHintLabel?.visible) {
      button.lockHintLabel.setColor('#9aa3ad')
    }
  }

  activateSelectedMenuButton () {
    if (this.isLaunching || this.isOptionsMenuOpen) {
      return
    }

    if (!this.menuButtons || this.selectedMenuButtonIndex < 0) {
      return
    }

    const selectedBtn = this.menuButtons[this.selectedMenuButtonIndex]
    if (!selectedBtn || !selectedBtn.activate || !isMenuButtonPurchasable(selectedBtn)) {
      return
    }

    selectedBtn.activate()
  }

  createStarbase () {
    // The scene instance is reused across visits; objects from a previous
    // visit were destroyed on shutdown, so recreate them.
    if (!this.mothershipGraphics?.active) {
      this.mothershipGraphics = this.add.graphics()
    }
    const starbase = this.mothershipGraphics
    const width = getViewSize(this).width
    const height = getViewSize(this).height
    // Clear of the Tech Tree title above and the Undock button below.
    const undockHeight = this.btnNextLevel?.height ?? 64
    const layout = buildScreenMothershipLayout(width, height, {
      topLimit: 120,
      bottomLimit: height - HUD_MARGIN - undockHeight - 10
    })

    this.mothershipLayout = layout
    this.dockPortX = layout.dockPortX
    this.dockPortY = layout.dockPortY
    this.shipDockX = layout.dockPortX
    this.shipDockY = layout.dockPortY

    starbase.setDepth(-1)
    drawMothershipHull(starbase, layout)

    if (!this.mothershipBooster?.active) {
      this.mothershipBooster = this.add.graphics()
      this.mothershipBooster.setDepth(-2)
      this.mothershipThrusterActive = false
    }
  }

  startMothershipThrusters () {
    this.mothershipThrusterActive = true
  }

  stopMothershipThrusters () {
    this.mothershipThrusterActive = false
    if (this.mothershipBooster) {
      this.mothershipBooster.clear()
    }
  }

  renderMothershipThrusters () {
    if (!this.mothershipBooster || !this.mothershipLayout) {
      return
    }

    if (!this.mothershipThrusterActive) {
      this.mothershipBooster.clear()
      return
    }

    drawMothershipThrusters(this.mothershipBooster, this.mothershipLayout)
  }

  createDockedShip () {
    this.ship = this.add.graphics()
    drawPlayerShipIcon(this.ship, { scale: 1 })
    this.ship.setDepth(2)
    this.shipBooster = this.add.graphics()
    this.shipBooster.setDepth(1)
    this.shipBoosterActive = false

    this.shipDockX = this.dockPortX
    this.shipDockY = this.dockPortY
  }

  startShipBooster () {
    this.shipBoosterActive = true
  }

  stopShipBooster () {
    this.shipBoosterActive = false

    if (this.shipBooster) {
      this.shipBooster.clear()
    }
  }

  renderShipBooster () {
    if (!this.shipBooster || !this.ship) {
      return
    }

    this.shipBooster.clear()

    if (!this.shipBoosterActive) {
      return
    }

    const baseX = this.ship.x + 35
    const baseY = this.ship.y + 70
    const outerLength = 16 + Phaser.Math.Between(0, 6)
    const innerLength = outerLength - 6
    const sideOuterLength = 10 + Phaser.Math.Between(0, 4)
    const sideInnerLength = sideOuterLength - 4

    this.shipBooster.fillStyle(0xf36b2b, 0.95)
    this.shipBooster.fillTriangle(baseX - 7, baseY, baseX + 7, baseY, baseX, baseY + outerLength)

    this.shipBooster.fillStyle(0xffd36d, 0.95)
    this.shipBooster.fillTriangle(baseX - 4, baseY + 1, baseX + 4, baseY + 1, baseX, baseY + innerLength)

    const leftBaseX = this.ship.x + 20
    const rightBaseX = this.ship.x + 50
    const sideBaseY = this.ship.y + 63

    this.shipBooster.fillStyle(0xf36b2b, 0.9)
    this.shipBooster.fillTriangle(leftBaseX - 4, sideBaseY, leftBaseX + 4, sideBaseY, leftBaseX - 6, sideBaseY + sideOuterLength)
    this.shipBooster.fillTriangle(rightBaseX - 4, sideBaseY, rightBaseX + 4, sideBaseY, rightBaseX + 6, sideBaseY + sideOuterLength)

    this.shipBooster.fillStyle(0xffd36d, 0.9)
    this.shipBooster.fillTriangle(leftBaseX - 2, sideBaseY + 1, leftBaseX + 2, sideBaseY + 1, leftBaseX - 4, sideBaseY + sideInnerLength)
    this.shipBooster.fillTriangle(rightBaseX - 2, sideBaseY + 1, rightBaseX + 2, sideBaseY + 1, rightBaseX + 4, sideBaseY + sideInnerLength)
  }

  // The docked ship's centre on this screen (the ship icon is 70 px square,
  // drawn from its top-left corner).
  getDockedShipCenter () {
    return { x: this.shipDockX + 35, y: this.shipDockY + 35 }
  }

  // The level's view of the mothership (hull, shield and dock zone), drawn
  // around the docked ship's centre at level scale.
  createFieldViewOverlay () {
    const layout = buildLevelMothershipLayoutAroundDock()
    const hull = this.add.graphics()
    drawMothershipHull(hull, layout)

    const shield = this.add.circle(layout.fieldCenterX, layout.fieldCenterY, MOTHERSHIP_SHIELD_RADIUS, 0x8fcbe8, 0.05)
    shield.setStrokeStyle(2, 0x8fcbe8, 0.35)
    const glow = this.add.circle(layout.fieldCenterX, layout.fieldCenterY, MOTHERSHIP_SHIELD_RADIUS + 4)
    glow.setStrokeStyle(10, 0x8fcbe8, 0.1)
    const dockZone = this.add.circle(0, 0, DOCK_AUTO_DISTANCE_PX, 0x8fcbe8, 0.12)
    dockZone.setStrokeStyle(1, 0x8fcbe8, 0.35)

    return this.add.container(0, 0, [hull, shield, glow, dockZone])
  }

  // Gathers the mothership and docked ship into one container that zooms about
  // the ship, with the level's view of the mothership ready to fade in.
  createDockZoomGroup () {
    const width = getViewSize(this).width
    const height = getViewSize(this).height
    const shipCenter = this.getDockedShipCenter()
    const field = this.createFieldViewOverlay()
    field.setPosition(shipCenter.x, shipCenter.y)
    field.setScale(1 / LEVEL_SHIP_SCALE)

    // Children draw in the order added: thrusters, hull, field view, ship.
    const group = this.add.container(0, 0)
    group.setDepth(-1)
    group.add([this.mothershipBooster, this.mothershipGraphics, field, this.shipBooster, this.ship])

    this.dockZoom = {
      group,
      field,
      shipCenter,
      viewCenter: { x: width / 2, y: height / 2 }
    }
    this.applyDockZoom(0)
  }

  applyDockZoom (progress) {
    if (!this.dockZoom) {
      return
    }

    const { group, field, shipCenter, viewCenter } = this.dockZoom
    const transform = getDockZoomTransform(shipCenter, viewCenter, LEVEL_SHIP_SCALE, progress)
    const blend = getDockZoomHullBlend(progress)
    group.setPosition(transform.x, transform.y)
    group.setScale(transform.scale)
    this.mothershipGraphics.setAlpha(blend.screenAlpha)
    field.setAlpha(blend.fieldAlpha)
  }

  // Returns the mothership and ship to the scene, at their normal size.
  releaseDockZoomGroup () {
    if (!this.dockZoom) {
      return
    }

    const { group, field } = this.dockZoom
    this.dockZoom = null
    const members = [this.mothershipBooster, this.mothershipGraphics, this.shipBooster, this.ship]
    group.remove(members)
    for (const member of members) {
      member.setAlpha(1)
    }
    field.destroy()
    group.destroy()
  }

  // Everything on screen except the starfield and the zooming group: the tech
  // tree, HUD and buttons, which fade out and in around the zoom.
  getDockZoomUiObjects () {
    const keep = new Set([
      this.dockZoom?.group,
      this.starfield?.bg,
      this.starfield?.nebula,
      this.starfield?.starsGraphics
    ])
    return this.children.list.filter((child) => !keep.has(child))
  }

  setMothershipUiInteractive (enabled) {
    this.input.enabled = enabled
    if (this.input.keyboard) {
      this.input.keyboard.enabled = enabled
    }
  }

  // Undock: fade the UI, zoom out until the screen matches the level's view of
  // the docked ship, then crossfade into the level, where the ship launches.
  zoomOutAndStartLevel () {
    this.isLaunching = true
    getAudio(this)?.stopLoop(AUDIO_KEYS.MOTHERSHIP_AMBIENT)
    this.stopCargoUnloadAnimation()
    this.hoveredShopItem = null
    setResourceHudCostHighlight(this.resourceHudBoxes, null)
    this.setMothershipUiInteractive(false)
    this.ship.setPosition(this.shipDockX, this.shipDockY)
    this.stopShipBooster()

    this.createDockZoomGroup()
    this.tweens.add({
      targets: this.getDockZoomUiObjects(),
      alpha: 0,
      duration: 420,
      ease: 'Sine.In'
    })

    const zoom = { progress: 0 }
    this.tweens.add({
      targets: zoom,
      progress: 1,
      duration: SHIP_DOCK_ZOOM_MS,
      ease: 'Sine.InOut',
      onUpdate: () => this.applyDockZoom(zoom.progress),
      onComplete: () => startLevelTransition(this)
    })
  }

  // Dock: the level crossfades into this screen zoomed out on the docked ship,
  // which then zooms in to the tech tree view and brings the UI back.
  beginDockZoomIn () {
    this.isLaunching = true
    this.setMothershipUiInteractive(false)
    this.ship.setPosition(this.shipDockX, this.shipDockY)
    this.createDockZoomGroup()
    this.applyDockZoom(1)

    const ui = this.getDockZoomUiObjects().map((object) => ({ object, alpha: object.alpha }))
    for (const { object } of ui) {
      object.setAlpha(0)
    }

    const zoom = { progress: 1 }
    const uiFade = { t: 0 }
    this.tweens.add({
      targets: zoom,
      progress: 0,
      delay: SCENE_CROSSFADE_MS,
      duration: SHIP_DOCK_ZOOM_MS,
      ease: 'Sine.InOut',
      onUpdate: () => this.applyDockZoom(zoom.progress),
      onComplete: () => {
        this.releaseDockZoomGroup()
        this.isLaunching = false
        this.setMothershipUiInteractive(true)
        this.beginCargoUnloadAnimation()
      }
    })
    this.tweens.add({
      targets: uiFade,
      t: 1,
      delay: SCENE_CROSSFADE_MS + (SHIP_DOCK_ZOOM_MS * 0.55),
      duration: 450,
      ease: 'Sine.Out',
      onUpdate: () => {
        for (const { object, alpha } of ui) {
          if (object.active) {
            object.setAlpha(alpha * uiFade.t)
          }
        }
      }
    })
  }

  onBtnNextLevelClicked () {
    if (this.isLaunching) {
      return
    }

    this.zoomOutAndStartLevel()
  }

  regionToAbsolute (position) {
    if (typeof (position.x) !== 'undefined') {
      return position
    }

    if (position.region === 'bl') {
      position.x = 110
      position.y = getViewSize(this).height - 50
    }

    if (position.region === 'br') {
      position.x = getViewSize(this).width
      position.x -= 150
      position.y = getViewSize(this).height - 50
    }

    return position
  }

  applyColorsFromProps (props, btn) {
    // Locked: recessed and quiet.
    if (props.shopVisualState === 'disabled') {
      return {
        inactive: 0x1f252c,
        hover: 0x2a323b,
        focus: 0x181d22,
        border: 0x46505b,
        text: '#7f8a95'
      }
    }

    // Unlocked but too expensive: dimmed (the missing cost stays highlighted).
    if (props.shopVisualState === 'unaffordable') {
      return {
        inactive: 0x27313c,
        hover: 0x313d4a,
        focus: 0x1e262f,
        border: 0x5f6f80,
        text: '#b4c0cc'
      }
    }

    // Can buy now: brighter, with a green edge.
    if (props.shopVisualState === 'available') {
      return {
        inactive: 0x35506a,
        hover: 0x46668a,
        focus: 0x253a4f,
        border: 0x7fd8a6,
        text: '#ffffff'
      }
    }

    const isEnabled = props.isEnabled !== false

    if (!isEnabled) {
      return {
        inactive: 0x6d7278,
        hover: 0x6d7278,
        focus: 0x5a5e63,
        border: 0xb8bec6,
        text: '#d7dbe0'
      }
    }

    if (props.style === 'good') {
      return {
        inactive: 0x2b5e35,
        hover: 0x3f7b49,
        focus: 0x214729,
        border: 0xd5e8d7,
        text: '#ffffff'
      }
    }

    return {
      inactive: 0x3a4f66,
      hover: 0x4d6580,
      focus: 0x26384d,
      border: 0xd8e3ef,
      text: '#ffffff'
    }
  }

  createGuiButton (name, onclick, props) {
    const position = this.regionToAbsolute(props)
    const x = position.x + (props.xOffset ?? 0)
    const y = position.y
    const width = props.width ?? 320
    const height = props.height ?? 62
    const showCost = props.showCost === true
    const launchHover = props.launchHover === true
    const left = x - (width / 2)

    const btnShadow = this.add.rectangle(x + 2, y + 3, width, height, 0x121820, 0.35)
    btnShadow.setDepth(0)
    btnShadow.setStrokeStyle(1, 0x000000, 0.25)

    const btn = this.add.rectangle(x, y, width, height, 0x000000)
    btn.setInteractive()
    btn.setDepth(1)
    btn.setStrokeStyle(2, 0xffffff, 0.25)
    btn.baseX = x
    btn.baseY = y
    btn.shadow = btnShadow
    btn.showCost = showCost
    btn.launchHover = launchHover
    btn.isEnabled = true
    btn.isPurchasable = true
    btn.isNavigable = true
    btn.activate = () => {
      if (!isMenuButtonPurchasable(btn)) {
        return
      }
      btn.setFillStyle(btn.bgFocus)
      if (launchHover) {
        btn.setPosition(x, y + 1)
      }
      onclick()
    }

    btn.updateColors = (palette) => {
      btn.palette = palette
      btn.bgInactive = palette.inactive
      btn.bgHover = palette.hover
      btn.bgFocus = palette.focus
      btn.setFillStyle(palette.inactive)
      btn.setStrokeStyle(2, palette.border, 0.9)

      btn.titleLabel.setColor(palette.text)
      if (btn.levelLabel) {
        btn.levelLabel.setColor(palette.text)
      }
      if (btn.subtitleLabel) {
        btn.subtitleLabel.setColor(btn.isEnabled ? '#d8e6f3' : '#d7dbe0')
      }
      for (const resourceKey of RESOURCE_TYPES) {
        btn.costValueTexts[resourceKey].setColor(palette.text)
      }
    }

    btn.titleLabel = this.add.text(left + 14, showCost ? (y - 21) : (y - 10), name, uiBoldTextStyle(16, {
      color: '#ffffff'
    }))
    btn.titleLabel.setDepth(2)
    btn.subtitleLabel = null

    if (!showCost && props.subtitle) {
      btn.subtitleLabel = this.add.text(left + 14, y + 9, props.subtitle, uiTextStyle(13, {
        color: '#d8e6f3'
      }))
      btn.subtitleLabel.setDepth(2)
    }

    btn.levelLabel = null
    if (showCost) {
      btn.levelLabel = this.add.text(left + width - 12, y + 10, '', uiTextStyle(13, {
        color: '#ffffff'
      }))
      btn.levelLabel.setOrigin(1, 0.5)
      btn.levelLabel.setDepth(2)
    }

    btn.costIcons = {}
    btn.costValueTexts = {}
    for (const resourceKey of RESOURCE_TYPES) {
      const icon = createResourceIcon(this, resourceKey, left + 18, y + 10, 5)
      icon.setDepth(2)
      btn.costIcons[resourceKey] = icon

      const valueText = this.add.text(left + 28, y + 2, '0', uiTextStyle(13, {
        color: '#ffffff'
      }))
      valueText.setDepth(2)
      btn.costValueTexts[resourceKey] = valueText

      if (!showCost) {
        icon.setVisible(false)
        valueText.setVisible(false)
      }
    }

    btn.updateColors(this.applyColorsFromProps({ ...props, isEnabled: true }))
    this.layoutGuiButton(btn, x, y)

    btn.on('pointerover', () => {
      if (!isMenuButtonNavigable(btn)) {
        return
      }

      const isFocused = this.menuButtons && this.selectedMenuButtonIndex === this.menuButtons.indexOf(btn)
      if (isFocused) {
        return
      }

      btn.setFillStyle(btn.bgHover)
      if (launchHover) {
        btn.setStrokeStyle(2, 0xf6f0c2, 1)
        btn.shadow.setFillStyle(0xe7d57a, 0.28)
        this.layoutGuiButton(btn, btn.baseX, btn.baseY, { hover: true })
      }
    })

    btn.on('pointerout', () => {
      if (!isMenuButtonNavigable(btn)) {
        return
      }

      const isFocused = this.menuButtons && this.selectedMenuButtonIndex === this.menuButtons.indexOf(btn)
      if (isFocused) {
        this.applyMenuSelectionVisual(btn, true)
        return
      }

      btn.setFillStyle(btn.bgInactive)
      if (launchHover) {
        btn.setStrokeStyle(2, btn.palette.border, 0.9)
        btn.shadow.setFillStyle(0x121820, 0.35)
        this.layoutGuiButton(btn, btn.baseX, btn.baseY)
      }
    })

    btn.on('pointerdown', () => {
      if (props.activateOnPointerUp) {
        return
      }
      btn.activate()
    })

    btn.on('pointerup', () => {
      if (props.activateOnPointerUp) {
        btn.activate()
        return
      }

      if (!btn.isEnabled) {
        return
      }

      const isFocused = this.menuButtons && this.selectedMenuButtonIndex === this.menuButtons.indexOf(btn)
      if (isFocused) {
        this.applyMenuSelectionVisual(btn, true)
        return
      }

      btn.setFillStyle(btn.bgInactive)
      if (launchHover) {
        this.layoutGuiButton(btn, btn.baseX, btn.baseY)
      }
    })

    return btn
  }

  createShopButtons () {
    for (const item of this.shopItems) {
      const pos = this.getTechTreeButtonPosition(item)
      const btn = this.createGuiButton('', () => {
        const cost = item.getCost()
        const shopItemsByTechId = this.getShopItemsByTechId()

        if (item.isUnlocked(shopItemsByTechId) && canAffordCost(cost) && item.canBuy()) {
          spendCost(cost)

          if (item.hasLevel()) {
            item.level++
          }
          item.onBuy()
          awardPurchaseScore(cost)
          this.flashPurchasedButton(item.button)
          getAudio(this)?.playSfx(AUDIO_KEYS.SCORE_TICK)
          getAudio(this)?.playSfx(AUDIO_KEYS.UI_CONFIRM)
        } else {
          getAudio(this)?.playSfx(AUDIO_KEYS.UI_LOCKED)
        }

        this.refreshShopButtons()
      }, { x: pos.x, y: pos.y, showCost: true, width: TECH_TREE_SHOP_BUTTON_WIDTH, height: TECH_TREE_SHOP_BUTTON_HEIGHT })
      btn.shopItem = item
      btn.lockHintLabel = this.add.text(0, 0, '', uiTextStyle(10, {
        color: '#8a4a42',
        wordWrap: { width: TECH_TREE_SHOP_BUTTON_WIDTH - 24, useAdvancedWrap: true }
      }))
      btn.lockHintLabel.setOrigin(0, 0)
      btn.lockHintLabel.setDepth(2)
      btn.lockHintLabel.setVisible(false)
      btn.on('pointerover', () => {
        this.hoveredShopItem = item
        setResourceHudCostHighlight(this.resourceHudBoxes, item.getCost())
        if (this.menuButtons) {
          const idx = this.menuButtons.indexOf(btn)
          if (idx >= 0) {
            this.setSelectedMenuButtonIndex(idx)
          }
        }
      })
      btn.on('pointerout', () => {
        if (this.hoveredShopItem === item) {
          this.hoveredShopItem = null
        }
        if (!this.menuButtons || this.selectedMenuButtonIndex < 0) {
          setResourceHudCostHighlight(this.resourceHudBoxes, null)
        }
      })

      item.button = btn
    }

    this.layoutShopTree()
    this.refreshShopButtons()
  }

  layoutShopTree () {
    this.updateTechTreeScale()
    const scale = this.techTreeScale

    for (const item of this.shopItems) {
      if (!item.button) {
        continue
      }

      const pos = this.getTechTreeButtonPosition(item)
      item.button.layoutScale = scale
      this.setButtonPosition(item.button, pos.x, pos.y)
    }

    if (this.techTreeCategoryLabels) {
      for (const entry of this.techTreeCategoryLabels) {
        const pos = scaleTechTreePoint(getTechTreeCategoryLabelPosition(entry.category, this.techTreeCompact), scale)
        entry.label.setScale(scale)
        entry.label.setPosition(pos.x, pos.y)
      }
    }

    this.layoutTechTreeTitle()
    this.renderTechTreeLinks()
  }

  renderTechTreeLinks () {
    if (!this.techTreeLinks) {
      return
    }

    this.techTreeLinks.clear()
    const shopItemsByTechId = this.getShopItemsByTechId()

    const scale = this.techTreeScale ?? 1

    for (const segment of getTechTreeCategoryDividerSegments(this.techTreeCompact ?? 0)) {
      const start = scaleTechTreePoint({ x: segment.leftX, y: segment.y }, scale)
      const end = scaleTechTreePoint({ x: segment.rightX, y: segment.y }, scale)
      const divider = { leftX: start.x, rightX: end.x, y: start.y }
      this.techTreeLinks.lineStyle(TECH_TREE_CATEGORY_DIVIDER_WIDTH, TECH_TREE_CATEGORY_DIVIDER_COLOR, TECH_TREE_CATEGORY_DIVIDER_ALPHA)
      this.techTreeLinks.beginPath()
      // Stop short of the docked ship and the mothership.
      const rightX = Number.isFinite(this.shipDockX) ? Math.min(divider.rightX, this.shipDockX - 24) : divider.rightX
      this.techTreeLinks.moveTo(divider.leftX, divider.y)
      this.techTreeLinks.lineTo(rightX, divider.y)
      this.techTreeLinks.strokePath()
    }

    for (const edge of TECH_TREE_EDGES) {
      const fromItem = shopItemsByTechId[edge.from]
      const toItem = shopItemsByTechId[edge.to]

      if (!fromItem?.button || !toItem?.button) {
        continue
      }

      const unlocked = toItem.isUnlocked(shopItemsByTechId)
      const x1 = fromItem.button.baseX + (((fromItem.button.width / 2) - 4) * scale)
      const y1 = fromItem.button.baseY
      const x2 = toItem.button.baseX - (((toItem.button.width / 2) - 4) * scale)
      const y2 = toItem.button.baseY
      const midX = x1 + ((x2 - x1) * 0.5)

      this.techTreeLinks.lineStyle(2, unlocked ? 0x8fcbe8 : 0x56606b, unlocked ? 0.9 : 0.35)
      this.techTreeLinks.beginPath()
      this.techTreeLinks.moveTo(x1, y1)
      this.techTreeLinks.lineTo(midX, y1)
      this.techTreeLinks.lineTo(midX, y2)
      this.techTreeLinks.lineTo(x2, y2)
      this.techTreeLinks.strokePath()
    }
  }

  // A short green glow spreading from a tech-tree button that was just bought.
  flashPurchasedButton (btn) {
    if (!btn?.active) {
      return
    }

    const bounds = btn.getBounds()
    const glow = this.add.rectangle(bounds.centerX, bounds.centerY, bounds.width, bounds.height, 0x7fd8a6, 0.5)
    glow.setStrokeStyle(3, 0xc8f5da, 1)
    glow.setDepth((btn.depth ?? 0) + 5)
    glow.setBlendMode(Phaser.BlendModes.ADD)

    this.tweens.add({
      targets: glow,
      scaleX: 1.08,
      scaleY: 1.25,
      alpha: 0,
      duration: 420,
      ease: 'Cubic.easeOut',
      onComplete: () => glow.destroy()
    })
  }

  refreshShopButtons () {
    const shopItemsByTechId = this.getShopItemsByTechId()

    for (const item of this.shopItems) {
      const cost = item.getCost()
      const isUnlocked = item.isUnlocked(shopItemsByTechId)
      const isAffordable = canAffordCost(cost)
      const canPurchase = item.canBuy()
      const shopVisualState = (!isUnlocked || !canPurchase)
        ? 'disabled'
        : (!isAffordable ? 'unaffordable' : 'available')

      item.button.isPurchasable = shopVisualState === 'available'
      item.button.isNavigable = true
      item.button.isEnabled = item.button.isPurchasable
      item.button.shopVisualState = shopVisualState
      item.button.updateColors(this.applyColorsFromProps({ style: 'upgrade', shopVisualState }))
      item.button.titleLabel.setText(item.getName())
      this.fitButtonTitle(item.button, item.button.titleLabel.style.fontSize)

      let levelText = ''
      if (item.hasLevel()) {
        levelText = 'Lv ' + item.getLevel()
      } else if (item.getTechLevel() > 0) {
        levelText = 'x' + item.getTechLevel()
      }
      item.button.levelLabel.setText(levelText)
      // A locked upgrade shows its requirement instead of "Lv 0".
      item.button.levelLabel.setVisible(levelText !== '' && isUnlocked)

      if (item.button.lockHintLabel) {
        let showLockHint = false

        if (!isUnlocked) {
          item.button.lockHintLabel.setText(item.getPrerequisiteHint(shopItemsByTechId))
          item.button.lockHintLabel.setColor('#9aa3ad')
          item.button.lockHintLabel.setVisible(true)
          showLockHint = true
        } else if (!canPurchase) {
          item.button.lockHintLabel.setText('Unavailable')
          item.button.lockHintLabel.setColor('#9aa3ad')
          item.button.lockHintLabel.setVisible(true)
          showLockHint = true
        } else {
          item.button.lockHintLabel.setVisible(false)
        }

        item.button.showLockHint = showLockHint
      }

      for (const resourceKey of RESOURCE_TYPES) {
        const amount = cost[resourceKey] ?? 0
        const icon = item.button.costIcons[resourceKey]
        const text = item.button.costValueTexts[resourceKey]
        const showCost = amount > 0 && (!item.button.showLockHint || shopVisualState === 'unaffordable')

        if (showCost) {
          icon.setVisible(true)
          text.setVisible(true)
          text.setText(String(amount))
          if (shopVisualState === 'unaffordable') {
            const hasEnough = getResourceAmount(resourceKey) >= amount
            text.setColor(hasEnough ? (item.button.palette?.text ?? '#ffe4c7') : '#ffb080')
          } else {
            text.setColor(item.button.palette?.text ?? '#ffffff')
          }
        } else {
          icon.setVisible(false)
          text.setVisible(false)
        }
      }

      this.layoutGuiButton(item.button, item.button.baseX, item.button.baseY)
    }

    this.renderTechTreeLinks()

    if (this.selectedMenuButtonIndex >= 0 && this.menuButtons?.[this.selectedMenuButtonIndex]) {
      this.refreshPrerequisiteHighlights(this.menuButtons[this.selectedMenuButtonIndex])
    }

    if (this.menuButtons?.length) {
      this.ensureMenuSelectionValid()
    }
  }

  update (_, delta) {
    renderParallaxStarfield(this, this.starfield)
    this.pollMenuGamepad(delta)
    this.renderMothershipThrusters()
    updateCargoUnloadAnimation(this, this.cargoUnloadState, delta)
    this.layoutResourceHud()

    this.refreshLevelHud()
    this.refreshCargoHud()
    this.renderShipBooster()
    getAudio(this)?.ensureMusicLooping()
  }
}

export { MothershipScene }
