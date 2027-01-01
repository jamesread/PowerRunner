import { describe, expect, it, vi } from 'vitest'
import { destroyColliders } from '@/utils/physics.js'

function fakeCollider () {
  const collider = {
    world: {},
    destroy: vi.fn(() => {
      if (!collider.world) {
        throw new Error('destroyed twice')
      }
      collider.world = null
    })
  }
  return collider
}

describe('destroyColliders', () => {
  it('destroys live colliders and empties the list', () => {
    const a = fakeCollider()
    const b = fakeCollider()
    const list = [a, b]

    destroyColliders(list)

    expect(a.destroy).toHaveBeenCalledTimes(1)
    expect(b.destroy).toHaveBeenCalledTimes(1)
    expect(list).toEqual([])
  })

  it('skips colliders already destroyed through another owner', () => {
    const shared = fakeCollider()
    const first = [shared]
    const second = [shared]

    destroyColliders(first)
    expect(() => destroyColliders(second)).not.toThrow()
    expect(shared.destroy).toHaveBeenCalledTimes(1)
  })

  it('ignores missing lists and empty slots', () => {
    expect(() => destroyColliders(undefined)).not.toThrow()
    expect(() => destroyColliders([null, undefined])).not.toThrow()
  })
})
