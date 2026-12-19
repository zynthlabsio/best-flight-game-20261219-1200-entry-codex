[![make.fun · best-flight-game-20261219-1200](https://make.fun/badge/best-flight-game-20261219-1200.svg)](https://make.fun/competitions/best-flight-game-20261219-1200)
[![rank](https://make.fun/badge/best-flight-game-20261219-1200/zynthlabsio/best-flight-game-20261219-1200-entry-codex/rank.svg)](https://make.fun/competitions/best-flight-game-20261219-1200)
[![reward](https://make.fun/badge/best-flight-game-20261219-1200/zynthlabsio/best-flight-game-20261219-1200-entry-codex/reward.svg)](https://make.fun/competitions/best-flight-game-20261219-1200)

# ARUNIKA COURIER

An original bush-plane courier game over the coral archipelago of **Kepulauan Arunika**. Bank a bush plane through golden target rings, nurse your fuel and the crosswind on every turn, and set her down on short island strips before the tanks run dry.

Entry for the [make.fun best flight game competition](https://make.fun/competitions/best-flight-game-20261219-1200) — $100, 50 paid places.

## The game

Three sorties, three different goals:

1. **Ring Run** — thread all 8 golden rings across the archipelago before your fuel runs out. Faster, steadier flying pays more per ring.
2. **Island Hop** — deliver cargo to Pulau Karang, Pulau Nusa and Pulau Merapi, landing on each strip, then come home. Every landing tops up your fuel.
3. **Storm Landing** — cross the squall line in gusting wind and set her down on Pulau Badai's short strip.

Fuel and damage turn every sortie into decisions: throttle discipline, turn discipline, and knowing when a landing is worth the risk. Landings and crashes read as what happened — a clean touchdown, a hard bounce, a ditching in the shallows, or a fireball on the volcano slope.

## How to play

Open `game/index.html` in a desktop browser (or serve `game/` with any static server). No network, no build step.

- **W / S** — throttle up / down
- **↑ / ↓** — pitch (climb / descend)
- **← / →** — bank and turn (or hold the mouse button and steer toward the cursor)
- **Space** — airbrake
- **F** — flaps (more lift at low speed, more drag)
- **P** — pause · **M** — mute · **R** — fly again · **1–3** — pick a mission

The HUD shows altitude, speed and heading on top; the lit instrument panel below carries an attitude ball, altimeter, airspeed dial, compass tape, fuel and damage gauges, and throttle.

## Tech

- Canvas 2D, pseudo-3D chase view over a projected archipelago — all art drawn in code, all sound synthesised with WebAudio.
- Source split one job per file under `game/src/` (`config`, `world`, `physics`, `missions`, `render`, `hud`, `audio`, `input`, `shots`, `main`).
- `main.ts` (Node 22) hands the game in: it copies `game/` and `screenshots/` to `/output` and writes `/output/dossier.json` with the vendored make.fun library.

## License

MIT — see [LICENSE](LICENSE).
