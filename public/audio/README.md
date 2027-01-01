# Audio assets

Drop exported files here. See `docs/audio-spec.md` for ElevenLabs prompts and event mapping.

## Music (`music/`)

- `mining-run.mp3` — level gameplay
- `mothership.mp3` — mothership / tech tree
- `hazard.mp3` — low fuel / low hull tension

## Sound effects (`sfx/`)

Filenames match the spec (kebab-case `.mp3`). The game skips missing files gracefully and logs a console warning on load.

## Browser caching

- Assets are served from `public/audio/` with **stable filenames** so repeat visits can reuse the browser HTTP cache.
- The loader appends `?v=1` (bump `ASSET_CACHE_VERSION` in `src/load/assetUrls.js` when you replace files).
- Vite dev/preview servers send `Cache-Control: public, max-age=31536000, immutable` for `/audio/*` requests.
- Configure the same long-lived cache headers on your production web server for `/audio/`.

Minimum set currently in the repo:

```
music/mining-run.mp3
music/mothership.mp3
sfx/thruster-loop.mp3
sfx/drill-loop.mp3
sfx/grappling-fire.mp3
sfx/grapple-attach.mp3
```

Run `npm run audio:sync` after adding or renaming files (also runs automatically before `dev` and `build`).
