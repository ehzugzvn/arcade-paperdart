// world.js — game state, obstacles, sparks, waves, scoring and slow motion.
// The dart glides through a dusk festival sky. Lanterns and kites are hazards;
// golden sparks are points. Hold SPACE for STILL AIR: time slows to x0.35.
// Threading a lantern-string gap while in still air pays +50 and a x2
// multiplier for 5 seconds. Every ~20s of survival the wave rises.
import { W, H, TUNE } from './config.js';
import { mulberry32, range, pick, chance } from './random.js';

export function createWorld(seed) {
  const rng = mulberry32(seed);
  return {
    rng,
    seed,
    time: 0,            // seconds survived this run
    wave: 1,
    waveTime: 0,        // seconds inside the current wave
    score: 0,
    best: 0,
    lives: TUNE.lives,
    mult: 1,
    multTime: 0,
    meter: 100,         // still-air meter 0..100
    slow: false,
    dart: { x: TUNE.dartX, y: H / 2, vx: 0, vy: 0, tilt: 0 },
    obstacles: [],      // lanterns, kites, strings, gusts
    sparks: [],
    clouds: [],
    spawnIn: 0.6,
    sparkIn: 0.3,
    over: false,
    deathReason: '',
    invuln: 0,          // seconds of post-hit mercy (collisions skipped)
    flash: 0,           // red flash timer after a hit
    toast: '',          // floating bonus text
    toastTime: 0,
    speed: TUNE.baseSpeed,
  };
}

export function resetWorld(world, seed) {
  const fresh = createWorld(seed);
  const best = world ? world.best : 0;
  Object.assign(world, fresh);
  world.best = best;
}

// ---- spawning ---------------------------------------------------------------

function spawnObstacle(world) {
  const rng = world.rng;
  const w = world.wave;
  const roll = rng();
  const y = range(rng, 90, H - 90);
  if (roll < 0.30 + Math.min(0.25, w * 0.03)) {
    // Lantern string: a vertical chain of lanterns with one gap to thread.
    const gapY = range(rng, 140, H - 140);
    const gap = Math.max(120, TUNE.stringGap - w * 4);
    const lanterns = [];
    for (let ly = 50; ly < H - 30; ly += 64) {
      if (Math.abs(ly - gapY) < gap / 2) continue;
      lanterns.push({ x: W + 60, y: ly, r: 24, phase: rng() * 6.28 });
    }
    world.obstacles.push({
      kind: 'string', x: W + 60, gapY, gap, lanterns,
      r: 24, scored: false, grazed: false, threaded: false,
    });
  } else if (roll < 0.62) {
    // Single drifting lantern.
    world.obstacles.push({
      kind: 'lantern', x: W + 60, y, r: range(rng, 22, 30),
      phase: rng() * 6.28, scored: false, grazed: false,
    });
  } else if (roll < 0.86) {
    // Paper kite that drifts sideways as it crosses.
    world.obstacles.push({
      kind: 'kite', x: W + 60, y, baseY: y, r: 30,
      drift: range(rng, 40, TUNE.kiteDrift + w * 8),
      driftSpeed: range(rng, 0.9, 1.6), phase: rng() * 6.28,
      scored: false, grazed: false,
    });
  } else {
    // Wind-gust zone: visible streaks that shove the dart.
    const dir = chance(rng, 0.5) ? 1 : -1;
    world.obstacles.push({
      kind: 'gust', x: W + 60, y: range(rng, 150, H - 150),
      w: range(rng, 130, 190), h: range(rng, 120, 200),
      dir, r: 60, scored: false, grazed: false,
    });
  }
}

function spawnSpark(world) {
  const rng = world.rng;
  const y = range(rng, 80, H - 80);
  const n = 1 + Math.floor(rng() * 3);
  for (let i = 0; i < n; i++) {
    world.sparks.push({
      x: W + 60 + i * 46, y: y + range(rng, -24, 24),
      r: 13, phase: rng() * 6.28, taken: false,
    });
  }
}

