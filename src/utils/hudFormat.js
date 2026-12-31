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

export { getBatteryChargePercent }
