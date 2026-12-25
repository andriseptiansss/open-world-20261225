// Everything drawn over the world: bars, quest tracker, minimap, the
// full map, dialogue, toasts, title / pause / help / win screens.

import {
  VIEW_W, VIEW_H, WORLD_W, WORLD_H, LAKE, ISLAND, RIVER_NORTH, RIVER_SOUTH,
  ROADS, LANDMARKS, COLORS,
} from "./config.js";
import { roundRect, landmarkNameAt } from "./render.js";
import { objective, interactable } from "./quests.js";
import { dist } from "./world.js";

function panel(ctx, x, y, w, h, alpha = 0.82) {
  ctx.fillStyle = `rgba(24, 34, 30, ${alpha})`;
  roundRect(ctx, x, y, w, h, 12);
  ctx.fill();
  ctx.strokeStyle = COLORS.panelEdge;
  ctx.lineWidth = 1.6;
  ctx.stroke();
}

function bar(ctx, x, y, w, h, frac, color, label) {
  ctx.fillStyle = "rgba(10,16,14,0.75)";
  roundRect(ctx, x, y, w, h, h / 2);
  ctx.fill();
  const fw = Math.max(0, Math.min(1, frac)) * (w - 4);
  if (fw > 2) {
    ctx.fillStyle = color;
    roundRect(ctx, x + 2, y + 2, fw, h - 4, (h - 4) / 2);
    ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.28)";
    roundRect(ctx, x + 2, y + 2, fw, (h - 4) / 2, (h - 4) / 2);
    ctx.fill();
  }
  ctx.font = "700 11px system-ui, sans-serif";
  ctx.textAlign = "left";
  ctx.fillStyle = "#f2e7c9";
  ctx.fillText(label, x + 9, y + h - 4.5);
}

function clockText(G) {
  const hours = (G.dayT * 24 + 6) % 24;
  const hh = Math.floor(hours);
  const mm = Math.floor((hours - hh) * 60);
  const part =
    hours < 5 ? "night" : hours < 8 ? "dawn" : hours < 17 ? "day" :
    hours < 20 ? "dusk" : "night";
  return `${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")} ${part}`;
}