// ---- helpers ----------------------------------------------------------------

function addScore(world, base, label) {
  const pts = base * world.mult;
  world.score += pts;
  if (label) {
    world.toast = `${label} +${pts}`;
    world.toastTime = 1.2;
  }
  return pts;
}

function hitDart(world, reason) {
  world.lives -= 1;
  world.deathReason = reason;
  world.flash = 0.45;
  world.mult = 1;
  world.multTime = 0;
  world.invuln = TUNE.invulnSeconds;
  if (world.lives <= 0) world.over = true;
  return world.over;
}

// ---- update -----------------------------------------------------------------

export function updateWorld(world, dt, input, sfx) {
  if (world.over) return;
  world.time += dt;
  world.waveTime += dt;
  world.flash = Math.max(0, world.flash - dt);
  world.toastTime = Math.max(0, world.toastTime - dt);
  world.invuln = Math.max(0, world.invuln - dt);

  // Wave rises every ~20s of survival; surviving a wave pays a bonus.
  if (world.waveTime >= TUNE.waveLength) {
    world.waveTime -= TUNE.waveLength;
    world.wave += 1;
    addScore(world, TUNE.waveBonus * world.wave, `WAVE ${world.wave} BONUS`);
    if (sfx) sfx.wave();
  }
  world.speed = TUNE.baseSpeed + (world.wave - 1) * TUNE.speedPerWave;

  // Multiplier window.
  if (world.multTime > 0) {
    world.multTime -= dt;
    if (world.multTime <= 0) world.mult = 1;
  }

  // Still air: hold SPACE while the meter lasts.
  const wantSlow = input.slow && world.meter > 0;
  world.slow = wantSlow;
  if (wantSlow) {
    world.meter = Math.max(0, world.meter - TUNE.slowDrain * dt);
  } else {
    world.meter = Math.min(100, world.meter + TUNE.slowRefill * dt);
  }
  const scale = wantSlow ? TUNE.slowFactor : 1;
  const sdt = dt * scale; // scaled time for the world

  // Steer the dart: mouse chase with lag, arrows push directly.
  const d = world.dart;
  const prevY = d.y;
  if (input.mouse.inside) {
    const ty = input.mouse.y;
    d.y += (ty - d.y) * Math.min(1, TUNE.mouseLag * dt);
  }
  if (input.up) d.y -= TUNE.dartSpeed * dt;
  if (input.downKey) d.y += TUNE.dartSpeed * dt;
  if (input.left) d.x -= TUNE.dartSpeed * 0.55 * dt;
  if (input.right) d.x += TUNE.dartSpeed * 0.55 * dt;
  d.x = Math.max(60, Math.min(W - 60, d.x));
  d.y = Math.max(44, Math.min(H - 44, d.y));
  d.tilt = Math.max(-0.5, Math.min(0.5, (d.y - prevY) * 0.06));

  // Spawning.
  world.spawnIn -= sdt;
  if (world.spawnIn <= 0) {
    spawnObstacle(world);
    const gap = Math.max(TUNE.minSpawnGap,
      TUNE.spawnGap - (world.wave - 1) * TUNE.gapShrink);
    world.spawnIn = gap * range(world.rng, 0.8, 1.25);
  }
  world.sparkIn -= sdt;
  if (world.sparkIn <= 0) {
    spawnSpark(world);
    world.sparkIn = range(world.rng, 0.9, 1.9);
  }

  // Move and resolve obstacles.
  const scroll = world.speed * sdt;
  for (const o of world.obstacles) {
    o.x -= scroll;
    if (o.kind === 'kite') {
      o.y = o.baseY + Math.sin(world.time * o.driftSpeed + o.phase) * o.drift;
    }
    if (o.kind === 'gust') {
      const inZone = Math.abs(d.x - o.x) < o.w / 2 + TUNE.dartRadius &&
        Math.abs(d.y - o.y) < o.h / 2 + TUNE.dartRadius;
      if (inZone) {
        d.y += o.dir * TUNE.gustPush * sdt;
        d.y = Math.max(44, Math.min(H - 44, d.y));
        if (world.invuln <= 0 && (d.y <= 45 || d.y >= H - 45)) {
          if (hitDart(world, 'Caught by the wind')) return;
          if (sfx) sfx.loss();
        }
      }
    }
    // Collision with the dart (skipped during post-hit mercy).
    let hit = false;
    let reason = '';
    if (world.invuln > 0) {
      // No collision while invulnerable; grazes and threads still count.
    } else if (o.kind === 'string') {
      for (const l of o.lanterns) {
        const dx = d.x - o.x, dy = d.y - l.y;
        if (dx * dx + dy * dy < (TUNE.dartRadius + l.r - 6) ** 2) {
          hit = true; reason = 'Clipped a lantern'; break;
        }
      }
      // Thread the needle: pass the string's x while inside its gap, in still air.
      if (!o.threaded && !hit && o.x < d.x && o.x > d.x - scroll - 4) {
        if (Math.abs(d.y - o.gapY) < o.gap / 2 - 10) {
          o.threaded = true;
          if (world.slow) {
            addScore(world, TUNE.threadValue, 'THREAD THE NEEDLE');
            world.mult = 2;
            world.multTime = TUNE.multSeconds;
            if (sfx) sfx.thread();
          }
        }
      }
    } else {
      const dx = d.x - o.x, dy = d.y - o.y;
      const rr = o.kind === 'gust' ? 0 : TUNE.dartRadius + o.r - 6;
      if (rr > 0 && dx * dx + dy * dy < rr * rr) {
        hit = true;
        reason = o.kind === 'kite' ? 'Struck a kite' : 'Clipped a lantern';
      }
    }
    if (hit) {
      o.scored = true;
      if (hitDart(world, reason)) return;
      if (sfx) sfx.loss();
      // Brief mercy: shove the dart clear so one hit is not two.
      d.y = Math.max(44, Math.min(H - 44, d.y + (d.y < H / 2 ? -70 : 70)));
      continue;
    }
    // Graze: a near miss without touching pays +15, once per hazard.
    if (!o.grazed && o.x < d.x && o.x > d.x - scroll - 200) {
      const near = o.kind === 'string'
        ? o.lanterns.some((l) => Math.abs(d.y - l.y) < TUNE.grazeRadius)
        : Math.abs(d.y - o.y) < TUNE.grazeRadius + o.r * 0.5;
      const touched = o.kind === 'string'
        ? o.lanterns.some((l) => Math.abs(d.y - l.y) < l.r + TUNE.dartRadius)
        : Math.abs(d.y - o.y) < o.r + TUNE.dartRadius;
      if (near && !touched) {
        o.grazed = true;
        addScore(world, TUNE.grazeValue, 'GRAZE');
        if (sfx) sfx.graze();
      }
    }
  }
  world.obstacles = world.obstacles.filter((o) => o.x > -220);

  // Sparks: collect for +10 and a still-air refill.
  for (const s of world.sparks) {
    s.x -= scroll * 1.05;
    if (s.taken) continue;
    const dx = d.x - s.x, dy = d.y - s.y;
    if (dx * dx + dy * dy < (TUNE.dartRadius + s.r + 6) ** 2) {
      s.taken = true;
      addScore(world, TUNE.sparkValue, null);
      world.meter = Math.min(100, world.meter + TUNE.slowSparkRefill);
      if (sfx) sfx.spark();
    }
  }
  world.sparks = world.sparks.filter((s) => s.x > -60 && !s.taken);

  // Ambient clouds drift by.
  if (world.clouds.length < 5 && chance(world.rng, 0.01)) {
    world.clouds.push({
      x: W + 120, y: range(world.rng, 60, 300),
      s: range(world.rng, 0.6, 1.4),
    });
  }
  for (const c of world.clouds) c.x -= scroll * 0.25;
  world.clouds = world.clouds.filter((c) => c.x > -260);

  if (world.score > world.best) world.best = world.score;
}
