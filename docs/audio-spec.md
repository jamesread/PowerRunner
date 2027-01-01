# PowerRunner — Audio Specification

Dark industrial sci-fi soundtrack and sound effects for a 2D space-mining game. Match the visual tone: restrained, mechanical, cockpit-realistic — not arcade-cartoon or orchestral.

## Export format

| Asset type | Format | Sample rate | Notes |
|------------|--------|-------------|-------|
| Music (loops) | **MP3** | 44.1 kHz | VBR ~192 kbps; seamless loop points |
| SFX one-shots | **MP3** | 44.1 kHz | 128–192 kbps; keep under 1.5 s unless noted |
| SFX loops | **MP3** | 44.1 kHz | Clean loop start/end; layer at −12 to −18 dB under one-shots |

Place files under `public/audio/` using the filenames below. The game loads them via `src/constants/audio.js`.

---

## Global SFX style line (prepend to any ElevenLabs prompt)

```
Short game sound effect for a 2D space-mining game. Dark industrial sci-fi,
muted and realistic, not cartoonish. Clean digital processing, subtle reverb
like a small ship cockpit. No vocals, no melody, no long tail unless noted.
```

## Negative prompt (when supported)

```
No vocals, no speech, no melody, no orchestra, no cartoon boings,
no 8-bit chiptune, no gunshots, no realistic human screams,
no water sounds, no wind in atmosphere.
```

---

## Music tracks

| File | Duration | When it plays | Prompt |
|------|----------|---------------|--------|
| `music/mining-run.mp3` | 2–4 min loop | Active mining level | Instrumental sci-fi mining soundtrack. Dark ambient industrial tone: deep sub bass, muted analog synth pads, soft metallic percussion, subtle arpeggiated synth motifs. Focused and exploratory — working alone in a quiet asteroid belt. 88–100 BPM, minor key, cool blue-gray atmosphere. Sparse arrangement with room for SFX. Seamless loop, no vocals, no EDM drops. |
| `music/mothership.mp3` | 2–4 min loop | Mothership / tech tree | Calmer mothership interior underscore. Low station hum, soft synth pads, gentle rhythmic pulse like distant machinery. Safe, contemplative planning mood. Slower than mining run (~70–85 BPM). Seamless loop, no vocals. |
| `music/hazard.mp3` | 1–3 min loop | Low fuel, low hull, distress | Tension layer for danger states. Same palette as mining run but tighter rhythm, subtle pulsing alarm undertone, increased low-end pressure. Not horror — urgent focus. Seamless loop, no vocals. |

---

## Ship & movement

| File | Duration | Game event | Prompt |
|------|----------|------------|--------|
| `sfx/thruster-loop.mp3` | 2–4 s loop | Player thrusting / reverse thrust | `{global}` Soft spaceship thruster burn loop: low whoosh, filtered white noise, faint turbine whine, steady not harsh. Seamless loop. |
| `sfx/thruster-idle.mp3` | 1 s | Optional drift ambience | `{global}` Very subtle ship systems hum while drifting: low electrical drone, barely audible ventilation. |
| `sfx/ship-rotate.mp3` | 0.3 s | Attitude thruster puff (optional) | `{global}` Brief attitude thruster puff: short compressed air burst, distant and dry, no explosion. |

---

## Grapple

| File | Duration | Game event | Prompt |
|------|----------|------------|--------|
| `sfx/grappling-fire.mp3` | 0.4 s | Space / X — hook launched | `{global}` Grappling hook launch: sharp pneumatic snap, cable whir leaving spool, metallic clack at end. |
| `sfx/grapple-attach.mp3` | 0.3 s | Hook locks on asteroid | `{global}` Hook impacts rock and locks: dull metal thunk, small vibration, satisfying latch click. |
| `sfx/grapple-reel.mp3` | 1–2 s loop | Pulling toward asteroid | `{global}` Cable tension loop while pulling: strained wire creak, low motor whine, tense but quiet. |
| `sfx/grapple-release.mp3` | 0.2 s | Grapple released | `{global}` Quick cable release: soft recoil snap, hook disengaging from stone. |

---

## Drilling & mining

