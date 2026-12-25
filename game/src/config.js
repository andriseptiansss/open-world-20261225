// Tidebound Vale: fixed world data.
// Everything named in the game lives here so the other files stay about
// behaviour, not geography. Coordinates are world pixels; the vale is
// 3600 by 2600, big enough that a horse and a boat both earn their keep.

export const VIEW_W = 1280;
export const VIEW_H = 720;
export const WORLD_W = 3600;
export const WORLD_H = 2600;

export const LAKE = { x: 2480, y: 1480, rx: 600, ry: 440 };
export const ISLAND = { x: 2620, y: 1360, rx: 150, ry: 96 };

// The river runs from the north edge down into the lake, then out south.
export const RIVER_NORTH = [
  [2180, -40], [2280, 260], [2190, 560], [2310, 880], [2400, 1120],
];
export const RIVER_SOUTH = [
  [2620, 1860], [2540, 2140], [2660, 2400], [2600, 2660],
];

// Roads the player can actually follow. Each is a polyline of waypoints.
export const ROADS = [
  // village west to the forest shrine
  [[1480, 1300], [1180, 1260], [900, 1180], [620, 1080], [430, 980]],
  // village east to the harbour on Lake Miren
  [[1560, 1340], [1740, 1400], [1880, 1460]],
  // village north over the river bridge to the watchtower
  [[1500, 1220], [1640, 1000], [1960, 760], [2260, 640], [2580, 660], [2900, 680]],
  // watchtower up the pass to the north gate
  [[2900, 680], [3020, 540], [3080, 430]],
  // village south to the farm, then on to the salt flats
  [[1460, 1420], [1380, 1720], [1420, 2020], [1760, 2220], [2240, 2280], [2860, 2240], [3220, 2180]],
  // farm west into the marsh boardwalk
  [[1420, 2020], [1080, 2080], [760, 2160], [480, 2240]],
];

export const BRIDGE = { x1: 2160, y1: 655, x2: 2370, y2: 625 };
export const BRIDGE_SOUTH = { x1: 2440, y1: 2282, x2: 2680, y2: 2248 };

export const LANDMARKS = [
  { id: "village", name: "Pinewatch Village", x: 1500, y: 1300, r: 300 },
  { id: "shrine", name: "Shrine of the Three Pines", x: 430, y: 980, r: 210 },
  { id: "lake", name: "Lake Miren", x: 2050, y: 1480, r: 260 },
  { id: "island", name: "Pearl Island", x: 2620, y: 1360, r: 230 },
  { id: "tower", name: "Greypeak Watchtower", x: 2920, y: 660, r: 260 },
  { id: "gate", name: "The North Gate", x: 3080, y: 430, r: 200 },
  { id: "beacon", name: "Beacon of the Vale", x: 3280, y: 230, r: 240 },
  { id: "farm", name: "Barley Farm", x: 1420, y: 2050, r: 260 },
  { id: "marsh", name: "Frogmarsh", x: 620, y: 2180, r: 280 },
  { id: "salt", name: "The Salt Flats", x: 3220, y: 2180, r: 300 },
  { id: "falls", name: "Sarn Falls", x: 2310, y: 880, r: 220 },
];

export const HOUSES = [
  { x: 1330, y: 1130, w: 150, h: 110, roof: "#8a4a32", label: "Elder Mara" },
  { x: 1580, y: 1100, w: 140, h: 104, roof: "#6d5a8a", label: "Healer June" },
  { x: 1300, y: 1400, w: 136, h: 100, roof: "#4f6d4a", label: "Baker Tom" },
  { x: 1620, y: 1420, w: 150, h: 108, roof: "#94502e", label: "Stable" },
  { x: 1450, y: 990, w: 120, h: 92, roof: "#7a3b3b", label: "Store" },
  { x: 1140, y: 1920, w: 170, h: 118, roof: "#8a6a32", label: "Barley Farm" },
  { x: 1796, y: 1306, w: 118, h: 88, roof: "#3f5d6d", label: "Harbour hut" },
];

