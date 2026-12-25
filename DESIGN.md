# Tidebound Vale — design notes

## Concept

One vale, one dark beacon, one long walk. The player starts in Pinewatch
Village at dawn and the quest chain pulls them across every part of the
map in turn: west into the pine forest, back to the village, east across
Lake Miren by boat, north over the river bridge to the watchtower, then
through the north gate to the beacon. Each leg uses a different way of
travelling, so the map is learned by crossing it, not by reading about it.

The world is 3600×2600 pixels, drawn top-down on a 1280×720 canvas with
no libraries and no image or audio files. Everything on screen is drawn
with canvas paths; every sound is a WebAudio oscillator or noise burst.

## The world

Seven kinds of ground, each with its own colour wash, scatter and risks:

- **West pine forest** — dense pines, sunpetal clearings, the Shrine of
  the Three Pines, wolves.
- **Pinewatch Village** — plaza, well, five labelled houses, the stable,
  four of the six villagers.
- **Lake Miren and the River Sarn** — animated water, a harbour dock,
  Pearl Island in the middle, Sarn Falls where the river bends, and a
  plank bridge on the north road.
- **Greypeak** — snow-capped peaks, the watchtower with its flag, the
  locked north gate with torches, the beacon above it.
- **Barley Farm** — striped crop fields, Pip the farm kid, boars.
- **Frogmarsh** — reed pools, a boardwalk road, bouncing slimes.
- **The Salt Flats** — pale sparkling ground at the end of the south road.

Roads are polylines joining all of these, drawn as worn tan tracks with
wheel ruts. Terrain is analytic — ellipses for the lake and island,
polylines for river and roads, circles for peaks — so shorelines and
roads stay smooth curves and collision matches what you see. Trees,
rocks, flowers and grass are scattered once from a fixed seed, so the
forest is the same on every visit, and clearings are kept around the
shrine, pearl, gate, beacon and tower so the set pieces stay readable.

## Quest chain

1. **A Dark Beacon** — talk to Elder Mara by the well.
2. **Sunpetals** — gather 3 glowing sunpetals in the west forest
   (5 grow, so the route is a choice; wolves patrol between them).
3. **The Healer's Price** — give them to Healer June; she hands over
   Wren's spare oars and 15 coins.
4. **Across Lake Miren** — row to Pearl Island and take the tide pearl.
   You cannot swim, and the boat only lets you step ashore at a bank,
   the dock, or the island.
5. **The Watchkeeper** — carry the pearl north (the bridge, or Biscuit
   at a gallop) to Bram at the watchtower; he trades the brass key.
6. **The North Gate** — unlock the gate. Rock walls and peaks make the
   pass the only way up.
7. **Light It** — climb to the beacon and light it. Win screen with
   time, coins, places found and beasts driven off, then free roam.

Side systems: coin and apple pickups along the roads, landmark
discovery (+5 coins each, 11 to find), a satchel screen, and villagers
with rotating lines that double as hints.

## Controls

WASD/arrows move, mouse aims, click or Space swings the sword, E talks
and rides, Shift sprints or gallops (stamina), M opens the full map,
Q eats an apple, I opens the satchel, H help, P/Esc pause. The camera
leans toward the mouse so the ground ahead stays in frame, and an edge
arrow with a distance readout points to the quest target when it is
off-screen.

## Systems

- **Vehicles** — Biscuit the horse (292 px/s, 392 galloping, grazes
  where you leave him) and the rowboat (248/322 px/s, wake particles,
  oar animation). Foot speed is 212, sprint 308.
- **Animals** — wolves (forest, pass), slimes (marsh, salt road; they
  move in hops) and boars (farm). They chase inside an aggro radius,
  give up past a leash, bite with a cooldown and knockback, and drop
  coins. Fainting wakes you in Pinewatch with June's patch-up.
- **Time and weather** — a four-minute day: dawn, day, dusk, night with
  stars, a crescent moon, lantern glow and lit windows. Weather rolls
  between clear, rain and fog every minute or so.
- **Maps** — minimap and full map share one drawing function, so roads,
  water, landmarks, vehicle markers and the dotted gold route always
  agree with the world and with each other.
- **Sound** — sword swings, coins, splashes, the gate, a beacon chord,
  and a slow pentatonic line that drops lower at night. No files.

## Source architecture

One job per file, named for the job:

- `game/src/config.js` — data: world size, lake, river, roads,
  landmarks, houses, villagers, quests, peaks.
- `game/src/world.js` — terrain questions (`terrainAt`, `isWater`,
  `canStand`, `tryMove` with axis-separated sliding) and the seeded
  scatter/pickup/enemy builders.
- `game/src/entities.js` — per-frame behaviour of villagers, animals,
  horse and boat; sword swings and player damage.
- `game/src/quests.js` — objective lookup, the E-key interaction table,
  dialogue, quest advancement, pickups, landmark discovery.
- `game/src/render.js` — all world drawing, y-sorted so canopies and
  roofs overlap correctly; weather and night washes on top.
- `game/src/hud.js` — vitals, quest tracker, compass, minimap, full
  map, dialogue and toast boxes, title/pause/help/win screens.
- `game/src/input.js` — held keys, one-shot presses, mouse in canvas
  coordinates.
- `game/src/audio.js` — the WebAudio kit.
- `game/src/main.js` — state construction, the loop, player movement,
  camera, weather clock, and the `?shot=` screenshot staging scenes.
- `main.ts` — the make.fun hand-in: copy `game/` and `screenshots/`,
  write `dossier.json` via the kit's `vendor/makefun-game.ts`.

## Screenshots

Four renders of the game itself at 800×480, staged by `?shot=` scenes
that set the same state a player reaches (quest stage, position, mount,
hour): Pinewatch Village with the quest tracker and minimap route; the
rowboat on Lake Miren heading for Pearl Island; the full map with the
gold route to the watchtower; and the open north gate at dusk below the
beacon, wolf included. See `shots.json`.
