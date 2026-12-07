// THE WEB ROAD — canvas renderer. One 1280x720 frame per shot,
// drawn from the reconciled state in state.js, so the four screenshots
// agree. Golden silk + ivory dewdrop worlds + a crimson Widow on deep
// violet-black space — bright and legible, a place in one frame, not a
// chart. No panel, no table, no ledger anywhere: the 8 systems live in
// the thin top strip, the costs live ON the threads, the feed/starve
// prices live at the fork node, contracts are tags at the worlds, the
// log is bare lines on the map, and the pinch is printed on the hull.
//
// 3D PRESENTATION: the map is a tilted web plane in depth — worlds are
// shaded spheres with lit faces toward the Widow and shadow faces
// away, silk threads are depth-sorted (near threads thick and bright,
// far threads thin and dim), the Widow has volume (a body you can see
// around, not a flat icon), and the starfield has three parallax
// layers. No library, no network: plain canvas, the way the prior
// entries built their depth.
import { WORLDS, WIDOW, FORK, CONTRACTS, STRUCK_ARC, ARCS, arcMid, arcPrice, arcFlown, arcLocked, arcDead, worldPos } from './web.js';
import { WIDOW_GEOM } from './widow.js';
import { DIVE, TENSION_GAUGE, DIVE_LADDER, tensionLabel } from './dive.js';
import { LEGS, legCost, pinchLine, clocksLine, nextMeal, hungerName } from './state.js';

export const W = 1280, H = 720;
const FONT = '"ui-monospace", Menlo, Consolas, monospace';
const SERIF = 'Georgia, "Times New Roman", serif';
const ICE = '#fff3e0', GOLD = '#ffcf7a', CRIMSON = '#e84a6a', WIDOW_RED = '#b02040', PALE = '#e8c8b0';
const CREAM = '#ffe8c8', VIOLET = '#b48ae0', GREEN = '#7fe08a';

// Deterministic stars in three parallax layers: the same sky every run.
function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const stars = (() => {
  const rnd = mulberry32(20261207);
  const out = [];
  for (let i = 0; i < 260; i++) {
    const layer = i % 3; // 0 far, 1 mid, 2 near
    out.push({ x: rnd() * W, y: 50 + rnd() * (H - 50),
      r: layer === 0 ? rnd() * 0.8 + 0.3 : layer === 1 ? rnd() * 1.2 + 0.5 : rnd() * 1.8 + 0.8,
      a: layer === 0 ? 0.2 + rnd() * 0.3 : layer === 1 ? 0.35 + rnd() * 0.35 : 0.5 + rnd() * 0.5,
      layer });
  }
  return out;
})();

function text(ctx, s, x, y, size = 13, color = ICE, bold = false, align = 'left', font = FONT) {
  ctx.font = `${bold ? '700 ' : ''}${size}px ${font}`;
  ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = 'alphabetic';
  ctx.fillText(s, x, y);
}
function shadowText(ctx, s, x, y, size, color, bold, align, font) {
  ctx.save();
  ctx.shadowColor = 'rgba(6,3,14,0.9)'; ctx.shadowBlur = 5; ctx.shadowOffsetY = 1;
  text(ctx, s, x, y, size, color, bold, align, font);
  ctx.restore();
}
function wrapLines(ctx, s, maxW, size) {
  ctx.font = `${size}px ${FONT}`;
  const words = s.split(' '); const out = []; let line = '';
  for (const wd of words) {
    const t = line ? line + ' ' + wd : wd;
    if (ctx.measureText(t).width > maxW && line) { out.push(line); line = wd; }
    else line = t;
  }
  if (line) out.push(line);
  return out;
}
function pill(ctx, x, y, w, h, fill) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 8);
  ctx.fill();
}

function bg(ctx, deep = false) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  if (deep) { g.addColorStop(0, '#1c0a2e'); g.addColorStop(0.6, '#120718'); g.addColorStop(1, '#07030d'); }
  else { g.addColorStop(0, '#22103a'); g.addColorStop(0.55, '#170a28'); g.addColorStop(1, '#090412'); }
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  // the Widow's warm gold glow at the web's heart
  const wg = ctx.createRadialGradient(WIDOW.x, WIDOW.y, 20, WIDOW.x, WIDOW.y, 420);
  wg.addColorStop(0, 'rgba(255,207,122,0.10)');
  wg.addColorStop(0.5, 'rgba(184,74,106,0.06)');
  wg.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = wg; ctx.fillRect(WIDOW.x - 420, WIDOW.y - 420, 840, 840);
  for (const s of stars) {
    ctx.globalAlpha = s.a; ctx.fillStyle = '#ffffff';
    ctx.fillRect(s.x, s.y, s.r, s.r);
  }
  ctx.globalAlpha = 1;
}

// The thin top strip: all 8 systems, values changing across shots.
function hudStrip(ctx, st) {
  ctx.fillStyle = 'rgba(14,7,26,0.94)'; ctx.fillRect(0, 0, W, 46);
  ctx.fillStyle = 'rgba(255,207,122,0.6)'; ctx.fillRect(0, 46, W, 1);
  text(ctx, 'CAPT. MARA VOSS · SV SPINDLE', 16, 29, 12, VIOLET, true);
  const figs = `FUEL ${st.fuel}/${st.fuelMax} · SILK ${st.silk}/${st.silkMax} · CREW ${st.crew}/${st.crewMax} · HULL ${st.hull}% · DAYS ${st.days} · WORLDS ${st.worlds}/${st.worldsMax} · HUNGER ${st.hunger} ${hungerName(st.hunger)} · SITES ${st.sites}/${st.sitesMax}`;
  text(ctx, figs, W - 16, 29, 11, GOLD, true, 'right');
}

