// Quest chain, talking, riding, picking things up, discovering places.
// All of it works on the shared game state G built in main.js.

import { QUESTS, LANDMARKS, GATE, BEACON } from "./config.js";
import { dist } from "./world.js";
import { sfx } from "./audio.js";

export function objective(G) {
  return QUESTS[Math.min(G.quest, QUESTS.length - 1)];
}

export function toast(G, text, seconds = 3.2) {
  G.toast = { text, t: seconds };
}

export function say(G, name, text) {
  G.dialogue = { name, text, t: 5.2 };
  sfx.talk();
}

export function advanceQuest(G, note) {
  G.quest = Math.min(G.quest + 1, QUESTS.length - 1);
  const q = objective(G);
  toast(G, `Quest updated: ${q.title} — ${q.text}`, 4.4);
  if (note) G.pendingSay = note;
  sfx.quest();
  burst(G, G.player.x, G.player.y - 30, "#e9b949", 22);
}

export function burst(G, x, y, color, count = 14) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const sp = 30 + Math.random() * 90;
    G.particles.push({
      x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 40,
      life: 0.7 + Math.random() * 0.5, maxLife: 1.2, color, r: 2 + Math.random() * 3,
    });
  }
}

function nearestNpc(G, maxDist = 78) {
  let best = null;
  let bestD = maxDist;
  for (const npc of G.npcs) {
    const d = dist(G.player.x, G.player.y, npc.x, npc.y);
    if (d < bestD) {
      bestD = d;
      best = npc;
    }
  }
  return best;
}

// What pressing E would do right now, or null. The HUD shows the label.
export function interactable(G) {
  const p = G.player;
  if (G.mount) {
    return { label: G.mount === "horse" ? "E — dismount Biscuit" : "E — step ashore", kind: "dismount" };
  }
  if (dist(p.x, p.y, BEACON.x, BEACON.y) < 95 && !G.beaconLit) {
    return { label: "E — light the beacon", kind: "beacon" };
  }
  if (dist(p.x, p.y, GATE.x, GATE.y) < 95 && !G.gateOpen) {
    return {
      label: p.brassKey ? "E — unlock the north gate" : "E — try the north gate (locked)",
      kind: "gate",
    };
  }
  const npc = nearestNpc(G);
  if (npc) return { label: `E — talk to ${npc.name}`, kind: "talk", npc };
  if (dist(p.x, p.y, G.horse.x, G.horse.y) < 82) {
    return { label: "E — ride Biscuit the horse", kind: "horse" };
  }
  if (dist(p.x, p.y, G.boat.x, G.boat.y) < 92) {
    return {
      label: p.boatKey ? "E — take the rowboat" : "E — rowboat (Wren keeps the oars)",
      kind: "boat",
    };
  }
  return null;
}

function talkTo(G, npc) {
  const p = G.player;
  npc.facePlayerT = 3;
  if (npc.id === "mara" && G.quest === 0) {
    say(G, npc.name, "Nine nights dark, and the fog is learning the roads. Gather three sunpetals from the west forest for June. She will know what to do.");
    advanceQuest(G);
    return;
  }
  if (npc.id === "june" && G.quest === 2) {
    if (p.petals >= 3) {
      p.petals -= 3;
      p.boatKey = true;
      p.coins += 15;
      say(G, npc.name, "Good petals. Here: Wren's spare oars, and fifteen coins for your trouble. Row to Pearl Island and bring back the tide pearl.");
      advanceQuest(G);
    } else {
      say(G, npc.name, `You have ${p.petals} sunpetal${p.petals === 1 ? "" : "s"}. I need three, picked fresh from the west forest.`);
    }
    return;
  }
  if (npc.id === "bram" && G.quest === 4) {
    if (p.pearl) {
      p.pearl = false;
      p.brassKey = true;
      say(G, npc.name, "Well. The pearl, in one piece. Take the brass key, open the north gate, and light that beacon before the fog does something rude.");
      advanceQuest(G);
    } else {
      say(G, npc.name, "No pearl, no key. That is the whole rule. Pearl Island, middle of Lake Miren.");
    }
    return;
  }
  if (npc.id === "wren" && G.quest === 3 && !p.boatKey) {
    say(G, npc.name, "Oars stay with me until June says otherwise. She owes me a poultice anyway.");
    return;
  }
  const line = npc.lines[npc.lineIndex % npc.lines.length];
  npc.lineIndex++;
  say(G, npc.name, line);
}

