// THE WEB ROAD — pure route state: legs, the scan, the web-dive,
// the FEED vs STARVE fork, the three contracts, the rescue window,
// and the lose path. No DOM here: dev/state-test.mjs imports this file
// in Node and walks every branch. Every number on every screenshot
// comes from here, so the four frames agree with each other: fuel,
// silk, crew, hull, days, worlds, hunger and sites only ever move
// in the direction the log says they moved. No frame reverts a number.
//
// The pinch: L1 10 + L2 12 + L3 14 + L4 16 = 52 > FUEL 51 — and 52 is
// the cheapest OPEN route at the start (the far road is 47 but L5
// is closed: FEED costs 4 SILK, only 2 aboard). The only way through
// is the scan (L2 12 -> 6), the dive's silk, and the feed (which
// opens the far road) — or starve her: +8 FUEL now, and the far side
// is stranded forever. The feed moves the clock: her hunger jumps a
// step and she takes SNAG on the spot, then eats an extra world,
// LURE, on DAY 0 — so the far road is the ONLY road home. The starve
// moves the clock the other way: her hunger drops a step and FREEZES,
// so the main road survives a day longer. The two outs are entangled
// with the hunger, not parallel.

export const START = {
  days: 5, fuel: 51, fuelMax: 60, silk: 2, silkMax: 10, hull: 96,
  crew: 4, crewMax: 6, worlds: 0, worldsMax: 7, sites: 0, sitesMax: 24,
  hunger: 1, at: 'SPOOL', leg: 0, scanned: false, dove: false, diveStep: 0,
  fed: false, starved: false, silkRun: false, dewChart: false,
  rescued: false, hungerFrozen: false, frozenHunger: 2, silkAtDiveStart: 2,
  mode: 'map', won: false, lost: false,
};

// The priced legs. L5 opens only after the FEED; L6/L7 are the far
// road home through the detached pair. GOSSAMER's thread is struck
// (eaten) — the Widow took it before the run.
export const LEGS = [
  { id: 'L1', n: 1, from: 'SPOOL', to: 'DEW', base: 10 },
  { id: 'L2', n: 2, from: 'DEW', to: 'TANGLE', base: 12 },
  { id: 'L3', n: 3, from: 'TANGLE', to: 'SNAG', base: 14 },
  { id: 'L4', n: 4, from: 'SNAG', to: 'HAVEN', base: 16 },
  { id: 'L5', n: 5, from: 'TANGLE', to: 'LURE', base: 8, feedOnly: true },
  { id: 'L6', n: 6, from: 'LURE', to: 'MOTH', base: 6 },
  { id: 'L7', n: 7, from: 'MOTH', to: 'HAVEN', base: 11 },
];

export function legCost(leg, st) {
  if (leg.id === 'L2' && st.scanned) return 6; // Ida's scan halves L2: 12 -> 6
  if (leg.id === 'L6' && st.dewChart) return 4; // the dewdrop chart reprices L6: 6 -> 4
  if (leg.id === 'L7' && st.silkRun) return 9; // the silk run reprices L7: 11 -> 9
  return leg.base;
}

// Fuel still needed from here to HAVEN, at today's prices: the
// cheapest live route over the leg graph (Dijkstra — seven legs, no heap
// needed). L5 only counts after the FEED; the far road is 47 but
// closed at the start, so the cheapest honest route at the start is the
// main road, 52 — still more than the 51 aboard, which is why the
// pinch holds.
export function routeRemaining(st) {
  if (st.won) return 0;
  const dist = { [st.at]: 0 };
  const done = new Set();
  for (;;) {
    let best = null;
    for (const [node, d] of Object.entries(dist)) {
      if (!done.has(node) && (best === null || d < dist[best])) best = node;
    }
    if (best === null || best === 'HAVEN') break;
    done.add(best);
    for (const leg of LEGS) {
      if (leg.from !== best) continue;
      if (leg.feedOnly && !st.fed) continue;
      if (leg.feedOnly && st.starved) continue;
      if ((leg.id === 'L6' || leg.id === 'L7') && st.starved) continue;
      if ((leg.id === 'L3' || leg.id === 'L4') && st.fed) continue; // she ate SNAG
      const nd = dist[best] + legCost(leg, st);
      if (dist[leg.to] === undefined || nd < dist[leg.to]) dist[leg.to] = nd;
    }
  }
  return dist.HAVEN === undefined ? Infinity : dist.HAVEN;
}