export function drawHud(ctx, G) {
  const p = G.player;
  // Top-left: vitals and purse
  panel(ctx, 16, 14, 286, 104);
  bar(ctx, 30, 28, 258, 20, p.hp / p.maxHp, COLORS.health, `HP  ${Math.ceil(p.hp)} / ${p.maxHp}`);
  bar(ctx, 30, 54, 258, 16, p.stamina / 100, COLORS.stamina, "stamina");
  ctx.font = "700 15px system-ui, sans-serif";
  ctx.textAlign = "left";
  ctx.fillStyle = COLORS.gold;
  ctx.fillText(`● ${p.coins} coins`, 30, 98);
  ctx.fillStyle = "#f2e7c9";
  const carry = [];
  if (p.petals) carry.push(`sunpetals ${p.petals}`);
  if (p.apples) carry.push(`apples ${p.apples} (Q)`);
  if (p.pearl) carry.push("tide pearl");
  if (p.brassKey) carry.push("brass key");
  if (p.boatKey) carry.push("oars");
  ctx.font = "600 13.5px system-ui, sans-serif";
  ctx.fillText(carry.length ? carry.join(" · ") : "satchel empty", 128, 98);

  // Quest tracker under the vitals
  const q = objective(G);
  panel(ctx, 16, 128, 330, 74);
  ctx.fillStyle = COLORS.gold;
  ctx.font = "700 12px system-ui, sans-serif";
  ctx.fillText(`QUEST ${Math.min(G.quest + 1, 7)}/7`, 30, 150);
  ctx.fillStyle = "#f2e7c9";
  ctx.font = "700 18px Georgia, serif";
  ctx.fillText(q.title, 30, 173);
  ctx.font = "600 13.5px system-ui, sans-serif";
  ctx.fillStyle = "#d8e4d2";
  wrapText(ctx, q.text, 30, 193, 304, 16);

  // Top-centre: place, clock, weather
  const place = landmarkNameAt(G);
  ctx.font = "700 17px Georgia, serif";
  const label = `${place}   ·   ${clockText(G)}   ·   ${G.weather}`;
  const w = ctx.measureText(label).width + 36;
  panel(ctx, VIEW_W / 2 - w / 2, 14, w, 36, 0.68);
  ctx.textAlign = "center";
  ctx.fillStyle = "#f2e7c9";
  ctx.fillText(label, VIEW_W / 2, 38);

  drawMinimap(ctx, G);
  drawCompass(ctx, G);

  // Bottom centre: interact prompt and controls hint
  const act = interactable(G);
  if (act && G.mode === "play") {
    ctx.font = "700 16px system-ui, sans-serif";
    const tw = ctx.measureText(act.label).width + 40;
    panel(ctx, VIEW_W / 2 - tw / 2, VIEW_H - 104, tw, 38, 0.88);
    ctx.textAlign = "center";
    ctx.fillStyle = COLORS.gold;
    ctx.fillText(act.label, VIEW_W / 2, VIEW_H - 79);
  }
  ctx.font = "600 13px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillStyle = "rgba(242,231,201,0.92)";
  ctx.strokeStyle = "rgba(24,34,30,0.75)";
  ctx.lineWidth = 3;
  const hint = G.mount === "horse"
    ? "WASD ride · Shift gallop · E dismount · M map"
    : G.mount === "boat"
      ? "WASD row · E step ashore · M map"
      : "WASD move · Shift sprint · mouse aim · click swing · E talk/ride · M map · H help";
  ctx.strokeText(hint, VIEW_W / 2, VIEW_H - 18);
  ctx.fillText(hint, VIEW_W / 2, VIEW_H - 18);

  // Toast
  if (G.toast && G.toast.t > 0) {
    ctx.font = "700 16px system-ui, sans-serif";
    const tw = Math.min(860, ctx.measureText(G.toast.text).width + 44);
    panel(ctx, VIEW_W / 2 - tw / 2, 62, tw, 40, 0.9);
    ctx.textAlign = "center";
    ctx.fillStyle = "#f2e7c9";
    ctx.fillText(G.toast.text, VIEW_W / 2, 88, tw - 28);
  }

  // Dialogue box
  if (G.dialogue && G.dialogue.t > 0) {
    panel(ctx, VIEW_W / 2 - 400, VIEW_H - 196, 800, 78, 0.92);
    ctx.textAlign = "left";
    ctx.fillStyle = COLORS.gold;
    ctx.font = "700 15px system-ui, sans-serif";
    ctx.fillText(G.dialogue.name, VIEW_W / 2 - 376, VIEW_H - 168);
    ctx.fillStyle = "#f2e7c9";
    ctx.font = "16.5px Georgia, serif";
    wrapText(ctx, G.dialogue.text, VIEW_W / 2 - 376, VIEW_H - 144, 752, 21);
  }

  if (G.showInv) drawInventory(ctx, G);
}

function wrapText(ctx, text, x, y, maxWidth, lineHeight) {
  const words = text.split(" ");
  let line = "";
  let yy = y;
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, x, yy);
      line = word;
      yy += lineHeight;
    } else {
      line = test;
    }
  }
  if (line) ctx.fillText(line, x, yy);
  return yy;
}

