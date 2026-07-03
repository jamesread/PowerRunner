# Audio assets

Drop exported files here. See `docs/audio-spec.md` for ElevenLabs prompts and event mapping.

## Music (`music/`)

- `mining-run.mp3` — level gameplay
- `mothership.mp3` — mothership / tech tree
- `hazard.mp3` — low fuel / low hull tension

## Sound effects (`sfx/`)

Filenames match the spec (kebab-case `.mp3`). The game skips missing files gracefully and logs a console warning on load.

Minimum set to hear audio in-game:

```
music/mining-run.mp3
music/mothership.mp3
sfx/thruster-loop.mp3
sfx/drill-loop.mp3
sfx/grapple-fire.mp3
sfx/ui-select.mp3
```