// The pinch line, re-derived for the state it is printed on.
export function pinchLine(st) {
  if (st.won) return st.days === 0 ? 'HAVEN IS HOME — BEYOND THE LAST THREAD. SHE SPARES THE WEAVER’S WORLD.' : 'HAVEN REACHED — BUT LURE AND MOTH ARE STRANDED FOREVER.';
  if (st.leg === 0) return '10 + 12 + 14 + 16 = 52 FUEL TO REACH HAVEN — YOU HAVE 51. THE SCAN, THE DIVE, AND THE FEED ARE THE ONLY WAY THROUGH — OR STARVE HER AND STRAND THE FAR SIDE.';
  const rest = routeRemaining(st);
  if (st.at === 'DEW' && !st.scanned) return `${rest} FUEL TO REACH HAVEN — YOU HAVE ${st.fuel}. SCAN AT DEW HALVES THE NEXT LEG.`;
  if (st.at === 'TANGLE' && !st.fed && !st.starved) return `${rest} FUEL TO REACH HAVEN — YOU HAVE ${st.fuel}. DIVE THE WEB (D), THEN FEED HER (F) OR STARVE HER (X).`;
  if (st.at === 'TANGLE' && st.fed) return `${rest} FUEL TO REACH HAVEN — YOU HAVE ${st.fuel}. THE FAR SIDE IS OPEN — FLY L5 THROUGH THE PAIR. SNAG IS GONE.`;
  if (st.at === 'TANGLE' && st.starved) return `${rest} FUEL TO REACH HAVEN — YOU HAVE ${st.fuel}. THE FAR SIDE IS STRANDED — FLY THE MAIN ROAD.`;
  if (st.at === 'SNAG') return `${rest} FUEL TO REACH HAVEN — YOU HAVE ${st.fuel}. L4 IS THE LONG LEG.`;
  return `${rest} FUEL TO REACH HAVEN — YOU HAVE ${st.fuel}.`;
}

// The hunger ladder: one step per day flown, capped at FAMISHED.
// The FEED jumps it +1; the STARVE drops it a step and FREEZES it.
export function hungerStep(st) {
  if (st.hungerFrozen) return st.frozenHunger;
  return Math.min(4, 6 - st.days + (st.fed ? 1 : 0));
}
export const HUNGER_NAMES = { 1: 'PECKISH', 2: 'HUNGRY', 3: 'RAVENOUS', 4: 'FAMISHED' };
export function hungerName(h) { return HUNGER_NAMES[h] || 'PECKISH'; }

// THE WIDOW eats one caught world per day, chasing from behind:
// GOSSAMER (before the run), SPOOL (DAY 4), DEW (DAY 3), TANGLE
// (DAY 2), SNAG (DAY 1 — or DAY 3 on the spot if fed; or DAY 0 if
// starved), HAVEN (DAY 0 — safe, beyond the last thread). The FEED
// also eats an extra world, LURE, on DAY 0. Worlds left to eat counts
// down from 6: shot 1 has 6, shot 2 has 5, shot 3 has 3, shot 4 has 1.
export function worldsEaten(st) {
  let n = 0;
  if (st.days <= 4) n += 1; // SPOOL
  if (st.days <= 3) n += 1; // DEW
  if (st.fed && st.days <= 3) n += 1; // SNAG, taken on the spot by the feed
  if (st.days <= 2) n += 1; // TANGLE
  if (!st.fed && !st.starved && st.days <= 1) n += 1; // SNAG on schedule, DAY 1
  if (st.starved && st.days <= 0) n += 1; // SNAG a day late, DAY 0 — the starve slows her
  if (st.fed && st.days <= 0) n += 1; // LURE, the feed's extra world
  return n;
}
export function worldsLeft(st) {
  return Math.max(0, 6 - worldsEaten(st));
}

