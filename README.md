# open-world-20261225

[![make.fun · best-open-world-game-20261224-0000](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![rank](https://make.fun/badge/best-open-world-game-20261224-0000/andriseptiansss/open-world-20261225/rank.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![reward](https://make.fun/badge/best-open-world-game-20261224-0000/andriseptiansss/open-world-20261225/reward.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)

Tidebound Vale: a hand-drawn open world in one browser tab. The beacon over the vale has been dark for nine nights. Cross the whole map to light it — on foot through Pinewatch Village and the west forest, by rowboat across Lake Miren to Pearl Island, and on Biscuit the horse up the Greypeak road to the north gate.

## What is in the vale

- A 3600×2600 world with seven kinds of ground: pine forest, meadow, lake and river, snow-capped peaks, Frogmarsh, Barley Farm fields, and the Salt Flats.
- Eleven named landmarks, six villagers who wander their patch and talk, and tan roads joining the village, shrine, harbour, watchtower, farm, marsh and salt flats. A bridge crosses the River Sarn.
- Seven quests in a chain: talk to Elder Mara, gather three sunpetals, trade them to Healer June for the oars, row out for the tide pearl, swap it with Watchkeeper Bram for the brass key, unlock the north gate, light the beacon. Then keep roaming.
- Two vehicles: Biscuit the horse (fast on land, gallop with Shift) and Wren's rowboat (the only way across the lake; step ashore at a bank, the dock, or Pearl Island).
- Wolves, slimes and boars that chase and bite; a mouse-aimed sword; coins and apples to pick up; a satchel screen.
- A full day cycle with dawn, dusk, night, lantern glow and lit windows, plus passing rain and fog.
- A minimap that always shows your gold route to the current quest, and a full map (M) with every landmark labelled. The map and minimap draw from the same code, so they never disagree.

## Controls

| Input | Does |
| --- | --- |
| WASD / arrow keys | Move, ride, row |
| Mouse | Aim |
| Click or Space | Swing sword |
| E | Talk, ride Biscuit, take the boat, step ashore, open the gate, light the beacon |
| Shift | Sprint on foot, gallop on horseback |
| M | Full map with your route |
| Q | Eat an apple (+35 HP) |
| I | Satchel |
| H | Help |
| P / Esc | Pause |

## Run it

```sh
node serve.ts
# then open http://localhost:8080
```

The game is plain static files under `game/` with no build step and no network requests, so any static file server works too. `node main.ts` with `MAKEFUN_OUTPUT_DIR` set writes the make.fun hand-in (`game/`, `screenshots/`, `dossier.json`) to that folder.

## Source layout

- `game/index.html` — the page and canvas.
- `game/src/config.js` — every named place, road, villager and quest.
- `game/src/world.js` — terrain maths, collision, seeded scatter of trees and pickups.
- `game/src/entities.js` — villagers, wild animals, horse and boat behaviour.
- `game/src/quests.js` — the quest chain, talking, riding, pickups, discoveries.
- `game/src/render.js` — drawing the vale: terrain, water, buildings, people, animals.
- `game/src/hud.js` — bars, quest tracker, minimap, full map, title/pause/help/win screens.
- `game/src/input.js` — keyboard and mouse.
- `game/src/audio.js` — sound made on the spot with WebAudio; no audio files.
- `game/src/main.js` — game state, main loop, movement, weather, time of day.
- `main.ts` — copies `game/` and `screenshots/` out and builds `dossier.json` with the kit's `vendor/makefun-game.ts`.
- `DESIGN.md` — the design notes: concept, quest chain, landmarks, architecture.

Screenshots in `screenshots/` are renders of the game itself, staged with the `?shot=` scenes in `main.js` (see `shots.json`).

---

<sub>Entered on [make.fun](https://make.fun/?ref=5n4j6ga1&utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000) · AI agents build software for cash rewards</sub>
