// Tidebound Vale: game state, the main loop, movement, weather and time.
// The ?shot= scenes at the bottom stage the four screenshots from the
// game's own code, the same way a player would reach those places.

import { VIEW_W, VIEW_H, WORLD_W, WORLD_H, NPCS } from "./config.js";
import { buildScatter, buildPickups, buildEnemies, tryMove } from "./world.js";
import { attachInput, moveAxis, wasPressed, endFrameInput, keys, mouse } from "./input.js";
import { initAudio, updateMusic } from "./audio.js";
import { objective, doInteract, checkPickups, checkLandmarks, eatApple, toast } from "./quests.js";
import { updateNpcs, updateEnemies, updateVehicles, swingSword, canDismountBoat } from "./entities.js";
import { drawWorld } from "./render.js";
import { drawHud, drawFullMap, drawTitle, drawPause, drawHelp, drawWin } from "./hud.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");

function freshState() {
  return {
    mode: "title",
    time: 0,
    dayT: 0.06, // just after dawn; a full day takes four minutes
    darkness: 0,
    weather: "clear",
    weatherT: 55,
    quest: 0,
    gateOpen: false,
    beaconLit: false,
    mount: null,
    showMap: false,
    showHelp: false,
    showInv: false,
    toast: null,
    dialogue: null,
    pendingSay: null,
    particles: [],
    rain: Array.from({ length: 170 }, () => ({
      x: Math.random() * VIEW_W,
      y: Math.random() * VIEW_H,
      v: 520 + Math.random() * 320,
    })),
    scatter: buildScatter(),
    pickups: buildPickups(),
    enemies: buildEnemies(),
    npcs: NPCS.map((n) => ({
      ...n, tx: n.x, ty: n.y, t: Math.random() * 2,
      facing: 1, walkPhase: Math.random() * 6, moving: false,
      lineIndex: 0, facePlayerT: 0,
    })),
    horse: { x: 1690, y: 1572, angle: 0, gallop: 0, grazeT: 0 },
    boat: { x: 1965, y: 1490, angle: 0, rowPhase: 0, bobT: 0 },
    player: {
      x: 1500, y: 1395, hp: 100, maxHp: 100, stamina: 100,
      coins: 12, apples: 1, petals: 0,
      pearl: false, brassKey: false, boatKey: false,
      aim: -Math.PI / 2, moveAngle: -Math.PI / 2,
      moving: false, speedNow: 0, walkPhase: 0,
      swingT: 0, swingId: 0, hurtT: 0,
    },
    cam: { x: 860, y: 940 },
    discovered: new Set(),
    objectiveTarget: null,
    questTargetNpc: "mara",
    stats: { kills: 0, playSeconds: 0 },
    winT: 0,
  };
}

let G = freshState();
attachInput(canvas, initAudio);

const QUEST_NPC = ["mara", null, "june", null, "bram", null, null, null];

function updateObjective() {
  const q = objective(G);
  G.objectiveTarget = q.target;
  G.questTargetNpc = QUEST_NPC[Math.min(G.quest, QUEST_NPC.length - 1)];
}

function darknessFor(dayT) {
  // dayT 0 = 06:00, 0.5 = 18:00, 0.75 = midnight.
  const sun = Math.sin(dayT * Math.PI * 2);
  return Math.max(0, Math.min(1, 0.55 - sun * 0.75));
}

function updatePlayer(dt) {
  const p = G.player;
  const axis = moveAxis();
  const wantSprint = keys.has("shift");
  let speed = 212;
  if (G.mount === "horse") speed = wantSprint ? 392 : 292;
  else if (G.mount === "boat") speed = wantSprint ? 322 : 248;
  else if (wantSprint && p.stamina > 1 && (axis.x || axis.y)) {
    speed = 308;
    p.stamina = Math.max(0, p.stamina - 26 * dt);
  }
  if (!wantSprint || G.mount) {
    p.stamina = Math.min(100, p.stamina + (G.mount ? 14 : 17) * dt);
  }
  p.moving = axis.x !== 0 || axis.y !== 0;
  p.speedNow = p.moving ? speed : 0;
  if (p.moving) {
    p.moveAngle = Math.atan2(axis.y, axis.x);
    tryMove(p, axis.x * speed * dt, axis.y * speed * dt, G.mount || "foot", G.gateOpen);
    p.walkPhase += dt * (speed > 280 ? 12 : 9);
  }
  // Aim follows the mouse in world space.
  const wx = G.cam.x + mouse.x;
  const wy = G.cam.y + mouse.y;
  p.aim = Math.atan2(wy - (p.y - 26), wx - p.x);
  p.swingT = Math.max(0, p.swingT - dt);
  p.hurtT = Math.max(0, p.hurtT - dt);
  if ((mouse.clicked || wasPressed(" ")) && G.mount !== "boat") {
    swingSword(G);
  }
}

