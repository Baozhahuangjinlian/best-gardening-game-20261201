# Sunny Acres — a gardening game

A top-down 2D canvas gardening game built for the make.fun bounty
"Make the best gardening game". You are the gardener of a small plot for one
full year: 4 seasons × 7 days = 28 days. Plant, water, harvest, and earn as
many coins as you can before the year ends.

## How to play

- **Plant:** pick a seed in the shop (click a card, or keys `1`–`5`), then click an empty bed. Buy more seeds with the Buy button.
- **Water:** pick the watering can (`W`) and click a bed. Crops only grow overnight on moist soil; soil dries by 1 each day, and moisture carries between days.
- **Harvest:** pick the harvest tool (`H`) and click a sparkling, ripe crop. It sells at the day's market price — prices move ±20% daily, and the season's ★ crop sells double.
- **Clear:** the shovel (`X`) pulls weeds and shoos snails. Weeds halve growth; a snail left overnight eats one growth stage.
- **End Day:** the End Day button (or `Space`) sleeps, grows watered crops, and may bring weeds or snails. After day 28 the year ends with a grade (S/A/B/C/D).

## Crops

| Crop | Days | Seed | Sells | Star season |
|------|------|------|-------|-------------|
| Radish | 2 | 5 | 12 | Spring ×2 |
| Lettuce | 3 | 8 | 20 | — |
| Sunflower | 3 | 10 | 18 | Summer ×2 |
| Tomato | 4 | 12 | 32 | Winter ×2 |
| Pumpkin | 6 | 20 | 60 | Autumn ×2 |

Winter grows at half speed. The top bar shows the season calendar (4 seasons × 7 days), coins, and the day; the bottom bar shows the seed shop and your harvest tally.

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

No build step, no network: the game is plain static files under `game/`
(HTML + ES modules, WebAudio sounds synthesized in code).

## Screenshots

The four images in `screenshots/` are real renders of the game, staged with
`?shot=<name>&seed=1`: cover (Summer, beds at every growth stage), planting
(Spring), harvest (Autumn), and winter.

## Layout

- `game/index.html` — page, top bar (calendar, coins, day), bottom toolbar (tools, seed shop, harvest tally)
- `game/src/config.js` — crops, seasons, tuning, board geometry
- `game/src/random.js` — seeded RNG
- `game/src/world.js` — game state and rules (no rendering)
- `game/src/render.js` — canvas drawing: beds, crops, gardener, weather, particles
- `game/src/input.js` — mouse + keyboard, watering-can cursor
- `game/src/audio.js` — WebAudio synth sounds
- `game/src/shots.js` — deterministic `?shot=` staging for screenshots
- `game/src/main.js` — game loop, HUD, title and year-end screens
- `main.ts` — hands game/ + screenshots/ in and writes `dossier.json`
- `vendor/makefun-game.ts` — make.fun library, copied unchanged from the kit
