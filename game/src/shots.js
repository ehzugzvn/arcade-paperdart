// shots.js — autopilot staging for screenshots. Each shot plays the REAL
// rules forward from a fresh world with a simple autopilot, then the page
// paints twice and sets window.__shotReady. No faked poses, no composites.
import { createWorld, updateWorld } from './world.js';
import { H } from './config.js';

// A synthetic input object shaped like the real Input class.
function fakeInput() {
  return {
    mouse: { x: 300, y: 360, inside: true, down: false },
    slow: false,
    up: false, downKey: false, left: false, right: false,
  };
}

// Steer toward the nearest spark, away from the nearest obstacle; use still
// air when a lantern-string gap is close ahead.
function autopilot(world, input, skill) {
  const d = world.dart;
  let targetY = d.y;
  // Nearest spark ahead.
  let bestSpark = null;
  for (const s of world.sparks) {
    if (s.x > d.x && (!bestSpark || s.x < bestSpark.x)) bestSpark = s;
  }
  if (bestSpark) targetY = bestSpark.y;
  // Dodge the nearest hazard ahead. A skilled pilot spots threats far off;
  // a weak pilot only reacts when one is almost on top of the dart.
  const lookAhead = skill > 0.5 ? 420 : 130;
  let threat = null;
  let threatY = 0;
  for (const o of world.obstacles) {
    if (o.x < d.x - 40 || o.x > d.x + lookAhead) continue;
    if (o.kind === 'string') {
      if (!threat || o.x < threat.x) { threat = o; threatY = o.gapY; }
    } else if (o.kind !== 'gust') {
      if (!threat || o.x < threat.x) { threat = o; threatY = o.y; }
    }
  }
  if (threat) {
    if (threat.kind === 'string') {
      // A lantern string is threaded, not dodged: steer INTO its gap.
      targetY = threat.gapY;
      // Still air when a string gap is close ahead and we are roughly lined up.
      if (threat.x - d.x < 380 && skill > 0.5) {
        input.slow = Math.abs(d.y - threat.gapY) < threat.gap / 2 + 40;
      } else {
        input.slow = false;
      }
    } else {
      const dy = d.y - threatY;
      const danger = 110;
      if (Math.abs(dy) < danger) {
        targetY = threatY + (dy >= 0 ? danger : -danger);
      }
      input.slow = false;
    }
  } else {
    input.slow = false;
  }
  // Reaction lag: the weak pilot steers late and never uses still air.
  const lag = skill > 0.5 ? 0.35 : 0.06;
  input.mouse.y += (targetY - input.mouse.y) * lag;
  input.mouse.y = Math.max(60, Math.min(H - 60, input.mouse.y));
  if (skill <= 0.5) input.slow = false;
}

// Run the world forward for `seconds` of simulated play at 60Hz.
function simulate(world, seconds, skill, sfx) {
  const input = fakeInput();
  const steps = Math.floor(seconds * 60);
  for (let i = 0; i < steps; i++) {
    if (world.over) break;
    autopilot(world, input, skill);
    updateWorld(world, 1 / 60, input, sfx);
  }
  return world;
}

// Stage one named shot and return the world to paint.
export function stageShot(name, seed) {
  if (name === 'start') {
    // Title over a gently animated world, ~5s in.
    const world = createWorld(seed);
    simulate(world, 5, 0.9, null);
    world.over = false;
    return { world, screen: 'title' };
  }
  if (name === 'wave') {
    // Dense late-game action: stage at wave 4-5.
    const world = createWorld(seed);
    simulate(world, 20 * 4 + 8, 0.9, null);
    if (world.over) {
      // A loss while staging is fine for density; rebuild fresher instead.
      const retry = createWorld(seed + 1);
      simulate(retry, 20 * 4 + 4, 0.95, null);
      return { world: retry, screen: retry.over ? 'over' : 'playing' };
    }
    return { world, screen: 'playing' };
  }
  if (name === 'end') {
    // Weak autopilot: slow reactions, never uses still air. Must actually
    // lose all 3 lives; cap the sim at 600s so it always terminates.
    const world = createWorld(seed);
    simulate(world, 600, 0.2, null);
    if (!world.over) {
      // Force the ending honestly: keep flying badly until it ends.
      simulate(world, 600, 0.05, null);
    }
    return { world, screen: world.over ? 'over' : 'playing' };
  }
  // 'play': competent play, ~25s in, score > 0, dense action, lives intact.
  const world = createWorld(seed);
  simulate(world, 25, 0.9, null);
  if (world.over) {
    const retry = createWorld(seed + 3);
    simulate(retry, 22, 0.95, null);
    return { world: retry, screen: retry.over ? 'over' : 'playing' };
  }
  return { world, screen: 'playing' };
}
