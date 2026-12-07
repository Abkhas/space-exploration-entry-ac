// THE WEB ROAD — playable loop + deterministic shot mode.
// ?shot=1..4 renders one fixed frame (same state, same frame, every run).
// Without ?shot, the game plays: WASD thrust with drift, 1-9 select a
// leg, ENTER fly the priced leg, SPACE scan, D dive the web
// (then P pluck, C cut, S spin, ESC back to the map), F feed the Widow,
// X starve her, R restart after arrival or loss.
import { stateFor, START, LEGS, flyLeg, scan, dive, divePass, feed, starve } from './state.js';
import { world } from './web.js';
import { drawShot, drawShip, W, H } from './render.js';

const params = new URLSearchParams(location.search);
const shot = Number(params.get('shot') || 0);
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
canvas.width = W; canvas.height = H;

if (shot >= 1 && shot <= 4) {
  const st = stateFor(shot);
  drawShot(ctx, shot, st);
  status.textContent =
    `THE WEB ROAD — shot ${shot}: DAY ${st.days}, FUEL ${st.fuel}, SILK ${st.silk}, CREW ${st.crew}/${st.crewMax}, HULL ${st.hull}%, WORLDS ${st.worlds}/${st.worldsMax}, HUNGER ${st.hunger}, SITES ${st.sites}/${st.sitesMax}.`;
} else {
  play();
}

function play() {
  const start = world('SPOOL');
  const st = { ...START, mode: 'map', live: true, x: start.x, y: start.y + 60, vx: 0, vy: 0, sel: 0,
    log: ['LITTLE FLY, LITTLE FLY. THE WEB IS HUNGRY.', 'SHE EATS ONE WORLD A DAY. FLY FASTER THAN HER.'] };
  const keys = {};
  addEventListener('keydown', (e) => {
    keys[e.key.toLowerCase()] = true;
    if (e.key === 'Enter') doFly(st);
    if (e.key === ' ') { e.preventDefault(); doScan(st); }
    if (e.key.toLowerCase() === 'd') doDive(st);
    if (e.key.toLowerCase() === 'p') doPass(st, 'PLUCK');
    if (e.key.toLowerCase() === 'c') doPass(st, 'CUT');
    if (e.key.toLowerCase() === 's') doPass(st, 'SPIN');
    if (e.key.toLowerCase() === 'f') doFeed(st);
    if (e.key.toLowerCase() === 'x') doStarve(st);
    if (e.key.toLowerCase() === 'r') doRestart(st);
    if (e.key === 'Escape') { if (st.mode === 'dive') { st.mode = 'map'; } }
    if (/^[1-9]$/.test(e.key)) st.sel = Number(e.key) - 1;
  });
  addEventListener('keyup', (e) => { keys[e.key.toLowerCase()] = false; });

  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    const acc = 260;
    if (keys['w'] || keys['arrowup']) st.vy -= acc * dt;
    if (keys['s'] || keys['arrowdown']) st.vy += acc * dt;
    if (keys['a'] || keys['arrowleft']) st.vx -= acc * dt;
    if (keys['d'] || keys['arrowright']) st.vx += acc * dt;
    st.vx *= 0.985; st.vy *= 0.985; // drift: thrust fades, motion lingers
    st.x = Math.max(40, Math.min(W - 40, st.x + st.vx * dt));
    st.y = Math.max(60, Math.min(660, st.y + st.vy * dt));
    // the frame follows the mode: map, scan-flash, dive, or arrival.
    // The scan answer is a 2 s flash, NOT a mode: keys stay live through
    // the flash; only the frame changes.
    const showingScan = st.scanUntil && now < st.scanUntil;
    const shotNo = showingScan ? 2 : st.mode === 'dive' ? 3 : (st.mode === 'arrival' || st.mode === 'lost') ? 4 : 1;
    drawShot(ctx, shotNo, st);
    // staged frames carry their own ship (st.ship); live play draws the
    // ship where the player steered it — never both at once.
    if (!st.ship && st.mode !== 'lost' && st.mode !== 'dive') {
      drawShip(ctx, st.x, st.y, Math.atan2(st.vy, st.vx) || -0.4, 1.15, st);
    }
    status.textContent = `DAY ${st.days}, FUEL ${st.fuel}, SILK ${st.silk}, CREW ${st.crew}/${st.crewMax}, HULL ${st.hull}%, WORLDS ${st.worlds}/${st.worldsMax}, HUNGER ${st.hunger}, SITES ${st.sites}/${st.sitesMax}${st.won ? ' — WON, HAVEN IS HOME' : ''}${st.lost ? ' — LOST, THE WIDOW TOOK SNAG' : ''}.`;
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

function pushLog(st, lines) {
  st.log.push(...lines);
  if (st.log.length > 6) st.log = st.log.slice(-6);
}

function doFly(st) {
  if (st.mode === 'arrival' || st.mode === 'lost' || st.mode === 'dive') return;
  const leg = LEGS[st.sel];
  if (!leg) return;
  const { st: next, log, refused } = flyLeg(st, leg.id);
  Object.assign(st, next);
  pushLog(st, log);
  if (!refused) {
    const dest = world(next.at);
    st.x = dest.x; st.y = dest.y + 60; st.vx = 0; st.vy = 0;
    st.sel = LEGS.findIndex((l) => l.from === next.at && (!l.feedOnly || next.fed));
    if (st.sel < 0) st.sel = 0;
    if (next.won) pushLog(st, [`WON AT FUEL ${next.fuel}/60 — HAVEN IS HOME.`]);
  }
}

function doScan(st) {
  if (st.mode !== 'map') return;
  const { st: next, log, found } = scan(st);
  Object.assign(st, next);
  pushLog(st, log);
  if (found) st.scanUntil = performance.now() + 2000;
}

function doDive(st) {
  if (st.mode !== 'map') return;
  const { st: next, log } = dive(st);
  Object.assign(st, next);
  pushLog(st, log);
}

function doPass(st, verb) {
  if (st.mode !== 'dive') return;
  const { st: next, log } = divePass(st, verb);
  Object.assign(st, next);
  pushLog(st, log);
}

function doFeed(st) {
  if (st.mode !== 'map') return;
  const { st: next, log } = feed(st);
  Object.assign(st, next);
  pushLog(st, log);
}

function doStarve(st) {
  if (st.mode !== 'map') return;
  const { st: next, log } = starve(st);
  Object.assign(st, next);
  pushLog(st, log);
}

function doRestart(st) {
  if (st.mode !== 'arrival' && st.mode !== 'lost') return;
  const start = world('SPOOL');
  Object.assign(st, { ...START, mode: 'map', x: start.x, y: start.y + 60, vx: 0, vy: 0, sel: 0,
    scanUntil: 0,
    log: ['LITTLE FLY, LITTLE FLY. THE WEB IS HUNGRY.', 'SHE EATS ONE WORLD A DAY. FLY FASTER THAN HER.'] });
}
