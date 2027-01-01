function createNebulaVisual (scene) {
  const graphics = scene.add.graphics()
  graphics.setDepth(-2)
  return graphics
}

function drawEllipseLobe (graphics, cx, cy, radiusX, radiusY, rotation, color, alpha) {
  const steps = 18
  const cos = Math.cos(rotation)
  const sin = Math.sin(rotation)
  const points = []

  for (let i = 0; i < steps; i++) {
    const t = (i / steps) * Math.PI * 2
    // Irregular rim so patches never read as clean circles.
    const wobble = 0.82 + (0.22 * Math.sin((t * 3) + (cx * 0.01) + (cy * 0.013)))
    const lx = Math.cos(t) * radiusX * wobble
    const ly = Math.sin(t) * radiusY * wobble
    points.push({
      x: cx + (lx * cos) - (ly * sin),
      y: cy + (lx * sin) + (ly * cos)
    })
  }

  graphics.fillStyle(color, alpha)
  graphics.fillPoints(points, true)
}

function drawNebulaVisual (graphics, nebula, time) {
  if (!graphics || !nebula) {
    return
  }

  graphics.clear()

  const pulse = (Math.sin((time * 0.0011) + (nebula.phase ?? 0)) + 1) / 2
  const breathe = 0.94 + (pulse * 0.08)
  const cos = Math.cos(nebula.rotation)
  const sin = Math.sin(nebula.rotation)

  // Outer haze — elongated, not circular.
  drawEllipseLobe(
    graphics,
    nebula.x,
    nebula.y,
    nebula.radiusX * breathe,
    nebula.radiusY * breathe,
    nebula.rotation,
    0x3a1018,
    0.1 + (pulse * 0.04)
  )

  for (const lobe of nebula.lobes ?? []) {
    const worldX = nebula.x + (lobe.offsetX * cos) - (lobe.offsetY * sin)
    const worldY = nebula.y + (lobe.offsetX * sin) + (lobe.offsetY * cos)
    drawEllipseLobe(
      graphics,
      worldX,
      worldY,
      nebula.radiusX * lobe.scaleX * breathe,
      nebula.radiusY * lobe.scaleY * breathe,
      nebula.rotation + 0.35,
      0x5a1824,
      0.12 + (pulse * 0.05)
    )
  }

  // Dark core streak.
  drawEllipseLobe(
    graphics,
    nebula.x,
    nebula.y,
    nebula.radiusX * 0.55 * breathe,
    nebula.radiusY * 0.35 * breathe,
    nebula.rotation + 0.15,
    0x2a0a12,
    0.16 + (pulse * 0.06)
  )

  graphics.lineStyle(2, 0x7a2434, 0.1 + (pulse * 0.05))
  const rimSteps = 24
  graphics.beginPath()
  for (let i = 0; i <= rimSteps; i++) {
    const t = (i / rimSteps) * Math.PI * 2
    const wobble = 0.88 + (0.16 * Math.sin((t * 4) + (nebula.phase ?? 0)))
    const lx = Math.cos(t) * nebula.radiusX * 0.72 * wobble * breathe
    const ly = Math.sin(t) * nebula.radiusY * 0.72 * wobble * breathe
    const x = nebula.x + (lx * cos) - (ly * sin)
    const y = nebula.y + (lx * sin) + (ly * cos)
    if (i === 0) {
      graphics.moveTo(x, y)
    } else {
      graphics.lineTo(x, y)
    }
  }
  graphics.closePath()
  graphics.strokePath()
}

export {
  createNebulaVisual,
  drawNebulaVisual
}
