function createGasCloudVisual (scene) {
  const graphics = scene.add.graphics()
  graphics.setDepth(-1)
  return graphics
}

function drawGasCloudVisual (graphics, cloud, time) {
  if (!graphics || !cloud) {
    return
  }

  graphics.clear()

  const pulse = (Math.sin((time * 0.0015) + (cloud.phase ?? 0)) + 1) / 2
  const outerRadius = cloud.radius * (0.96 + (pulse * 0.04))
  const innerRadius = cloud.radius * 0.55

  graphics.fillStyle(0x7a9f3a, 0.04 + (pulse * 0.03))
  graphics.fillCircle(cloud.x, cloud.y, outerRadius)

  graphics.fillStyle(0xc4d84a, 0.07 + (pulse * 0.05))
  graphics.fillCircle(cloud.x, cloud.y, innerRadius)

  graphics.lineStyle(2, 0xd8ef72, 0.08 + (pulse * 0.06))
  graphics.strokeCircle(cloud.x, cloud.y, outerRadius * 0.78)
}

export {
  createGasCloudVisual,
  drawGasCloudVisual
}