// The next world she will eat, and the day she eats it — marked on
// the map on every shot with a creaking thread + NEXT tag.
export function nextMeal(st) {
  if (st.won) return st.starved ? { world: 'SNAG', day: 0, note: 'SHE EATS SNAG THE MORNING AFTER YOU LEAVE' } : { world: 'LURE', day: 0, note: 'LURE GOES DARK BEHIND YOU' };
  if (st.days >= 5) return { world: 'SPOOL', day: 4 };
  if (st.days === 4) return { world: 'DEW', day: 3 };
  if (st.days === 3) return st.fed ? { world: 'TANGLE', day: 2 } : { world: 'TANGLE', day: 2 };
  if (st.days === 2) return { world: 'SNAG', day: st.starved ? 0 : 1 };
  if (st.days === 1) return st.fed ? { world: 'LURE', day: 0 } : { world: 'SNAG', day: st.starved ? 0 : 1 };
  return { world: 'HAVEN', day: 0, note: 'HAVEN IS BEYOND THE LAST THREAD — SHE CANNOT FOLLOW' };
}

// The two clocks, side by side on the hull, ticked every shot.
export function clocksLine(st) {
  const wl = worldsLeft(st);
  if (st.won && st.days === 0) return '1 WORLD LEFT. 0 DAYS. HAVEN IS BEYOND THE LAST THREAD.';
  if (st.won) return `${wl} WORLD${wl === 1 ? '' : 'S'} LEFT. ${st.days} DAY${st.days === 1 ? '' : 'S'} TO SPARE. HAVEN IS BEYOND THE LAST THREAD.`;
  return `SHE HAS ${wl} WORLD${wl === 1 ? '' : 'S'} LEFT TO EAT. YOU HAVE ${st.days} DAY${st.days === 1 ? '' : 'S'}.`;
}

// The rescue window: MOTH's weaver joins only if you arrive at MOTH
// by DAY 1 — the win path arrives on DAY 1, exactly on time.
export function rescueWindowOpen(st) {
  return st.days >= 1;
}

// The web-dive ladder: one dive, at TANGLE on DAY 3 (RAVENOUS,
// step 3). Each PLUCK/CUT/SPIN pass through the strands: +2 SILK,
// −1 HULL. Three passes complete the dive: +6 SILK base, +2 from
// Rook's dive yield, −3 HULL on the plain win path.
export const DIVE_PASSES = 3;
export function diveYield(st) {
  const h = hungerStep(st);
  return { silk: 2 * h, hull: h };
}

export function flyLeg(st, legId) {
  const leg = LEGS.find((l) => l.id === legId);
  if (!leg || st.mode === 'dive' || st.mode === 'arrival' || st.mode === 'lost' || st.won || st.lost) {
    return { st, log: [], refused: true };
  }
  if (leg.from !== st.at) {
    return { st, log: [`THAT LEG IS NOT FROM HERE — YOU ARE AT ${st.at}.`], refused: true };
  }
  if (leg.feedOnly && !st.fed) {
    return { st, log: ['NO THREAD — FEED THE WIDOW.'], refused: true };
  }
  if ((leg.id === 'L6' || leg.id === 'L7') && st.starved) {
    return { st, log: ['LURE AND MOTH ARE STRANDED FOREVER.'], refused: true };
  }
  if (leg.id === 'L3' && st.fed) {
    return { st, log: ['SNAG IS GONE — SHE ATE IT.'], refused: true };
  }
  const cost = legCost(leg, st);
  if (st.fuel < cost) {
    const log = [`NOT ENOUGH FUEL for ${leg.to} (${cost}). FUEL ${st.fuel}.`];
    if (leg.to === 'HAVEN') {
      log.push('L4 (16) REFUSES — THE WIDOW EATS SNAG ON DAY 1 WITH YOU STILL ON IT.');
      return { st: { ...st, mode: 'lost', lost: true, days: 0, hunger: 4 }, log, refused: true };
    }
    return { st, log, refused: true };
  }
  const next = { ...st, fuel: st.fuel - cost, days: st.days - 1,
    sites: st.sites + 3, at: leg.to, leg: leg.n };
  next.hunger = hungerStep(next);
  const log = [`LEG ${leg.from} -> ${leg.to} — FUEL -${cost}. DAY ${next.days}.`];
  if (leg.to === 'HAVEN') {
    next.mode = 'arrival'; next.won = true;
    next.worlds = st.worlds + 1;
    if (st.starved) log.push('HAVEN REACHED — BUT LURE AND MOTH ARE STRANDED FOREVER.');
    else log.push('HAVEN IS HOME — BEYOND THE LAST THREAD.');
    if (st.fed) {
      log.push('LURE GOES DARK BEHIND YOU. SHE IS STILL HUNGRY.');
      log.push('MOTH STANDS — SHE SPARES THE WEAVER’S WORLD.');
    }
    if (st.rescued) log.push('SHE CAUGHT MY SHIP A HUNDRED YEARS AGO. CUT ME LOOSE.');
    if (next.fuel <= 8) log.push('HAVEN ON FUMES.');
  } else {
    next.worlds = st.worlds + 1;
    if (leg.to === 'LURE') {
      next.dewChart = true; next.sites += 1;
      log.push('THE DEWDROP CHART IS DONE — L6: 6 -> 4. THE TAUT LANE IS CHARTED.');
    }
    if (leg.to === 'MOTH') {
      if (rescueWindowOpen(next)) {
        next.crew = 5; next.rescued = true; next.hull = Math.min(100, next.hull + 2); next.sites += 1;
        log.push('THE COCOON-CITY IS LIT — TAMSIN VALE JOINS. CREW 4/6 -> 5/6. HULL +2.');
        log.push('SHE CAUGHT MY SHIP A HUNDRED YEARS AGO. CUT ME LOOSE.');
      } else {
        log.push('THE COCOON-CITY IS DARK — TOO LATE. NO WEAVER ABOARD.');
      }
    }
    if (leg.to === 'TANGLE') log.push('TANGLE AHEAD — DIVE THE WEB (D), THEN FEED HER (F) OR STARVE HER (X).');
    if (leg.to === 'DEW') log.push('DEW AHEAD — SCAN HERE (SPACE). IDA’S SCAN HALVES THE NEXT LEG.');
    if (leg.from === 'SPOOL' && next.days === 4) log.push('SPOOL GOES DARK BEHIND YOU. SHE EATS ONE WORLD A DAY.');
    if (leg.from === 'DEW' && next.days === 3) log.push('DEW GOES DARK BEHIND YOU.');
    if (leg.from === 'TANGLE' && next.days === 2) log.push('TANGLE GOES DARK BEHIND YOU.');
  }
  return { st: next, log, refused: false };
}

