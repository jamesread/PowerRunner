# Marketing screenshots

The images in this directory are PowerRunner's README screenshots. They are
generated rather than taken by hand, so anyone can regenerate them exactly:

```bash
make                    # here, or `make screenshots` from the repo root
```

`make` builds the game, serves the build with `vite preview` on
`127.0.0.1:18490`, captures every section of `screenshots.ini` with
`repo-helper screenshot` and regenerates `screenshot-manifest.yaml`. It always
stops the server afterwards.

## Requirements

- Node.js and npm (`npm ci` runs if `node_modules` is missing)
- `repo-helper` on `PATH`, with Chromium/Chrome and a matching `chromedriver`
- `curl`

## How the game states are staged

PowerRunner keeps all of its state in the browser, so there is no database to
seed. Instead, each screenshot has a setup script in `scripts/` that:

1. waits for the game to boot and injects `scripts/stage.js`;
2. replaces `Math.random` with a seeded PRNG, so the asteroid field is the
   same on every run;
3. puts Phaser's real-time loop to sleep and steps the game with a fixed
   frame time, so physics and animations land in the same place every run;
4. applies the fictional mid-game save in `seed/progression.json` by buying
   upgrades through the tech tree buttons' own handlers;
5. starts a level and stages the action (grapple, tractor beam, scanner)
   by calling the level scene's own methods.

## Files

| File | Purpose |
|------|---------|
| `screenshots.ini` | One section per image: setup script, title, description |
| `screenshot-manifest.yaml` | Generated index for indexers. Do not edit it; run `make manifest` |
| `generate-manifest.py` | Writes the manifest from `screenshots.ini` |
| `seed/progression.json` | Fictional save: upgrades bought, resources, level |
| `scripts/stage.js`, `scripts/stage.py` | Shared staging helpers |
| `scripts/*.py` | One setup script per screenshot |
| `tmp/` | Server log and PID (gitignored) |

To add a screenshot, add a section with `url`, `script`, `title` and
`description` to `screenshots.ini`, write its setup script, and run `make`.