export const NPCS = [
  {
    id: "mara", name: "Elder Mara", role: "village elder",
    x: 1500, y: 1265, homeX: 1500, homeY: 1265, wander: 60,
    coat: "#7a3b5e", hat: "#e8dcc0",
    lines: [
      "The beacon has been dark for nine nights. That is nine too many.",
      "Sunpetals grow where the west forest lets the light in.",
      "Mind the wolves past the shrine. They are hungry this year.",
    ],
  },
  {
    id: "june", name: "Healer June", role: "healer",
    x: 1640, y: 1220, homeX: 1640, homeY: 1220, wander: 80,
    coat: "#3f6d5a", hat: "#f2e7c9",
    lines: [
      "Three sunpetals make a poultice. Six make a miracle.",
      "Eat an apple before a fight, not during one. Q, if you forget.",
      "The lake pearl is real. I held it once, when I was your age.",
    ],
  },
  {
    id: "tom", name: "Baker Tom", role: "baker",
    x: 1400, y: 1360, homeX: 1400, homeY: 1360, wander: 70,
    coat: "#a06a2e", hat: "#fff4dd",
    lines: [
      "Road east gets you to the harbour. Road north gets you wet feet, then the tower.",
      "Biscuit the horse is faster than you and knows it.",
      "Coins in the grass? Travellers drop them. Finders keepers.",
    ],
  },
  {
    id: "bram", name: "Watchkeeper Bram", role: "watchkeeper",
    x: 2920, y: 720, homeX: 2920, homeY: 720, wander: 55,
    coat: "#44506d", hat: "#2c3448",
    lines: [
      "I keep the gate key. I do not hand it to just anyone.",
      "From the tower you can see the whole vale on a clear morning.",
      "Slimes in Frogmarsh bounce. Wolves do not. Plan accordingly.",
    ],
  },
  {
    id: "wren", name: "Fisher Wren", role: "fisher",
    x: 1862, y: 1552, homeX: 1862, homeY: 1552, wander: 55,
    coat: "#3f5d6d", hat: "#d9b45b",
    lines: [
      "That rowboat has crossed Lake Miren a thousand times. Once more will not hurt.",
      "Pearl Island is the bump in the middle of the lake. You cannot miss it.",
      "Rain on the lake means the fish bite. Rain on me means I go home.",
    ],
  },
  {
    id: "pip", name: "Pip", role: "farm kid",
    x: 1500, y: 2100, homeX: 1500, homeY: 2100, wander: 150,
    coat: "#b04a3a", hat: "#e8dcc0",
    lines: [
      "I counted forty-one frogs in the marsh. Then one jumped on my boot.",
      "The salt flats shine like snow but they are not cold at all.",
      "If you light the beacon, will ships come? We do not have ships.",
    ],
  },
];

// The quest chain. `target` is where the gold marker points.
export const QUESTS = [
  {
    title: "A Dark Beacon",
    text: "Talk to Elder Mara by the village well",
    target: { x: 1500, y: 1265 },
  },
  {
    title: "Sunpetals",
    text: "Gather 3 sunpetals in the west forest",
    target: { x: 620, y: 1080 },
  },
  {
    title: "The Healer's Price",
    text: "Bring the sunpetals to Healer June",
    target: { x: 1640, y: 1220 },
  },
  {
    title: "Across Lake Miren",
    text: "Row to Pearl Island and take the tide pearl",
    target: { x: 2620, y: 1360 },
  },
  {
    title: "The Watchkeeper",
    text: "Take the tide pearl to Bram at the watchtower",
    target: { x: 2920, y: 720 },
  },
  {
    title: "The North Gate",
    text: "Unlock the north gate with the brass key",
    target: { x: 3080, y: 430 },
  },
  {
    title: "Light It",
    text: "Climb to the beacon and light it",
    target: { x: 3280, y: 230 },
  },
  {
    title: "The Vale Is Lit",
    text: "Free roam: every road in the vale is yours",
    target: { x: 1500, y: 1300 },
  },
];

export const PEAKS = [
  { x: 2760, y: 300, r: 150 }, { x: 2980, y: 180, r: 170 },
  { x: 3260, y: 420, r: 150 }, { x: 3450, y: 240, r: 180 },
  { x: 3180, y: 90, r: 140 }, { x: 2620, y: 520, r: 110 },
  { x: 3420, y: 620, r: 140 }, { x: 2880, y: 760, r: 90 },
];

export const GATE = { x: 3080, y: 430, w: 26, h: 150 };
export const BEACON = { x: 3280, y: 230 };
export const TOWER = { x: 2920, y: 640 };
export const WELL = { x: 1500, y: 1300 };

export const COLORS = {
  ink: "#1d2620",
  panel: "rgba(24, 34, 30, 0.82)",
  panelEdge: "rgba(232, 220, 192, 0.55)",
  parchment: "#f2e7c9",
  gold: "#e9b949",
  health: "#c94f42",
  stamina: "#7fb069",
};