function drawCompass(ctx, G) {
  const cx = VIEW_W - 118;
  const cy = 252;
  ctx.fillStyle = "rgba(24,34,30,0.66)";
  ctx.beginPath();
  ctx.arc(cx, cy, 27, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = COLORS.panelEdge;
  ctx.lineWidth = 1.4;
  ctx.stroke();
  ctx.fillStyle = "#c94f42";
  ctx.beginPath();
  ctx.moveTo(cx, cy - 20);
  ctx.lineTo(cx + 6, cy + 2);
  ctx.lineTo(cx - 6, cy + 2);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#f2e7c9";
  ctx.font = "900 13px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("N", cx, cy - 30);
  ctx.font = "700 10px system-ui, sans-serif";
  ctx.fillText("E", cx + 20, cy + 4);
  ctx.fillText("S", cx, cy + 24);
  ctx.fillText("W", cx - 20, cy + 4);
}

export function drawMinimap(ctx, G) {
  const mx = VIEW_W - 226;
  const my = 14;
  const mw = 210;
  const mh = 152;
  panel(ctx, mx - 6, my - 6, mw + 12, mh + 30, 0.88);
  ctx.save();
  roundRect(ctx, mx, my, mw, mh, 8);
  ctx.clip();
  drawMapArt(ctx, G, mx, my, mw, mh, false);
  ctx.restore();
  ctx.strokeStyle = COLORS.panelEdge;
  ctx.lineWidth = 1.4;
  roundRect(ctx, mx, my, mw, mh, 8);
  ctx.stroke();
  ctx.font = "700 11.5px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillStyle = "#d8e4d2";
  ctx.fillText("Tidebound Vale — M for full map", mx + mw / 2, my + mh + 19);
}

// Shared by the minimap and the full-screen map so they always agree.
function drawMapArt(ctx, G, mx, my, mw, mh, labels) {
  const X = (x) => mx + (x / WORLD_W) * mw;
  const Y = (y) => my + (y / WORLD_H) * mh;
  ctx.fillStyle = "#7fae5c";
  ctx.fillRect(mx, my, mw, mh);
  ctx.fillStyle = "rgba(46,94,52,0.8)";
  ctx.fillRect(X(0), Y(0), X(1120) - X(0), Y(1750) - Y(0));
  ctx.fillStyle = "rgba(84,110,74,0.9)";
  ctx.fillRect(X(0), Y(1960), X(1350) - X(0), Y(2600) - Y(1960));
  ctx.fillStyle = "#e8d6a8";
  ctx.fillRect(X(2680), Y(1880), X(3600) - X(2680), Y(2600) - Y(1880));
  ctx.fillStyle = "rgba(128,132,128,0.85)";
  ctx.fillRect(X(2450), Y(0), X(3600) - X(2450), Y(900) - Y(0));
  // Rivers and lake
  ctx.strokeStyle = "#3a7ca0";
  ctx.lineCap = "round";
  for (const line of [RIVER_NORTH, RIVER_SOUTH]) {
    ctx.lineWidth = Math.max(3, mw * 0.018);
    ctx.beginPath();
    line.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(X(x), Y(y)) : ctx.lineTo(X(x), Y(y))));
    ctx.stroke();
  }
  ctx.fillStyle = "#2f6d94";
  ctx.beginPath();
  ctx.ellipse(X(LAKE.x), Y(LAKE.y), (LAKE.rx / WORLD_W) * mw, (LAKE.ry / WORLD_H) * mh, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#8fbf6a";
  ctx.beginPath();
  ctx.ellipse(X(ISLAND.x), Y(ISLAND.y), (ISLAND.rx / WORLD_W) * mw, (ISLAND.ry / WORLD_H) * mh, 0, 0, Math.PI * 2);
  ctx.fill();
  // Roads
  ctx.strokeStyle = "#e3cd9c";
  for (const road of ROADS) {
    ctx.lineWidth = Math.max(2, mw * 0.008);
    ctx.beginPath();
    road.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(X(x), Y(y)) : ctx.lineTo(X(x), Y(y))));
    ctx.stroke();
  }
  // Dotted route from the player to the objective
  const target = G.objectiveTarget;
  if (target) {
    ctx.strokeStyle = COLORS.gold;
    ctx.lineWidth = Math.max(2.4, mw * 0.006);
    ctx.setLineDash([2, Math.max(5, mw * 0.012)]);
    ctx.lineDashOffset = -G.time * 26;
    ctx.beginPath();
    ctx.moveTo(X(G.player.x), Y(G.player.y));
    // A gentle bow so the route reads as a route, not a ruler line.
    const midX = (X(G.player.x) + X(target.x)) / 2;
    const midY = (Y(G.player.y) + Y(target.y)) / 2 - mh * 0.05;
    ctx.quadraticCurveTo(midX, midY, X(target.x), Y(target.y));
    ctx.stroke();
    ctx.setLineDash([]);
    // Objective diamond
    ctx.fillStyle = COLORS.gold;
    ctx.strokeStyle = "#7a5a16";
    ctx.lineWidth = 1.6;
    const s = labels ? 11 : 7;
    ctx.beginPath();
    ctx.moveTo(X(target.x), Y(target.y) - s);
    ctx.lineTo(X(target.x) + s * 0.75, Y(target.y));
    ctx.lineTo(X(target.x), Y(target.y) + s);
    ctx.lineTo(X(target.x) - s * 0.75, Y(target.y));
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  // Landmarks
  for (const mark of LANDMARKS) {
    const found = G.discovered.has(mark.id);
    ctx.fillStyle = found ? "#f2e7c9" : "rgba(242,231,201,0.45)";
    ctx.beginPath();
    ctx.arc(X(mark.x), Y(mark.y), labels ? 5 : 3, 0, Math.PI * 2);
    ctx.fill();
    if (labels) {
      ctx.font = "700 15px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.strokeStyle = "rgba(24,34,30,0.85)";
      ctx.lineWidth = 3.5;
      ctx.strokeText(mark.name, X(mark.x), Y(mark.y) - 12);
      ctx.fillStyle = "#f2e7c9";
      ctx.fillText(mark.name, X(mark.x), Y(mark.y) - 12);
    }
  }
  // Horse and boat markers
  ctx.font = `${labels ? 17 : 12}px system-ui, sans-serif`;
  ctx.textAlign = "center";
  ctx.fillText("🐴", X(G.horse.x), Y(G.horse.y) + 5);
  ctx.fillText("⛵", X(G.boat.x), Y(G.boat.y) + 5);
  // Player arrow
  const px = X(G.player.x);
  const py = Y(G.player.y);
  ctx.save();
  ctx.translate(px, py);
  ctx.rotate(G.player.moveAngle + Math.PI / 2);
  ctx.fillStyle = "#ffffff";
  ctx.strokeStyle = "#1d2620";
  ctx.lineWidth = 1.8;
  const s = labels ? 13 : 9;
  ctx.beginPath();
  ctx.moveTo(0, -s);
  ctx.lineTo(s * 0.66, s * 0.8);
  ctx.lineTo(0, s * 0.38);
  ctx.lineTo(-s * 0.66, s * 0.8);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

export function drawFullMap(ctx, G) {
  ctx.fillStyle = "rgba(14,22,20,0.78)";
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const mw = 980;
  const mh = 548;
  const mx = (VIEW_W - mw) / 2;
  const my = 40;
  panel(ctx, mx - 14, my - 14, mw + 28, mh + 64, 0.96);
  ctx.save();
  roundRect(ctx, mx, my, mw, mh, 10);
  ctx.clip();
  drawMapArt(ctx, G, mx, my, mw, mh, true);
  ctx.restore();
  ctx.strokeStyle = COLORS.panelEdge;
  ctx.lineWidth = 2;
  roundRect(ctx, mx, my, mw, mh, 10);
  ctx.stroke();
  const q = objective(G);
  ctx.textAlign = "center";
  ctx.fillStyle = COLORS.gold;
  ctx.font = "700 21px Georgia, serif";
  ctx.fillText(`Map of Tidebound Vale — ${q.title}: ${q.text}`, VIEW_W / 2, my + mh + 38);
  ctx.fillStyle = "#d8e4d2";
  ctx.font = "600 13.5px system-ui, sans-serif";
  const metres = G.objectiveTarget
    ? Math.round(dist(G.player.x, G.player.y, G.objectiveTarget.x, G.objectiveTarget.y) / 10)
    : 0;
  ctx.fillText(
    `Gold dots: your route, about ${metres} m · white arrow: you · press M or Esc to close`,
    VIEW_W / 2, my + mh + 60,
  );
}

function drawInventory(ctx, G) {
  const p = G.player;
  panel(ctx, VIEW_W - 318, 300, 302, 212, 0.94);
  ctx.textAlign = "left";
  ctx.fillStyle = COLORS.gold;
  ctx.font = "700 16px Georgia, serif";
  ctx.fillText("Satchel (I to close)", VIEW_W - 294, 330);
  const rows = [
    ["Coins", String(p.coins)],
    ["Apples (Q eats one)", String(p.apples)],
    ["Sunpetals", String(p.petals)],
    ["Tide pearl", p.pearl ? "carried" : "—"],
    ["Wren's oars", p.boatKey ? "carried" : "—"],
    ["Brass gate key", p.brassKey ? "carried" : "—"],
    ["Places found", `${G.discovered.size} / ${LANDMARKS.length}`],
    ["Beasts driven off", String(G.stats.kills)],
  ];
  ctx.font = "600 14.5px system-ui, sans-serif";
  rows.forEach(([k, v], i) => {
    ctx.fillStyle = "#d8e4d2";
    ctx.fillText(k, VIEW_W - 294, 358 + i * 19);
    ctx.textAlign = "right";
    ctx.fillStyle = "#f2e7c9";
    ctx.fillText(v, VIEW_W - 40, 358 + i * 19);
    ctx.textAlign = "left";
  });
}

export function drawTitle(ctx, G) {
  // The world is already drawn behind; darken the edges and put the
  // name where a screenshot can read it in one glance.
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  grad.addColorStop(0, "rgba(12,22,26,0.62)");
  grad.addColorStop(0.45, "rgba(12,22,26,0.18)");
  grad.addColorStop(1, "rgba(12,22,26,0.66)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  ctx.textAlign = "center";
  ctx.fillStyle = COLORS.gold;
  ctx.font = "700 19px system-ui, sans-serif";
  ctx.fillText("A N   O P E N   W O R L D   I N   O N E   B R O W S E R   T A B", VIEW_W / 2, 92);
  ctx.fillStyle = "#f7efda";
  ctx.font = "900 92px Georgia, serif";
  ctx.strokeStyle = "rgba(24,34,30,0.85)";
  ctx.lineWidth = 8;
  ctx.strokeText("Tidebound Vale", VIEW_W / 2, 182);
  ctx.fillText("Tidebound Vale", VIEW_W / 2, 182);
  ctx.font = "italic 21px Georgia, serif";
  ctx.fillStyle = "#e8dcc0";
  ctx.fillText("The beacon is dark. The vale is wide. Cross it on foot, on horseback, or by boat.", VIEW_W / 2, 222);

  panel(ctx, VIEW_W / 2 - 330, 452, 660, 178, 0.88);
  ctx.fillStyle = "#f2e7c9";
  ctx.font = "700 17px system-ui, sans-serif";
  const lines = [
    "WASD / arrows — move        Mouse — aim        Click — swing sword",
    "E — talk, ride Biscuit, row the boat, open gates",
    "Shift — sprint or gallop        M — map        Q — eat apple        I — satchel",
    "H — help        P / Esc — pause",
  ];
  lines.forEach((line, i) => ctx.fillText(line, VIEW_W / 2, 492 + i * 30));
  const pulse = 0.72 + Math.sin(G.time * 3.2) * 0.28;
  ctx.fillStyle = `rgba(233,185,73,${pulse})`;
  ctx.font = "900 25px Georgia, serif";
  ctx.fillText("Click or press Enter to play", VIEW_W / 2, 678);
}

export function drawPause(ctx, G) {
  ctx.fillStyle = "rgba(14,22,20,0.62)";
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  panel(ctx, VIEW_W / 2 - 280, 196, 560, 320, 0.95);
  ctx.textAlign = "center";
  ctx.fillStyle = "#f7efda";
  ctx.font = "900 46px Georgia, serif";
  ctx.fillText("Paused", VIEW_W / 2, 268);
  ctx.fillStyle = "#d8e4d2";
  ctx.font = "16.5px Georgia, serif";
  const q = objective(G);
  wrapTextCentered(ctx, `Current quest: ${q.title} — ${q.text}`, VIEW_W / 2, 308, 480, 23);
  ctx.font = "600 15px system-ui, sans-serif";
  const lines = [
    "P or Esc — back to the vale",
    "M — map of the whole vale",
    "H — controls and tips",
    `Places found ${G.discovered.size}/${LANDMARKS.length} · coins ${G.player.coins} · beasts driven off ${G.stats.kills}`,
  ];
  lines.forEach((line, i) => ctx.fillText(line, VIEW_W / 2, 380 + i * 30));
}

function wrapTextCentered(ctx, text, cx, y, maxWidth, lineHeight) {
  const words = text.split(" ");
  let line = "";
  let yy = y;
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, cx, yy);
      line = word;
      yy += lineHeight;
    } else {
      line = test;
    }
  }
  if (line) ctx.fillText(line, cx, yy);
}