// Scan: at DEW it answers — a dewdrop lens, and the next leg costs
// half, repriced 12 -> 6 on the map. Anywhere else it finds nothing
// worth the next leg (at SPOOL: still wound silk, no answer).
export function scan(st) {
  if (st.mode === 'dive' || st.mode === 'arrival' || st.mode === 'lost' || st.won || st.lost) {
    return { st, log: [], found: false };
  }
  if (st.at === 'DEW' && !st.scanned) {
    return { st: { ...st, scanned: true, sites: st.sites + 1 },
      log: ['A DEWDROP LENS — THE NEXT LEG COSTS HALF.', 'L2: 12 -> 6. IDA’S SCAN.'],
      found: true };
  }
  if (st.at === 'SPOOL') {
    return { st, log: ['SCAN — NOTHING BUT WOUND SILK AT SPOOL.'], found: false };
  }
  return { st, log: [`SCAN AT ${st.at} — NO DEWDROP LENS HERE.`], found: false };
}

// WEB-DIVE: enter the web at TANGLE on DAY 3. One dive only — the
// heart-threads are spent after it.
export function dive(st) {
  if (st.mode === 'dive' || st.mode === 'arrival' || st.mode === 'lost' || st.won || st.lost) {
    return { st, log: [], ok: false };
  }
  if (st.dove) return { st, log: ['THE HEART-THREADS ARE SPENT — YOU ALREADY DOVE.'], ok: false };
  if (st.at !== 'TANGLE' || st.days !== 3) {
    return { st, log: ['NO HEART-THREADS HERE — ONLY AT TANGLE, DAY 3.'], ok: false };
  }
  const next = { ...st, mode: 'dive', silkAtDiveStart: st.silk };
  // diveStep is NOT reset on re-entry: exiting mid-dive and coming
  // back resumes the passes — otherwise silk could be farmed by
  // re-entering. The dive completes at 3 passes, once, ever.
  return { st: next, log: ['WEB-DIVE — BETWEEN THE STRANDS. PLUCK (P) TO HARVEST SILK.'], ok: true };
}