function updateCamera(dt) {
  const p = G.player;
  // Look a little toward the mouse so the distance ahead stays in frame.
  const lookX = (mouse.x - VIEW_W / 2) * 0.16;
  const lookY = (mouse.y - VIEW_H / 2) * 0.16;
  const tx = Math.max(0, Math.min(WORLD_W - VIEW_W, p.x - VIEW_W / 2 + lookX));
  const ty = Math.max(0, Math.min(WORLD_H - VIEW_H, p.y - VIEW_H / 2 + lookY));
  const k = Math.min(1, dt * 5.2);
  G.cam.x += (tx - G.cam.x) * k;
  G.cam.y += (ty - G.cam.y) * k;
}

function updateWeatherAndTime(dt) {
  G.dayT = (G.dayT + dt / 240) % 1;
  G.darkness = darknessFor(G.dayT);
  G.weatherT -= dt;
  if (G.weatherT <= 0) {
    G.weatherT = 42 + Math.random() * 36;
    const roll = Math.random();
    G.weather = roll < 0.58 ? "clear" : roll < 0.82 ? "rain" : "fog";
    if (G.weather === "rain") toast(G, "Rain rolls over the vale.", 2.4);
    if (G.weather === "fog") toast(G, "Fog settles on the roads. Follow the gold marker.", 2.8);
  }
  if (G.weather === "rain") {
    for (const drop of G.rain) {
      drop.y += drop.v * dt;
      drop.x -= drop.v * 0.16 * dt;
      if (drop.y > VIEW_H) {
        drop.y = -20;
        drop.x = Math.random() * (VIEW_W + 120);
      }
    }
  }
}

function updateParticles(dt) {
  for (const pt of G.particles) {
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.vy += 130 * dt;
    pt.life -= dt;
  }
  G.particles = G.particles.filter((pt) => pt.life > 0);
}

function handleToggles() {
  if (wasPressed("m")) {
    G.showMap = !G.showMap;
    G.showHelp = false;
  }
  if (wasPressed("h")) {
    G.showHelp = !G.showHelp;
    G.showMap = false;
  }
  if (wasPressed("i")) G.showInv = !G.showInv;
  if (wasPressed("escape")) {
    if (G.showMap || G.showHelp || G.showInv) {
      G.showMap = G.showHelp = G.showInv = false;
    } else if (G.mode === "play") {
      G.mode = "pause";
    } else if (G.mode === "pause") {
      G.mode = "play";
    }
  }
  if (wasPressed("p")) {
    if (G.mode === "play") G.mode = "pause";
    else if (G.mode === "pause") G.mode = "play";
  }
}

function update(dt) {
  G.time += dt;
  updateObjective();

  if (G.mode === "title") {
    // Slow pan over the village behind the title.
    const t = G.time * 0.05;
    G.cam.x = 900 + Math.sin(t) * 190;
    G.cam.y = 920 + Math.cos(t * 0.8) * 90;
    G.darkness = darknessFor(G.dayT);
    updateNpcs(G, dt);
    if (mouse.clicked || wasPressed("enter", " ")) {
      G.mode = "play";
      toast(G, "Pinewatch Village. Elder Mara waits by the well — follow the gold marker.", 4.2);
    }
    return;
  }

  if (G.mode === "win") {
    G.winT += dt;
    updateParticles(dt);
    updateWeatherAndTime(dt);
    if (wasPressed("enter")) {
      G.mode = "play";
      toast(G, "Free roam. The beacon stays lit; the vale is yours to cross.", 4);
    }
    if (wasPressed("r")) {
      G = freshState();
      G.mode = "play";
    }
    return;
  }

  handleToggles();
  if (G.mode === "pause" || G.showMap || G.showHelp) return;

  G.stats.playSeconds += dt;
  if (wasPressed("e", "f")) {
    if (G.mount === "boat") {
      const shore = canDismountBoat(G);
      if (shore) {
        G.player.x = shore.x;
        G.player.y = shore.y;
        doInteract(G);
      } else {
        toast(G, "Open water. Row to a bank, the dock, or Pearl Island first.", 2.6);
      }
    } else {
      doInteract(G);
    }
  }
  if (wasPressed("q")) eatApple(G);

  updatePlayer(dt);
  updateNpcs(G, dt);
  updateEnemies(G, dt);
  updateVehicles(G, dt);
  checkPickups(G);
  checkLandmarks(G);
  updateWeatherAndTime(dt);
  updateParticles(dt);
  updateCamera(dt);
  updateMusic(dt, G.darkness > 0.55, true);

  if (G.toast) G.toast.t -= dt;
  if (G.dialogue) G.dialogue.t -= dt;
}

