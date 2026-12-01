// config.js — tuning constants and the dusk-festival palette for PAPER DART.
// One rule learned in ten seconds: steer, slow time to thread the gaps.
export const W = 1280;
export const H = 720;

export const PALETTE = {
  skyTop: '#2b1e3a',      // deep plum dusk
  skyMid: '#7a3f56',
  skyLow: '#e8a34c',      // amber horizon
  sun: '#ffd98a',
  cloud: '#f2c9a0',
  roof: '#241631',
  roofLit: '#f7b95c',
  dart: '#f5ead6',        // cream paper dart
  dartShade: '#d9c49a',
  dartFold: '#b98d4f',
  lantern: '#f2a541',     // amber round lanterns
  lanternGlow: '#ffcf7d',
  lanternRib: '#c97b1e',
  kite: '#3a2b4d',        // dark plum kites
  kiteTail: '#e8a34c',
  spark: '#3fb8a6',       // teal sparks
  sparkGlow: '#8fe8d8',
  gust: 'rgba(245, 234, 214, 0.35)',
  hud: '#fff6e3',
  hudDim: '#ffd98a',
  danger: '#ff5a4e',
};

export const TUNE = {
  dartX: 300,             // dart's fixed horizontal anchor
  dartRadius: 26,         // generous but fair hit circle
  dartSpeed: 620,         // px/s keyboard steering
  mouseLag: 9.0,          // chase rate toward the cursor
  baseSpeed: 190,         // world scroll px/s at wave 1
  speedPerWave: 26,
  spawnGap: 1.05,         // seconds between obstacle spawns at wave 1
  gapShrink: 0.055,       // spawn gap shrink per wave
  minSpawnGap: 0.5,
  sparkValue: 10,
  grazeValue: 15,
  threadValue: 50,
  waveBonus: 200,         // x wave on surviving a wave
  waveLength: 20,         // seconds of survival per wave
  multSeconds: 5,         // x2 multiplier window after a thread
  slowDrain: 38,          // still-air meter drain per second
  slowRefill: 13,         // still-air meter refill per second
  slowSparkRefill: 9,     // extra meter per spark collected
  slowFactor: 0.35,       // time scale while holding SPACE
  grazeRadius: 62,        // near-miss band around a hazard
  gustPush: 260,          // px/s shove inside a wind-gust zone
  lives: 3,
  invulnSeconds: 1.2,  // mercy window after a hit so one crash is never two
  kiteDrift: 70,          // sideways drift amplitude of kites
  stringGap: 150,         // vertical gap in a lantern string
};