// One pass through the strands: PLUCK, CUT or SPIN. +2 SILK, −1 HULL.
// Three passes complete the dive and return to the map: Rook's dive
// yield (+2 SILK) lands on completion, the spun silk is taken aboard
// (THE SILK RUN starts), and the dive counts a site.
export function divePass(st, verb) {
  if (st.mode !== 'dive' || st.won || st.lost) {
    return { st, log: [], ok: false };
  }
  const next = { ...st, silk: st.silk + 2, hull: st.hull - 1, diveStep: st.diveStep + 1 };
  const log = [`${verb} — SILK +2 (${st.silk} -> ${next.silk}). TENSION CLIP — HULL ${st.hull} -> ${next.hull}.`];
  if (next.diveStep >= DIVE_PASSES) {
    next.mode = 'map'; next.dove = true; next.sites = st.sites + 1;
    next.silk = st.silk + 2 + 2; // Rook's dive yield: +2 SILK on completion
    next.silkRun = true;
    log.push(`WEB-DIVE DONE — SILK ${st.silkAtDiveStart} -> ${next.silk} (+${next.silk - st.silkAtDiveStart}). ROOK’S YIELD. SPUN SILK ABOARD.`);
  }
  return { st: next, log, ok: true };
}

// FEED: spend 4 SILK to feed the Widow at TANGLE — she devours SNAG
// on the spot, and spins leg L5 TANGLE→LURE on the map: LURE + MOTH
// join the road. AND the feed moves the clock: her hunger jumps a
// step — she eats an extra world, LURE, on DAY 0.
export function feed(st) {
  if (st.mode === 'dive' || st.mode === 'arrival' || st.mode === 'lost' || st.won || st.lost) {
    return { st, log: [], ok: false };
  }
  if (st.at !== 'TANGLE') return { st, log: ['NOTHING TO FEED HERE — THE WIDOW IS AT TANGLE.'], ok: false };
  if (st.fed) return { st, log: ['SHE IS ALREADY FED — THE FAR SIDE IS OPEN.'], ok: false };
  if (st.starved) return { st, log: ['YOU STARVED HER — THE FAR SIDE IS STRANDED.'], ok: false };
  if (st.silk < 4) return { st, log: [`NOT ENOUGH SILK TO FEED (4). SILK ${st.silk} — DIVE FIRST.`], ok: false };
  const next = { ...st, fed: true, silk: st.silk - 4, sites: st.sites + 1 };
  next.hunger = hungerStep(next);
  return { st: next,
    log: [`YOU FEED ME, I SPIN FOR YOU. THAT IS THE BARGAIN.`,
      `THE FEED — SILK ${st.silk} -> ${next.silk} (-4). L5 OPENS.`,
      'SHE TAKES SNAG NOW. THE ROAD HOME IS THE FAR SIDE.'],
    ok: true };
}

// STARVE: starve her instead — spend 2 SILK to cut the feeding
// thread, +8 FUEL now, but the pair is STRANDED forever, HULL −2
// (Bram's web-bracing halves the −4 backlash), and her hunger drops
// a step and FREEZES — the ladder does not rise again — so the eating
// schedule slows and the main road L3 + L4 stays open.
export function starve(st) {
  if (st.mode === 'dive' || st.mode === 'arrival' || st.mode === 'lost' || st.won || st.lost) {
    return { st, log: [], ok: false };
  }
  if (st.at !== 'TANGLE') return { st, log: ['NOTHING TO STARVE HERE — THE WIDOW IS AT TANGLE.'], ok: false };
  if (st.starved) return { st, log: ['SHE IS ALREADY STARVED — THE FAR SIDE IS STRANDED.'], ok: false };
  if (st.fed) return { st, log: ['SHE IS ALREADY FED — THE FAR SIDE IS OPEN.'], ok: false };
  if (st.silk < 2) return { st, log: [`NOT ENOUGH SILK TO STARVE (2). SILK ${st.silk}.`], ok: false };
  const next = { ...st, starved: true, silk: st.silk - 2, fuel: st.fuel + 8,
    hull: st.hull - 2, sites: st.sites + 1, hungerFrozen: true, frozenHunger: 2 };
  next.hunger = hungerStep(next);
  return { st: next,
    log: [`SO. YOU STARVE ME. THE WEB WILL REMEMBER THAT TOO.`,
      `THE FEEDING THREAD IS CUT — FUEL +8 (${st.fuel} -> ${next.fuel}). SILK ${st.silk} -> ${next.silk}.`,
      'LURE AND MOTH ARE STRANDED FOREVER.',
      `STARVE BACKLASH — HULL ${st.hull} -> ${next.hull} (-2, BRAM’S WEB-BRACING). HER HUNGER FREEZES.`],
    ok: true };
}

