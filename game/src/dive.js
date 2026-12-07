// THE WEB-DIVE — the second mode: between the strands inside the
// web. SV SPINDLE flies between the silk threads in motion, tension
// rising, SILK ticking up — a full-frame different game state, not a
// panel: a different view, its own HUD (STRAND TENSION gauge, SILK
// ticking, hunger warnings — not the map's strip), different verbs
// (PLUCK / CUT / SPIN), different stakes (the SILK harvested here is
// the fork's ammo — no dive, no feed, no far side). One clear job:
// the geometry of the dive view, so the dive shot and live dive play
// draw the same strands.
import { HUNGER_NAMES } from './state.js';

// The dive frame: the strands sweep the frame diagonally; the ship
// flies center-left between them; the STRAND TENSION gauge dominates
// the right; the inset map sits top-right and shows the FEED happening.
export const DIVE = {
  ship: { x: 400, y: 380 },
  // silk strands: fixed, deterministic, sweeping diagonally in motion
  strands: [
    { x: 60, y: 170, len: 700, a: 0.16 }, { x: 140, y: 260, len: 760, a: 0.16 },
    { x: 40, y: 380, len: 720, a: 0.16 }, { x: 180, y: 480, len: 700, a: 0.16 },
    { x: 80, y: 560, len: 680, a: 0.16 }, { x: 300, y: 180, len: 640, a: 0.16 },
    { x: 420, y: 560, len: 620, a: 0.16 }, { x: 560, y: 200, len: 560, a: 0.16 },
  ],
  // silk streaming past the ship: short bright streaks
  streaks: [
    { x: 120, y: 220, len: 120, a: 0.16 }, { x: 240, y: 320, len: 150, a: 0.16 },
    { x: 90, y: 460, len: 110, a: 0.16 }, { x: 330, y: 200, len: 130, a: 0.16 },
    { x: 520, y: 300, len: 140, a: 0.16 }, { x: 180, y: 540, len: 120, a: 0.16 },
    { x: 620, y: 420, len: 130, a: 0.16 }, { x: 460, y: 520, len: 110, a: 0.16 },
  ],
  // the pass rings: three passes through the strands, down the right side
  ladder: [
    { n: 1, verb: 'PLUCK', x: 1120, y: 250, r: 38 },
    { n: 2, verb: 'CUT', x: 1120, y: 360, r: 38 },
    { n: 3, verb: 'SPIN', x: 1120, y: 470, r: 38 },
  ],
};

// The big STRAND TENSION gauge: a ring gauge on the right of the dive view.
export const TENSION_GAUGE = { x: 950, y: 340, r: 78 };

// The dive ladder table, printed on the dive frame: the yield and cost
// at each hunger step, +2 Rook always.
export const DIVE_LADDER = [
  'PECKISH   +2 SILK / −1 HULL',
  'HUNGRY    +4 SILK / −2 HULL',
  'RAVENOUS  +6 SILK / −3 HULL',
  'FAMISHED  +8 SILK / −4 HULL',
  '+2 ROOK ALWAYS',
];

// The dive's own HUD line: tension, silk, hull — the map's strip stays
// on top, but the dive's gauges dominate the frame.
export function tensionLabel(h) { return `TENSION ${h} ${HUNGER_NAMES[h]}`; }
