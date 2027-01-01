function createGravityWellVisual (scene, well) {
  const graphics = scene.add.graphics()
  graphics.setDepth(-1)
  return graphics
}

function drawGravityWellVisual (graphics, well, time) {
  if (!graphics || !well) {
    return
  }

  graphics.clear()

  const pulse = (Math.sin((time * 0.002) + (well.phase ?? 0)) + 1) / 2
  const crushPulse = (Math.sin((time * 0.0045) + (well.phase ?? 0)) + 1) / 2

  graphics.lineStyle(2, 0x9a6ad8, 0.1 + (pulse * 0.08))
  graphics.strokeCircle(well.x, well.y, well.influenceRadius)

  graphics.fillStyle(0x6b3fa0, 0.06 + (pulse * 0.05))
  graphics.fillCircle(well.x, well.y, well.influenceRadius * 0.34)

  graphics.lineStyle(1, 0xc9a8ff, 0.16 + (pulse * 0.12))
  graphics.strokeCircle(well.x, well.y, well.influenceRadius * 0.18)

  if (well.crushDps > 0) {
    graphics.fillStyle(0xff4466, 0.12 + (crushPulse * 0.18))
    graphics.fillCircle(well.x, well.y, well.crushRadius)
    graphics.lineStyle(2, 0xff8899, 0.35 + (crushPulse * 0.35))
    graphics.strokeCircle(well.x, well.y, well.crushRadius)
  } else {
    graphics.fillStyle(0x8f5fd0, 0.1 + (pulse * 0.08))
    graphics.fillCircle(well.x, well.y, well.crushRadius * 0.55)
  }
}

export {
  createGravityWellVisual,
  drawGravityWellVisual
}