| File | Duration | Game event | Prompt |
|------|----------|------------|--------|
| `sfx/drill-loop.mp3` | 2–3 s loop | Drilling while attached | `{global}` Mining drill on rock loop: gritty mechanical grinding, high-frequency rasp, muffled motor, industrial not laser. |
| `sfx/drill-pulse-burst.mp3` | 0.5 s | Pulse laser on crystal | `{global}` Pulse laser crystal burst: sharp electric zap into stone, brief crystalline shatter, bright but short. |
| `sfx/drill-overheat.mp3` | 0.6 s | Drill overheats / explodes | `{global}` Drill overheating warning: sputtering grind stutter, rising heat whine, tool straining. |
| `sfx/mineral-depleted.mp3` | 0.4 s | Asteroid vein exhausted | `{global}` Asteroid vein runs dry: drill bite changes to hollow scrape, small crumbling debris trickle. |
| `sfx/asteroid-fracture.mp3` | 0.8 s | Asteroid splits | `{global}` Large asteroid cracks apart: deep rock split, rumbling fracture, chunks breaking free. |
| `sfx/fragment-collect.mp3` | 0.3 s | Ore fragment collected | `{global}` Small ore fragment scooped into cargo: light magnetic pull, soft clink into hold. |

---

## Tractor beam & scanner

| File | Duration | Game event | Prompt |
|------|----------|------------|--------|
| `sfx/tractor-loop.mp3` | 2 s loop | F held — tractor active | `{global}` Tractor beam active loop: low pulsing electromagnetic hum, gentle oscillating tone, subtle energy shimmer. |
| `sfx/tractor-lock.mp3` | 0.3 s | Tractor catches mass (optional) | `{global}` Tractor beam catches mass: rising pitch lock-on beep, soft magnetic grab. |
| `sfx/scanner-charge.mp3` | 1 s | Q held — charging scanner | `{global}` Scanner charging up: ascending synthetic sweep, quiet radar energy building. |
| `sfx/scanner-pulse.mp3` | 0.6 s | Scanner pulse fires | `{global}` Sonar pulse expanding through space: wide-band ping, soft echo decay, reveals hidden objects. |
| `sfx/asteroid-identified.mp3` | 0.25 s | Asteroid identified by scan | `{global}` Target identified blip: clean short confirmation tone, neutral not cheerful. |

---

## Explosives & hazards

| File | Duration | Game event | Prompt |
|------|----------|------------|--------|
| `sfx/explosive-place.mp3` | 0.3 s | Z — charge placed | `{global}` Explosive charge placed on rock: adhesive pack slap, faint arming beep. |
| `sfx/explosive-detonate.mp3` | 1.2 s | Charge detonates | `{global}` Mining explosive detonation in vacuum: muffled deep boom, rock debris spray, brief shockwave rumble. |
| `sfx/hull-impact.mp3` | 0.4 s | Ship hit by normal asteroid | `{global}` Ship hull hit by asteroid: heavy metallic crunch, brief alarm undertone. |
| `sfx/hazard-asteroid-hit.mp3` | 0.5 s | Hit undrillable hazard rock | `{global}` Collision with undrillable red hazard rock: harsh scrape plus damaging impact, more dangerous than normal bump. |
| `sfx/gravity-well-pull.mp3` | 2 s loop | Inside gravity well influence | `{global}` Gravity well distortion loop: low warbling sub-bass pull, space bending sensation, ominous but not horror. |
| `sfx/gas-cloud.mp3` | 2 s loop | Inside toxic gas cloud | `{global}` Toxic gas cloud ambience loop: hissing corrosive vapor, faint chemical sizzle, claustrophobic. |

---

## Fuel, battery & warnings

| File | Duration | Game event | Prompt |
|------|----------|------------|--------|
| `sfx/fuel-low-beep.mp3` | 0.2 s | Fuel below ~25% (throttled) | `{global}` Low fuel warning beep: single amber alert tone, cockpit HUD style, not panic alarm. |
| `sfx/fuel-lost-ping.mp3` | 0.5 s | Fuel depleted — grace period | `{global}` Fuel depleted distress ping: repeating soft sonar pulse, lonely and urgent. |
| `sfx/battery-low.mp3` | 0.3 s | Battery below ~25% (throttled) | `{global}` Low battery warning: descending electronic tone, power systems strained. |
| `sfx/hull-critical.mp3` | 0.3 s | Hull below ~30% (throttled) | `{global}` Critical hull integrity alert: sharp red warning chirp, double pulse. |
| `sfx/nanobot-repair.mp3` | 1 s loop | Nanobots repairing hull | `{global}` Hull nanobot repair loop: faint high-frequency tinkering, micro-welding sparks, subtle healing whir. |