// Shot states: each is START played forward by the moves its log
// describes. `ship` places SV SPINDLE.
export function stateFor(shot) {
  if (shot === 1) return { ...START, shot: 1, mode: 'map',
    ship: { x: 150, y: 420, angle: 0.35 },
    log: [
      'LITTLE FLY, LITTLE FLY. THE WEB IS HUNGRY.',
      'SHE EATS ONE WORLD A DAY. FLY FASTER THAN HER.',
    ]};
  if (shot === 2) return { // L1 flown (10): FUEL 51 -> 41, DAYS 5 -> 4, HUNGER PECKISH -> HUNGRY, SITES 0 -> 3
    // Scan at DEW: L2 12 -> 6, SITES 3 -> 4.
    // She eats SPOOL behind you (logged).
    ...START, shot: 2, mode: 'map', at: 'DEW', leg: 1, fuel: 41, days: 4,
    hunger: 2, worlds: 1, sites: 4,
    scanned: true,
    ship: { x: 420, y: 545, angle: 0.2 },
    log: [
      'I SMELL YOUR SILK, LITTLE SPINDLE. COME CLOSER.',
      'A DEWDROP LENS — THE NEXT LEG COSTS HALF. L2: 12 -> 6.',
      'SPOOL GOES DARK BEHIND YOU. SHE EATS ONE WORLD A DAY.',
    ]};
  if (shot === 3) return { // L2 scan-halved (6): FUEL 41 -> 35, DAYS 4 -> 3, HUNGER HUNGRY -> RAVENOUS, SITES 4 -> 7
    // WEB-DIVE (in motion): SILK 2 -> 10 (+8: +6 base +2 Rook), HULL 96 -> 93 (-3), SITES 7 -> 8.
    // FEED the Widow (4 SILK): SILK 10 -> 6, L5 OPENS, SITES 8 -> 9.
    // She takes SNAG on the spot (logged). She also eats DEW behind you (logged).
    ...START, shot: 3, mode: 'dive', at: 'TANGLE', leg: 2, fuel: 35, days: 3,
    hunger: 4, worlds: 2, sites: 9, silk: 6, hull: 93,
    scanned: true, dove: true, diveStep: 3, fed: true, silkRun: true,
    ship: { x: 400, y: 380, angle: 0.3 },
    log: [
      'YOU FEED ME, I SPIN FOR YOU. THAT IS THE BARGAIN.',
      'WEB-DIVE — SILK +8 (2 -> 10). TENSION CLIP — HULL 96 -> 93.',
      'THE FEED — SILK 10 -> 6. L5 OPENS. SNAG GOES DARK.',
      'DEW GOES DARK BEHIND YOU.',
    ]};
  // Arrival: L5 (8): FUEL 35 -> 27, DAYS 3 -> 2, SITES 9 -> 12.
  // At LURE: THE DEWDROP CHART completes — L6 6 -> 4, SITES 12 -> 13.
  // L6 charted (4): FUEL 27 -> 23, DAYS 2 -> 1, SITES 13 -> 16.
  // At MOTH, inside the rescue window (DAY 1): CREW 4 -> 5, HULL 93 -> 95 (+2), SITES 16 -> 17.
  // L7 silk-run (9): FUEL 23 -> 14, DAYS 1 -> 0, SITES 17 -> 20. WON.
  // She eats LURE on DAY 0 — the feed's extra world. MOTH STANDS.
  return { ...START, shot: 4, mode: 'arrival', at: 'HAVEN', leg: 7, fuel: 14, days: 0,
    hunger: 4, worlds: 5, sites: 20, silk: 6, hull: 95, crew: 5,
    scanned: true, dove: true, diveStep: 3, fed: true, silkRun: true,
    dewChart: true, rescued: true,
    won: true,
    ship: { x: 880, y: 540, angle: -0.4 },
    log: [
      'FLY, LITTLE SPINDLE. THE WEB REMEMBERS KIND HANDS.',
      'SHE TAKES SNAG NOW. THE ROAD HOME IS THE FAR SIDE.',
      'LURE GOES DARK BEHIND YOU. SHE IS STILL HUNGRY.',
      'HAVEN IS HOME — BEYOND THE LAST THREAD.',
      'SHE CAUGHT MY SHIP A HUNDRED YEARS AGO. CUT ME LOOSE.',
    ]};
}
