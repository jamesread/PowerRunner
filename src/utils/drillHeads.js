import { Phaser } from '../phaser.js'
import { getDrillMsPerUnit, getDrillUnitsPerCycle } from './upgrades.js'
import {
  DRILL_HEAD_BASIC,
  DRILL_HEAD_PULSE,
  DRILL_HEAD_MS_MULT,
  DRILL_HEAD_YIELD_MULT,
  DRILL_HEAD_HEAT_PER_MS,
  DRILL_HEAT_MAX,
  DRILL_HEAT_DECAY_PER_SEC,
  DRILL_CRYSTAL_PULSE_HEAT
} from '../constants/drillHeads.js'

function getActiveDrillHead () {
  const head = window.gameState.activeDrillHead ?? DRILL_HEAD_BASIC

  if (head === DRILL_HEAD_PULSE && !window.gameState.pulseLaserUnlocked) {
    return DRILL_HEAD_BASIC
  }

  return head
}

function cycleDrillHead () {
  if (!window.gameState.pulseLaserUnlocked) {
    return getActiveDrillHead()
  }

  const next = getActiveDrillHead() === DRILL_HEAD_BASIC ? DRILL_HEAD_PULSE : DRILL_HEAD_BASIC
  window.gameState.activeDrillHead = next
  return next
}

function getEffectiveDrillMsPerUnit (drillSpeedLevel = 0, drillHead = getActiveDrillHead()) {
  const base = getDrillMsPerUnit(drillSpeedLevel)
  const mult = DRILL_HEAD_MS_MULT[drillHead] ?? 1

  return Math.max(80, Math.round(base * mult))
}

function getEffectiveDrillUnitsPerCycle (drillYieldLevel = 0, drillHead = getActiveDrillHead()) {
  const base = getDrillUnitsPerCycle(drillYieldLevel)
  const mult = DRILL_HEAD_YIELD_MULT[drillHead] ?? 1

  return Math.max(1, Math.round(base * mult))
}

function getDrillHeatPerMs (drillHead = getActiveDrillHead()) {
  return DRILL_HEAD_HEAT_PER_MS[drillHead] ?? 0
}

function applyDrillHeat (currentHeat, deltaMs, drillHead = getActiveDrillHead(), resourceType = null) {
  if (drillHead === DRILL_HEAD_PULSE && resourceType === 'crystal') {
    return DRILL_CRYSTAL_PULSE_HEAT
  }

  const heatPerMs = getDrillHeatPerMs(drillHead)
  return Phaser.Math.Clamp(currentHeat + (heatPerMs * deltaMs), 0, DRILL_HEAT_MAX)
}

function decayDrillHeat (currentHeat, deltaMs) {
  const decay = DRILL_HEAT_DECAY_PER_SEC * (deltaMs / 1000)
  return Math.max(0, currentHeat - decay)
}

function isDrillOverheated (heat) {
  return (heat ?? 0) >= DRILL_HEAT_MAX
}

function getDrillHeadLabel (drillHead = getActiveDrillHead()) {
  return drillHead === DRILL_HEAD_PULSE ? 'Pulse Laser' : 'Basic'
}

export {
  getActiveDrillHead,
  cycleDrillHead,
  getEffectiveDrillMsPerUnit,
  getEffectiveDrillUnitsPerCycle,
  getDrillHeatPerMs,
  applyDrillHeat,
  decayDrillHeat,
  isDrillOverheated,
  getDrillHeadLabel,
  DRILL_HEAT_MAX
}