export function drawHelp(ctx, G) {
  ctx.fillStyle = "rgba(14,22,20,0.66)";
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  panel(ctx, VIEW_W / 2 - 420, 86, 840, 548, 0.96);
  ctx.textAlign = "center";
  ctx.fillStyle = "#f7efda";
  ctx.font = "900 38px Georgia, serif";
  ctx.fillText("How to cross the vale", VIEW_W / 2, 142);
  ctx.textAlign = "left";
  const rows = [
    ["Move", "WASD or arrow keys. Shift sprints (stamina) or gallops."],
    ["Mouse", "Aim with the mouse, click to swing your sword. Space swings too."],
    ["Talk / ride", "E near a person, Biscuit the horse, the rowboat, a gate or the beacon."],
    ["Map", "M shows the whole vale, every landmark and your gold route."],
    ["Satchel", "I lists what you carry. Q eats an apple and mends 35 HP."],
    ["Pause", "P or Esc. H closes this page."],
    ["Roads", "Tan roads join the village, shrine, harbour, tower, farm and salt flats."],
    ["Water", "You cannot swim. The bridge crosses the river; the boat crosses the lake."],
    ["Night", "Days roll into nights with rain and fog. Your lantern and lit windows help."],
    ["Danger", "Wolves in the forest and pass, slimes in Frogmarsh, boars by the farm."],
    ["Goal", "Seven quests: petals, pearl, brass key, north gate, then light the beacon."],
  ];
  rows.forEach(([k, v], i) => {
    const y = 188 + i * 40;
    ctx.fillStyle = COLORS.gold;
    ctx.font = "700 16px system-ui, sans-serif";
    ctx.fillText(k, VIEW_W / 2 - 386, y);
    ctx.fillStyle = "#eef3e4";
    ctx.font = "15.5px system-ui, sans-serif";
    ctx.fillText(v, VIEW_W / 2 - 252, y);
  });
}

