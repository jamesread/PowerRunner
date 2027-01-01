/**
 * Battery charge as a percentage of the ship's current capacity.
 * Battery is stored in capacity units (capacity upgrades raise batteryMax
 * above 100), so the raw value is not a percentage.
 */
function getBatteryChargePercent (current, max) {
  const capacity = Math.max(1, max ?? 100)
  const charge = Math.min(capacity, Math.max(0, current ?? 0))

  return Math.round((charge / capacity) * 100)
}

/** Fraction (0-1) of a gauge that is full. */
function getMeterRatio (value, max) {
  const capacity = Math.max(1, max ?? 1)
  return Math.min(1, Math.max(0, (value ?? 0) / capacity))
}

/**
 * Warning level of a gauge: 'critical' at or below criticalRatio, 'low' at or
 * below lowRatio, otherwise 'ok'. An empty gauge is always critical.
 */
function getMeterLevel (ratio, lowRatio, criticalRatio) {
  if (ratio <= 0 || ratio <= criticalRatio) {
    return 'critical'
  }

  if (ratio <= lowRatio) {
    return 'low'
  }

  return 'ok'
}

export { getBatteryChargePercent, getMeterRatio, getMeterLevel }
