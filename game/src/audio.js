// Tiny WebAudio sound kit. No files, no network: every noise is a short
// oscillator or filtered noise burst made on the spot.

let ctx = null;
let master = null;
let musicTimer = 0;
let noteIndex = 0;

// A slow pentatonic wander for daytime; quieter and lower at night.
const DAY_NOTES = [262, 294, 330, 392, 440, 392, 330, 294];
const NIGHT_NOTES = [196, 220, 262, 220, 175, 196];

export function initAudio() {
  if (ctx) {
    if (ctx.state === "suspended") ctx.resume();
    return;
  }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = 0.5;
  master.connect(ctx.destination);
}

function tone(freq, dur, type = "sine", vol = 0.16, slideTo = null, delay = 0) {
  if (!ctx || !master) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
  gain.gain.setValueAtTime(0, t0);
  gain.gain.linearRampToValueAtTime(vol, t0 + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain);
  gain.connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function noiseBurst(dur, vol, filterFreq) {
  if (!ctx || !master) return;
  const n = Math.floor(ctx.sampleRate * dur);
  const buffer = ctx.createBuffer(1, n, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < n; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / n);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.value = filterFreq;
  const gain = ctx.createGain();
  gain.gain.value = vol;
  src.connect(filter);
  filter.connect(gain);
  gain.connect(master);
  src.start();
}

export const sfx = {
  swing() { noiseBurst(0.14, 0.20, 1400); },
  hit() { tone(180, 0.12, "square", 0.10, 90); noiseBurst(0.08, 0.12, 700); },
  hurt() { tone(140, 0.22, "sawtooth", 0.12, 80); },
  coin() { tone(988, 0.09, "sine", 0.12); tone(1319, 0.16, "sine", 0.12, null, 0.07); },
  pickup() { tone(659, 0.10, "triangle", 0.14); tone(880, 0.16, "triangle", 0.14, null, 0.08); },
  quest() {
    tone(523, 0.16, "triangle", 0.16);
    tone(659, 0.16, "triangle", 0.16, null, 0.13);
    tone(784, 0.30, "triangle", 0.18, null, 0.26);
  },
  talk() { tone(440, 0.07, "sine", 0.07, 520); },
  mount() { tone(330, 0.12, "triangle", 0.12, 440); },
  splash() { noiseBurst(0.30, 0.10, 500); },
  gate() { tone(98, 0.7, "sawtooth", 0.10, 65); noiseBurst(0.6, 0.06, 240); },
  beacon() {
    for (let i = 0; i < 5; i++) tone(523 * Math.pow(1.122, i), 0.5, "triangle", 0.15, null, i * 0.16);
  },
  eat() { noiseBurst(0.09, 0.14, 900); tone(520, 0.1, "sine", 0.08, 660, 0.09); },
  discover() { tone(784, 0.14, "sine", 0.10); tone(1047, 0.22, "sine", 0.10, null, 0.11); },
};

// Called every frame; plays one soft note every few seconds.
export function updateMusic(dt, isNight, enabled) {
  if (!ctx || !enabled) return;
  musicTimer -= dt;
  if (musicTimer > 0) return;
  musicTimer = isNight ? 3.4 : 2.6;
  const notes = isNight ? NIGHT_NOTES : DAY_NOTES;
  const freq = notes[noteIndex % notes.length];
  noteIndex++;
  tone(freq, 1.6, "triangle", 0.045);
  tone(freq * 2, 1.1, "sine", 0.018);
}
