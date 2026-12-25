// Living things: villagers who wander their patch, wild animals that
// object to visitors, and the horse and boat waiting to be ridden.

import { dist, tryMove, canStand } from "./world.js";
import { sfx } from "./audio.js";
import { burst, toast } from "./quests.js";

export function updateNpcs(G, dt) {
  for (const npc of G.npcs) {
    npc.t -= dt;
    if (npc.facePlayerT > 0) {
      npc.facePlayerT -= dt;
      npc.facing = G.player.x >= npc.x ? 1 : -1;
      continue;
    }
    if (npc.t <= 0) {
      npc.t = 1.6 + Math.random() * 2.6;
      if (Math.random() < 0.45) {
        npc.tx = npc.x;
        npc.ty = npc.y;
      } else {
        const a = Math.random() * Math.PI * 2;
        const r = Math.random() * npc.wander;
        npc.tx = npc.homeX + Math.cos(a) * r;
        npc.ty = npc.homeY + Math.sin(a) * r;
      }
    }
    const dx = npc.tx - npc.x;
    const dy = npc.ty - npc.y;
    const d = Math.hypot(dx, dy);
    if (d > 4) {
      const sp = 42 * dt;
      tryMove(npc, (dx / d) * sp, (dy / d) * sp, "foot", G.gateOpen);
      npc.facing = dx >= 0 ? 1 : -1;
      npc.walkPhase += dt * 7;
      npc.moving = true;
    } else {
      npc.moving = false;
    }
  }
}

const ENEMY_STATS = {
  wolf: { speed: 168, aggro: 300, damage: 12, reach: 46 },
  slime: { speed: 92, aggro: 240, damage: 8, reach: 44 },
  boar: { speed: 196, aggro: 260, damage: 14, reach: 48 },
};

export function updateEnemies(G, dt) {
  const p = G.player;
  for (const e of G.enemies) {
    if (e.dead) {
      e.respawnT -= dt;
      if (e.respawnT <= 0) {
        e.dead = false;
        e.hp = e.maxHp;
        e.x = e.homeX;
        e.y = e.homeY;
      }
      continue;
    }
    e.t += dt;
    e.hurtT = Math.max(0, e.hurtT - dt);
    const stats = ENEMY_STATS[e.kind];
    const dPlayer = dist(e.x, e.y, p.x, p.y);
    const dHome = dist(e.x, e.y, e.homeX, e.homeY);
    let tx = null;
    let ty = null;
    let speed = stats.speed;

    if (G.mount !== "boat" && dPlayer < stats.aggro && dHome < 620) {
      tx = p.x;
      ty = p.y;
      e.state = "chase";
    } else if (dHome > 90) {
      tx = e.homeX;
      ty = e.homeY;
      speed *= 0.55;
      e.state = "return";
    } else {
      e.state = "idle";
      if (Math.sin(e.t * 0.6 + e.homeX) > 0.92) {
        tx = e.homeX + Math.sin(e.t) * 60;
        ty = e.homeY + Math.cos(e.t * 0.8) * 44;
        speed *= 0.3;
      }
    }

    if (tx !== null) {
      const dx = tx - e.x;
      const dy = ty - e.y;
      const d = Math.hypot(dx, dy) || 1;
      // Slimes hop: they only move in pulses.
      const pulse = e.kind === "slime" ? (Math.sin(e.t * 6) > 0.1 ? 1.7 : 0.05) : 1;
      tryMove(e, (dx / d) * speed * pulse * dt, (dy / d) * speed * pulse * dt, "foot", G.gateOpen);
      e.facing = dx >= 0 ? 1 : -1;
      e.moving = true;
    } else {
      e.moving = false;
    }

    // Contact damage, with a fair cooldown and knockback.
    e.biteT = Math.max(0, (e.biteT || 0) - dt);
    if (dPlayer < stats.reach && e.biteT <= 0 && p.hurtT <= 0 && G.mount !== "boat") {
      e.biteT = 0.9;
      hurtPlayer(G, stats.damage, e.x, e.y);
    }
  }
}