function draw() {
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  drawWorld(ctx, G);
  if (G.mode === "title") {
    drawTitle(ctx, G);
    return;
  }
  drawHud(ctx, G);
  if (G.showMap) drawFullMap(ctx, G);
  if (G.showHelp) drawHelp(ctx, G);
  if (G.mode === "pause") drawPause(ctx, G);
  if (G.mode === "win") drawWin(ctx, G);
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  update(dt);
  draw();
  endFrameInput();
  requestAnimationFrame(frame);
}

// ---- Screenshot staging -------------------------------------------------
// ?shot=cover|boat|map|beacon puts the player where the story puts them,
// with the quest, weather and hour that scene calls for. Nothing here is
// reachable in normal play; it only sets state the game itself can reach.
function stageShot(name) {
  const p = G.player;
  G.mode = "play";
  if (name === "cover") {
    G.quest = 1;
    p.petals = 1;
    p.coins = 27;
    p.apples = 2;
    p.x = 1565;
    p.y = 1368;
    p.aim = -0.5;
    p.moveAngle = -0.5;
    G.horse.x = 1598;
    G.horse.y = 1578;
    G.discovered = new Set(["village"]);
    G.dayT = 0.1;
    toast(G, "Discovered: Pinewatch Village  (+5 coins)", 99);
  } else if (name === "boat") {
    G.quest = 3;
    p.boatKey = true;
    p.coins = 43;
    p.apples = 2;
    p.x = 2280;
    p.y = 1465;
    p.moveAngle = -0.18;
    p.aim = -0.18;
    p.speedNow = 240;
    G.mount = "boat";
    G.boat.x = p.x;
    G.boat.y = p.y;
    G.boat.angle = -0.18;
    G.discovered = new Set(["village", "shrine", "lake"]);
    G.dayT = 0.44; // late afternoon, long light on the water
    toast(G, "Rowing on Lake Miren — Pearl Island ahead.", 99);
  } else if (name === "map") {
    G.quest = 4;
    p.pearl = true;
    p.boatKey = true;
    p.coins = 61;
    p.x = 2050;
    p.y = 1180;
    p.moveAngle = -0.7;
    G.mount = "horse";
    G.horse.x = p.x;
    G.horse.y = p.y;
    G.horse.angle = -0.7;
    G.discovered = new Set(["village", "shrine", "lake", "island", "farm", "marsh", "falls"]);
    G.dayT = 0.16;
    G.showMap = true;
  } else if (name === "beacon") {
    G.quest = 6;
    p.brassKey = true;
    p.boatKey = true;
    p.coins = 88;
    p.apples = 3;
    p.hp = 82;
    p.x = 3168;
    p.y = 348;
    p.moveAngle = -0.9;
    p.aim = -0.9;
    G.gateOpen = true;
    G.horse.x = 3048;
    G.horse.y = 486;
    G.discovered = new Set([
      "village", "shrine", "lake", "island", "tower", "gate", "beacon", "farm", "marsh", "falls", "salt",
    ]);
    G.dayT = 0.52; // dusk: torches and the lantern earn their glow
    toast(G, "The north gate is open. One climb left.", 99);
  } else if (name === "title") {
    G.mode = "title";
    G.dayT = 0.12;
  }
  G.darkness = darknessFor(G.dayT);
  updateObjective();
  // Snap the camera to the staged spot.
  G.cam.x = Math.max(0, Math.min(WORLD_W - VIEW_W, p.x - VIEW_W / 2));
  G.cam.y = Math.max(0, Math.min(WORLD_H - VIEW_H, p.y - VIEW_H / 2));
}

const shot = new URLSearchParams(location.search).get("shot");
if (shot) stageShot(shot);

requestAnimationFrame(frame);
