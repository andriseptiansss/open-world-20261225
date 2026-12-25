// Terrain maths and the seeded scatter of trees, rocks and pickups.
// The world is analytic (ellipses, polylines, peak circles) rather than a
// tile grid, so roads, the river and the shoreline stay smooth curves.

import {
  WORLD_W, WORLD_H, LAKE, ISLAND, RIVER_NORTH, RIVER_SOUTH,
  ROADS, BRIDGE, BRIDGE_SOUTH, HOUSES, PEAKS, GATE,
} from "./config.js";

// Small deterministic RNG so every visit grows the same forest.
export function makeRng(seed) {
  let s = seed >>> 0;
  return function next() {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function dist(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

export function distToSegment(px, py, ax, ay, bx, by) {
  const dx = bx - ax;
  const dy = by - ay;
  const len2 = dx * dx + dy * dy || 1;
  let t = ((px - ax) * dx + (py - ay) * dy) / len2;
  t = Math.max(0, Math.min(1, t));
  return dist(px, py, ax + t * dx, ay + t * dy);
}

export function distToPolyline(px, py, line) {
  let best = Infinity;
  for (let i = 0; i < line.length - 1; i++) {
    const d = distToSegment(px, py, line[i][0], line[i][1], line[i + 1][0], line[i + 1][1]);
    if (d < best) best = d;
  }
  return best;
}

export function inEllipse(x, y, e, grow = 0) {
  const nx = (x - e.x) / (e.rx + grow);
  const ny = (y - e.y) / (e.ry + grow);
  return nx * nx + ny * ny <= 1;
}

export function onBridge(x, y) {
  return (
    distToSegment(x, y, BRIDGE.x1, BRIDGE.y1, BRIDGE.x2, BRIDGE.y2) < 46 ||
    distToSegment(x, y, BRIDGE_SOUTH.x1, BRIDGE_SOUTH.y1, BRIDGE_SOUTH.x2, BRIDGE_SOUTH.y2) < 46
  );
}

export function isWater(x, y) {
  if (inEllipse(x, y, ISLAND, 6)) return false;
  if (inEllipse(x, y, LAKE)) return true;
  if (distToPolyline(x, y, RIVER_NORTH) < 78) return true;
  if (distToPolyline(x, y, RIVER_SOUTH) < 72) return true;
  return false;
}

export function roadDistance(x, y) {
  let best = Infinity;
  for (const road of ROADS) {
    const d = distToPolyline(x, y, road);
    if (d < best) best = d;
  }
  return best;
}

// One of: water, sand, marsh, snow, rock, forest floor, meadow, road, plaza.
export function terrainAt(x, y) {
  if (isWater(x, y)) return "water";
  if (dist(x, y, 1500, 1300) < 190) return "plaza";
  if (roadDistance(x, y) < 34) return "road";
  if (x > 2680 && y > 1880) return "sand";
  if (x < 1350 && y > 1960) return "marsh";
  for (const p of PEAKS) {
    if (dist(x, y, p.x, p.y) < p.r * 0.55) return "snow";
    if (dist(x, y, p.x, p.y) < p.r) return "rock";
  }
  if (x < 1120 && y < 1750) return "forest";
  if (inEllipse(x, y, LAKE, 90)) return "shore";
  if (inEllipse(x, y, ISLAND, 30)) return "shore";
  return "meadow";
}

function insideHouse(x, y, pad = 0) {
  for (const h of HOUSES) {
    if (x > h.x - pad && x < h.x + h.w + pad && y > h.y - pad && y < h.y + h.h + pad) {
      return true;
    }
  }
  return false;
}

// Can the given traveller stand at (x, y)? mode: foot | horse | boat.
export function onDock(x, y) {
  return x > 1852 && x < 2072 && y > 1458 && y < 1522;
}

export function canStand(x, y, mode, gateOpen) {
  if (x < 40 || y < 40 || x > WORLD_W - 40 || y > WORLD_H - 40) return false;
  if (onDock(x, y)) return true;
  const water = isWater(x, y) && !onBridge(x, y);
  if (mode === "boat") {
    // A boat floats on water and can nose up to a dock or shore.
    return water || terrainAt(x, y) === "shore" || onBridge(x, y);
  }
  if (water) return false;
  if (insideHouse(x, y, 4)) return false;
  for (const p of PEAKS) {
    if (dist(x, y, p.x, p.y) < p.r * 0.62) return false;
  }
  // The Greypeak ridge: a rock wall running from the north edge down to
  // Lake Miren. The north gate is the only gap in it, so the brass key
  // cannot be walked around.
  if (x > GATE.x - 34 && x < GATE.x + 34 && y < 1260) {
    const inGap = Math.abs(y - GATE.y) < 72;
    if (!inGap || !gateOpen) return false;
  }
  // The ridge turns east above the lake's far shore, closing the
  // corridor between the water and the edge of the vale.
  if (x > GATE.x - 20 && y > 1146 && y < 1214) return false;
  return true;
}

// Move with axis separation so the player slides along walls and shores.
export function tryMove(body, dx, dy, mode, gateOpen) {
  if (canStand(body.x + dx, body.y, mode, gateOpen)) body.x += dx;
  if (canStand(body.x, body.y + dy, mode, gateOpen)) body.y += dy;
}

export function buildScatter() {
  const rng = makeRng(20261225);
  const trees = [];
  const rocks = [];
  const flowers = [];
  const tufts = [];
  let guard = 0;
  while (trees.length < 760 && guard++ < 30000) {
    const x = 60 + rng() * (WORLD_W - 120);
    const y = 60 + rng() * (WORLD_H - 120);
    const t = terrainAt(x, y);
    const density =
      t === "forest" ? 0.92 :
      t === "meadow" ? 0.30 :
      t === "marsh" ? 0.22 :
      t === "shore" ? 0.18 : 0.02;
    if (rng() > density) continue;
    if (roadDistance(x, y) < 62) continue;
    if (insideHouse(x, y, 46)) continue;
    if (dist(x, y, 1500, 1300) < 230) continue;
    // Keep the set pieces readable: no canopy over the pearl, the shrine
    // stones, the gate or the beacon.
    if (dist(x, y, ISLAND.x, ISLAND.y) < 120) continue;
    if (dist(x, y, 430, 980) < 130) continue;
    if (dist(x, y, 3080, 430) < 130) continue;
    if (dist(x, y, 3280, 230) < 140) continue;
    if (dist(x, y, 2920, 660) < 120) continue;
    trees.push({
      x, y,
      r: 20 + rng() * 17,
      pine: t === "forest" || y < 800 ? rng() < 0.72 : rng() < 0.25,
      tone: rng(),
      sway: rng() * Math.PI * 2,
    });
  }
  guard = 0;
  while (rocks.length < 190 && guard++ < 12000) {
    const x = 60 + rng() * (WORLD_W - 120);
    const y = 60 + rng() * (WORLD_H - 120);
    const t = terrainAt(x, y);
    if (t === "water" || t === "plaza" || t === "road") continue;
    if (roadDistance(x, y) < 48) continue;
    rocks.push({ x, y, r: 8 + rng() * 20, tone: rng() });
  }
  guard = 0;
  while (flowers.length < 420 && guard++ < 16000) {
    const x = 60 + rng() * (WORLD_W - 120);
    const y = 60 + rng() * (WORLD_H - 120);
    const t = terrainAt(x, y);
    if (t !== "meadow" && t !== "forest" && t !== "marsh") continue;
    flowers.push({ x, y, hue: Math.floor(rng() * 4), r: 2.4 + rng() * 2.2 });
  }
  guard = 0;
  while (tufts.length < 900 && guard++ < 24000) {
    const x = 40 + rng() * (WORLD_W - 80);
    const y = 40 + rng() * (WORLD_H - 80);
    const t = terrainAt(x, y);
    if (t === "water" || t === "plaza" || t === "road" || t === "snow") continue;
    tufts.push({ x, y, tone: rng(), lean: rng() * 2 - 1 });
  }
  return { trees, rocks, flowers, tufts };
}

export function buildPickups() {
  const rng = makeRng(777);
  const pickups = [];
  // Sunpetals: fixed, glowing, in clearings along the west road.
  const petalSpots = [[760, 1010], [560, 1160], [880, 1280], [380, 860], [1020, 940]];
  for (const [x, y] of petalSpots) {
    pickups.push({ kind: "sunpetal", x, y, taken: false, bob: rng() * 6 });
  }
  pickups.push({ kind: "pearl", x: 2620, y: 1330, taken: false, bob: 0 });
  // Coins dropped along roads and near landmarks reward detours.
  for (const road of ROADS) {
    for (let i = 0; i < road.length - 1; i++) {
      for (let s = 0.18; s < 1; s += 0.27) {
        if (rng() < 0.35) continue;
        const x = road[i][0] + (road[i + 1][0] - road[i][0]) * s + (rng() * 90 - 45);
        const y = road[i][1] + (road[i + 1][1] - road[i][1]) * s + (rng() * 90 - 45);
        if (!isWater(x, y)) pickups.push({ kind: "coin", x, y, taken: false, bob: rng() * 6 });
      }
    }
  }
  const appleSpots = [[1240, 1180], [1700, 1260], [900, 1420], [2050, 980], [1500, 1880], [700, 2050]];
  for (const [x, y] of appleSpots) {
    pickups.push({ kind: "apple", x, y, taken: false, bob: rng() * 6 });
  }
  return pickups;
}

export function buildEnemies() {
  const spots = [
    // wolves haunt the forest and the high pass
    ["wolf", 520, 900], ["wolf", 820, 1120], ["wolf", 340, 1240],
    ["wolf", 2980, 560], ["wolf", 3180, 330], ["wolf", 2400, 520],
    // slimes bounce around Frogmarsh and the salt road
    ["slime", 640, 2240], ["slime", 920, 2080], ["slime", 420, 2380],
    ["slime", 2520, 2320], ["slime", 1180, 2280],
    // a couple of boars near the farm fields
    ["boar", 1680, 1980], ["boar", 1180, 1760],
  ];
  return spots.map(([kind, x, y], i) => ({
    kind, x, y, homeX: x, homeY: y,
    hp: kind === "wolf" ? 3 : kind === "boar" ? 4 : 2,
    maxHp: kind === "wolf" ? 3 : kind === "boar" ? 4 : 2,
    vx: 0, vy: 0, state: "idle", t: i * 0.7, hurtT: 0, dead: false,
    respawnT: 0, facing: 1,
  }));
}