export function hurtPlayer(G, amount, fromX, fromY) {
  const p = G.player;
  p.hp -= amount;
  p.hurtT = 0.85;
  const a = Math.atan2(p.y - fromY, p.x - fromX);
  tryMove(p, Math.cos(a) * 34, Math.sin(a) * 34, G.mount || "foot", G.gateOpen);
  burst(G, p.x, p.y - 18, "#c94f42", 10);
  sfx.hurt();
  if (p.hp <= 0) {
    p.hp = Math.ceil(p.maxHp * 0.6);
    p.x = 1500;
    p.y = 1380;
    G.mount = null;
    G.horse.x = 1690;
    G.horse.y = 1572;
    G.boat.x = 1935;
    G.boat.y = 1490;
    toast(G, "June patches you up in Pinewatch. The vale keeps your coins, this once.", 4.5);
  }
}

// One sword swing: everything hostile inside the arc takes a hit.
export function swingSword(G) {
  const p = G.player;
  p.swingT = 0.24;
  p.swingId++;
  sfx.swing();
  let hitAny = false;
  for (const e of G.enemies) {
    if (e.dead) continue;
    const d = dist(p.x, p.y, e.x, e.y);
    if (d > 108) continue;
    const ang = Math.atan2(e.y - p.y, e.x - p.x);
    let diff = Math.abs(ang - p.aim);
    if (diff > Math.PI) diff = Math.PI * 2 - diff;
    if (diff > 1.15) continue;
    hitAny = true;
    e.hp -= 1;
    e.hurtT = 0.25;
    const kb = 46;
    tryMove(e, Math.cos(ang) * kb, Math.sin(ang) * kb, "foot", G.gateOpen);
    burst(G, e.x, e.y - 14, "#f2e7c9", 8);
    if (e.hp <= 0) {
      e.dead = true;
      e.respawnT = 45;
      G.stats.kills++;
      p.coins += e.kind === "wolf" ? 6 : 4;
      burst(G, e.x, e.y - 10, "#e9b949", 18);
      toast(G, `${cap(e.kind)} driven off (+${e.kind === "wolf" ? 6 : 4} coins).`, 2.2);
    }
  }
  if (hitAny) sfx.hit();
}

function cap(s) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

// The unridden horse grazes near where you left it; the boat bobs.
export function updateVehicles(G, dt) {
  if (G.mount === "horse") {
    G.horse.x = G.player.x;
    G.horse.y = G.player.y;
    G.horse.angle = G.player.moveAngle;
    G.horse.gallop += dt * (G.player.speedNow > 260 ? 13 : 8);
  } else {
    G.horse.grazeT += dt;
    if (Math.sin(G.horse.grazeT * 0.4) > 0.96) {
      tryMove(G.horse, Math.sin(G.horse.grazeT) * 12 * dt, Math.cos(G.horse.grazeT * 0.7) * 12 * dt, "horse", G.gateOpen);
    }
  }
  if (G.mount === "boat") {
    G.boat.x = G.player.x;
    G.boat.y = G.player.y;
    G.boat.angle = G.player.moveAngle;
    G.boat.rowPhase += dt * 5;
    if (G.player.speedNow > 40 && Math.random() < dt * 8) {
      G.particles.push({
        x: G.boat.x - Math.cos(G.boat.angle) * 34,
        y: G.boat.y - Math.sin(G.boat.angle) * 34,
        vx: (Math.random() - 0.5) * 24, vy: (Math.random() - 0.5) * 24,
        life: 0.9, maxLife: 0.9, color: "rgba(220,242,255,0.85)", r: 3 + Math.random() * 4,
      });
    }
  } else {
    G.boat.bobT += dt;
  }
}

export function canDismountBoat(G) {
  // Stepping ashore needs land within a stride of the hull.
  const p = G.player;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const x = p.x + Math.cos(a) * 58;
    const y = p.y + Math.sin(a) * 58;
    if (canStand(x, y, "foot", G.gateOpen)) return { x, y };
  }
  return null;
}