export function doInteract(G) {
  const act = interactable(G);
  if (!act) return;
  const p = G.player;
  if (act.kind === "talk") {
    talkTo(G, act.npc);
  } else if (act.kind === "horse") {
    G.mount = "horse";
    sfx.mount();
    toast(G, "Riding Biscuit. Shift to gallop, E to dismount.");
  } else if (act.kind === "boat") {
    if (!p.boatKey) {
      say(G, "Fisher Wren", "Oars first, heroics second. June has the spare set.");
      return;
    }
    G.mount = "boat";
    sfx.splash();
    toast(G, "Rowing on Lake Miren. E steps ashore at a bank or dock.");
  } else if (act.kind === "dismount") {
    if (G.mount === "boat") sfx.splash();
    G.mount = null;
    toast(G, "On foot again.", 1.6);
  } else if (act.kind === "gate") {
    if (!p.brassKey) {
      say(G, "The North Gate", "Locked fast. A brass keyhole, and claw marks that are probably old. Probably.");
      sfx.gate();
      return;
    }
    G.gateOpen = true;
    sfx.gate();
    burst(G, GATE.x, GATE.y, "#c9c2a8", 30);
    if (G.quest === 5) advanceQuest(G);
    else toast(G, "The north gate swings open.");
  } else if (act.kind === "beacon") {
    G.beaconLit = true;
    G.mode = "win";
    G.winT = 0;
    sfx.beacon();
    burst(G, BEACON.x, BEACON.y - 60, "#ffb347", 60);
    if (G.quest === 6) G.quest = 7;
  }
}

export function checkPickups(G) {
  const p = G.player;
  for (const item of G.pickups) {
    if (item.taken) continue;
    if (dist(p.x, p.y, item.x, item.y) > 42) continue;
    if (item.kind === "coin") {
      item.taken = true;
      p.coins += 1;
      sfx.coin();
      burst(G, item.x, item.y, "#e9b949", 6);
    } else if (item.kind === "apple") {
      item.taken = true;
      p.apples += 1;
      sfx.pickup();
      toast(G, `Apple picked. You carry ${p.apples}. Press Q to eat one.`, 2.4);
    } else if (item.kind === "sunpetal") {
      if (G.quest < 1) continue;
      item.taken = true;
      p.petals += 1;
      sfx.pickup();
      burst(G, item.x, item.y, "#ffd76a", 16);
      if (G.quest === 1 && p.petals >= 3) {
        advanceQuest(G);
      } else {
        toast(G, `Sunpetal gathered (${Math.min(p.petals, 3)}/3).`, 2.4);
      }
    } else if (item.kind === "pearl") {
      item.taken = true;
      p.pearl = true;
      sfx.quest();
      burst(G, item.x, item.y, "#bfe8ff", 26);
      if (G.quest === 3) advanceQuest(G);
      else toast(G, "You take the tide pearl. It is warm, which is odd for a pearl.");
    }
  }
}

export function checkLandmarks(G) {
  for (const mark of LANDMARKS) {
    if (G.discovered.has(mark.id)) continue;
    if (dist(G.player.x, G.player.y, mark.x, mark.y) < mark.r) {
      G.discovered.add(mark.id);
      G.player.coins += 5;
      toast(G, `Discovered: ${mark.name}  (+5 coins)`, 3.6);
      sfx.discover();
    }
  }
}

export function eatApple(G) {
  const p = G.player;
  if (p.apples <= 0) {
    toast(G, "No apples. The orchard trees near the roads drop them.", 2.2);
    return;
  }
  if (p.hp >= p.maxHp) {
    toast(G, "You are already full of health and optimism.", 2.2);
    return;
  }
  p.apples--;
  p.hp = Math.min(p.maxHp, p.hp + 35);
  sfx.eat();
  burst(G, p.x, p.y - 24, "#7fb069", 10);
}
