import { createTableInPlay } from './play/tableInPlay.js';
import { createAttractPlayer } from './demo/attractModeAI.js';
import { stageScene } from './demo/screenshotScenes.js';
import { highScores, qualifies, saveHighScore } from './rules/highScoreTable.js';
import { dealChallenge, dealChallengeSheet } from './rules/seededChallenges.js';
import { createTableRenderer } from './render/tableRenderer.js';
import { createBackglass } from './render/backglassPanel.js';
import { createHud } from './render/hudPanel.js';
import { createVideoOverlay } from './render/videoModeScreen.js';
import { drawBigBanner } from './render/bigBanners.js';
import { drawBonusTally } from './render/bonusTally.js';
import { createParticles } from './render/particlesAndPopups.js';
import { createRenderer } from './render3d/threeStage.js';
import { createTable3D } from './render3d/table3d.js';
import { drawTableSelect } from './screens/tableSelectScreen.js';
import { drawGameOver } from './screens/gameOverScreen.js';
import { createSynth } from './audio/synthSounds.js';
import { attachInput } from './input/keyboardAndMouse.js';
import { loadTable } from './tables/tableLoader.js';
import { TABLES } from './tables/tableRegistry.js';
import { seededRandom } from './core/seededRandom.js';

// LAMPLIGHT PINBALL HALL: the hall's front door. It owns the screen (table select with a demo
// game running, a game in play, game over with initials), loads tables, wires every table event
// to sound, sparks and shake, and runs the frame loop.
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = 1280;
canvas.height = 720;
// The 3D table sits under the 2D layer in the middle of the screen, with panels either side.
const canvas3d = document.getElementById('table3d');
const PANEL = 340;
let renderer3d = null;
try {
  renderer3d = createRenderer(canvas3d, 1280 - PANEL * 2, 720);
} catch (err) {
  console.warn('WebGL unavailable: the tables are drawn in 2.5D', err);
}
const params = new URLSearchParams(location.search);
const synth = createSynth();
const status = document.getElementById('status');

const app = {
  screen: 'select', sel: 0, mode: 'classic', seed: 1,
  session: null, def: null, view: null, ai: null, challenge: null,
  fx: createParticles(), shake: { x: 0, y: 0, power: 0 }, t: 0, frozen: false,
  over: null, show: 0,
};
app.canvas3d = renderer3d ? canvas3d : null;
const views = new Map();

async function viewFor(def, layout) {
  if (!views.has(def.id)) {
    const images = await def.images?.();
    let table3d = null;
    if (renderer3d) {
      try {
        table3d = createTable3D(renderer3d, def.theme, layout, images ?? {}, 1280 - PANEL * 2, 720);
      } catch (err) {
        console.warn('3D table failed, drawing it in 2.5D', err);
      }
    }
    views.set(def.id, {
      table3d,
      renderer: createTableRenderer(def.theme, layout, images ?? {}),
      backglass: createBackglass(def.theme, images?.backglass),
      hud: createHud(def.theme),
      video: createVideoOverlay(def.theme),
    });
  }
  return views.get(def.id);
}

async function buildTable(index, { demo = false, challenge = null, seed = 1 } = {}) {
  const def = TABLES[index];
  const { layout, sheet } = await loadTable(def.id);
  const playSheet = challenge ? dealChallengeSheet(challenge, sheet) : sheet;
  const rng = seededRandom(seed);
  const session = createTableInPlay({ layout, sheet: playSheet, rng, tableName: def.theme.name, demo });
  const view = await viewFor(def, layout);
  const fx = createParticles();
  session.on('*', (p, name) => react(name, p, def.theme.palette, demo ? null : fx, demo));
  session.on('gameOver', (p) => { if (!demo) endGame(p.score); });
  session.rules.start();
  return { def, session, view, fx, sheet: playSheet, ai: demo ? createAttractPlayer(session, rng) : null };
}

async function openTable(index, opts = {}) {
  const table = await buildTable(index, opts);
  app.session = table.session;
  app.view = table.view;
  app.def = table.def;
  app.fx = table.fx;
  app.ai = table.ai;
  app.sel = index;
  app.challenge = opts.challenge ? { ...opts.challenge, target: table.sheet.target } : null;
  status.textContent = `${table.def.theme.name} in play`;
  return table.session;
}

