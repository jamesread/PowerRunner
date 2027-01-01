import { Phaser } from '../phaser.js'
import { SPACE_ACCENT_COLOR } from '../constants/theme.js'
import { createSimpleMenuButton } from '../shop/menu.js'
import {
  LOADING_BAR_WIDTH,
  LOADING_BAR_HEIGHT
} from '../constants/loading.js'

function createLoadingScreen (scene, options = {}) {
  const depth = options.depth ?? 10000
  const titleText = options.title ?? 'POWERRUNNER'
  const barWidth = options.barWidth ?? LOADING_BAR_WIDTH
  const barHeight = options.barHeight ?? LOADING_BAR_HEIGHT

  const overlay = scene.add.rectangle(0, 0, 10, 10, 0x05070d, 1)
  overlay.setScrollFactor(0)
  overlay.setDepth(depth)

  const title = scene.add.text(0, 0, titleText, {
    fontFamily: 'sans-serif',
    fontSize: 34,
    color: '#dee3e7',
    letterSpacing: 4
  })
  title.setOrigin(0.5)
  title.setScrollFactor(0)
  title.setDepth(depth + 1)

  const status = scene.add.text(0, 0, 'Loading assets...', {
    fontFamily: 'sans-serif',
    fontSize: 14,
    color: '#aeb9c6'
  })
  status.setOrigin(0.5)
  status.setScrollFactor(0)
  status.setDepth(depth + 1)

  const barBg = scene.add.rectangle(0, 0, barWidth, barHeight, 0x0f1720, 0.92)
  barBg.setStrokeStyle(1, SPACE_ACCENT_COLOR, 0.55)
  barBg.setScrollFactor(0)
  barBg.setDepth(depth + 1)

  const barFill = scene.add.rectangle(0, 0, 0, barHeight - 4, 0x8fcbe8, 0.95)
  barFill.setOrigin(0, 0.5)
  barFill.setScrollFactor(0)
  barFill.setDepth(depth + 2)

  const percent = scene.add.text(0, 0, '0%', {
    fontFamily: 'sans-serif',
    fontSize: 13,
    color: '#c9d3dc'
  })
  percent.setOrigin(0.5)
  percent.setScrollFactor(0)
  percent.setDepth(depth + 2)

  const fadeTargets = [overlay, title, status, barBg, barFill, percent]
  let progress = 0
  let loadedCount = 0
  let totalCount = options.totalAssets ?? 0
  let enterPromptVisible = false
  let enterHint = null
  let enterMenu = null

  const layout = () => {
    const width = scene.scale.width || scene.sys.game.canvas.width
    const height = scene.scale.height || scene.sys.game.canvas.height
    const cx = width / 2
    const cy = height / 2

    overlay.setPosition(cx, cy)
    overlay.setSize(width, height)

    title.setPosition(cx, cy - 72)

    if (enterPromptVisible) {
      status.setPosition(cx, cy - 20)
      enterHint?.setPosition(cx, cy + 24)
      enterMenu?.btn.setPosition(cx, cy + 72)
      enterMenu?.text.setPosition(cx, cy + 72)
      enterMenu?.shadow.setPosition(cx + 2, cy + 75)
      return
    }

    status.setPosition(cx, cy - 28)
    barBg.setPosition(cx, cy + 8)
    barFill.setPosition(cx - (barWidth / 2) + 2, cy + 8)
    percent.setPosition(cx, cy + 34)

    const fillWidth = Math.max(0, (barWidth - 4) * progress)
    barFill.width = fillWidth
  }

  const setProgress = (value) => {
    progress = Phaser.Math.Clamp(value, 0, 1)
    percent.setText(`${Math.round(progress * 100)}%`)
    layout()
  }

  const setLoadedCount = (count, total) => {
    loadedCount = count
    totalCount = total
    if (totalCount > 0) {
      status.setText(`Loading audio (${loadedCount}/${totalCount})`)
    }
  }

  const setStatus = (text) => {
    status.setText(text)
  }

  const showEnterPrompt = (onActivate) => {
    enterPromptVisible = true
    barBg.setVisible(false)
    barFill.setVisible(false)
    percent.setVisible(false)
    status.setText('Systems online')

    const depth = options.depth ?? 10000

    enterHint = scene.add.text(0, 0, 'Press Enter or Space to begin', {
      fontFamily: 'sans-serif',
      fontSize: 14,
      color: '#aeb9c6'
    })
    enterHint.setOrigin(0.5)
    enterHint.setScrollFactor(0)
    enterHint.setDepth(depth + 1)

    enterMenu = createSimpleMenuButton(scene, 0, 0, 'Enter', onActivate, {
      width: 280,
      focused: true
    })

    for (const item of [enterMenu.btn, enterMenu.text, enterMenu.shadow, enterHint]) {
      item.setScrollFactor(0)
      item.setDepth(depth + 2)
    }

    fadeTargets.push(enterHint, enterMenu.btn, enterMenu.text, enterMenu.shadow)
    layout()
  }

  const fadeOut = (duration, onComplete) => {
    scene.tweens.add({
      targets: fadeTargets,
      alpha: 0,
      duration,
      ease: 'Sine.easeIn',
      onComplete
    })
  }

  const destroy = () => {
    scene.scale.off('resize', layout)
    for (const target of fadeTargets) {
      target.destroy()
    }
  }

  scene.scale.on('resize', layout)
  layout()

  return {
    fadeTargets,
    setProgress,
    setLoadedCount,
    setStatus,
    showEnterPrompt,
    fadeOut,
    destroy,
    layout
  }
}

export {
  createLoadingScreen
}