function titleBlock(ctx) {
  const g = ctx.createLinearGradient(700, 60, 1264, 60);
  g.addColorStop(0, '#ffcf7a'); g.addColorStop(1, '#e8a83a');
  ctx.fillStyle = g;
  ctx.font = '700 46px ' + SERIF; ctx.textAlign = 'right'; ctx.textBaseline = 'alphabetic';
  ctx.fillText('THE WEB ROAD', 1264, 104);
  text(ctx, 'THE WIDOW’S WEB', 1264, 130, 15, VIOLET, true, 'right');
}

// The frame label sits top-center-left, clear of the Widow (center)
// and the title (upper-right).
function frameLabel(ctx, s) {
  ctx.font = `700 13px ${FONT}`;
  const w = ctx.measureText(s).width + 20;
  pill(ctx, 440, 68, w, 24, 'rgba(14,9,26,0.85)');
  ctx.strokeStyle = 'rgba(255,207,122,0.5)'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.roundRect(440, 68, w, 24, 8); ctx.stroke();
  text(ctx, s, 450, 85, 13, ICE, true);
}

// THE WIDOW: a giant crimson spider at the web's heart — a calm ancient
// weaver, ≥120 px wide, impossible to miss at thumbnail. Eight calm
// eyes, a weaver's hands, warm gold light on crimson silk — NEVER
// horror: no fangs, no blood, no skulls, no venom. Her body has volume:
// a shaded abdomen you can see around, a lit face toward her own glow.
function drawWidow(ctx) {
  const { x, y, bodyRx, bodyRy, legs, eyes } = WIDOW_GEOM;
  // warm gold glow
  const glow = ctx.createRadialGradient(x, y, 20, x, y, 260);
  glow.addColorStop(0, 'rgba(255,207,122,0.35)');
  glow.addColorStop(0.45, 'rgba(232,74,106,0.14)');
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow; ctx.fillRect(x - 260, y - 260, 520, 520);
  // legs first (behind the body): tapered curves, gold-tipped feet on threads
  for (const leg of legs) {
    const [p0, p1, p2] = leg;
    ctx.save();
    ctx.strokeStyle = 'rgba(60,10,24,0.9)'; ctx.lineWidth = 9; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x + p0[0] + 4, y + p0[1] + 6);
    ctx.quadraticCurveTo(x + p1[0] + 4, y + p1[1] + 6, x + p2[0] + 4, y + p2[1] + 6); ctx.stroke();
    ctx.strokeStyle = WIDOW_RED; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(x + p0[0], y + p0[1]);
    ctx.quadraticCurveTo(x + p1[0], y + p1[1], x + p2[0], y + p2[1]); ctx.stroke();
    ctx.strokeStyle = GOLD; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(x + (p1[0] + p2[0]) / 2, y + (p1[1] + p2[1]) / 2);
    ctx.lineTo(x + p2[0], y + p2[1]); ctx.stroke();
    ctx.fillStyle = GOLD;
    ctx.beginPath(); ctx.arc(x + p2[0], y + p2[1], 3.5, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  // abdomen: shaded crimson sphere with a gold-lit crown
  ctx.save();
  const ab = ctx.createRadialGradient(x - 30, y - 26, 8, x, y + 8, bodyRx);
  ab.addColorStop(0, '#e84a6a'); ab.addColorStop(0.45, WIDOW_RED); ab.addColorStop(1, '#5d0e22');
  ctx.fillStyle = ab;
  ctx.beginPath(); ctx.ellipse(x, y + 8, bodyRx, bodyRy, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(255,207,122,0.7)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.ellipse(x, y + 8, bodyRx, bodyRy, 0, 0, Math.PI * 2); ctx.stroke();
  // silk markings on the abdomen: woven gold chevrons, a weaver's pattern
  ctx.strokeStyle = 'rgba(255,207,122,0.75)'; ctx.lineWidth = 2;
  for (const dy of [-8, 8, 24]) {
    ctx.beginPath();
    ctx.moveTo(x - 52, y + dy); ctx.quadraticCurveTo(x, y + dy - 12, x + 52, y + dy);
    ctx.stroke();
  }
  // cephalothorax (head): smaller, forward and up
  const hd = ctx.createRadialGradient(x - 12, y - 52, 4, x, y - 42, 34);
  hd.addColorStop(0, '#d83a5c'); hd.addColorStop(1, '#7a1228');
  ctx.fillStyle = hd;
  ctx.beginPath(); ctx.ellipse(x, y - 42, 34, 26, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(255,207,122,0.6)'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.ellipse(x, y - 42, 34, 26, 0, 0, Math.PI * 2); ctx.stroke();
  // eight calm eyes: small gold dots, two rows — watchful, not menacing
  for (const [ex, ey] of eyes) {
    ctx.fillStyle = '#ffe8a8';
    ctx.beginPath(); ctx.arc(x + ex, y + ey, 3, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#3a0a18';
    ctx.beginPath(); ctx.arc(x + ex, y + ey, 1.4, 0, Math.PI * 2); ctx.fill();
  }
  // a weaver's hands: two small pedipalps holding a golden thread
  ctx.strokeStyle = WIDOW_RED; ctx.lineWidth = 4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x - 20, y - 22); ctx.quadraticCurveTo(x - 34, y - 6, x - 30, y + 8); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + 20, y - 22); ctx.quadraticCurveTo(x + 34, y - 6, x + 30, y + 8); ctx.stroke();
  ctx.strokeStyle = GOLD; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(x - 30, y + 8); ctx.quadraticCurveTo(x, y + 22, x + 30, y + 8); ctx.stroke();
  ctx.restore();
  shadowText(ctx, 'THE WIDOW', x, y + bodyRy + 34, 14, ICE, true, 'center');
  text(ctx, 'SHE EATS ONE WORLD A DAY', x, y + bodyRy + 50, 10, VIOLET, false, 'center');
}

// The web itself: radial threads from the Widow to every world plus
// concentric rings, squashed vertically — the tilted web plane in
// depth. Faint, so the priced legs stay crisp against the glow.
function drawWebPlane(ctx) {
  ctx.save();
  ctx.strokeStyle = 'rgba(255,207,122,0.22)'; ctx.lineWidth = 1;
  for (const name of Object.keys(WORLDS)) {
    const w = WORLDS[name];
    ctx.beginPath(); ctx.moveTo(WIDOW.x, WIDOW.y); ctx.lineTo(w.x, w.y); ctx.stroke();
  }
  for (const rx of [140, 240, 340, 440]) {
    ctx.beginPath(); ctx.ellipse(WIDOW.x, WIDOW.y, rx, rx * 0.55, 0, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.restore();
}

// One world: a BIG bright disc with a bold fill and a distinct
// signature, never a dark dot. The lit face is toward the Widow; the
// shadow face is away. Unreachable pair worlds are dimmed and dashed;
// stranded ones are greyed and struck; a lit pair glows gold; a
// swallowed world is dark and struck; LURE dims on DAY 0.
function drawWorld(ctx, name, st, big = false) {
  const pos = worldPos(name, st);
  const w = WORLDS[name];
  const x = pos.x, y = pos.y, r = big ? w.r + 32 : w.r;
  const stranded = !!pos.stranded, unreachable = !!pos.unreachable, lit = !!pos.lit;
  const swallowed = !!pos.swallowed || name === 'GOSSAMER';
  const dimmed = !!pos.dimmed;
  ctx.save();
  // depth shadow: a soft ellipse under the sphere, offset down-right
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath(); ctx.ellipse(x + 6, y + r * 0.85, r * 0.9, r * 0.28, 0, 0, Math.PI * 2); ctx.fill();
  if (unreachable) ctx.globalAlpha = 0.5;
  if (stranded || swallowed || dimmed) ctx.globalAlpha = 0.55;
  const hg = ctx.createRadialGradient(x, y, r * 0.4, x, y, r * 2.2);
  hg.addColorStop(0, lit ? 'rgba(255,207,122,0.4)' : name === 'MOTH' ? 'rgba(255,179,71,0.35)' : name === 'HAVEN' ? 'rgba(255,216,138,0.3)' : 'rgba(255,207,122,0.16)');
  hg.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = hg; ctx.fillRect(x - r * 2.2, y - r * 2.2, r * 4.4, r * 4.4);
  // lit face toward the Widow, shadow face away
  const dx = WIDOW.x - x, dy = WIDOW.y - y;
  const dl = Math.hypot(dx, dy) || 1;
  const lx = dx / dl, ly = dy / dl;
  const g = ctx.createRadialGradient(x + lx * r * 0.35, y + ly * r * 0.35, r * 0.1, x, y, r);
  if (stranded || swallowed || dimmed) { g.addColorStop(0, '#6d6a72'); g.addColorStop(1, '#3a3742'); }
  else {
    g.addColorStop(0, '#ffffff'); g.addColorStop(0.25, w.fill); g.addColorStop(1, w.ring);
  }
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = stranded || swallowed || dimmed ? 'rgba(139,140,152,0.7)' : lit ? GOLD : w.ring;
  ctx.lineWidth = lit ? 3 : 2;
  if (unreachable) ctx.setLineDash([6, 5]);
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke();
  ctx.setLineDash([]);
  if (!stranded && !swallowed && !dimmed) drawSignature(ctx, name, x, y, r, st, pos);
  if (stranded || swallowed || dimmed) {
    ctx.strokeStyle = 'rgba(255,243,224,0.85)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x - r - 8, y + r + 6); ctx.lineTo(x + r + 8, y - r - 6); ctx.stroke();
  }
  ctx.restore();
  const labelColor = stranded || swallowed || dimmed ? '#8b8a98' : unreachable ? '#9a8a9a' : lit ? GOLD : ICE;
  const ly2 = y + r + 18;
  shadowText(ctx, w.label, x, ly2, 13, labelColor, true, 'center');
  let sub = w.sub;
  if (stranded) sub = 'STRANDED FOREVER';
  else if (swallowed) sub = 'SWALLOWED';
  else if (dimmed) sub = 'EATEN ON DAY 0';
  else if (unreachable && name === 'LURE') sub = 'NO THREAD — FEED THE WIDOW';
  else if (pos.rescued) sub = 'TAMSIN CAME ABOARD';
  text(ctx, sub, x, ly2 + 13, 9, stranded || swallowed || dimmed ? CRIMSON : unreachable ? '#9a8a9a' : '#d8a86a', false, 'center');
}

// Each world's distinct signature, drawn on the disc.
function drawSignature(ctx, name, x, y, r, st, pos) {
  if (name === 'SPOOL') {
    // wound silk: concentric arcs
    ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 2;
    for (const rr of [0.3, 0.55, 0.8]) {
      ctx.beginPath(); ctx.arc(x, y, r * rr, 0.4, Math.PI * 1.7); ctx.stroke();
    }
    ctx.strokeStyle = GOLD; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(x, y, r * 0.42, 0.4, Math.PI * 1.7); ctx.stroke();
  } else if (name === 'DEW') {
    // glistening dew: white sparkle drops + one big dew highlight
    ctx.fillStyle = '#ffffff';
    for (const [fx, fy, fr] of [[-0.4, -0.3, 3], [0.2, -0.45, 2.5], [0.45, 0.1, 3], [-0.1, 0.35, 2.5], [0.3, 0.4, 2]]) {
      ctx.beginPath(); ctx.arc(x + fx * r, y + fy * r, fr, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.beginPath(); ctx.ellipse(x - r * 0.3, y - r * 0.35, r * 0.35, r * 0.2, -0.5, 0, Math.PI * 2); ctx.fill();
  } else if (name === 'TANGLE') {
    // crossed threads: a knot of gold lines
    ctx.strokeStyle = GOLD; ctx.lineWidth = 2; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x - r * 0.6, y - r * 0.5); ctx.lineTo(x + r * 0.6, y + r * 0.5);
    ctx.moveTo(x + r * 0.6, y - r * 0.5); ctx.lineTo(x - r * 0.6, y + r * 0.5);
    ctx.moveTo(x - r * 0.7, y); ctx.lineTo(x + r * 0.7, y);
    ctx.moveTo(x, y - r * 0.7); ctx.lineTo(x, y + r * 0.7);
    ctx.stroke();
    ctx.fillStyle = '#fff3e0';
    ctx.beginPath(); ctx.arc(x, y, 4, 0, Math.PI * 2); ctx.fill();
  } else if (name === 'SNAG') {
    // torn edge: a jagged dark tear across the disc
    ctx.fillStyle = 'rgba(60,40,20,0.85)';
    ctx.beginPath();
    ctx.moveTo(x - r * 0.7, y - r * 0.2);
    ctx.lineTo(x - r * 0.2, y - r * 0.5); ctx.lineTo(x + r * 0.1, y - r * 0.1);
    ctx.lineTo(x + r * 0.5, y - r * 0.45); ctx.lineTo(x + r * 0.7, y - r * 0.1);
    ctx.lineTo(x + r * 0.7, y + r * 0.3); ctx.lineTo(x - r * 0.7, y + r * 0.3);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = GOLD; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(x - r * 0.6, y + r * 0.5); ctx.lineTo(x + r * 0.6, y + r * 0.5); ctx.stroke();
  } else if (name === 'LURE') {
    // glowing lure: a bright orb with a halo ring
    ctx.fillStyle = '#fff8d8';
    ctx.beginPath(); ctx.arc(x, y, r * 0.4, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255,248,216,0.9)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(x, y, r * 0.7, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.beginPath(); ctx.arc(x - r * 0.15, y - r * 0.15, r * 0.14, 0, Math.PI * 2); ctx.fill();
  } else if (name === 'MOTH') {
    // the cocoon-city: gold firefly-light spilling from a ringed
    // harbor-city with streets — a place, not a color note
    ctx.fillStyle = '#fff3d0';
    for (const [fx, fy, fr] of [[-0.4, -0.3, 2.5], [0.2, -0.45, 2], [0.45, 0.1, 2.5], [-0.1, 0.35, 2], [0.3, 0.4, 1.8], [0, -0.1, 2.2]]) {
      ctx.beginPath(); ctx.arc(x + fx * r, y + fy * r, fr, 0, Math.PI * 2); ctx.fill();
    }
    ctx.strokeStyle = 'rgba(255,243,208,0.8)'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(x - r * 0.5, y); ctx.lineTo(x + r * 0.5, y - r * 0.1); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x, y - r * 0.5); ctx.lineTo(x + r * 0.1, y + r * 0.5); ctx.stroke();
    ctx.strokeStyle = GOLD; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(x, y, r * 1.25, r * 0.35, -0.15, 0, Math.PI * 2); ctx.stroke();
    // moth wings: two pale arcs above the city
    ctx.strokeStyle = 'rgba(255,243,224,0.7)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(x - r * 0.4, y - r * 0.75, r * 0.5, r * 0.28, -0.4, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(x + r * 0.4, y - r * 0.75, r * 0.5, r * 0.28, 0.4, 0, Math.PI * 2); ctx.stroke();
  } else if (name === 'HAVEN') {
    // the gold meadow: soft meadow dots and grass strokes in gold-green
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    for (const [fx, fy, fr] of [[-0.3, 0.3, 2.5], [0.1, 0.45, 2], [0.4, 0.2, 2.5], [-0.45, -0.1, 2]]) {
      ctx.beginPath(); ctx.arc(x + fx * r, y + fy * r, fr, 0, Math.PI * 2); ctx.fill();
    }
    ctx.strokeStyle = 'rgba(120,160,60,0.7)'; ctx.lineWidth = 1.5;
    for (const [fx, fy] of [[-0.5, -0.3], [-0.2, -0.5], [0.3, -0.4], [0.5, 0.0], [-0.1, 0.1]]) {
      ctx.beginPath();
      ctx.moveTo(x + fx * r, y + fy * r); ctx.lineTo(x + fx * r - 3, y + fy * r - 8);
      ctx.moveTo(x + fx * r, y + fy * r); ctx.lineTo(x + fx * r + 3, y + fy * r - 8);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(255,232,168,0.8)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(x, y, r * 0.8, r * 0.3, 0.1, 0, Math.PI * 2); ctx.stroke();
  }
}

// The priced threads: quadratic curves with the price printed ON the
// thread. Depth-sorted: near threads (low on the frame) are thicker
// and brighter; far threads are thin and dim. Flown threads are solid
// bright gold; locked ones are dashed grey; dead ones are struck.
function drawArcs(ctx, st) {
  for (const arc of ARCS) {
    const a = WORLDS[arc.from], b = WORLDS[arc.to];
    const { cost, base, repriced } = arcPrice(arc, st);
    const flown = arcFlown(arc, st);
    const locked = arcLocked(arc, st);
    const dead = arcDead(arc, st);
    const mid = arcMid(arc);
    const depth = Math.max(0, Math.min(1, (mid.y - 150) / 400)); // near = low on frame
    const w = 1.5 + depth * 2 + (flown ? 1 : 0);
    ctx.save();
    if (locked) ctx.setLineDash([6, 5]);
    ctx.strokeStyle = dead ? 'rgba(139,140,152,0.5)' : locked ? 'rgba(154,138,154,0.55)' : flown ? GOLD : `rgba(255,207,122,${0.55 + depth * 0.35})`;
    ctx.lineWidth = w; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(a.x, a.y);
    ctx.quadraticCurveTo(arc.c[0], arc.c[1], b.x, b.y);
    ctx.stroke();
    ctx.setLineDash([]);
    if (dead) {
      ctx.strokeStyle = 'rgba(255,243,224,0.85)'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(mid.x - 16, mid.y + 9); ctx.lineTo(mid.x + 16, mid.y - 9); ctx.stroke();
    }
    // the price, on the thread
    const label = repriced ? `${base} → ${cost}` : `${cost}`;
    shadowText(ctx, label, mid.x, mid.y - 8, repriced ? 13 : 12, dead ? '#8b8a98' : locked ? '#9a8a9a' : repriced ? GREEN : ICE, repriced, 'center');
    ctx.restore();
  }
  // GOSSAMER's dead thread, struck through from shot 1
  const fa = WORLDS[STRUCK_ARC.from], fb = WORLDS[STRUCK_ARC.to];
  ctx.save();
  ctx.setLineDash([7, 7]);
  ctx.strokeStyle = 'rgba(139,140,152,0.45)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(fa.x, fa.y);
  ctx.quadraticCurveTo(STRUCK_ARC.c[0], STRUCK_ARC.c[1], fb.x, fb.y);
  ctx.stroke();
  ctx.restore();
  const fm = { x: 0.25 * fa.x + 0.5 * STRUCK_ARC.c[0] + 0.25 * fb.x, y: 0.25 * fa.y + 0.5 * STRUCK_ARC.c[1] + 0.25 * fb.y };
  ctx.strokeStyle = 'rgba(232,74,106,0.9)'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.moveTo(fm.x - 18, fm.y + 10); ctx.lineTo(fm.x + 18, fm.y - 10); ctx.stroke();
}

// THE FORK at TANGLE — the feed/starve choice, priced on the map,
// with BOTH branch futures printed side by side under the node and
// the far-road sum. After the fork resolves, the block names the
// outcome instead.
function drawFork(ctx, st) {
  const f = FORK;
  const cx = 520, y0 = 382;
  if (!st.fed && !st.starved) {
    shadowText(ctx, 'FEED HER 4 SILK — SHE SPINS THE FAR SIDE', cx, y0, 12, GOLD, true, 'center');
    shadowText(ctx, 'STARVE HER 2 SILK — +8 FUEL, STRANDS THE FAR SIDE', cx, y0 + 16, 11, CRIMSON, true, 'center');
    shadowText(ctx, 'FEED: HUNGER +1 · SNAG GOES DARK NOW · FAR SIDE OPENS · 47 TO HAVEN', cx, y0 + 32, 10, ICE, true, 'center');
    shadowText(ctx, 'STARVE: HUNGER −1 · FAR SIDE STRANDS · +8 FUEL NOW · 52 TO HAVEN', cx, y0 + 47, 10, ICE, true, 'center');
    shadowText(ctx, 'THE FAR SIDE: 10 + 12 + 8 + 6 + 11 = 47 — CLOSED UNTIL SHE SPINS IT', cx, y0 + 62, 10, VIOLET, true, 'center');
  } else if (st.fed) {
    shadowText(ctx, 'SHE SPUN THE FAR SIDE — L5 OPEN', cx, y0 + 16, 12, GREEN, true, 'center');
    shadowText(ctx, 'SNAG IS GONE — SHE ATE IT', cx, y0 + 32, 11, CRIMSON, true, 'center');
    shadowText(ctx, 'THE FAR SIDE: 10 + 12 + 8 + 6 + 11 = 47 — OPEN', cx, y0 + 47, 10, VIOLET, true, 'center');
  } else {
    shadowText(ctx, 'SHE IS STARVED — THE FAR SIDE IS STRANDED', cx, y0 + 16, 12, CRIMSON, true, 'center');
    shadowText(ctx, 'THE MAIN ROAD: 10 + 12 + 14 + 16 = 52 — FUEL +8', cx, y0 + 32, 10, VIOLET, true, 'center');
  }
  // the fork marker: a gold ring at TANGLE while the choice is open
  if (!st.fed && !st.starved) {
    ctx.save();
    ctx.strokeStyle = 'rgba(255,207,122,0.8)'; ctx.lineWidth = 2; ctx.setLineDash([4, 4]);
    ctx.beginPath(); ctx.arc(f.x, f.y, f.r + 12, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }
}

// The three contracts, as tags at the worlds — never a panel.
function drawContracts(ctx, st) {
  // RESCUE TAMSIN VALE at MOTH — +52/+65 so the tag clears the world's sub-label at +31
  const m = WORLDS.MOTH;
  shadowText(ctx, CONTRACTS.RESCUE.lines[0], m.x, m.y + m.r + 52, 10, GOLD, true, 'center');
  text(ctx, CONTRACTS.RESCUE.lines[1], m.x, m.y + m.r + 65, 9, st.rescued ? GREEN : '#d8a86a', false, 'center');
  // THE DEWDROP CHART at LURE — +52 so the tag clears the world's sub-label at +31
  const l = WORLDS.LURE;
  shadowText(ctx, CONTRACTS.DEW_CHART.lines[0], l.x, l.y + l.r + 52, 10, st.dewChart ? GREEN : GOLD, true, 'center');
  // THE SILK RUN at TANGLE — under the fork block, below TANGLE's label
  const t = WORLDS.TANGLE;
  shadowText(ctx, CONTRACTS.SILK_RUN.lines[0], t.x, t.y + t.r + 52, 10, st.silkRun ? GREEN : GOLD, true, 'center');
}

// The next meal: a creaking thread from the Widow to the next world
// she will eat, with a NEXT tag — the deadline moves in front of the
// player's eyes, not just in a ladder.
function drawNextMeal(ctx, st) {
  if (st.won || st.mode === 'dive') return;
  const meal = nextMeal(st);
  const w = WORLDS[meal.world];
  if (!w || meal.world === 'HAVEN') return;
  ctx.save();
  ctx.strokeStyle = 'rgba(255,207,122,0.55)'; ctx.lineWidth = 1.5; ctx.setLineDash([3, 5]);
  ctx.beginPath(); ctx.moveTo(WIDOW.x, WIDOW.y + 20); ctx.lineTo(w.x, w.y - w.r - 6); ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();
  const label = `NEXT — SHE EATS ${meal.world} ON DAY ${meal.day}`;
  ctx.font = `700 11px ${FONT}`;
  const lw = ctx.measureText(label).width + 16;
  let lx = Math.max(8, Math.min(W - lw - 8, w.x - lw / 2));
  const py = w.y - w.r - 30;
  // The fork block sits centered under the Widow (x ~300-740, y ~375-452).
  // A NEXT pill centred on DEW strikes straight through its far-side sum
  // line — slide the pill clear of the fork text instead: left-side meals
  // go left of it (right edge 230, clear of DEW's scan rings), right-side
  // meals go right of it (left edge 756, clear of the L4 thread).
  if (lx < 740 && lx + lw > 300 && py < 452 && py + 20 > 375) {
    lx = w.x < 520 ? 230 - lw : 756;
  }
  pill(ctx, lx, py, lw, 20, 'rgba(14,9,26,0.9)');
  ctx.strokeStyle = 'rgba(232,74,106,0.7)'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.roundRect(lx, py, lw, 20, 8); ctx.stroke();
  text(ctx, label, lx + lw / 2, py + 14, 11, CRIMSON, true, 'center');
}

// The two clocks on the hull, ticked every shot.
function drawClocks(ctx, st) {
  shadowText(ctx, clocksLine(st), 640, 662, 12, GOLD, true, 'center');
}

// SV SPINDLE: a survey-ship — swept wings, gold thrust plume, silk
// shimmer at the bow. Her hold is drawn on the ship and visibly fills
// with golden silk as SILK rises: a wisp at 2/10, half-full at 6/10,
// brimming at 10/10.
export function drawShip(ctx, x, y, angle, scale = 1, st = null) {
  ctx.save();
  ctx.translate(x, y); ctx.rotate(angle); ctx.scale(scale, scale);
  // thrust plume: gold-white
  const pg = ctx.createLinearGradient(-34, 0, -64, 0);
  pg.addColorStop(0, 'rgba(255,207,122,0.95)'); pg.addColorStop(0.5, 'rgba(255,232,168,0.6)'); pg.addColorStop(1, 'rgba(255,232,168,0)');
  ctx.fillStyle = pg;
  ctx.beginPath(); ctx.moveTo(-32, -5); ctx.lineTo(-66, 0); ctx.lineTo(-32, 5); ctx.closePath(); ctx.fill();
  // silk shimmer
  ctx.strokeStyle = 'rgba(255,207,122,0.5)'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(-40, -12); ctx.lineTo(-58, -18); ctx.moveTo(-40, 12); ctx.lineTo(-58, 18); ctx.stroke();
  // swept wings
  ctx.fillStyle = '#ffcf7a';
  ctx.beginPath();
  ctx.moveTo(-6, -4); ctx.lineTo(-30, -26); ctx.lineTo(-34, -20); ctx.lineTo(-14, 0);
  ctx.closePath(); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-6, 4); ctx.lineTo(-30, 26); ctx.lineTo(-34, 20); ctx.lineTo(-14, 0);
  ctx.closePath(); ctx.fill();
  // hull
  ctx.fillStyle = '#fff3e0';
  ctx.beginPath();
  ctx.moveTo(34, 0); ctx.lineTo(18, -9); ctx.lineTo(-22, -9); ctx.lineTo(-32, -4); ctx.lineTo(-32, 4); ctx.lineTo(-22, 9); ctx.lineTo(18, 9);
  ctx.closePath(); ctx.fill();
  // the hold, visibly filling with golden silk
  const silk = st ? st.silk / st.silkMax : 0.2;
  ctx.fillStyle = 'rgba(120,90,40,0.9)';
  ctx.fillRect(-14, -9, 26, 4);
  ctx.fillStyle = GOLD;
  ctx.fillRect(-14, -9, 26 * silk, 4);
  ctx.strokeStyle = 'rgba(60,40,10,0.8)'; ctx.lineWidth = 1;
  ctx.strokeRect(-14, -9, 26, 4);
  // silk probe at the bow
  ctx.strokeStyle = GOLD; ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(34, 0); ctx.lineTo(50, 0); ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(52, 0, 3, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,207,122,0.8)';
  ctx.beginPath(); ctx.arc(52, 0, 6, 0, Math.PI * 2); ctx.fill();
  // windows
  ctx.fillStyle = '#170a28';
  ctx.beginPath(); ctx.arc(8, -3, 2.2, 0, Math.PI * 2); ctx.arc(-2, -3, 2.2, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function logLines(ctx, st, x = 16, y = 588, maxLines = 4) {
  st.log.slice(0, maxLines).forEach((line, i) => {
    shadowText(ctx, line, x, y + i * 17, 12, i === 0 ? ICE : '#e8c8b0', i === 0, 'left');
  });
}

function pinch(ctx, st) {
  const lines = wrapLines(ctx, pinchLine(st), 1060, 13);
  lines.forEach((line, i) => {
    shadowText(ctx, line, W / 2, 684 + i * 17, 13, GOLD, true, 'center');
  });
}

function mapView(ctx, st, bigHaven = false) {
  drawWebPlane(ctx);
  drawWidow(ctx);
  drawArcs(ctx, st);
  drawFork(ctx, st);
  drawContracts(ctx, st);
  for (const name of ['SPOOL', 'DEW', 'TANGLE', 'SNAG', 'HAVEN', 'LURE', 'MOTH', 'GOSSAMER']) {
    drawWorld(ctx, name, st, bigHaven && name === 'HAVEN');
  }
  drawNextMeal(ctx, st);
}

// ---- SHOT 1: the cover — the web as a place, WITH THE FORK PRICED ON THE MAP ----
function shotCover(ctx, st) {
  bg(ctx);
  mapView(ctx, st);
  if (st.ship) drawShip(ctx, st.ship.x, st.ship.y, st.ship.angle, 1.15, st);
  hudStrip(ctx, st);
  titleBlock(ctx);
  frameLabel(ctx, 'THE WIDOW’S WEB — SEVEN WORLDS');
  logLines(ctx, st, 16, 588, 3);
  drawClocks(ctx, st);
  pinch(ctx, st);
}

// ---- SHOT 2: the scan at DEW ----
function shotScan(ctx, st) {
  bg(ctx);
  mapView(ctx, st);
  // scan rings on DEW
  const b = WORLDS.DEW;
  for (let i = 1; i <= 3; i++) {
    ctx.save();
    ctx.strokeStyle = `rgba(255,207,122,${0.85 - i * 0.2})`; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(b.x, b.y, b.r + i * 22, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }
  // the answer plate, top-center-left — clear of the title block
  const plate = 'A DEWDROP LENS — THE NEXT LEG COSTS HALF';
  ctx.font = `700 15px ${FONT}`;
  const pw = ctx.measureText(plate).width + 28;
  pill(ctx, 560 - pw / 2, 60, pw, 30, 'rgba(14,9,26,0.92)');
  ctx.strokeStyle = GREEN; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.roundRect(560 - pw / 2, 60, pw, 30, 8); ctx.stroke();
  shadowText(ctx, plate, 560, 80, 15, GREEN, true, 'center');
  text(ctx, 'IDA’S SCAN', 560, 106, 11, GOLD, true, 'center');
  if (st.ship) drawShip(ctx, st.ship.x, st.ship.y, st.ship.angle, 1.15, st);
  hudStrip(ctx, st);
  titleBlock(ctx);
  logLines(ctx, st, 16, 588, 3);
  drawClocks(ctx, st);
  pinch(ctx, st);
}

// ---- SHOT 3: the WEB-DIVE — the second mode IN MOTION at TANGLE ----
function shotDive(ctx, st) {
  bg(ctx, true);
  const d = DIVE;
  // the strands: golden silk sweeping the frame, in motion
  ctx.save();
  ctx.beginPath(); ctx.rect(0, 150, W, 450); ctx.clip();
  for (const s of d.strands) {
    ctx.strokeStyle = 'rgba(255,207,122,0.35)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(s.x, s.y);
    ctx.lineTo(s.x + Math.cos(s.a) * s.len, s.y + Math.sin(s.a) * s.len);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,243,224,0.5)'; ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(s.x, s.y - 6);
    ctx.lineTo(s.x + Math.cos(s.a) * s.len, s.y - 6 + Math.sin(s.a) * s.len);
    ctx.stroke();
  }
  // silk streaming past the ship
  ctx.strokeStyle = 'rgba(255,243,224,0.8)'; ctx.lineWidth = 2; ctx.lineCap = 'round';
  for (const s of d.streaks) {
    ctx.beginPath();
    ctx.moveTo(s.x, s.y);
    ctx.lineTo(s.x + Math.cos(s.a) * s.len, s.y + Math.sin(s.a) * s.len);
    ctx.stroke();
  }
  ctx.restore();
  // the ship between the strands, silk shimmering at her bow
  drawShip(ctx, d.ship.x, d.ship.y, 0.3, 1.3, st);
  // the pass rings: three passes through the strands, down the right side
  for (const ring of d.ladder) {
    const done = st.diveStep >= ring.n;
    const current = st.diveStep + 1 === ring.n && !st.dove;
    ctx.save();
    ctx.strokeStyle = done ? GREEN : 'rgba(255,207,122,0.55)';
    ctx.lineWidth = current ? 4 : 2.5;
    if (current) { ctx.shadowColor = GOLD; ctx.shadowBlur = 14; }
    ctx.beginPath(); ctx.arc(ring.x, ring.y, ring.r, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
    text(ctx, ring.verb, ring.x, ring.y - 4, 13, done ? GREEN : ICE, true, 'center');
    text(ctx, '+2 SILK · −1 HULL', ring.x, ring.y + ring.r + 14, 9, '#d8a86a', false, 'center');
    if (current) text(ctx, '◀ YOU ARE HERE', ring.x - ring.r - 8, ring.y + 4, 11, GOLD, true, 'right');
  }
  // big STRAND TENSION gauge
  const pg = TENSION_GAUGE;
  ctx.save();
  ctx.strokeStyle = 'rgba(255,243,224,0.25)'; ctx.lineWidth = 10;
  ctx.beginPath(); ctx.arc(pg.x, pg.y, pg.r, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = CRIMSON; ctx.lineWidth = 10; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.arc(pg.x, pg.y, pg.r, -Math.PI / 2, -Math.PI / 2 + (st.hunger / 4) * Math.PI * 2); ctx.stroke();
  ctx.restore();
  text(ctx, `${st.hunger}`, pg.x, pg.y + 8, 30, CRIMSON, true, 'center');
  text(ctx, tensionLabel(st.hunger), pg.x, pg.y + pg.r + 22, 12, ICE, true, 'center');
  text(ctx, `SILK ${st.silk} — ${st.fed ? 'DIVE +8 · FEED −4' : `DIVE +${2 * st.diveStep} SO FAR`}`, pg.x, pg.y + pg.r + 44, 11, GOLD, true, 'center');
  // the dive ladder table, printed on the frame (left side) — on a
  // dark pill so the strands behind it cannot strike the text
  pill(ctx, 8, 162, 250, 128, 'rgba(8,7,22,0.82)');
  ctx.strokeStyle = 'rgba(255,207,122,0.35)'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.roundRect(8, 162, 250, 128, 8); ctx.stroke();
  text(ctx, 'THE DIVE LADDER', 16, 176, 12, GOLD, true);
  DIVE_LADDER.forEach((line, i) => {
    text(ctx, line, 16, 198 + i * 18, 11, i === 2 ? GREEN : '#e8c8b0', i === 2, 'left');
  });
  // the verbs, on frame
  const verbs = 'P  PLUCK · C  CUT · S  SPIN';
  ctx.font = `700 13px ${FONT}`;
  const vw = ctx.measureText(verbs).width + 24;
  pill(ctx, 640 - vw / 2, 556, vw, 28, 'rgba(14,9,26,0.92)');
  ctx.strokeStyle = GOLD; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.roundRect(640 - vw / 2, 556, vw, 28, 8); ctx.stroke();
  text(ctx, verbs, 640, 575, 13, PALE, true, 'center');
  // inset map: the FEED happening — the thread spun and glowing, L5
  // opening, LURE + MOTH lighting up, SNAG going dark on the spot as
  // she takes it, DEW going dark behind you, TANGLE next on DAY 2
  const ix = 880, iy = 58, iw = 384, ih = 160;
  pill(ctx, ix, iy, iw, ih, 'rgba(8,7,22,0.88)');
  ctx.strokeStyle = 'rgba(255,207,122,0.4)'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.roundRect(ix, iy, iw, ih, 10); ctx.stroke();
  text(ctx, 'TANGLE — THE WIDOW IS HERE', ix + 14, iy + 20, 11, VIOLET, true);
  text(ctx, st.fed ? 'THE FEED — L5 OPENS, THE FAR SIDE JOINS' : 'FEED HER (F) — L5 OPENS', ix + 14, iy + 42, 12, GREEN, true);
  text(ctx, st.fed ? 'LURE + MOTH LIGHT UP — SHE SPINS THE THREAD' : 'LURE + MOTH WAIT BEYOND THE FEED', ix + 14, iy + 64, 11, GOLD, true);
  text(ctx, st.fed ? 'SNAG GOES DARK — SHE TAKES IT NOW' : `SILK ${st.silk} · HULL ${st.hull} — PLUCK TO HARVEST`, ix + 14, iy + 86, 11, st.fed ? CRIMSON : '#d8b8f0', true);
  text(ctx, st.fed ? 'DEW GOES DARK · SHE EATS TANGLE NEXT — DAY 2' : `SILK ${st.silk} · HULL ${st.hull} — PLUCK TO HARVEST`, ix + 14, iy + 108, 11, '#d8b8f0', true);
  // mini worlds — below the inset's text lines (text ends y 166)
  const mini = [['SPOOL', 930, 208], ['DEW', 985, 200], ['TANGLE', 1040, 204], ['SNAG', 1100, 208], ['LURE', 1085, 182], ['MOTH', 1140, 174], ['HAVEN', 1205, 188]];
  for (const [name, mx, my] of mini) {
    const dim = name === 'SPOOL' || name === 'DEW' || (name === 'SNAG' && st.fed);
    const gold = name === 'MOTH' || name === 'LURE';
    ctx.fillStyle = dim ? '#5d5a66' : gold ? GOLD : '#fff3e0';
    ctx.beginPath(); ctx.arc(mx, my, name === 'HAVEN' ? 8 : 5, 0, Math.PI * 2); ctx.fill();
    if (name === 'TANGLE') {
      ctx.strokeStyle = CRIMSON; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(mx, my, 9, 0, Math.PI * 2); ctx.stroke();
    }
    if (name === 'SNAG' && st.fed) {
      ctx.strokeStyle = CRIMSON; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(mx - 8, my + 6); ctx.lineTo(mx + 8, my - 6); ctx.stroke();
    }
  }
  ctx.strokeStyle = 'rgba(255,207,122,0.5)'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(930, 208); ctx.lineTo(985, 200); ctx.lineTo(1040, 204); ctx.lineTo(1100, 208); ctx.stroke();
  ctx.setLineDash([4, 4]); ctx.strokeStyle = 'rgba(127,224,138,0.9)';
  ctx.beginPath(); ctx.moveTo(1040, 204); ctx.lineTo(1085, 182); ctx.lineTo(1140, 174); ctx.lineTo(1205, 188); ctx.stroke();
  ctx.setLineDash([]);
  text(ctx, 'WEB-DIVE — BETWEEN THE STRANDS', 16, 130, 13, ICE, true);
  hudStrip(ctx, st);
  logLines(ctx, st, 16, 588);
  drawClocks(ctx, st);
  pinch(ctx, st);
}

// ---- SHOT 4: the arrival — HAVEN huge beyond the last thread, the rewritten map ----
function shotArrival(ctx, st) {
  bg(ctx);
  mapView(ctx, st, st.won);
  if (st.ship) drawShip(ctx, st.ship.x, st.ship.y, st.ship.angle, 1.3, st);
  hudStrip(ctx, st);
  titleBlock(ctx);
  // the headline — centered left of the title block, clear of the Widow
  ctx.font = '700 28px ' + SERIF; ctx.textAlign = 'center';
  ctx.fillStyle = '#fff3d0';
  ctx.shadowColor = 'rgba(255,207,122,0.8)'; ctx.shadowBlur = 16;
  ctx.fillText(st.lost ? 'THE WIDOW TOOK SNAG' : 'HAVEN IS HOME', 620, 118);
  ctx.shadowBlur = 0;
  text(ctx, st.lost ? 'STRANDED AT SNAG' : 'BEYOND THE LAST THREAD', 620, 150, 16, GOLD, true, 'center');
  logLines(ctx, st, 16, 588, 5);
  drawClocks(ctx, st);
  pinch(ctx, st);
}

export function drawShot(ctx, shot, st) {
  if (shot === 1) shotCover(ctx, st);
  else if (shot === 2) shotScan(ctx, st);
  else if (shot === 3) shotDive(ctx, st);
  else shotArrival(ctx, st);
}
