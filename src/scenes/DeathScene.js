import { Phaser } from '../phaser.js'

import { createParallaxStarfield, renderParallaxStarfield } from '../render/starfield.js'
import { createSimpleMenuButton, layoutDeathScreen, startNewGame } from '../shop/menu.js'
import { getActiveGamepad } from '../input/gamepad.js'
import { pollDirectionalMenuGamepadAction } from '../input/menuNavigation.js'
import { getAudio } from '../audio/AudioManager.js'
import { AUDIO_KEYS } from '../constants/audio.js'
import { getScore, formatExactScore } from '../utils/score.js'
import { recordHighScore, formatOrdinal } from '../utils/highScores.js'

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

    const width = this.scale.width || this.sys.game.canvas.width
    const height = this.scale.height || this.sys.game.canvas.height
    const cx = width / 2
    const cy = height / 2
    const isLostInSpace = window.gameState.deathReason === 'lost'
    const score = getScore()
    const highScoreResult = recordHighScore({
      score,
      level: window.gameState.level,
      deathReason: window.gameState.deathReason
    })

    this.highScoreResult = highScoreResult
    this.currentScoreId = highScoreResult.entry?.id ?? null

    this.txtTitle = this.add.text(cx, cy - 210, isLostInSpace ? 'LOST IN SPACE' : 'GAME OVER', {
      fontFamily: 'sans-serif',
      fontSize: 36,
      color: '#dee3e7'
    })
    this.txtTitle.setOrigin(0.5)

    const levelText = isLostInSpace
      ? 'Rescue failed at level ' + window.gameState.level
      : 'Ending Level: ' + window.gameState.level
    this.txtLevel = this.add.text(cx, cy - 168, levelText, {
      fontFamily: 'sans-serif',
      fontSize: 20,
      color: '#c9d3dc'
    })
    this.txtLevel.setOrigin(0.5)

    this.txtScore = this.add.text(cx, cy - 132, 'Score: ' + formatExactScore(score), {
      fontFamily: 'sans-serif',
      fontSize: 24,
      color: '#f0f4f8'
    })
    this.txtScore.setOrigin(0.5)

    const rankLabel = highScoreResult.rank
      ? (highScoreResult.onBoard
          ? formatOrdinal(highScoreResult.rank) + ' place'
          : formatOrdinal(highScoreResult.rank) + ' (outside top 10)')
      : 'Unranked'
    this.txtRank = this.add.text(cx, cy - 100, rankLabel, {
      fontFamily: 'sans-serif',
      fontSize: 18,
      color: highScoreResult.onBoard ? '#9fd4a3' : '#aeb9c6'
    })
    this.txtRank.setOrigin(0.5)

    this.txtBoardTitle = this.add.text(cx, cy - 68, 'HIGH SCORES', {
      fontFamily: 'sans-serif',
      fontSize: 14,
      color: '#8fa0b0'
    })
    this.txtBoardTitle.setOrigin(0.5)

    this.scoreboardRows = []
    for (let index = 0; index < 10; index++) {
      const row = this.add.text(cx, cy - 42 + (index * 20), '', {
        fontFamily: 'monospace',
        fontSize: 15,
        color: '#c9d3dc'
      })
      row.setOrigin(0.5)
      this.scoreboardRows.push(row)
    }

    this.refreshScoreboard()

    this.btnNewGame = createSimpleMenuButton(this, cx, cy + 188, 'New Game', () => {
      startNewGame(this)
    }, { focused: true })

    this.deathMenuKeys = this.input.keyboard.addKeys({
      action: Phaser.Input.Keyboard.KeyCodes.ENTER,
      space: Phaser.Input.Keyboard.KeyCodes.SPACE
    })

    this.deathGamepadNavState = { actionWasDown: false }

    getAudio(this)?.stopMusic(600)
    getAudio(this)?.playSfx(AUDIO_KEYS.DEATH_STING)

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