// Sound, sparks and shake for what happens on the table.
function react(name, p, pal, fx, demo) {
  if (demo) return;
  synth.play(name, p);
  if (name === 'bumper') { fx.burst(p.x, p.y, pal.bumperGlow, 14, 320); kick(2.5); }
  else if (name === 'sling') fx.burst(p.x, p.y, pal.glow, 8, 200);
  else if (name === 'drop') fx.burst(p.x, p.y, pal.target, 10, 220);
  else if (name === 'ramp') fx.burst(p.x, p.y, '#ffffff', 16, 260);
  else if (name === 'jackpot') { for (let i = 0; i < 6; i++) fx.burst(120 + i * 50, 300 + (i % 2) * 120, '#ff7ae6', 20, 420); kick(8); app.show = 1; }
  else if (name === 'multiballStart' || name === 'wizardStart') { kick(6); app.show = 1.2; }
  else if (name === 'nudge') kick(5);
  else if (name === 'tilt') kick(12);
  else if (name === 'kickback') fx.burst(p.x, p.y, '#7dff8a', 16, 300);
  else if (name === 'score' && p.points >= 100000) fx.popup(p.x ?? 250, p.y ?? 400, `+${p.points.toLocaleString('en-US')}`, pal.title);
}

function kick(power) {
  app.shake.power = Math.max(app.shake.power, power);
}

function endGame(score) {
  const id = app.def.id;
  app.screen = 'over';
  app.over = { score, entering: qualifies(id, score), initials: ['A', 'A', 'A'], cursor: 0, list: highScores(id), challenge: app.challenge };
  synth.play('gameOver');
}

async function startGame() {
  const challenge = app.mode === 'challenge' ? dealChallenge(app.seed, TABLES) : null;
  const index = challenge ? TABLES.findIndex((t) => t.id === challenge.tableId) : app.sel;
  await openTable(index, { challenge, seed: (Date.now() & 0xffff) + 1 });
  app.screen = 'play';
}

async function showSelect() {
  app.screen = 'select';
  if (!app.previews) {
    app.previews = [];
    for (let i = 0; i < TABLES.length; i++) app.previews.push(await buildTable(i, { demo: true, seed: 7 + i }));
  }
  app.challengePreview = null;
  if (app.mode === 'challenge') {
    const challenge = dealChallenge(app.seed, TABLES);
    const index = TABLES.findIndex((t) => t.id === challenge.tableId);
    app.sel = index;
    const { sheet } = await loadTable(challenge.tableId);
    const dealt = dealChallengeSheet(challenge, sheet);
    app.challengePreview = { ...challenge, missions: dealt.missions, target: dealt.target };
  }
  app.def = TABLES[app.sel];
  status.textContent = `Table select: ${app.def.theme.name}`;
}

attachInput(canvas, {
  any: () => synth.unlock(),
  magna(down) {
    if (app.screen === 'play' && app.session) app.session.setMagnaSave(down);
  },
  flipper(side, down) {
    if (app.screen === 'play' && app.session) app.session.setFlipper(side, down);
  },
  plunger(down) {
    if (app.screen === 'play' && app.session) {
      if (app.session.trough.ballOnPlunger() || !down) app.session.trough.setPulling(down);
      else if (down) app.session.nudge.nudge(0, -1);
    }
  },
  nudge(dx, dy) {
    if (app.screen === 'play' && app.session) app.session.nudge.nudge(dx, dy);
  },
  key(code) {
    if (app.screen === 'select') {
      if (code === 'ArrowLeft' || code === 'ArrowRight' || code === 'KeyA' || code === 'KeyD') {
        const dir = code === 'ArrowLeft' || code === 'KeyA' ? -1 : 1;
        if (app.mode === 'challenge') app.seed = ((app.seed - 1 + dir + 999) % 999) + 1;
        else app.sel = (app.sel + dir + TABLES.length) % TABLES.length;
        synth.play('menu');
        showSelect();
      } else if (code === 'ArrowUp' || code === 'ArrowDown') {
        app.mode = app.mode === 'classic' ? 'challenge' : 'classic';
        synth.play('menu');
        showSelect();
      } else if (code === 'Enter' || code === 'Space') {
        startGame();
      }
    } else if (app.screen === 'play') {
      if (code === 'Escape') showSelect();
      if (code === 'KeyS') synth.toggleMute();
    } else if (app.screen === 'over') {
      const o = app.over;
      if (o.entering) {
        const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
        const i = letters.indexOf(o.initials[o.cursor]);
        if (code === 'ArrowUp' || code === 'ArrowRight' || code === 'KeyM') o.initials[o.cursor] = letters[(i + 1) % letters.length];
        if (code === 'ArrowDown' || code === 'ArrowLeft' || code === 'KeyZ') o.initials[o.cursor] = letters[(i - 1 + letters.length) % letters.length];
        if (code === 'Enter' || code === 'Space') {
          o.cursor++;
          if (o.cursor >= 3) {
            o.list = saveHighScore(app.def.id, o.initials.join(''), o.score);
            o.entering = false;
          }
        }
        synth.play('menu');
      } else if (code === 'Enter' || code === 'Space' || code === 'Escape') {
        showSelect();
      }
    }
  },
});

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!app.frozen) tick(dt);
  draw();
  requestAnimationFrame(frame);
}

