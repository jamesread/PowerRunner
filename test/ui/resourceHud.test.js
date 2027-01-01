import { describe, expect, it } from 'vitest'
import { formatCargoWithBankedLabel } from '../../src/ui/resourceHud.js'

describe('formatCargoWithBankedLabel', () => {
  it('shows banked resources in brackets when docked stock exists', () => {
    window.gameState.resources.iron = 18
    window.gameState.resources.helium3 = 0
    window.gameState.resources.crystal = 4

    expect(formatCargoWithBankedLabel('iron', 3)).toBe('Iron: 3 (18)')
    expect(formatCargoWithBankedLabel('helium3', 2)).toBe('Helium-3: 2')
    expect(formatCargoWithBankedLabel('crystal', 1)).toBe('Crystal: 1 (4)')
  })
})
