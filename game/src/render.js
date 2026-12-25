// Drawing the vale: terrain, water, roads, buildings, trees, animals,
// people. Top-down with soft shadows, sorted by y so roofs and canopies
// overlap the way they should.

import {
  VIEW_W, VIEW_H, WORLD_W, WORLD_H, LAKE, ISLAND, RIVER_NORTH, RIVER_SOUTH,
  ROADS, BRIDGE, BRIDGE_SOUTH, HOUSES, PEAKS, GATE, BEACON, TOWER, WELL, LANDMARKS,
} from "./config.js";
import { dist } from "./world.js";

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function hash2(x, y) {
  let h = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return h - Math.floor(h);
}

function drawTerrain(ctx, G) {
  const cam = G.cam;
  // Base meadow with large soft patches so the ground is never one flat fill.
  ctx.fillStyle = "#7fae5c";
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const cell = 180;
  const x0 = Math.floor(cam.x / cell) * cell;
  const y0 = Math.floor(cam.y / cell) * cell;
  for (let x = x0; x < cam.x + VIEW_W + cell; x += cell) {
    for (let y = y0; y < cam.y + VIEW_H + cell; y += cell) {
      const h = hash2(x / cell, y / cell);
      ctx.fillStyle = h > 0.66 ? "rgba(255,240,170,0.10)" : h > 0.33 ? "rgba(40,90,40,0.10)" : "rgba(255,255,255,0.05)";
      ctx.beginPath();
      ctx.ellipse(x - cam.x + cell / 2, y - cam.y + cell / 2, cell * 0.72, cell * 0.55, h * 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const sx = (x) => x - cam.x;
  const sy = (y) => y - cam.y;

  // Forest floor, marsh, salt flats, rocky north-east: big biome washes.
  biomeWash(ctx, G, -100, -100, 1250, 1900, "rgba(46,94,52,0.55)");
  biomeWash(ctx, G, -100, 1960, 1500, 740, "rgba(84,110,74,0.75)");
  biomeWash(ctx, G, 2680, 1880, 1020, 820, "rgba(232,214,168,0.95)");
  biomeWash(ctx, G, 2450, -100, 1250, 980, "rgba(128,132,128,0.55)");
  // Salt sparkle
  if (cam.x + VIEW_W > 2680 && cam.y + VIEW_H > 1880) {
    ctx.fillStyle = "rgba(255,255,255,0.65)";
    for (let i = 0; i < 90; i++) {
      const x = 2720 + hash2(i, 7) * 820;
      const y = 1930 + hash2(i, 13) * 620;
      if (x > cam.x && x < cam.x + VIEW_W && y > cam.y && y < cam.y + VIEW_H) {
        ctx.fillRect(sx(x), sy(y), 3, 3);
      }
    }
  }
  // Marsh pools
  ctx.fillStyle = "rgba(86,128,110,0.8)";
  for (let i = 0; i < 26; i++) {
    const x = 120 + hash2(i, 21) * 1180;
    const y = 2020 + hash2(i, 33) * 520;
    ctx.beginPath();
    ctx.ellipse(sx(x), sy(y), 46 + hash2(i, 5) * 70, 20 + hash2(i, 9) * 26, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Shore ring, then the lake itself.
  ctx.fillStyle = "#d9c48f";
  ctx.beginPath();
  ctx.ellipse(sx(LAKE.x), sy(LAKE.y), LAKE.rx + 26, LAKE.ry + 22, 0, 0, Math.PI * 2);
  ctx.fill();
  drawWaterBody(ctx, G, () => {
    ctx.beginPath();
    ctx.ellipse(sx(LAKE.x), sy(LAKE.y), LAKE.rx, LAKE.ry, 0, 0, Math.PI * 2);
  });
  // Pearl Island
  ctx.fillStyle = "#8fbf6a";
  ctx.beginPath();
  ctx.ellipse(sx(ISLAND.x), sy(ISLAND.y), ISLAND.rx, ISLAND.ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#d9c48f";
  ctx.lineWidth = 12;
  ctx.stroke();

  drawRiver(ctx, G, RIVER_NORTH);
  drawRiver(ctx, G, RIVER_SOUTH);

  // Village plaza
  ctx.fillStyle = "#cbb489";
  ctx.beginPath();
  ctx.ellipse(sx(1500), sy(1300), 195, 160, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "rgba(120,95,60,0.35)";
  ctx.lineWidth = 3;
  for (const r of [60, 115, 170]) {
    ctx.beginPath();
    ctx.ellipse(sx(1500), sy(1300), r, r * 0.82, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  drawRoads(ctx, G);
  drawBridge(ctx, G, BRIDGE);
  drawBridge(ctx, G, BRIDGE_SOUTH);
  drawRidgeWall(ctx, G);
  drawFields(ctx, G);
  drawPeaks(ctx, G);
}

function biomeWash(ctx, G, x, y, w, h, color) {
  const cam = G.cam;
  if (x + w < cam.x || y + h < cam.y || x > cam.x + VIEW_W || y > cam.y + VIEW_H) return;
  ctx.fillStyle = color;
  // Wobbly edge made of overlapping circles along the rectangle border.
  ctx.fillRect(x - cam.x, y - cam.y, w, h);
  for (let i = 0; i < 26; i++) {
    const t = i / 25;
    const ex = x + t * w;
    const r = 60 + hash2(i, x) * 90;
    ctx.beginPath();
    ctx.arc(ex - cam.x, y + h - cam.y, r, 0, Math.PI * 2);
    ctx.arc(x + w - cam.x, y + t * h - cam.y, r * 0.8, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawWaterBody(ctx, G, pathFn) {
  const cam = G.cam;
  const grad = ctx.createRadialGradient(
    LAKE.x - cam.x, LAKE.y - cam.y, 80,
    LAKE.x - cam.x, LAKE.y - cam.y, LAKE.rx,
  );
  grad.addColorStop(0, "#3d7ea6");
  grad.addColorStop(0.7, "#2f6d94");
  grad.addColorStop(1, "#57a3b8");
  pathFn();
  ctx.fillStyle = grad;
  ctx.fill();
  // Animated wave arcs clipped to the lake.
  ctx.save();
  pathFn();
  ctx.clip();
  ctx.strokeStyle = "rgba(220,242,255,0.35)";
  ctx.lineWidth = 2.4;
  for (let i = 0; i < 46; i++) {
    const x = LAKE.x - LAKE.rx + hash2(i, 41) * LAKE.rx * 2;
    const y = LAKE.y - LAKE.ry + hash2(i, 43) * LAKE.ry * 2;
    const drift = Math.sin(G.time * 1.4 + i * 1.7) * 9;
    ctx.beginPath();
    ctx.arc(x - cam.x + drift, y - cam.y, 16 + hash2(i, 47) * 22, Math.PI * 1.12, Math.PI * 1.72);
    ctx.stroke();
  }
  ctx.restore();
}

function drawRiver(ctx, G, line) {
  const cam = G.cam;
  const trace = (width, color) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    ctx.beginPath();
    line.forEach(([x, y], i) => {
      if (i === 0) ctx.moveTo(x - cam.x, y - cam.y);
      else ctx.lineTo(x - cam.x, y - cam.y);
    });
    ctx.stroke();
  };
  trace(176, "#d9c48f");
  trace(152, "#3a7ca0");
  trace(96, "#478fb2");
  // Flow dashes
  ctx.strokeStyle = "rgba(220,242,255,0.4)";
  ctx.lineWidth = 3;
  ctx.setLineDash([26, 44]);
  ctx.lineDashOffset = -G.time * 60;
  ctx.beginPath();
  line.forEach(([x, y], i) => {
    if (i === 0) ctx.moveTo(x - cam.x, y - cam.y);
    else ctx.lineTo(x - cam.x, y - cam.y);
  });
  ctx.stroke();
  ctx.setLineDash([]);
}

function drawRoads(ctx, G) {
  const cam = G.cam;
  for (const road of ROADS) {
    for (const [width, color] of [[64, "rgba(150,118,74,0.55)"], [50, "#c9ab77"], [34, "#d6bc8a"]]) {
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.lineJoin = "round";
      ctx.lineCap = "round";
      ctx.beginPath();
      road.forEach(([x, y], i) => {
        if (i === 0) ctx.moveTo(x - cam.x, y - cam.y);
        else ctx.lineTo(x - cam.x, y - cam.y);
      });
      ctx.stroke();
    }
    // Wheel ruts
    ctx.strokeStyle = "rgba(130,100,62,0.4)";
    ctx.lineWidth = 4;
    ctx.setLineDash([4, 30]);
    ctx.beginPath();
    road.forEach(([x, y], i) => {
      if (i === 0) ctx.moveTo(x - cam.x, y - cam.y + 11);
      else ctx.lineTo(x - cam.x, y - cam.y + 11);
    });
    ctx.stroke();
    ctx.setLineDash([]);
  }
}

function drawBridge(ctx, G, bridge) {
  const cam = G.cam;
  const x1 = bridge.x1 - cam.x;
  const y1 = bridge.y1 - cam.y;
  const x2 = bridge.x2 - cam.x;
  const y2 = bridge.y2 - cam.y;
  const ang = Math.atan2(y2 - y1, x2 - x1);
  ctx.save();
  ctx.translate(x1, y1);
  ctx.rotate(ang);
  const len = Math.hypot(x2 - x1, y2 - y1);
  ctx.fillStyle = "rgba(0,0,0,0.18)";
  ctx.fillRect(0, -26, len, 62);
  ctx.fillStyle = "#8a6844";
  ctx.fillRect(0, -34, len, 68);
  ctx.fillStyle = "#a07a50";
  for (let x = 4; x < len; x += 22) ctx.fillRect(x, -34, 15, 68);
  ctx.fillStyle = "#6d5136";
  ctx.fillRect(0, -40, len, 8);
  ctx.fillRect(0, 32, len, 8);
  for (let x = 8; x < len; x += 44) {
    ctx.fillRect(x, -46, 7, 16);
    ctx.fillRect(x, 30, 7, 16);
  }
  ctx.restore();
}

// The rock ridge the north gate pierces: stacked stone blocks running
// from the north edge down to the lake, with one gap at the gate.
function drawRidgeWall(ctx, G) {
  const cam = G.cam;
  const x = GATE.x - cam.x;
  // Eastward turn above the lake's far shore.
  if (1180 - cam.y > -90 && 1180 - cam.y < VIEW_H + 90) {
    for (let wx = GATE.x; wx < WORLD_W - 30; wx += 46) {
      const bx = wx - cam.x;
      if (bx < -70 || bx > VIEW_W + 70) continue;
      const by = 1180 - cam.y;
      const wob = hash2(wx, 23) * 12 - 6;
      ctx.fillStyle = hash2(wx, 29) > 0.5 ? "#848e86" : "#767f78";
      ctx.beginPath();
      ctx.moveTo(bx - 30, by + 28);
      ctx.lineTo(bx - 14 + wob, by - 32);
      ctx.lineTo(bx + 16 + wob, by - 38);
      ctx.lineTo(bx + 32, by + 28);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,0.18)";
      ctx.beginPath();
      ctx.moveTo(bx - 14 + wob, by - 32);
      ctx.lineTo(bx + 16 + wob, by - 38);
      ctx.lineTo(bx + 4 + wob, by + 2);
      ctx.closePath();
      ctx.fill();
    }
  }
  if (x < -90 || x > VIEW_W + 90) return;
  for (let wy = 30; wy < 1260; wy += 46) {
    if (Math.abs(wy - GATE.y) < 96) continue;
    const y = wy - cam.y;
    if (y < -70 || y > VIEW_H + 70) continue;
    const wob = hash2(wy, 17) * 14 - 7;
    ctx.fillStyle = "rgba(40,48,44,0.22)";
    ctx.beginPath();
    ctx.ellipse(x + 8, y + 24, 44, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = hash2(wy, 19) > 0.5 ? "#848e86" : "#767f78";
    ctx.beginPath();
    ctx.moveTo(x - 36 + wob, y + 26);
    ctx.lineTo(x - 20 + wob, y - 30);
    ctx.lineTo(x + 14 + wob, y - 38);
    ctx.lineTo(x + 38 + wob, y + 26);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.20)";
    ctx.beginPath();
    ctx.moveTo(x - 20 + wob, y - 30);
    ctx.lineTo(x + 14 + wob, y - 38);
    ctx.lineTo(x + 4 + wob, y + 4);
    ctx.closePath();
    ctx.fill();
    if (wy < 700) {
      ctx.fillStyle = "rgba(244,247,245,0.85)";
      ctx.beginPath();
      ctx.ellipse(x - 2 + wob, y - 34, 17, 7, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawFields(ctx, G) {
  const cam = G.cam;
  const fields = [
    { x: 1120, y: 1880, w: 200, h: 130, c: "#d9b45b" },
    { x: 1560, y: 1900, w: 210, h: 140, c: "#a8c46a" },
    { x: 1200, y: 2180, w: 230, h: 120, c: "#c9a24d" },
  ];
  for (const f of fields) {
    if (f.x + f.w < cam.x || f.y + f.h < cam.y || f.x > cam.x + VIEW_W || f.y > cam.y + VIEW_H) continue;
    ctx.fillStyle = f.c;
    ctx.fillRect(f.x - cam.x, f.y - cam.y, f.w, f.h);
    ctx.strokeStyle = "rgba(110,84,40,0.45)";
    ctx.lineWidth = 3;
    for (let x = f.x + 14; x < f.x + f.w; x += 24) {
      ctx.beginPath();
      ctx.moveTo(x - cam.x, f.y - cam.y + 6);
      ctx.lineTo(x - cam.x, f.y + f.h - cam.y - 6);
      ctx.stroke();
    }
  }
}

function drawPeaks(ctx, G) {
  const cam = G.cam;
  const sorted = [...PEAKS].sort((a, b) => a.y - b.y);
  for (const p of sorted) {
    const x = p.x - cam.x;
    const y = p.y - cam.y;
    if (x < -p.r * 1.6 || y < -p.r * 1.6 || x > VIEW_W + p.r * 1.6 || y > VIEW_H + p.r * 1.6) continue;
    ctx.fillStyle = "rgba(40,48,44,0.20)";
    ctx.beginPath();
    ctx.ellipse(x + 14, y + p.r * 0.52, p.r * 1.05, p.r * 0.34, 0, 0, Math.PI * 2);
    ctx.fill();
    // Two faces: lit west, shaded east.
    ctx.fillStyle = "#8d948e";
    ctx.beginPath();
    ctx.moveTo(x - p.r, y + p.r * 0.62);
    ctx.lineTo(x, y - p.r * 0.95);
    ctx.lineTo(x, y + p.r * 0.62);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#6b736e";
    ctx.beginPath();
    ctx.moveTo(x, y - p.r * 0.95);
    ctx.lineTo(x + p.r, y + p.r * 0.62);
    ctx.lineTo(x, y + p.r * 0.62);
    ctx.closePath();
    ctx.fill();
    // Snow cap with a jagged lower edge.
    ctx.fillStyle = "#f4f7f5";
    ctx.beginPath();
    ctx.moveTo(x - p.r * 0.34, y - p.r * 0.42);
    ctx.lineTo(x, y - p.r * 0.95);
    ctx.lineTo(x + p.r * 0.34, y - p.r * 0.42);
    ctx.lineTo(x + p.r * 0.16, y - p.r * 0.30);
    ctx.lineTo(x, y - p.r * 0.44);
    ctx.lineTo(x - p.r * 0.16, y - p.r * 0.30);
    ctx.closePath();
    ctx.fill();
  }
}

function drawHouse(ctx, G, house) {
  const cam = G.cam;
  const x = house.x - cam.x;
  const y = house.y - cam.y;
  if (x + house.w < -40 || y + house.h < -60 || x > VIEW_W + 40 || y > VIEW_H + 40) return;
  ctx.fillStyle = "rgba(40,48,44,0.22)";
  ctx.beginPath();
  ctx.ellipse(x + house.w / 2 + 8, y + house.h + 8, house.w * 0.58, 18, 0, 0, Math.PI * 2);
  ctx.fill();
  // Walls
  ctx.fillStyle = "#e8dcc0";
  ctx.fillRect(x, y + house.h * 0.34, house.w, house.h * 0.66);
  ctx.strokeStyle = "rgba(110,84,56,0.6)";
  ctx.lineWidth = 3;
  ctx.strokeRect(x, y + house.h * 0.34, house.w, house.h * 0.66);
  // Timber beams
  ctx.strokeStyle = "rgba(110,84,56,0.5)";
  ctx.lineWidth = 4;
  for (const fx of [0.02, 0.34, 0.66, 0.97]) {
    ctx.beginPath();
    ctx.moveTo(x + house.w * fx, y + house.h * 0.36);
    ctx.lineTo(x + house.w * fx, y + house.h);
    ctx.stroke();
  }
  // Roof: two slopes and a ridge
  ctx.fillStyle = house.roof;
  ctx.beginPath();
  ctx.moveTo(x - 12, y + house.h * 0.42);
  ctx.lineTo(x + house.w / 2, y - 26);
  ctx.lineTo(x + house.w + 12, y + house.h * 0.42);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,0.16)";
  ctx.beginPath();
  ctx.moveTo(x - 12, y + house.h * 0.42);
  ctx.lineTo(x + house.w / 2, y - 26);
  ctx.lineTo(x + house.w / 2, y + house.h * 0.42);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "rgba(60,40,28,0.55)";
  ctx.lineWidth = 3;
  for (let i = 1; i <= 3; i++) {
    const t = i / 4;
    ctx.beginPath();
    ctx.moveTo(x - 12 + (house.w / 2 + 12) * t, y + house.h * 0.42 - (house.h * 0.42 + 26) * t);
    ctx.lineTo(x + house.w + 12 - (house.w / 2 + 12) * t, y + house.h * 0.42 - (house.h * 0.42 + 26) * t);
    ctx.stroke();
  }
  // Chimney with drifting smoke
  const chx = x + house.w * 0.74;
  const chy = y - 4;
  ctx.fillStyle = "#9a8d7d";
  ctx.fillRect(chx, chy - 22, 16, 30);
  ctx.fillStyle = "rgba(240,240,240,0.5)";
  for (let i = 0; i < 3; i++) {
    const ph = (G.time * 0.35 + i / 3 + house.x * 0.001) % 1;
    ctx.beginPath();
    ctx.arc(chx + 8 + ph * 26, chy - 30 - ph * 44, 6 + ph * 11, 0, Math.PI * 2);
    ctx.fill();
  }
  // Door and lit windows (brighter at night)
  const night = G.darkness;
  ctx.fillStyle = "#6d4a2e";
  ctx.fillRect(x + house.w / 2 - 13, y + house.h - 44, 26, 44);
  ctx.fillStyle = night > 0.35 ? "#ffd76a" : "#bfe0ea";
  for (const fx of [0.16, 0.74]) {
    ctx.fillRect(x + house.w * fx, y + house.h * 0.52, 22, 22);
    ctx.strokeStyle = "#6d4a2e";
    ctx.lineWidth = 2.5;
    ctx.strokeRect(x + house.w * fx, y + house.h * 0.52, 22, 22);
  }
  if (house.label) {
    ctx.font = "600 13px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillStyle = "rgba(29,38,32,0.75)";
    ctx.fillText(house.label, x + house.w / 2, y + house.h + 20);
  }
}

function drawTower(ctx, G) {
  const cam = G.cam;
  const x = TOWER.x - cam.x;
  const y = TOWER.y - cam.y;
  if (x < -160 || y < -260 || x > VIEW_W + 160 || y > VIEW_H + 120) return;
  ctx.fillStyle = "rgba(40,48,44,0.25)";
  ctx.beginPath();
  ctx.ellipse(x + 16, y + 78, 86, 22, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#9aa39c";
  ctx.fillRect(x - 46, y - 120, 92, 196);
  ctx.fillStyle = "#7e8880";
  ctx.fillRect(x + 8, y - 120, 38, 196);
  ctx.strokeStyle = "rgba(70,78,72,0.55)";
  ctx.lineWidth = 2.5;
  for (let yy = y - 92; yy < y + 70; yy += 28) {
    ctx.beginPath();
    ctx.moveTo(x - 46, yy);
    ctx.lineTo(x + 46, yy);
    ctx.stroke();
  }
  // Battlements and a pointed roof
  ctx.fillStyle = "#6b736e";
  for (let i = 0; i < 4; i++) ctx.fillRect(x - 52 + i * 30, y - 142, 20, 26);
  ctx.fillStyle = "#44506d";
  ctx.beginPath();
  ctx.moveTo(x - 58, y - 140);
  ctx.lineTo(x, y - 212);
  ctx.lineTo(x + 58, y - 140);
  ctx.closePath();
  ctx.fill();
  // Flag
  const wave = Math.sin(G.time * 5) * 5;
  ctx.strokeStyle = "#4a3a28";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x, y - 212);
  ctx.lineTo(x, y - 248);
  ctx.stroke();
  ctx.fillStyle = "#c94f42";
  ctx.beginPath();
  ctx.moveTo(x, y - 248);
  ctx.lineTo(x + 40, y - 238 + wave);
  ctx.lineTo(x, y - 226);
  ctx.closePath();
  ctx.fill();
  // Door + window
  ctx.fillStyle = "#4a3626";
  ctx.beginPath();
  ctx.arc(x, y + 44, 17, Math.PI, 0);
  ctx.fillRect(x - 17, y + 44, 34, 32);
  ctx.fill();
  ctx.fillStyle = G.darkness > 0.35 ? "#ffd76a" : "#2c3a44";
  ctx.fillRect(x - 9, y - 96, 18, 26);
  ctx.font = "700 14px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillStyle = "rgba(29,38,32,0.8)";
  ctx.fillText("Greypeak Watchtower", x, y + 104);
}

function drawGate(ctx, G) {
  const cam = G.cam;
  const x = GATE.x - cam.x;
  const y = GATE.y - cam.y;
  if (x < -220 || y < -220 || x > VIEW_W + 220 || y > VIEW_H + 220) return;
  // Stone posts
  for (const side of [-1, 1]) {
    const px = x;
    const py = y + side * 92;
    ctx.fillStyle = "#8d948e";
    ctx.fillRect(px - 30, py - 44, 60, 88);
    ctx.fillStyle = "#6b736e";
    ctx.fillRect(px + 6, py - 44, 24, 88);
    ctx.fillStyle = "#f4f7f5";
    ctx.fillRect(px - 34, py - 54, 68, 14);
    // Torch
    const flick = Math.sin(G.time * 11 + side * 3) * 3;
    ctx.fillStyle = "#ffb347";
    ctx.beginPath();
    ctx.arc(px - 38, py - 18 + flick * 0.3, 9 + flick * 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#ffe9a8";
    ctx.beginPath();
    ctx.arc(px - 38, py - 18, 4.5, 0, Math.PI * 2);
    ctx.fill();
  }
  if (!G.gateOpen) {
    // Iron bars
    ctx.fillStyle = "rgba(46,54,60,0.92)";
    ctx.fillRect(x - 10, y - 78, 20, 156);
    ctx.fillStyle = "#39434a";
    for (let yy = y - 74; yy < y + 74; yy += 18) ctx.fillRect(x - 14, yy, 28, 6);
    ctx.fillStyle = "#e9b949";
    ctx.beginPath();
    ctx.arc(x, y, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#7a5a16";
    ctx.beginPath();
    ctx.arc(x, y - 3, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(x - 2.5, y - 3, 5, 10);
  } else {
    ctx.fillStyle = "rgba(46,54,60,0.85)";
    ctx.fillRect(x - 44, y - 80, 14, 62);
    ctx.fillRect(x + 30, y + 18, 14, 62);
  }
  ctx.font = "700 14px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillStyle = "rgba(29,38,32,0.85)";
  ctx.fillText(G.gateOpen ? "The North Gate (open)" : "The North Gate (locked)", x, y + 132);
}

function drawBeacon(ctx, G) {
  const cam = G.cam;
  const x = BEACON.x - cam.x;
  const y = BEACON.y - cam.y;
  if (x < -260 || y < -320 || x > VIEW_W + 260 || y > VIEW_H + 200) return;
  ctx.fillStyle = "rgba(40,48,44,0.25)";
  ctx.beginPath();
  ctx.ellipse(x + 12, y + 66, 92, 24, 0, 0, Math.PI * 2);
  ctx.fill();
  // Stone plinth and timber frame
  ctx.fillStyle = "#8d948e";
  ctx.beginPath();
  ctx.moveTo(x - 62, y + 62);
  ctx.lineTo(x - 34, y - 6);
  ctx.lineTo(x + 34, y - 6);
  ctx.lineTo(x + 62, y + 62);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "#5d4630";
  ctx.lineWidth = 9;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(x + side * 38, y);
    ctx.lineTo(x + side * 20, y - 78);
    ctx.stroke();
  }
  // Brazier bowl
  ctx.fillStyle = "#39434a";
  ctx.beginPath();
  ctx.moveTo(x - 44, y - 78);
  ctx.lineTo(x + 44, y - 78);
  ctx.lineTo(x + 28, y - 48);
  ctx.lineTo(x - 28, y - 48);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#5d4630";
  for (let i = -2; i <= 2; i++) {
    ctx.save();
    ctx.translate(x + i * 13, y - 82);
    ctx.rotate(i * 0.32);
    ctx.fillRect(-4, -20, 8, 24);
    ctx.restore();
  }
  if (G.beaconLit) {
    const flick = Math.sin(G.time * 9) * 6;
    const grad = ctx.createRadialGradient(x, y - 110, 8, x, y - 110, 190);
    grad.addColorStop(0, "rgba(255,214,106,0.85)");
    grad.addColorStop(0.4, "rgba(255,150,60,0.35)");
    grad.addColorStop(1, "rgba(255,150,60,0)");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y - 110, 190, 0, Math.PI * 2);
    ctx.fill();
    for (const [w, h, c] of [[46, 96, "#ff8c3a"], [32, 76, "#ffb347"], [18, 52, "#ffe9a8"]]) {
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.moveTo(x - w / 2, y - 80);
      ctx.quadraticCurveTo(x - w / 2, y - 80 - h * 0.6, x + flick, y - 80 - h);
      ctx.quadraticCurveTo(x + w / 2, y - 80 - h * 0.6, x + w / 2, y - 80);
      ctx.closePath();
      ctx.fill();
    }
    // Light beam sweeping the vale
    ctx.save();
    ctx.globalAlpha = 0.16;
    ctx.fillStyle = "#ffd76a";
    ctx.beginPath();
    ctx.moveTo(x, y - 110);
    const a = G.time * 0.35;
    ctx.lineTo(x + Math.cos(a) * 900, y - 110 + Math.sin(a) * 420);
    ctx.lineTo(x + Math.cos(a + 0.16) * 900, y - 110 + Math.sin(a + 0.16) * 420);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  ctx.font = "700 14px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillStyle = "rgba(29,38,32,0.85)";
  ctx.fillText("Beacon of the Vale", x, y + 92);
}

function drawShrineAndWell(ctx, G) {
  const cam = G.cam;
  // Well in the plaza
  let x = WELL.x - cam.x;
  let y = WELL.y - cam.y;
  if (x > -120 && y > -160 && x < VIEW_W + 120 && y < VIEW_H + 120) {
    ctx.fillStyle = "rgba(40,48,44,0.2)";
    ctx.beginPath();
    ctx.ellipse(x + 6, y + 26, 52, 15, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#9aa39c";
    ctx.beginPath();
    ctx.ellipse(x, y + 8, 44, 26, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#2f6d94";
    ctx.beginPath();
    ctx.ellipse(x, y + 4, 33, 18, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#6d5136";
    ctx.lineWidth = 6;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(x + side * 40, y + 10);
      ctx.lineTo(x + side * 40, y - 52);
      ctx.stroke();
    }
    ctx.fillStyle = "#8a4a32";
    ctx.beginPath();
    ctx.moveTo(x - 56, y - 48);
    ctx.lineTo(x, y - 84);
    ctx.lineTo(x + 56, y - 48);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "rgba(60,50,40,0.7)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x, y - 52);
    ctx.lineTo(x, y - 18);
    ctx.stroke();
    ctx.fillStyle = "#7a5a38";
    ctx.fillRect(x - 8, y - 20, 16, 14);
  }
  // Shrine stones in the west forest
  x = 430 - cam.x;
  y = 980 - cam.y;
  if (x > -180 && y > -220 && x < VIEW_W + 180 && y < VIEW_H + 180) {
    ctx.fillStyle = "rgba(220,230,200,0.25)";
    ctx.beginPath();
    ctx.ellipse(x, y + 20, 110, 52, 0, 0, Math.PI * 2);
    ctx.fill();
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      const sx2 = x + Math.cos(a) * 74;
      const sy2 = y + Math.sin(a) * 40;
      ctx.fillStyle = "#8d948e";
      ctx.beginPath();
      ctx.moveTo(sx2 - 13, sy2 + 16);
      ctx.lineTo(sx2 - 7, sy2 - 34 - hash2(i, 3) * 16);
      ctx.lineTo(sx2 + 9, sy2 - 28);
      ctx.lineTo(sx2 + 13, sy2 + 16);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = "#a8b0a6";
    ctx.fillRect(x - 26, y - 8, 52, 26);
    const glow = 0.55 + Math.sin(G.time * 2.4) * 0.25;
    ctx.fillStyle = `rgba(255,215,106,${glow})`;
    ctx.beginPath();
    ctx.arc(x, y - 26, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.font = "700 13px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillStyle = "rgba(29,38,32,0.8)";
    ctx.fillText("Shrine of the Three Pines", x, y + 86);
  }
  // Harbour dock
  x = 1905 - cam.x;
  y = 1490 - cam.y;
  if (x > -260 && y > -160 && x < VIEW_W + 260 && y < VIEW_H + 160) {
    ctx.fillStyle = "#8a6844";
    ctx.fillRect(x - 30, y - 22, 190, 44);
    ctx.fillStyle = "#a07a50";
    for (let i = 0; i < 8; i++) ctx.fillRect(x - 24 + i * 24, y - 22, 17, 44);
    ctx.fillStyle = "#6d5136";
    for (const px of [-18, 60, 140]) {
      ctx.beginPath();
      ctx.arc(x + px, y - 30, 7, 0, Math.PI * 2);
      ctx.arc(x + px, y + 30, 7, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.font = "700 13px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillStyle = "rgba(29,38,32,0.8)";
    ctx.fillText("Pinewatch Harbour", x + 60, y + 52);
  }
}

function drawTree(ctx, G, tree) {
  const cam = G.cam;
  const x = tree.x - cam.x;
  const y = tree.y - cam.y;
  if (x < -80 || y < -110 || x > VIEW_W + 80 || y > VIEW_H + 80) return;
  const sway = Math.sin(G.time * 1.3 + tree.sway) * 2.2;
  ctx.fillStyle = "rgba(40,60,40,0.25)";
  ctx.beginPath();
  ctx.ellipse(x + 10, y + 6, tree.r * 0.95, tree.r * 0.34, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#6d4a2e";
  ctx.fillRect(x - 4, y - 12, 8, 18);
  if (tree.pine) {
    const greens = ["#2e5d3a", "#35704a", "#3f8455"];
    for (let i = 0; i < 3; i++) {
      const w = tree.r * (1.25 - i * 0.3);
      const baseY = y - 8 - i * tree.r * 0.62;
      ctx.fillStyle = greens[i];
      ctx.beginPath();
      ctx.moveTo(x - w + sway * i * 0.4, baseY);
      ctx.lineTo(x + sway * (i + 1) * 0.4, baseY - tree.r * 1.05);
      ctx.lineTo(x + w + sway * i * 0.4, baseY);
      ctx.closePath();
      ctx.fill();
    }
  } else {
    const base = tree.tone > 0.5 ? "#4a7d3a" : "#5d9448";
    const light = tree.tone > 0.5 ? "#67a34e" : "#7ab35c";
    ctx.fillStyle = base;
    for (const [ox, oy, rr] of [[-0.45, -0.5, 0.72], [0.45, -0.5, 0.72], [0, -0.95, 0.85], [0, -0.35, 0.8]]) {
      ctx.beginPath();
      ctx.arc(x + ox * tree.r + sway, y + oy * tree.r, rr * tree.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = light;
    ctx.beginPath();
    ctx.arc(x - tree.r * 0.25 + sway, y - tree.r * 0.85, tree.r * 0.42, 0, Math.PI * 2);
    ctx.fill();
    if (tree.tone > 0.82) {
      ctx.fillStyle = "#c94f42";
      for (let i = 0; i < 5; i++) {
        ctx.beginPath();
        ctx.arc(x + (hash2(tree.x, i) - 0.5) * tree.r * 1.3, y - tree.r * (0.4 + hash2(i, tree.y) * 0.8), 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
}

function drawPerson(ctx, x, y, opts) {
  const { coat, hat, facing, walkPhase, moving, scale = 1, hurt = false } = opts;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = "rgba(40,48,44,0.28)";
  ctx.beginPath();
  ctx.ellipse(3, 4, 17, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  const bob = moving ? Math.abs(Math.sin(walkPhase)) * 3 : Math.sin(walkPhase * 0.3) * 0.8;
  const legSwing = moving ? Math.sin(walkPhase) * 9 : 0;
  // Legs and boots
  ctx.strokeStyle = "#4a4038";
  ctx.lineWidth = 6;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(-4, -12 - bob);
  ctx.lineTo(-4 + legSwing * 0.7, 2);
  ctx.moveTo(5, -12 - bob);
  ctx.lineTo(5 - legSwing * 0.7, 2);
  ctx.stroke();
  // Coat body
  ctx.fillStyle = hurt ? "#e8e0d0" : coat;
  ctx.beginPath();
  ctx.moveTo(-12, -8 - bob);
  ctx.quadraticCurveTo(-14, -34 - bob, 0, -38 - bob);
  ctx.quadraticCurveTo(14, -34 - bob, 12, -8 - bob);
  ctx.quadraticCurveTo(0, -3 - bob, -12, -8 - bob);
  ctx.fill();
  // Belt and satchel
  ctx.fillStyle = "rgba(60,44,28,0.85)";
  ctx.fillRect(-11, -19 - bob, 22, 5);
  ctx.fillStyle = "#8a6844";
  ctx.fillRect(facing > 0 ? -16 : 8, -18 - bob, 9, 11);
  // Arms
  ctx.strokeStyle = hurt ? "#e8e0d0" : coat;
  ctx.lineWidth = 6.5;
  ctx.beginPath();
  ctx.moveTo(-10, -32 - bob);
  ctx.lineTo(-15, -16 - bob + (moving ? legSwing * 0.5 : 0));
  ctx.moveTo(10, -32 - bob);
  ctx.lineTo(15, -16 - bob - (moving ? legSwing * 0.5 : 0));
  ctx.stroke();
  // Head, hair, hat
  ctx.fillStyle = "#eebd93";
  ctx.beginPath();
  ctx.arc(0, -46 - bob, 10.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#5d4630";
  ctx.beginPath();
  ctx.arc(facing * 2, -50 - bob, 9.5, Math.PI * 0.95, Math.PI * 2.05);
  ctx.fill();
  if (hat) {
    ctx.fillStyle = hat;
    ctx.beginPath();
    ctx.ellipse(0, -54 - bob, 15, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, -55 - bob, 9, Math.PI, 0);
    ctx.fill();
  }
  // Eyes look toward facing
  ctx.fillStyle = "#26302a";
  ctx.beginPath();
  ctx.arc(facing * 4 - 3, -45 - bob, 1.5, 0, Math.PI * 2);
  ctx.arc(facing * 4 + 3.5, -45 - bob, 1.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawHorse(ctx, G) {
  const cam = G.cam;
  const h = G.horse;
  const x = h.x - cam.x;
  const y = h.y - cam.y;
  if (x < -120 || y < -120 || x > VIEW_W + 120 || y > VIEW_H + 120) return;
  const riding = G.mount === "horse";
  const ang = riding ? h.angle : 0.25;
  const flip = Math.cos(ang) < 0 ? -1 : 1;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(flip, 1);
  ctx.fillStyle = "rgba(40,48,44,0.28)";
  ctx.beginPath();
  ctx.ellipse(4, 16, 46, 13, 0, 0, Math.PI * 2);
  ctx.fill();
  const gallop = riding ? Math.sin(h.gallop) : 0;
  const bob = riding ? Math.abs(Math.sin(h.gallop)) * 4 : 0;
  // Legs
  ctx.strokeStyle = "#7a5230";
  ctx.lineWidth = 7;
  ctx.lineCap = "round";
  const legs = [[-28, gallop * 14], [-16, -gallop * 14], [20, -gallop * 14], [32, gallop * 14]];
  for (const [lx, swing] of legs) {
    ctx.beginPath();
    ctx.moveTo(lx, -6 - bob);
    ctx.lineTo(lx + swing, 16);
    ctx.stroke();
  }
  // Tail
  ctx.strokeStyle = "#4a3626";
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(-42, -30 - bob);
  ctx.quadraticCurveTo(-58, -12 - bob, -50 + gallop * 6, 8);
  ctx.stroke();
  // Body
  ctx.fillStyle = "#96683c";
  ctx.beginPath();
  ctx.ellipse(0, -24 - bob, 46, 22, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#a97848";
  ctx.beginPath();
  ctx.ellipse(-4, -30 - bob, 38, 15, 0, 0, Math.PI * 2);
  ctx.fill();
  // Neck and head
  ctx.strokeStyle = "#96683c";
  ctx.lineWidth = 19;
  ctx.beginPath();
  ctx.moveTo(34, -32 - bob);
  ctx.lineTo(56, -52 - bob);
  ctx.stroke();
  ctx.fillStyle = "#96683c";
  ctx.save();
  ctx.translate(62, -54 - bob);
  ctx.rotate(0.5);
  ctx.beginPath();
  ctx.ellipse(8, 0, 19, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // Mane and ears
  ctx.strokeStyle = "#4a3626";
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(28, -44 - bob);
  ctx.quadraticCurveTo(44, -58 - bob, 54, -64 - bob);
  ctx.stroke();
  ctx.fillStyle = "#7a5230";
  ctx.beginPath();
  ctx.moveTo(48, -64 - bob);
  ctx.lineTo(52, -76 - bob);
  ctx.lineTo(58, -64 - bob);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#26302a";
  ctx.beginPath();
  ctx.arc(58, -56 - bob, 2.4, 0, Math.PI * 2);
  ctx.fill();
  // Saddle blanket and saddle
  ctx.fillStyle = "#b04a3a";
  roundRect(ctx, -18, -44 - bob, 38, 26, 5);
  ctx.fill();
  ctx.fillStyle = "#e9b949";
  ctx.fillRect(-18, -24 - bob, 38, 4);
  ctx.fillStyle = "#6d4a2e";
  roundRect(ctx, -10, -50 - bob, 24, 13, 5);
  ctx.fill();
  ctx.restore();
  if (!riding) {
    ctx.font = "600 12px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillStyle = "rgba(29,38,32,0.75)";
    ctx.fillText("Biscuit", x, y + 38);
  }
}

function drawBoat(ctx, G) {
  const cam = G.cam;
  const b = G.boat;
  const x = b.x - cam.x;
  const y = b.y - cam.y;
  if (x < -140 || y < -140 || x > VIEW_W + 140 || y > VIEW_H + 140) return;
  const riding = G.mount === "boat";
  const ang = riding ? b.angle : 0;
  const bob = Math.sin(G.time * 2 + b.bobT) * 2.4;
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.rotate(ang);
  // Wake shadow
  ctx.fillStyle = "rgba(20,50,70,0.25)";
  ctx.beginPath();
  ctx.ellipse(0, 12, 52, 20, 0, 0, Math.PI * 2);
  ctx.fill();
  // Hull
  ctx.fillStyle = "#7a5230";
  ctx.beginPath();
  ctx.moveTo(-48, -17);
  ctx.quadraticCurveTo(28, -24, 56, 0);
  ctx.quadraticCurveTo(28, 24, -48, 17);
  ctx.quadraticCurveTo(-56, 0, -48, -17);
  ctx.fill();
  ctx.fillStyle = "#96683c";
  ctx.beginPath();
  ctx.moveTo(-40, -12);
  ctx.quadraticCurveTo(24, -17, 46, 0);
  ctx.quadraticCurveTo(24, 17, -40, 12);
  ctx.quadraticCurveTo(-46, 0, -40, -12);
  ctx.fill();
  // Benches
  ctx.fillStyle = "#c9a86a";
  ctx.fillRect(-26, -13, 9, 26);
  ctx.fillRect(8, -14, 9, 28);
  // Oars
  const row = riding ? Math.sin(b.rowPhase) * 0.5 : 0.15;
  ctx.strokeStyle = "#6d4a2e";
  ctx.lineWidth = 5;
  ctx.lineCap = "round";
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.translate(-4, side * 12);
    ctx.rotate(side * (0.7 + row));
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, side * 44);
    ctx.stroke();
    ctx.fillStyle = "#8a6844";
    ctx.beginPath();
    ctx.ellipse(0, side * 50, 6, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  // Lantern at the bow
  ctx.fillStyle = "#39434a";
  ctx.fillRect(38, -5, 9, 10);
  ctx.fillStyle = G.darkness > 0.3 ? "#ffd76a" : "#ffe9a8";
  ctx.beginPath();
  ctx.arc(42, 0, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawEnemy(ctx, G, e) {
  if (e.dead) return;
  const cam = G.cam;
  const x = e.x - cam.x;
  const y = e.y - cam.y;
  if (x < -90 || y < -90 || x > VIEW_W + 90 || y > VIEW_H + 90) return;
  const flash = e.hurtT > 0;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(e.facing, 1);
  ctx.fillStyle = "rgba(40,48,44,0.28)";
  ctx.beginPath();
  ctx.ellipse(2, 8, 26, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  if (e.kind === "wolf") {
    const run = e.moving ? Math.sin(G.time * 13 + e.homeX) * 8 : 0;
    ctx.strokeStyle = flash ? "#f2e7c9" : "#5d666e";
    ctx.lineWidth = 6;
    ctx.lineCap = "round";
    for (const [lx, sw] of [[-16, run], [-6, -run], [12, -run], [20, run]]) {
      ctx.beginPath();
      ctx.moveTo(lx, -4);
      ctx.lineTo(lx + sw * 0.6, 10);
      ctx.stroke();
    }
    ctx.strokeStyle = flash ? "#f2e7c9" : "#4c545c";
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(-26, -20);
    ctx.quadraticCurveTo(-42, -16, -40, -2);
    ctx.stroke();
    ctx.fillStyle = flash ? "#f2e7c9" : "#6b757e";
    ctx.beginPath();
    ctx.ellipse(0, -16, 30, 15, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(30, -24, 15, 11, 0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = flash ? "#fff" : "#59636c";
    ctx.beginPath();
    ctx.moveTo(20, -34);
    ctx.lineTo(24, -46);
    ctx.lineTo(30, -34);
    ctx.moveTo(32, -35);
    ctx.lineTo(38, -46);
    ctx.lineTo(42, -33);
    ctx.fill();
    ctx.fillStyle = "#26302a";
    ctx.beginPath();
    ctx.arc(43, -20, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#c94f42";
    ctx.beginPath();
    ctx.arc(34, -27, 2.4, 0, Math.PI * 2);
    ctx.fill();
  } else if (e.kind === "slime") {
    const squash = 1 + Math.sin(G.time * 6 + e.homeX) * 0.16;
    ctx.scale(2 - squash > 1.2 ? 1.08 : 1, squash);
    ctx.fillStyle = flash ? "#eaf7d8" : "rgba(110,190,90,0.88)";
    ctx.beginPath();
    ctx.arc(0, -8, 24, Math.PI, 0);
    ctx.quadraticCurveTo(24, 8, 0, 8);
    ctx.quadraticCurveTo(-24, 8, -24, -8);
    ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.45)";
    ctx.beginPath();
    ctx.ellipse(-8, -22, 8, 5, -0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#26302a";
    ctx.beginPath();
    ctx.arc(6, -14, 2.6, 0, Math.PI * 2);
    ctx.arc(16, -14, 2.6, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Boar
    const run = e.moving ? Math.sin(G.time * 11 + e.homeX) * 6 : 0;
    ctx.strokeStyle = flash ? "#f2e7c9" : "#5d4636";
    ctx.lineWidth = 6;
    ctx.lineCap = "round";
    for (const [lx, sw] of [[-16, run], [14, -run]]) {
      ctx.beginPath();
      ctx.moveTo(lx, -2);
      ctx.lineTo(lx + sw * 0.5, 11);
      ctx.stroke();
    }
    ctx.fillStyle = flash ? "#f2e7c9" : "#7a5a42";
    ctx.beginPath();
    ctx.ellipse(0, -16, 32, 19, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = flash ? "#fff" : "#5d4636";
    ctx.lineWidth = 5;
    for (let i = 0; i < 5; i++) {
      ctx.beginPath();
      ctx.moveTo(-14 + i * 8, -32);
      ctx.lineTo(-10 + i * 8, -42);
      ctx.stroke();
    }
    ctx.fillStyle = flash ? "#f2e7c9" : "#8a6a4e";
    ctx.beginPath();
    ctx.ellipse(30, -16, 15, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#c9a0a0";
    ctx.beginPath();
    ctx.ellipse(43, -14, 7, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#f2e7c9";
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(36, -8);
    ctx.quadraticCurveTo(46, -12, 44, -20);
    ctx.stroke();
    ctx.fillStyle = "#26302a";
    ctx.beginPath();
    ctx.arc(30, -21, 2.4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  // Health pips when hurt
  if (e.hp < e.maxHp) {
    ctx.fillStyle = "rgba(24,34,30,0.7)";
    roundRect(ctx, x - 22, y - 58, 44, 7, 3);
    ctx.fill();
    ctx.fillStyle = "#c94f42";
    roundRect(ctx, x - 20, y - 56, 40 * (e.hp / e.maxHp), 3.5, 2);
    ctx.fill();
  }
}

function drawPickup(ctx, G, item) {
  if (item.taken) return;
  const cam = G.cam;
  const x = item.x - cam.x;
  const y = item.y - cam.y + Math.sin(G.time * 3 + item.bob) * 3;
  if (x < -50 || y < -70 || x > VIEW_W + 50 || y > VIEW_H + 50) return;
  if (item.kind === "coin") {
    ctx.fillStyle = "#e9b949";
    ctx.beginPath();
    ctx.ellipse(x, y, 8, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#a87c1e";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = "#fff0b8";
    ctx.font = "700 10px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("c", x, y + 3.5);
  } else if (item.kind === "apple") {
    ctx.fillStyle = "#c94f42";
    ctx.beginPath();
    ctx.arc(x, y, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#5d4630";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(x, y - 8);
    ctx.lineTo(x + 2, y - 14);
    ctx.stroke();
    ctx.fillStyle = "#5d9448";
    ctx.beginPath();
    ctx.ellipse(x + 7, y - 12, 6, 3.4, 0.6, 0, Math.PI * 2);
    ctx.fill();
  } else if (item.kind === "sunpetal") {
    const glow = ctx.createRadialGradient(x, y, 2, x, y, 42);
    glow.addColorStop(0, "rgba(255,215,106,0.75)");
    glow.addColorStop(1, "rgba(255,215,106,0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(x, y, 42, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#4a7d3a";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x, y + 14);
    ctx.lineTo(x, y - 2);
    ctx.stroke();
    ctx.fillStyle = "#ffd76a";
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + G.time * 0.6;
      ctx.beginPath();
      ctx.ellipse(x + Math.cos(a) * 9, y - 8 + Math.sin(a) * 9, 7, 4.4, a, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = "#e07b2e";
    ctx.beginPath();
    ctx.arc(x, y - 8, 5, 0, Math.PI * 2);
    ctx.fill();
  } else if (item.kind === "pearl") {
    const glow = ctx.createRadialGradient(x, y, 2, x, y, 56);
    glow.addColorStop(0, "rgba(191,232,255,0.85)");
    glow.addColorStop(1, "rgba(191,232,255,0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(x, y, 56, 0, Math.PI * 2);
    ctx.fill();
    // Little stone cairn it rests on
    ctx.fillStyle = "#8d948e";
    ctx.beginPath();
    ctx.ellipse(x, y + 14, 26, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#a8b0a6";
    ctx.beginPath();
    ctx.ellipse(x, y + 6, 17, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    const grad = ctx.createRadialGradient(x - 4, y - 12, 2, x, y - 6, 15);
    grad.addColorStop(0, "#ffffff");
    grad.addColorStop(0.6, "#cfeaf5");
    grad.addColorStop(1, "#8fc3d9");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y - 6, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.font = "700 12px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillStyle = "rgba(29,38,32,0.8)";
    ctx.fillText("tide pearl", x, y + 36);
  }
}

function drawPlayer(ctx, G) {
  const cam = G.cam;
  const p = G.player;
  const x = p.x - cam.x;
  const y = p.y - cam.y;
  const riding = G.mount !== null;
  const lift = G.mount === "horse" ? -34 : G.mount === "boat" ? -12 : 0;

  // Lantern glow that grows as it gets dark
  if (G.darkness > 0.08) {
    const grad = ctx.createRadialGradient(x, y - 24, 10, x, y - 24, 210);
    grad.addColorStop(0, `rgba(255,205,110,${0.34 * G.darkness})`);
    grad.addColorStop(1, "rgba(255,205,110,0)");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y - 24, 210, 0, Math.PI * 2);
    ctx.fill();
  }

  // Aim line, faint, toward the mouse
  if (!riding && G.mode === "play") {
    ctx.strokeStyle = "rgba(255,255,255,0.20)";
    ctx.lineWidth = 2;
    ctx.setLineDash([3, 9]);
    ctx.beginPath();
    ctx.moveTo(x, y - 26);
    ctx.lineTo(x + Math.cos(p.aim) * 74, y - 26 + Math.sin(p.aim) * 74);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  drawPerson(ctx, x, y + lift, {
    coat: "#2e6d6a",
    hat: null,
    facing: Math.cos(p.aim) >= 0 ? 1 : -1,
    walkPhase: p.walkPhase,
    moving: p.moving && !riding,
    scale: 1.12,
    hurt: p.hurtT > 0.55,
  });
  // Hood over the hair
  ctx.fillStyle = "#245854";
  ctx.beginPath();
  ctx.arc(x, y + lift - 58, 13, Math.PI * 0.9, Math.PI * 2.1);
  ctx.fill();

  // Sword: rests at the hip, sweeps in an arc when swung.
  const baseAng = p.aim;
  let swordAng = baseAng + 0.9;
  if (p.swingT > 0) {
    const t = 1 - p.swingT / 0.24;
    swordAng = baseAng - 1.5 + t * 2.7;
    ctx.strokeStyle = "rgba(240,248,255,0.55)";
    ctx.lineWidth = 16;
    ctx.beginPath();
    ctx.arc(x, y + lift - 30, 62, baseAng - 1.5, swordAng);
    ctx.stroke();
  }
  const hx = x + Math.cos(baseAng) * 16;
  const hy = y + lift - 30 + Math.sin(baseAng) * 10;
  ctx.strokeStyle = "#d7dee6";
  ctx.lineWidth = 4.5;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(hx, hy);
  ctx.lineTo(hx + Math.cos(swordAng) * 40, hy + Math.sin(swordAng) * 40);
  ctx.stroke();
  ctx.strokeStyle = "#8a6844";
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(hx - Math.cos(swordAng) * 8, hy - Math.sin(swordAng) * 8);
  ctx.lineTo(hx, hy);
  ctx.stroke();
}

function drawObjectiveMarker(ctx, G) {
  const target = G.objectiveTarget;
  if (!target || G.mode !== "play") return;
  const cam = G.cam;
  const x = target.x - cam.x;
  const y = target.y - cam.y;
  if (x > -60 && y > -160 && x < VIEW_W + 60 && y < VIEW_H + 60) {
    // Pillar of light and a bobbing diamond
    const grad = ctx.createLinearGradient(0, y - 190, 0, y);
    grad.addColorStop(0, "rgba(233,185,73,0)");
    grad.addColorStop(1, "rgba(233,185,73,0.4)");
    ctx.fillStyle = grad;
    ctx.fillRect(x - 13, y - 190, 26, 190);
    const bob = Math.sin(G.time * 3) * 6;
    ctx.fillStyle = "#e9b949";
    ctx.strokeStyle = "#7a5a16";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x, y - 96 + bob);
    ctx.lineTo(x + 13, y - 78 + bob);
    ctx.lineTo(x, y - 60 + bob);
    ctx.lineTo(x - 13, y - 78 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = "rgba(233,185,73,0.7)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(x, y + 4, 30 + Math.sin(G.time * 3) * 5, 12, 0, 0, Math.PI * 2);
    ctx.stroke();
  } else {
    // Edge arrow pointing the way
    const cx = VIEW_W / 2;
    const cy = VIEW_H / 2;
    const ang = Math.atan2(y - cy, x - cx);
    const ex = Math.max(56, Math.min(VIEW_W - 56, cx + Math.cos(ang) * (VIEW_W / 2 - 70)));
    const ey = Math.max(96, Math.min(VIEW_H - 70, cy + Math.sin(ang) * (VIEW_H / 2 - 80)));
    ctx.save();
    ctx.translate(ex, ey);
    ctx.rotate(ang);
    ctx.fillStyle = "#e9b949";
    ctx.strokeStyle = "#7a5a16";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(20, 0);
    ctx.lineTo(-12, -13);
    ctx.lineTo(-6, 0);
    ctx.lineTo(-12, 13);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    const metres = Math.round(dist(G.player.x, G.player.y, target.x, target.y) / 10);
    ctx.font = "700 13px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillStyle = "#f2e7c9";
    ctx.strokeStyle = "rgba(24,34,30,0.8)";
    ctx.lineWidth = 3;
    ctx.strokeText(`${metres} m`, ex, ey + 30);
    ctx.fillText(`${metres} m`, ex, ey + 30);
  }
}

export function drawWorld(ctx, G) {
  const cam = G.cam;
  drawTerrain(ctx, G);

  // Ground detail: tufts, flowers, rocks
  for (const t of G.scatter.tufts) {
    const x = t.x - cam.x;
    const y = t.y - cam.y;
    if (x < -20 || y < -20 || x > VIEW_W + 20 || y > VIEW_H + 20) continue;
    ctx.strokeStyle = t.tone > 0.5 ? "rgba(70,120,55,0.8)" : "rgba(120,160,80,0.8)";
    ctx.lineWidth = 2;
    for (const o of [-4, 0, 4]) {
      ctx.beginPath();
      ctx.moveTo(x + o, y);
      ctx.lineTo(x + o + t.lean * 3, y - 9);
      ctx.stroke();
    }
  }
  const flowerColors = ["#f2e7c9", "#e88bb0", "#e9b949", "#b49ae0"];
  for (const f of G.scatter.flowers) {
    const x = f.x - cam.x;
    const y = f.y - cam.y;
    if (x < -16 || y < -16 || x > VIEW_W + 16 || y > VIEW_H + 16) continue;
    ctx.fillStyle = flowerColors[f.hue];
    ctx.beginPath();
    ctx.arc(x, y, f.r, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const r of G.scatter.rocks) {
    const x = r.x - cam.x;
    const y = r.y - cam.y;
    if (x < -50 || y < -50 || x > VIEW_W + 50 || y > VIEW_H + 50) continue;
    ctx.fillStyle = r.tone > 0.5 ? "#9aa39c" : "#848e86";
    ctx.beginPath();
    ctx.moveTo(x - r.r, y + r.r * 0.5);
    ctx.lineTo(x - r.r * 0.4, y - r.r * 0.7);
    ctx.lineTo(x + r.r * 0.5, y - r.r * 0.55);
    ctx.lineTo(x + r.r, y + r.r * 0.5);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.22)";
    ctx.beginPath();
    ctx.moveTo(x - r.r * 0.4, y - r.r * 0.7);
    ctx.lineTo(x + r.r * 0.5, y - r.r * 0.55);
    ctx.lineTo(x, y);
    ctx.closePath();
    ctx.fill();
  }

  // Everything with height, sorted by y for overlap.
  const drawables = [];
  for (const tree of G.scatter.trees) drawables.push({ y: tree.y, fn: () => drawTree(ctx, G, tree) });
  for (const house of HOUSES) drawables.push({ y: house.y + house.h, fn: () => drawHouse(ctx, G, house) });
  drawables.push({ y: TOWER.y + 80, fn: () => drawTower(ctx, G) });
  drawables.push({ y: GATE.y + 90, fn: () => drawGate(ctx, G) });
  drawables.push({ y: BEACON.y + 66, fn: () => drawBeacon(ctx, G) });
  drawables.push({ y: 1300 + 30, fn: () => drawShrineAndWell(ctx, G) });
  for (const item of G.pickups) drawables.push({ y: item.y, fn: () => drawPickup(ctx, G, item) });
  for (const e of G.enemies) drawables.push({ y: e.y, fn: () => drawEnemy(ctx, G, e) });
  for (const npc of G.npcs) {
    drawables.push({
      y: npc.y,
      fn: () => {
        drawPerson(ctx, npc.x - cam.x, npc.y - cam.y, {
          coat: npc.coat, hat: npc.hat, facing: npc.facing || 1,
          walkPhase: npc.walkPhase || 0, moving: npc.moving,
        });
        ctx.font = "700 13px system-ui, sans-serif";
        ctx.textAlign = "center";
        const label = `${npc.name}`;
        const w = ctx.measureText(label).width + 16;
        ctx.fillStyle = "rgba(24,34,30,0.62)";
        roundRect(ctx, npc.x - cam.x - w / 2, npc.y - cam.y - 92, w, 20, 9);
        ctx.fill();
        ctx.fillStyle = "#f2e7c9";
        ctx.fillText(label, npc.x - cam.x, npc.y - cam.y - 78);
        if (G.questTargetNpc === npc.id) {
          const bob = Math.sin(G.time * 3.4) * 4;
          ctx.fillStyle = "#e9b949";
          ctx.font = "900 26px Georgia, serif";
          ctx.fillText("!", npc.x - cam.x, npc.y - cam.y - 102 + bob);
        }
      },
    });
  }
  drawables.push({ y: G.horse.y, fn: () => drawHorse(ctx, G) });
  drawables.push({ y: G.boat.y, fn: () => drawBoat(ctx, G) });
  drawables.push({ y: G.player.y + 2, fn: () => drawPlayer(ctx, G) });
  drawables.sort((a, b) => a.y - b.y);
  for (const d of drawables) d.fn();

  // Particles
  for (const pt of G.particles) {
    const a = Math.max(0, pt.life / pt.maxLife);
    ctx.globalAlpha = a;
    ctx.fillStyle = pt.color;
    ctx.beginPath();
    ctx.arc(pt.x - cam.x, pt.y - cam.y, pt.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  drawObjectiveMarker(ctx, G);

  // Drifting cloud shadows
  ctx.fillStyle = "rgba(30,50,60,0.10)";
  for (let i = 0; i < 5; i++) {
    const cx = ((i * 977 + G.time * 22) % (WORLD_W + 900)) - 450 - cam.x;
    const cy = ((i * 613) % WORLD_H) - cam.y;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 260, 90, 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(cx + 150, cy + 30, 180, 70, 0.3, 0, Math.PI * 2);
    ctx.fill();
  }

  drawWeatherAndLight(ctx, G);
}

function drawWeatherAndLight(ctx, G) {
  // Night wash with a warm hole around the player handled by lantern glow.
  if (G.darkness > 0.02) {
    ctx.fillStyle = `rgba(16,24,52,${G.darkness * 0.52})`;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    // Stars fade in with darkness
    ctx.fillStyle = `rgba(255,255,255,${G.darkness * 0.8})`;
    for (let i = 0; i < 70; i++) {
      const x = hash2(i, 61) * VIEW_W;
      const y = hash2(i, 67) * VIEW_H * 0.5;
      ctx.fillRect(x, y, 2, 2);
    }
    // Moon
    const mx = VIEW_W - 190;
    const my = 74;
    ctx.fillStyle = `rgba(244,240,220,${0.35 + G.darkness * 0.65})`;
    ctx.beginPath();
    ctx.arc(mx, my, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = `rgba(16,24,52,${G.darkness * 0.52})`;
    ctx.beginPath();
    ctx.arc(mx + 11, my - 6, 20, 0, Math.PI * 2);
    ctx.fill();
  }
  if (G.weather === "rain") {
    ctx.fillStyle = "rgba(70,90,110,0.16)";
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.strokeStyle = "rgba(200,225,245,0.55)";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (const drop of G.rain) {
      ctx.moveTo(drop.x, drop.y);
      ctx.lineTo(drop.x - 5, drop.y + 17);
    }
    ctx.stroke();
  } else if (G.weather === "fog") {
    for (let i = 0; i < 7; i++) {
      const fx = ((i * 431 + G.time * 14) % (VIEW_W + 500)) - 250;
      const fy = 80 + hash2(i, 71) * (VIEW_H - 160);
      const grad = ctx.createRadialGradient(fx, fy, 20, fx, fy, 300);
      grad.addColorStop(0, "rgba(232,238,238,0.34)");
      grad.addColorStop(1, "rgba(232,238,238,0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(fx, fy, 300, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Vignette
  const v = ctx.createRadialGradient(VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.52, VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.95);
  v.addColorStop(0, "rgba(0,0,0,0)");
  v.addColorStop(1, "rgba(10,18,16,0.30)");
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
}

export function landmarkNameAt(G) {
  let best = null;
  let bestD = Infinity;
  for (const mark of LANDMARKS) {
    const d = dist(G.player.x, G.player.y, mark.x, mark.y);
    if (d < mark.r && d < bestD) {
      bestD = d;
      best = mark.name;
    }
  }
  return best || "The Vale";
}
