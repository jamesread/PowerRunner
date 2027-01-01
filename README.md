<div align = "center">
  <img alt = "project logo" src = "logo.svg" width = "128" />
  <h1>PowerRunner</h1>

  A **simple**, **addictive** game about running through things to get points.

[![Build](https://github.com/jamesread/PowerRunner/actions/workflows/build.yml/badge.svg)](https://github.com/jamesread/PowerRunner/actions/workflows/build.yml)
[![GitHub](https://img.shields.io/badge/GitHub-jamesread%2FPowerRunner-181717?logo=github)](https://github.com/jamesread/PowerRunner)

</div>

## Download

Windows builds are attached to each [GitHub release](https://github.com/jamesread/PowerRunner/releases/latest).
Download `PowerRunner-<version>-windows-x64.exe` and run it; it's a portable
app, so there's nothing to install. The build isn't code-signed yet, so Windows
SmartScreen may ask you to confirm with "More info" → "Run anyway".

## Screenshots

### Mothership tech tree

![Mothership tech tree](var/marketing/screenshots/tech-tree.png)

Spend the iron, helium-3 and crystal you bring back on upgrades for your ship. Each branch unlocks new tools, such as the tractor beam, scanners and explosive charges, so every run can go a little further than the last.

### Grapple and drill

![Grapple and drill](var/marketing/screenshots/mining.png)

Fire the grappling hook to latch onto an asteroid and drill out its minerals while it spins through the field. The number above each asteroid shows how much ore is left to take.

### Tractor beam

![Tractor beam](var/marketing/screenshots/tractor-beam.png)

Hold the tractor beam to pull smaller asteroids and loose fragments towards your ship. The readout shows how strongly the beam is gripping each rock, so you know when to let go.

### Scanner pulse

![Scanner pulse](var/marketing/screenshots/scanner.png)

Charge the scanner to send a pulse across the field that reveals what each asteroid holds. Hazards show up in red, so you can plan a route before you commit fuel to it.

Screenshots use a fictional save and are regenerated with `make screenshots`
(see [`var/marketing/screenshots`](var/marketing/screenshots/README.md)).