function tick(dt) {
  app.t += dt;
  if (app.screen === 'select' && app.previews) {
    for (const p of app.previews) {
      p.ai.update(dt);
      p.session.step(dt);
      if (p.session.state.phase === 'over') {
        const i = app.previews.indexOf(p);
        buildTable(i, { demo: true, seed: 7 + i + Math.floor(app.t) }).then((fresh) => { app.previews[i] = fresh; });
        p.session.state.phase = 'restarting';
      }
    }
  } else if (app.session && app.screen === 'play') {
    app.ai?.update(dt);
    app.session.step(dt);
  }
  app.fx.update(dt);
  app.show = Math.max(0, app.show - dt);
  const sh = app.shake;
  sh.power *= Math.pow(0.002, dt);
  sh.x = (Math.random() - 0.5) * sh.power;
  sh.y = (Math.random() - 0.5) * sh.power;
}

function draw() {
  const s = app.session;
  const v = app.view;
  const in3d = app.screen !== 'select' && s && v?.table3d;
  canvas3d.style.display = in3d ? 'block' : 'none';
  if (!in3d) {
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, 1280, 720);
  }
  if (app.screen === 'select') {
    if (app.previews) drawTableSelect(ctx, app, TABLES, highScores);
    return;
  }
  if (!s || !v) return;
  const show = app.show > 0 ? (Math.sin(app.t * 30) > 0 ? 1 : 0) : 0;
  const extra = { best: highScores(app.def.id), challenge: app.challenge?.name, target: app.challenge?.target };
  if (in3d) {
    v.table3d.draw(s, app.fx, app.t, show);
    ctx.clearRect(0, 0, 1280, 720);
    canvas3d.style.transform = `translate(${app.shake.x * 0.5}px, ${app.shake.y * 0.5}px)`;
    v.backglass.draw(ctx, app.t, { challenge: app.challenge?.name }, PANEL);
    // The HUD lays itself out for the panel's own width.
    v.hud.draw(ctx, s, app.t, extra, 1280 - PANEL, PANEL);
  } else {
    v.renderer.draw(ctx, s, app.fx, app.t, app.shake, show);
    v.backglass.draw(ctx, app.t, { challenge: app.challenge?.name });
    v.hud.draw(ctx, s, app.t, extra);
  }
  if (s.state.video?.active) v.video.draw(ctx, s.state.video, 640, in3d ? 330 : 300);
  else if (s.state.bonus) drawBonusTally(ctx, s, app.def.theme.palette, () => synth.play('bonusTick'));
  // In 3D the banner sits low, over the mission ladder, leaving the targets and shots above it in view.
  else drawBigBanner(ctx, s, 640, in3d ? 482 : 300, in3d ? 0.88 : 1);
  if (app.screen === 'over') drawGameOver(ctx, app.over, app.def.theme, app.t);
}

// Boot: a scripted scene for screenshots (?shot=...), else the table menu with its demo game.
(async () => {
  const shot = params.get('shot');
  const tableParam = params.get('table');
  if (tableParam) app.sel = Math.max(0, TABLES.findIndex((t) => t.id === tableParam));
  if (shot) {
    await stageScene(app, shot, { openTable, startGame, showSelect, params, TABLES });
  } else {
    await showSelect();
  }
  requestAnimationFrame(frame);
})();

window.__hall = app;
