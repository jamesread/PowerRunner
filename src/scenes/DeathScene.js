import { Phaser } from '../phaser.js'

import { createParallaxStarfield, renderParallaxStarfield } from '../render/starfield.js'
import { createSimpleMenuButton, layoutDeathScreen, startNewGame } from '../shop/menu.js'
import { getActiveGamepad } from '../input/gamepad.js'
import { pollDirectionalMenuGamepadAction } from '../input/menuNavigation.js'
import { getAudio } from '../audio/AudioManager.js'
import { AUDIO_KEYS } from '../constants/audio.js'
import { getScore, formatExactScore } from '../utils/score.js'
import { recordHighScore, formatOrdinal } from '../utils/highScores.js'
import { uiTextStyle, uiBoldTextStyle } from '../ui/textStyle.js'
import { getDeathSummary } from '../utils/deathSummary.js'
import { getRenderScale, getViewSize } from '../ui/viewport.js'

class DeathScene extends Phaser.Scene {
  constructor () {
    super({
      key: 'death',
      active: false
    })
  }

  create () {
    this.starfield = createParallaxStarfield(this)
    renderParallaxStarfield(this, this.starfield)

    const width = getViewSize(this).width
    const height = getViewSize(this).height
    const cx = width / 2
    const cy = height / 2
    const runLevel = window.gameState.runLevel ?? window.gameState.level
    const score = getScore()
    const highScoreResult = recordHighScore({
      score,
      level: runLevel,
      deathReason: window.gameState.deathReason
    })

    this.highScoreResult = highScoreResult
    this.currentScoreId = highScoreResult.entry?.id ?? null

    const text = getDeathSummary({
      reason: window.gameState.deathReason,
      level: runLevel,
      cargoLost: window.gameState.runCargoLost
    })

    this.txtTitle = this.add.text(cx, cy - 220, text.title, uiBoldTextStyle(40, {
      color: '#dee3e7'
    }))
    this.txtTitle.setOrigin(0.5)

    this.txtCause = this.add.text(cx, cy - 178, text.cause, uiBoldTextStyle(20, {
      color: '#ff8a7a'
    }))
    this.txtCause.setOrigin(0.5)

    this.txtLevel = this.add.text(cx, cy - 150, text.summary, uiTextStyle(17, {
      color: '#aeb9c6'
    }))
    this.txtLevel.setOrigin(0.5)

    this.txtScore = this.add.text(cx, cy - 114, 'Score: ' + formatExactScore(score), uiBoldTextStyle(24, {
      color: '#f0f4f8'
    }))
    this.txtScore.setOrigin(0.5)

    const rankLabel = highScoreResult.rank
      ? (highScoreResult.onBoard
          ? formatOrdinal(highScoreResult.rank) + ' place'
          : formatOrdinal(highScoreResult.rank) + ' (outside top 10)')
      : 'Unranked'
    this.txtRank = this.add.text(cx, cy - 84, rankLabel, uiTextStyle(18, {
      color: highScoreResult.onBoard ? '#9fd4a3' : '#aeb9c6'
    }))
    this.txtRank.setOrigin(0.5)

    this.txtBoardTitle = this.add.text(cx, cy - 54, 'HIGH SCORES', uiBoldTextStyle(14, {
      color: '#8fa0b0'
    }))
    this.txtBoardTitle.setOrigin(0.5)

    this.scoreboardRows = []
    for (let index = 0; index < 10; index++) {
      const row = this.add.text(cx, cy - 30 + (index * 20), '', {
        fontFamily: 'monospace',
        fontSize: 15,
        color: '#c9d3dc',
        resolution: getRenderScale()
      })
      row.setOrigin(0.5)
      this.scoreboardRows.push(row)
    }

    this.refreshScoreboard()

    this.btnNewGame = createSimpleMenuButton(this, cx, cy + 196, 'New Game', () => {
      startNewGame(this)
    }, { focused: true })

    this.deathMenuKeys = this.input.keyboard.addKeys({
      action: Phaser.Input.Keyboard.KeyCodes.ENTER,
      space: Phaser.Input.Keyboard.KeyCodes.SPACE
    })

    this.deathGamepadNavState = { actionWasDown: false }

    getAudio(this)?.stopMusic(600)
    getAudio(this)?.playSfx(AUDIO_KEYS.DEATH_STING)
    this.cameras.main.fadeIn(700, 0, 0, 0)

    this.scale.on('resize', this.onDeathResize, this)
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.scale.off('resize', this.onDeathResize, this)
    })
  }

  refreshScoreboard () {
    const scores = this.highScoreResult?.scores ?? []

    for (let index = 0; index < this.scoreboardRows.length; index++) {
      const row = this.scoreboardRows[index]
      const entry = scores[index]

      if (!entry) {
        row.setText((index + 1) + '.  —')
        row.setColor('#5a6672')
        continue
      }

      const isCurrent = entry.id === this.currentScoreId
      const prefix = isCurrent ? '> ' : '  '
      row.setText(
        prefix +
        formatOrdinal(index + 1) + '  ' +
        formatExactScore(entry.score) +
        '  L' + entry.level
      )
      row.setColor(isCurrent ? '#9fd4a3' : '#c9d3dc')
    }
  }

  onDeathResize () {
    layoutDeathScreen(this)
    this.btnNewGame.setFocused(true)
  }

  activateNewGame () {
    startNewGame(this)
  }

  update () {
    renderParallaxStarfield(this, this.starfield)

    if (Phaser.Input.Keyboard.JustDown(this.deathMenuKeys.action) ||
        Phaser.Input.Keyboard.JustDown(this.deathMenuKeys.space)) {
      this.activateNewGame()
    }

    pollDirectionalMenuGamepadAction(getActiveGamepad(this), this.deathGamepadNavState, () => {
      this.activateNewGame()
    })
  }
}

export { DeathScene }
