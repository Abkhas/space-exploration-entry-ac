// THE WEB — the seven worlds of the Widow's web, the detached pair,
// the fork at TANGLE, and the priced threads between them. One source
// of truth for every world's place on the map, so the cover, the scan,
// the dive inset and the arrival all agree. The fork is drawn on the
// map field, NEVER overlapping the Widow's body. No DOM here:
// render.js draws what this file places.
import { LEGS, legCost } from './state.js';

// The seven worlds + the lost one. GOSSAMER is already eaten — the
// Widow took it before the run. LURE + MOTH are the detached pair:
// unreachable until the FEED opens L5, stranded forever if she is
// STARVED. Each world carries a distinct signature, named on the map:
// SPOOL's wound silk, DEW's glistening dew, TANGLE's crossed threads,
// SNAG's torn edge, LURE's glowing lure, MOTH's cocoon-city, HAVEN's
// gold meadow.
export const WORLDS = {
  SPOOL:      { x: 130, y: 520, r: 30, label: 'SPOOL', sub: 'START', fill: '#e8dcc8', ring: '#b8a888', sig: 'spool' },
  DEW:        { x: 330, y: 500, r: 32, label: 'DEW', sub: 'SCAN HERE', fill: '#cfe8ff', ring: '#7ab8e8', sig: 'dew' },
  TANGLE:     { x: 520, y: 480, r: 34, label: 'TANGLE', sub: 'THE FORK', fill: '#d8c8f0', ring: '#9a7ad0', sig: 'tangle' },
  SNAG:       { x: 750, y: 505, r: 30, label: 'SNAG', sub: 'TORN WORLD', fill: '#c8a878', ring: '#8a6a48', sig: 'snag' },
  HAVEN:      { x: 1060, y: 440, r: 46, label: 'HAVEN', sub: 'THE MEADOW WORLD', fill: '#ffd88a', ring: '#d8a83a', sig: 'haven' },
  LURE:       { x: 940, y: 175, r: 30, label: 'LURE', sub: 'GLOWING LURE', fill: '#ffe8a8', ring: '#e8b838', sig: 'lure' },
  MOTH:       { x: 1105, y: 165, r: 32, label: 'MOTH', sub: 'THE COCOON-CITY', fill: '#ffcf7a', ring: '#d88a2a', sig: 'moth' },
  GOSSAMER:   { x: 300, y: 215, r: 24, label: 'GOSSAMER', sub: 'EATEN', fill: '#6d6a72', ring: '#4a4750', sig: 'dead' },
};

export function world(name) { return WORLDS[name]; }

// THE WIDOW at the web's heart — the fork lives at TANGLE, under her.
export const WIDOW = { x: 700, y: 250, bodyRx: 82, bodyRy: 56 };

// The fork node at TANGLE: the feed/starve choice, priced on the map.
export const FORK = { x: 520, y: 480, r: 34, label: 'THE WIDOW', sub: 'FEED HER OR STARVE HER' };

// The three contracts, as tags at the worlds — never a panel, never a
// ledger. Each tag sits at its world from shot 1.
export const CONTRACTS = {
  RESCUE:  { world: 'MOTH', lines: ['RESCUE TAMSIN VALE', 'BY DAY 1 — SHE JOINS'] },
  SILK_RUN: { world: 'TANGLE', lines: ['THE SILK RUN — L7 11→9'] },
  DEW_CHART: { world: 'LURE', lines: ['THE DEWDROP CHART — L6 6→4'] },
};

// GOSSAMER's dead thread: struck through from shot 1 — the Widow took
// it before the run, and no leg is priced there.
export const STRUCK_ARC = { from: 'GOSSAMER', to: 'SPOOL', c: [215, 380] };

// Each leg's thread: a quadratic curve from world to world, with its
// price printed on the thread itself. L5 is dashed until the FEED
// spins it. Depth: threads nearer the bottom of the frame (nearer the
// viewer on the tilted web plane) draw thicker and brighter.
export const ARCS = [
  { id: 'L1', from: 'SPOOL', to: 'DEW', c: [230, 512] },
  { id: 'L2', from: 'DEW', to: 'TANGLE', c: [425, 488] },
  { id: 'L3', from: 'TANGLE', to: 'SNAG', c: [635, 492] },
  { id: 'L4', from: 'SNAG', to: 'HAVEN', c: [920, 478] },
  { id: 'L5', from: 'TANGLE', to: 'LURE', c: [800, 330], feedOnly: true },
  { id: 'L6', from: 'LURE', to: 'MOTH', c: [1022, 150] },
  { id: 'L7', from: 'MOTH', to: 'HAVEN', c: [1145, 300] },
];

// Midpoint of a quadratic bezier: where the price sits on the thread.
export function arcMid(arc) {
  const a = WORLDS[arc.from], b = WORLDS[arc.to], c = arc.c;
  return { x: 0.25 * a.x + 0.5 * c[0] + 0.25 * b.x, y: 0.25 * a.y + 0.5 * c[1] + 0.25 * b.y };
}

// The price the thread shows on the map: the live cost, or the
// repriced one after the scan / the dewdrop chart / the silk run.
export function arcPrice(arc, st) {
  const leg = LEGS.find((l) => l.id === arc.id);
  const cost = legCost(leg, st);
  return { cost, base: leg.base, repriced: cost !== leg.base };
}

// Which legs the ship has already flown (solid bright) vs still to fly.
export function arcFlown(arc, st) {
  const leg = LEGS.find((l) => l.id === arc.id);
  return leg.n <= st.leg;
}

// Is this thread locked on the map: L5 before the FEED (dashed,
// greyed), L6/L7 while the pair is unreachable (they hang off the
// closed L5), L3/L4 after the FEED (she ate SNAG — struck through).
export function arcLocked(arc, st) {
  if (arc.feedOnly && !st.fed) return true;
  if ((arc.id === 'L6' || arc.id === 'L7') && !st.fed) return true;
  return false;
}
export function arcDead(arc, st) {
  if ((arc.id === 'L3' || arc.id === 'L4') && st.fed) return true;
  return false;
}

// Where a world sits: the pair lights up once fed; LURE + MOTH grey
// out and are marked STRANDED once she is STARVED. SNAG goes dark
// once the feed takes it (DAY 3 onward). LURE dims on DAY 0 — the
// feed's extra world. SPOOL, DEW and TANGLE go dark behind you as she
// eats them on schedule.
export function worldPos(name, st) {
  const w = WORLDS[name];
  const pair = name === 'LURE' || name === 'MOTH';
  if (pair && st.starved) return { ...w, stranded: true };
  if (name === 'LURE' && st.fed && st.days <= 0) return { ...w, dimmed: true };
  if (pair && !st.fed) return { ...w, unreachable: true };
  if (name === 'MOTH' && st.rescued) return { ...w, lit: true, rescued: true };
  if (pair && st.fed) return { ...w, lit: true };
  if (name === 'SNAG' && st.fed) return { ...w, swallowed: true };
  if (name === 'SPOOL' && st.days <= 4) return { ...w, swallowed: true };
  if (name === 'DEW' && st.days <= 3) return { ...w, swallowed: true };
  if (name === 'TANGLE' && st.days <= 2) return { ...w, swallowed: true };
  return { ...w };
}