export function drawWin(ctx, G) {
  const a = Math.min(1, G.winT / 1.2);
  ctx.fillStyle = `rgba(20,26,20,${0.45 * a})`;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  panel(ctx, VIEW_W / 2 - 360, 168, 720, 380, 0.94 * a + 0.02);
  ctx.textAlign = "center";
  ctx.fillStyle = COLORS.gold;
  ctx.font = "700 17px system-ui, sans-serif";
  ctx.fillText("T H E   B E A C O N   I S   L I T", VIEW_W / 2, 232);
  ctx.fillStyle = "#f7efda";
  ctx.font = "900 58px Georgia, serif";
  ctx.fillText("The Vale Is Lit", VIEW_W / 2, 296);
  ctx.fillStyle = "#e8dcc0";
  ctx.font = "italic 19px Georgia, serif";
  wrapTextCentered(
    ctx,
    "Light rolls down from Greypeak over the lake, the village roofs and the salt flats. Mara will pretend she never worried.",
    VIEW_W / 2, 340, 600, 27,
  );
  ctx.fillStyle = "#d8e4d2";
  ctx.font = "600 16.5px system-ui, sans-serif";
  const mins = Math.floor(G.stats.playSeconds / 60);
  const secs = Math.floor(G.stats.playSeconds % 60);
  const lines = [
    `Time in the vale: ${mins}:${String(secs).padStart(2, "0")} · coins: ${G.player.coins}`,
    `Places discovered: ${G.discovered.size}/${LANDMARKS.length} · beasts driven off: ${G.stats.kills}`,
    "Press Enter to keep roaming, or R to start a fresh vale.",
  ];
  lines.forEach((line, i) => ctx.fillText(line, VIEW_W / 2, 442 + i * 32));
}
