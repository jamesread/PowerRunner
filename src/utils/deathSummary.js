/**
 * Text for the death screen: a title, what went wrong, and a summary of the
 * run that ended.
 */
function getDeathSummary ({ reason, level, cargoLost = 0 }) {
  const isLost = reason === 'lost'
  const cargoText = cargoLost > 0
    ? cargoLost + ' unit' + (cargoLost === 1 ? '' : 's') + ' of cargo lost'
    : 'No cargo lost'

  return {
    title: isLost ? 'LOST IN SPACE' : 'GAME OVER',
    cause: isLost
      ? 'Out of fuel, drifted beyond rescue'
      : 'Hull breached',
    summary: 'Reached level ' + level + '  ·  ' + cargoText
  }
}

export { getDeathSummary }
