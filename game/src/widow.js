// THE WIDOW — the moon-sized spider at the web's heart. She is the
// title, the log, and the pinch line: her hunger IS the deadline
// clock (she eats one world per day), the fork bargains with it, and
// she speaks in the log on every shot — a bargaining weaver, never a
// threat. Calm and ancient: eight calm eyes, a weaver's hands, warm
// gold light on crimson silk. NEVER horror: no fangs, no blood, no
// skulls, no venom, no gore, no looming menace. The web is a city of
// threads, a home. One clear job: the Widow's geometry and her voice
// lines, so the cover, the scan, the dive and the arrival all show
// the same weaver.
import { WIDOW } from './web.js';

export const WIDOW_GEOM = {
  ...WIDOW,
  // eight legs: four per side, sweeping out to the frame's edges,
  // each a tapered curve with a gold-tipped foot on a thread
  legs: [
    // left side, top to bottom
    [[-70, -30], [-150, -110], [-230, -150]],
    [[-78, -8], [-170, -50], [-255, -60]],
    [[-78, 12], [-165, 55], [-240, 90]],
    [[-66, 34], [-140, 110], [-200, 165]],
    // right side, top to bottom
    [[70, -30], [150, -110], [230, -150]],
    [[78, -8], [170, -50], [255, -60]],
    [[78, 12], [165, 55], [240, 90]],
    [[66, 34], [140, 110], [200, 165]],
  ],
  // eight calm eyes: two rows of four small gold dots on the head
  eyes: [
    [-26, -38], [-9, -42], [9, -42], [26, -38],
    [-18, -28], [-6, -30], [6, -30], [18, -28],
  ],
};

// Her voice — the log's first line on every shot. A bargaining
// weaver, never a threat.
export const WIDOW_VOICE = {
  1: 'LITTLE FLY, LITTLE FLY. THE WEB IS HUNGRY.',
  2: 'I SMELL YOUR SILK, LITTLE SPINDLE. COME CLOSER.',
  3: 'YOU FEED ME, I SPIN FOR YOU. THAT IS THE BARGAIN.',
  4: 'FLY, LITTLE SPINDLE. THE WEB REMEMBERS KIND HANDS.',
  starve: 'SO. YOU STARVE ME. THE WEB WILL REMEMBER THAT TOO.',
};
