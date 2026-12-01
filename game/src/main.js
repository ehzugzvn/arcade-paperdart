// main.js — boot, fixed-timestep loop, screens and shot mode.
// Shot mode: ?shot=play|start|end|wave&seed=N stages a real played world,
// paints it twice and sets window.__shotReady for the screenshot driver.
import { W, H } from './config.js';
import { createWorld, resetWorld, updateWorld } from './world.js';
import { draw } from './render.js';
import { Input } from './input.js';
import { Sfx } from './audio.js';
import { stageShot } from './shots.js';
import { randomSeed } from './random.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = W;
canvas.height = H;

const params = new URLSearchParams(window.location.search);
const seedParam = parseInt(params.get('seed') || '', 10);
const seed = Number.isFinite(seedParam) ? seedParam : randomSeed();
const shotName = params.get('shot');

const input = new Input();
input.attach(canvas);
const sfx = new Sfx();

function loadBest() {
  try {
    return parseInt(window.localStorage.getItem('paperdart-best') || '0', 10) || 0;
  } catch (err) { return 0; }
}

function saveBest(best) {
  try { window.localStorage.setItem('paperdart-best', String(best)); } catch (err) { /* ignore */ }
}

let best = loadBest();
let screen = 'title'; // title | playing | paused | over
const world = createWorld(seed);
world.best = best;
// Debug handle for automated playthrough checks (harmless in play).
window.__paperdart = { world, get screen() { return screen; } };

// ---- shot mode: stage, paint twice, signal ready ---------------------------
if (shotName) {
  const staged = stageShot(shotName, seed);
  Object.assign(world, staged.world);
  world.best = Math.max(best, world.score);
  screen = staged.screen;
  if (screen === 'over') best = Math.max(best, world.score);
  draw(ctx, world, screen, Math.max(best, world.score));
  draw(ctx, world, screen, Math.max(best, world.score));
  window.__shotReady = true;
} else {
  // ---- live game ------------------------------------------------------------
  let last = performance.now();
  let acc = 0;
  const STEP = 1 / 60;

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;

    // Screen keys.
    if (input.wasPressed('Enter') || (input.mouse.down && screen === 'title')) {
      if (screen === 'title' || screen === 'over') {
        sfx.ensure();
        sfx.click();
        resetWorld(world, randomSeed());
        world.best = best;
        screen = 'playing';
      }
    }
    if (input.wasPressed('p') || input.wasPressed('P')) {
      if (screen === 'playing') screen = 'paused';
      else if (screen === 'paused') screen = 'playing';
    }
    if (input.wasPressed('r') || input.wasPressed('R')) {
      if (screen !== 'title') {
        resetWorld(world, randomSeed());
        world.best = best;
        screen = 'playing';
      }
    }
    if (input.wasPressed('m') || input.wasPressed('M')) {
      sfx.muted = !sfx.muted;
    }
    if (input.wasPressed(' ') || input.mouse.down) sfx.ensure();

    if (screen === 'playing') {
      acc += dt;
      while (acc >= STEP) {
        updateWorld(world, STEP, input, sfx);
        acc -= STEP;
        if (world.over) {
          screen = 'over';
          sfx.gameOver();
          if (world.score > best) {
            best = world.score;
            saveBest(best);
          }
          break;
        }
      }
      // Title-screen world drifts gently behind the menu.
      if (world.best < world.score) world.best = world.score;
    } else if (screen === 'title') {
      // Gentle ambient drift behind the title.
      acc += dt;
      while (acc >= STEP) {
        world.time += STEP;
        for (const c of world.clouds) c.x -= 12 * STEP;
        acc -= STEP;
      }
    }

    draw(ctx, world, screen, Math.max(best, world.score));
    input.endFrame();
  }
  requestAnimationFrame(frame);
}
