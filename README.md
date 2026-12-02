# Sunpetal Garden

[![make.fun](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/c/best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/wenwijaya/gardening-game/rank.svg)](https://make.fun/c/best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/wenwijaya/gardening-game/reward.svg)](https://make.fun/c/best-gardening-game-20261201-2200)

A tiny original gardening game for the [make.fun best gardening game bounty](https://make.fun/c/best-gardening-game-20261201-2200). Plant seeds in 24 beds, keep the soil watered, harvest ripe crops and sell them — the season's ★ crop pays +50%.

## Play

Open `game/index.html` in a desktop browser (or serve `game/` with any static server). No network requests: every script, style and sound is a local file or synthesised in the browser.

- **Plant:** pick a seed from the Seed Satchel (keys 1–4), click a bed.
- **Water:** pick the Watering Can (key Q), click a bed. Watered soil stays damp into tomorrow; dry crops do not grow. Refill at the pond (key R).
- **Harvest:** pick the Harvest Hand (key E), click a sparkling ripe crop.
- **Sell:** sell the basket for coins; reach the season goal of 120 🪙.
- **End Day** (Space): crops grow overnight, seasons roll over every 7 days.

Four crops pay off on different schedules: fast Sunberry (2 days), steady Starcarrot (3), slow Moonmelon (4) and patient Cloudbean (5). Each season crowns one of them its ★ crop.

## Layout

- `main.ts` — the program/v1 entrypoint: copies `game/` and `screenshots/` to `MAKEFUN_OUTPUT_DIR` (or `/output`) and writes `dossier.json` with the kit's `buildDossier`.
- `game/index.html` + `game/css/garden.css` — page shell and styling.
- `game/js/crops.js` — crop and season definitions.
- `game/js/garden.js` — garden state and rules (plant, water, harvest, day cycle).
- `game/js/render.js` — canvas drawing: beds, plants at every stage, pond, watering can.
- `game/js/input.js` — mouse, keyboard and HUD wiring.
- `game/js/audio.js` — tiny synthesised WebAudio blips; no audio files.
- `game/js/main.js` — bootstrap, game loop and `?demo=1|2|3` staged gardens for screenshots.
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged.
- `screenshots/` — three real renders of the game in a browser.

## License

MIT — see [LICENSE](LICENSE).