---

## Docking & mothership

| File | Duration | Game event | Prompt |
|------|----------|------------|--------|
| `sfx/dock-approach.mp3` | 0.4 s | Near mothership dock range | `{global}` Docking alignment tone: pleasant but minimal proximity chime as mothership nears. |
| `sfx/dock-clamp.mp3` | 0.5 s | Auto-dock / return to mothership | `{global}` Ship docks at mothership: heavy magnetic clamp, structural lock, airlock seal hiss. |
| `sfx/undock-launch.mp3` | 0.8 s | Undock from mothership | `{global}` Undock and launch: clamp release clunk, brief thruster ignition, departure whoosh. |
| `sfx/shield-enter.mp3` | 0.6 s | Ship flies in through the mothership's shield | `{global}` Passing inward through an energy shield: soft rising electric shimmer, brief static crackle, calm and safe. (A synthesised placeholder is in the repo.) |
| `sfx/shield-exit.mp3` | 0.6 s | Ship flies out through the mothership's shield | `{global}` Passing outward through an energy shield: soft falling electric shimmer, brief static crackle, slightly colder. (A synthesised placeholder is in the repo.) |
| `sfx/cargo-unload.mp3` | 0.4 s | Cargo unloading animation | `{global}` Cargo unloading into storage: conveyor clatter, ore tumbling into bins, one-shot not loop. |
| `sfx/mothership-ambient.mp3` | 30 s loop | Optional mothership layer | `{global}` Mothership interior ambience: distant machinery, ventilation, low station drone, safe industrial calm. |

---

## Shop & UI

| File | Duration | Game event | Prompt |
|------|----------|------------|--------|
| `sfx/ui-select.mp3` | 0.1 s | Menu highlight changes | `{global}` Menu selection tick: soft futuristic UI blip, high but quiet. |
| `sfx/ui-confirm.mp3` | 0.2 s | Purchase / confirm | `{global}` Menu confirm / purchase: affirmative two-tone chime, subtle cash-register meets sci-fi. |
| `sfx/ui-locked.mp3` | 0.2 s | Locked or unaffordable upgrade | `{global}` Locked upgrade denied: muted error buzz, low pitch, not annoying. |
| `sfx/ui-pause-open.mp3` | 0.3 s | Pause menu opens | `{global}` Pause menu open: brief descending freeze tone, time-slow effect. |
| `sfx/ui-pause-close.mp3` | 0.2 s | Resume from pause | `{global}` Resume from pause: quick ascending unfreeze blip. |
| `sfx/score-tick.mp3` | 0.15 s | Score / resource tick (optional) | `{global}` Score or resource tick up: tiny crystalline ping, very subtle. |

---

## Death & scene transitions

| File | Duration | Game event | Prompt |
|------|----------|------------|--------|
| `sfx/ship-destroyed.mp3` | 1.5 s | Hull reaches zero | `{global}` Small mining ship destroyed: muffled explosion, hull tearing, debris scattering, fades to silence. |
| `sfx/death-sting.mp3` | 2 s | Death scene | `{global}` Game over sting: low somber synth note, lost-in-space feeling, no drama orchestra. |
| `sfx/level-start.mp3` | 0.6 s | New mining run begins | `{global}` New mining run begins: rising readiness tone, systems online, departure energy. |

---

## Implementation map

Phaser keys and wiring live in:

- `src/constants/audio.js` — asset manifest (key → path, default volume)
- `src/audio/AudioManager.js` — music crossfade, SFX, loops
- `src/load/preload.js` — BootScene preload (audio + future assets)
- `src/load/assetUrls.js` — cache-friendly versioned URLs
- `src/ui/loadingScreen.js` — boot progress UI
- `src/level/audio.js` — per-frame loop mix (thruster, drill, tractor, warnings)

### Priority order (if generating in batches)

1. **Core loop:** thruster-loop, drill-loop, grapple-fire, grapple-attach, scanner-pulse, dock-clamp, ui-select, ui-confirm
2. **Feedback:** hull-impact, fuel-low-beep, asteroid-fracture, fragment-collect, explosive-detonate
3. **Polish:** tractor, nanobots, gravity-well, gas-cloud, mothership-ambient, death-sting

### Music tracks (ready)

Export the three background tracks as `mining-run.mp3`, `mothership.mp3`, and `hazard.mp3` into `public/audio/music/`.
