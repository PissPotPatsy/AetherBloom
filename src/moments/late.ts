// Moments with a sound of their own (see kit.ts): the walk from the reef to the last lamp.

import type { Desk } from '../desk';
import type { Kit, Made } from './kit';

/** Notes on the glass (its own is 430 Hz) and on the chime (587): the hymn's first step is A and then D. */
const GLASS_A = 0.5114;
const GLASS_D = 0.6826;
const CHIME_D = 0.5;

/** A take that stands at one pitch for a while, and then goes to another; it is gone before it gets there. (All of these moments have a trim of 1, or their own is handed in.) */
function stand(k: Kit, key: string, gain: number, rate: number, at: number, o: { attack: number; stands: number; to?: number; slide?: number; lp?: number; lpTo?: number; send?: number; pan?: number; take?: number; from?: number; cut?: boolean; hp?: number }): void {
  const { desk } = k;
  const bufs = desk.takes.get(key);
  if (!bufs?.length) return;
  const t = desk.now + 0.004 + at;
  const slide = o.slide ?? 0;
  const end = t + o.stands + slide;
  const s = desk.ctx.createBufferSource();
  s.buffer = bufs[(o.take ?? 0) % bufs.length];
  s.playbackRate.setValueAtTime(rate, t);
  const f = desk.filter('lowpass', o.lp ?? 6000);
  const g = desk.ctx.createGain();
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(gain, t + o.attack);
  if (slide) {
    s.playbackRate.setValueAtTime(rate, t + o.stands);
    s.playbackRate.exponentialRampToValueAtTime(o.to ?? rate, end);
    f.frequency.setValueAtTime(o.lp ?? 6000, t + o.stands);
    f.frequency.exponentialRampToValueAtTime(o.lpTo ?? o.lp ?? 6000, end);
    g.gain.setValueAtTime(gain, t + o.stands + slide * 0.35);
    g.gain.linearRampToValueAtTime(0, end);
  } else {
    g.gain.setValueAtTime(gain, o.cut ? end - 0.006 : t + Math.max(o.attack, o.stands * 0.7));
    g.gain.linearRampToValueAtTime(0, end);
  }
  let from: AudioNode = s;
  if (o.hp) from = s.connect(desk.filter('highpass', o.hp));
  from.connect(f).connect(g).connect(desk.place(o.pan ?? 0, o.send ?? 0.4));
  s.start(t, o.from ?? 0);
  s.stop(end + 0.03);
}

export const LATE_MOMENTS = {
  /** Wren, with her mouth shut, and nobody to give her the note: her mother's four, falling, and flat by the last of them. */
  wrenHums: {
    trim: 0.24,
    make: (k) => {
      k.t('breathIn', 0.2, 0.92, 0, { send: 0.03, lp: 2600, hold: 0.5, release: 0.2 });
      // (It drifts down a third of a semitone from the first note to the last, as people do with nothing under them.)
      k.sink('air_four', 0.5, 1, 0.972, 4.5, 0.5, [1500, 760], 0.05);
      k.air('bandpass', 900, 640, 3.7, 0.022, 0.55, { attack: 0.4, q: 0.9, send: 0.02, out: 1.2 });
      k.t('breathOut', 0.1, 0.8, 3.75, { send: 0.03, lp: 1500, attack: 0.12 });
    },
  },

  /**
   * A wet thumb, a few grains of salt, and a name beginning to stand up. The boy's (0) is off him almost before it is said, and Isk
   * has seen it go every morning. Lowen's (1) stands for as long as somebody can hold a breath, and then goes the same way,
   * with one grain late. The last (2) stands.
   */
  nameSlips: {
    trim: 1,
    make: (k, n) => {
      const { desk } = k;
      const on = 0.42;
      const stands = n === 0 ? 1.05 : n === 1 ? 2.3 : 4.2;
      const slide = n === 0 ? 0.95 : n === 1 ? 1.5 : 0;
      // (Lowen's has the lantern going up over it.)
      const loud = n === 0 ? 0.68 : n === 1 ? 1.2 : 0.85;
      desk.giveWay(0.4, on + stands + slide + (n === 2 ? 0.6 : 0.2));
      k.t('grains', 0.07, 0.86, 0, { send: 0.1, lp: 4200, hold: 0.2, release: 0.12 });
      k.t('m_wet', 0.035, 0.8, 0.06, { send: 0.08, lp: 2200 });
      // (Somebody small breathing in.)
      k.t('breathIn', 0.075, 1.32, on - 0.22, { send: 0.15, lp: 3600 });
      const how = { stands, slide, send: 0.6, lp: 5200, lpTo: 900 };
      stand(k, 'glass', 0.15 * loud, GLASS_D, on, { ...how, attack: 0.1, to: GLASS_D * 0.79 });
      stand(k, 'chime', 0.075 * loud, CHIME_D, on + 0.08, { ...how, attack: 0.5, to: CHIME_D * 0.79 });
      stand(k, 'm_rim', 0.055 * loud, 0.4638, on + 0.05, { ...how, attack: 0.35, to: 0.4638 * 0.79 });
      if (n === 2) return;
      // It loses its footing: salt and water off glass, thinning to single grains.
      const off = on + stands;
      k.air('highpass', 5200, 2300, slide * 1.05, 0.03, off - 0.05, { attack: 0.14, send: 0.25, out: slide * 0.7 });
      k.t('grains', 0.11, 0.92, off, { send: 0.25, lp: 7000 });
      k.t('grains', 0.07, 0.72, off + slide * 0.45, { send: 0.3, lp: 5200 });
      const last = n === 0 ? [0.92, 1.06, 1.26] : [1.36, 1.58, 1.9, 2.75];
      last.forEach((at, i) => k.t('grains', 0.1 - i * 0.012, 1.1 - i * 0.07, off + at, { hold: 0.035, release: 0.02, attack: 0.002, send: 0.45, pan: i * 0.12 - 0.15 }));
    },
  },

  /**
   * 0: The Everkept. The whole of the road put down one thing at a time, each softer and lower than the last: wet pages; a bell with a
   * crack in it, laid on its side; glass, stood on stone; salt; ash; and a row of small lamps going out into water.
   * 1: Hold. The aether let go of all at once: one sigh, with the bottom going out of it, and no wave after.
   */
  setDown: {
    trim: 0.62,
    make: (k, n) => {
      const { desk } = k;
      if (n === 1) {
        desk.giveWay(0.5, 5);
        k.sink('swell', 0.4, 0.86, 0.34, 5.2, 0, [2400, 170], 0.6);
        k.sink('rush', 0.27, 0.8, 0.36, 4.4, 0.25, [3000, 240], 0.6);
        k.t('breathOut', 0.2, 0.34, 0.1, { send: 0.5, lp: 1500, attack: 0.3 });
        k.t('m_sigh', 0.16, 0.42, 0.9, { send: 0.6, lp: 900, attack: 0.4 });
        k.weight(82, 24, 5.4, 0.2, 0.1, 0.4, 0.9);
        return;
      }
      desk.giveWay(0.4, 8);
      // Pages.
      [0, 0.24, 0.5].forEach((at, i) => k.t('pageTurn', 0.36 - i * 0.05, 0.62 - i * 0.05, at, { lp: 3000 - i * 400, send: 0.35, pan: -0.3 + i * 0.1 }));
      k.t('bookClose', 0.42, 0.56, 0.82, { lp: 1500, send: 0.4, pan: -0.15 });
      k.t('squelch', 0.14, 0.6, 0.8, { lp: 1300, send: 0.3, pan: -0.15 });
      // The bell: once, as it touches, and a hand flat on it as it rolls.
      k.t('bell_cracked', 0.34, 0.6, 1.75, { lp: 1700, send: 0.6, hold: 1.05, release: 0.35, loose: 0.004, pan: 0.2 });
      k.t('hit_stone', 0.16, 0.5, 1.75, { lp: 900, send: 0.4, pan: 0.2 });
      k.t('bell_cracked', 0.09, 0.56, 2.42, { lp: 900, send: 0.5, hold: 0.4, release: 0.25, loose: 0.004, pan: 0.26 });
      // Glass, stood on stone.
      k.t('hit_glass', 0.2, 0.52, 3.2, { lp: 2800, send: 0.5, pan: -0.25 });
      k.t('glass', 0.13, 0.3414, 3.21, { send: 0.8, loose: 0.001, lp: 1300, hold: 2.4, release: 1.4, pan: -0.25 });
      // Salt.
      k.t('grains', 0.27, 0.62, 4.25, { lp: 3800, send: 0.35, pan: 0.3 });
      k.t('m_salt', 0.2, 0.55, 4.6, { lp: 3000, send: 0.4, pan: 0.2 });
      // Ash.
      k.t('crumble', 0.2, 0.52, 5.35, { lp: 900, send: 0.45, attack: 0.15, hold: 1.5, release: 0.9, pan: -0.1 });
      k.t('step_ash', 0.13, 0.5, 5.5, { lp: 1200, send: 0.3, pan: -0.1 });
      // And the lamps: into water, along the row, the last a little after the rest.
      [6.45, 6.85, 7.2, 7.52, 8.35].forEach((at, i) => {
        const pan = -0.5 + i * 0.25;
        k.t('puff', 0.17 - i * 0.02, 0.72 - i * 0.05, at, { lp: 1500 - i * 190, send: 0.6, pan });
        k.t('sizzle', 0.035 - i * 0.004, 0.7 - i * 0.05, at + 0.03, { lp: 2600 - i * 300, send: 0.6, hold: 0.3, release: 0.25, pan });
      });
      k.weight(56, 34, 8.4, 0.07, 0.2, 0.3, 1.6);
    },
  },

  /**
   * 0: Under the water, from both sides at once, every root in the orchard being drawn the same way through wet sand.
   * 1: Then nothing, for a third of a second; and then the reef taking its own weight: thousands of thin panes, one groan going up a
   * fifth and not breaking, one long crack climbing, and the sea running off something tall. It is not angry.
   */
  reefStands: {
    trim: 0.62,
    make: (k, n) => {
      const { desk } = k;
      if (n === 0) {
        desk.giveWay(0.35, 2.4);
        for (const side of [-1, 1]) {
          k.t('grind', 0.24, side < 0 ? 0.6 : 0.68, 0, { lp: 950, attack: 0.7, hold: 2.1, release: 0.3, send: 0.35, pan: side * 0.85 });
          k.t('m_grit', 0.34, 0.5, 0.25 + (side > 0 ? 0.18 : 0), { lp: 1900, attack: 0.3, hold: 1.5, release: 0.4, send: 0.3, pan: side * 0.6 });
          k.t('m_rub', 0.2, 1.5, 0.95, { lp: 1200, attack: 0.5, hold: 1.2, release: 0.2, send: 0.3, pan: side * 0.3 });
          k.t('hit_glass', 0.17, 0.5, 1.15 + (side > 0 ? 0.33 : 0), { lp: 1600, send: 0.5, pan: side * 0.45 });
        }
        k.t('bubbles', 0.13, 0.7, 0.3, { lp: 1100, send: 0.3, hold: 1.7, release: 0.3 });
        k.weight(38, 50, 2.3, 0.2, 0, 0.3, 1.3);
        return;
      }
      desk.giveWay(0.55, 5);
      const at = 0.33;
      k.t('squelch', 0.3, 0.42, at, { lp: 1200, send: 0.4 });
      k.t('slosh', 0.22, 0.5, at, { lp: 1200, send: 0.5 });
      k.weight(40, 62, 3.6, 0.34, at, 0.4, 1.1);
      k.t('groan', 0.3, 0.55, at + 0.1, { attack: 0.5, lp: 900, send: 0.6 });
      // (D and the A over it are where it ends; they start a fifth lower, not quite together.)
      for (const [key, rate, gain, pan] of [['glass', 0.4551, 0.13, -0.4], ['glass', 0.4585, 0.13, 0.4], ['glass', 0.3414, 0.12, 0.1], ['m_rim', 0.3092, 0.12, -0.15], ['chime', 0.3335, 0.05, 0.25]] as const)
        stand(k, key, gain * 0.62 * 1.5, rate, at + 0.15, { attack: 0.9, stands: 1.0, slide: 2.6, to: rate * 1.5, lp: 1500, lpTo: 4200, send: 0.7, pan });
      for (let i = 0; i < 16; i++) k.t('hit_glass', 0.05 + 0.05 * Math.sin((i / 15) * 3.14), 0.62 + i * 0.045, at + 0.25 + i * 0.16 + (i % 3) * 0.045, { lp: 3600, send: 0.7, pan: Math.sin(i * 2.4) * 0.8 });
      // The one crack: it goes up past her.
      for (let i = 0; i < 7; i++) k.t('icecrack', 0.24 - i * 0.012, 0.5 + i * 0.085, at + 1.35 + i * 0.17, { take: 1, hold: 0.42, release: 0.2, lp: 2600 + i * 500, send: 0.4 + i * 0.07, pan: -0.3 + i * 0.1 });
      // Water, from a height.
      k.t('rush', 0.26, 0.8, at + 1.9, { attack: 0.7, lp: 3000, send: 0.8, pan: 0.35 });
      k.t('rush', 0.18, 0.62, at + 2.5, { attack: 0.8, lp: 2200, send: 0.9, pan: -0.4 });
      [2.9, 3.5, 4.2].forEach((s, i) => k.t('slap', 0.15 - i * 0.03, 0.55, at + s, { lp: 1400, send: 0.9, pan: i * 0.5 - 0.5 }));
    },
  },

  /**
   * No splash. A skin of ink pulled up from under until it goes, slowly; and then coil after coil of it paid out like wet rope, with
   * everybody it is written in whispering in what runs off.
   */
  inkRises: {
    trim: 0.62,
    make: (k) => {
      const { desk } = k;
      desk.giveWay(0.6, 6.5);
      k.weight(33, 52, 5.8, 0.25, 0, 0.4, 2.6);
      k.t('swell', 0.4, 0.4, 0, { back: true, lp: 620, send: 0.5, attack: 0.8, hold: 3.6, release: 1.2 });
      // The skin: it stretches, and it tears.
      k.t('m_rub', 0.28, 1.25, 0.3, { lp: 1000, attack: 0.6, send: 0.3 });
      k.t('m_rip', 0.5, 0.3, 1.2, { take: 2, lp: 2200, attack: 0.4, send: 0.45 });
      [1.5, 2.35, 3.1].forEach((at, i) => k.t('squelch', 0.36 - i * 0.03, 0.34 - i * 0.02, at, { lp: 1500, send: 0.45, pan: -0.3 + i * 0.3 }));
      k.t('groan', 0.34, 0.42, 1.6, { attack: 0.8, lp: 800, send: 0.7 });
      // The coils.
      [2.6, 3.25, 3.85, 4.4, 4.9].forEach((at, i) => {
        const pan = (i % 2 ? 1 : -1) * (0.7 - i * 0.1);
        k.t('m_rope', 0.42 - i * 0.04, 0.62 - i * 0.03, at, { lp: 2000, send: 0.5, pan });
        k.t('slosh', 0.15 - i * 0.015, 0.5 - i * 0.02, at + 0.12, { lp: 1200, send: 0.5, pan });
      });
      k.t('rush', 0.17, 0.5, 2.7, { attack: 1.2, lp: 1200, send: 0.6, hold: 3.4, release: 1.4 });
      // And the letters, in what runs off it.
      [2.9, 3.7, 4.6, 5.3].forEach((at, i) => k.t('m_whisper', 0.24 - i * 0.03, 0.74 - i * 0.05, at, { hp: 500, lp: 3400, send: 0.55, pan: (i % 2 ? -0.7 : 0.7) * (1 - i * 0.15) }));
    },
  },

  /** The pen begins another stroke, and does not finish it. (The bed it stops is LATE_LOOPS.pen; the place holds its breath after: ambience.ts.) */
  penStops: {
    trim: 1,
    make: (k) => {
      stand(k, 'm_nib', 0.11, 0.64, 0, { from: 0.3, attack: 0.06, stands: 0.47, cut: true, hp: 420, lp: 3400, send: 0.15, pan: 0.4 });
    },
  },

  /**
   * The Concordance. The beat it has kept all morning comes to pieces; its wheel runs down; and one arm is heard going over the top
   * of its stroke with nothing under it. There is no blow. Tollen has it.
   */
  lastHammer: {
    trim: 0.6,
    make: (k) => {
      const { desk } = k;
      desk.giveWay(0.5, 4);
      [0, 0.34, 0.95].forEach((at, i) => {
        k.t('steel', 0.24 - i * 0.05, 0.4 - i * 0.02, at, { take: 1, lp: 1900, send: 0.6, pan: -0.2 + i * 0.25 });
        k.t('hit_wood', 0.3 - i * 0.06, 0.46, at, { lp: 1200, send: 0.5, pan: -0.2 + i * 0.25 });
        k.weight(84, 42, 0.4, 0.2 - i * 0.05, at, 0.4);
      });
      k.t('m_chain', 0.12, 0.6, 0.45, { lp: 2400, send: 0.5, pan: 0.3 });
      [0.6, 0.98, 1.44, 2.0].forEach((at, i) => k.t('pageTurn', 0.17 - i * 0.03, 0.6 - i * 0.04, at, { lp: 2400, send: 0.4, pan: i * 0.3 - 0.4 }));
      [0.7, 0.92, 1.2, 1.56, 2.02].forEach((at, i) => k.t('wheel', 0.24 - i * 0.03, 0.62 - i * 0.06, at, { lp: 2600 - i * 300, send: 0.45, pan: 0.25, hold: 0.4, release: 0.2 }));
      // The arm.
      stand(k, 'm_creak', 0.6 * 0.34, 0.42, 1.95, { take: 1, attack: 0.4, stands: 0.7, slide: 1.15, to: 0.74, lp: 1500, lpTo: 2600, send: 0.5 });
      k.air('bandpass', 260, 620, 0.95, 0.2, 2.85, { attack: 0.8, q: 1.2, send: 0.2, out: 0.03 });
    },
  },

  /**
   * 0: Odalys's wrappings: linen landing on embers, a soft breath of flame, and the last of the strangers going up, and gone.
   * 1: Linnet's pages: torn slowly along the stitching, three of them, and the lantern taking each; and each comes a little easier.
   */
  givenUp: {
    trim: 0.48,
    make: (k, n) => {
      if (n === 0) {
        k.t('cloth', 0.36, 0.62, 0, { lp: 2400, send: 0.15 });
        k.t('m_coal', 0.2, 0.8, 0.22, { lp: 2600, send: 0.15, hold: 0.5, release: 0.3 });
        k.t('catch', 0.34, 0.62, 0.5, { lp: 1200, send: 0.25 });
        k.air('lowpass', 420, 900, 1.3, 0.09, 0.45, { attack: 0.45, send: 0.2, out: 0.8 });
        [0.95, 1.1, 1.3, 1.42, 1.66, 1.95, 2.35].forEach((at, i) => k.t('nib', 0.34 - i * 0.036, 1.1 + i * 0.13, at, { hp: 1300, send: 0.3 + i * 0.06, pan: Math.sin(i * 2.2) * 0.5 }));
        k.t('breathOut', 0.09, 0.8, 1.5, { lp: 1800, send: 0.15 });
        return;
      }
      [0, 1.75, 3.25].forEach((at, i) => {
        k.t('m_sheet', 0.24 - i * 0.04, 0.5 + i * 0.12, at, { take: 0, lp: 3000, send: 0.12, attack: 0.05 });
        k.t('splinter', 0.05 - i * 0.012, 1.5, at + 0.1, { hp: 900, lp: 4000, send: 0.1 });
        k.t('catch', 0.2 - i * 0.02, 0.84 + i * 0.05, at + 0.92 - i * 0.1, { take: 0, lp: 1300, send: 0.25 });
        k.t('m_inhale', 0.05, 1.05, at + 0.7 - i * 0.1, { take: 1, lp: 1800, send: 0.15 });
      });
    },
  },

  /** Nobody's hand is on it. The flame draws a breath, leans up, and stands a shade higher than it did: A, and then D, one for each half of her name. */
  lampRises: {
    trim: 0.75,
    make: (k) => {
      k.desk.giveWay(0.35, 2.4);
      k.air('bandpass', 620, 1700, 1.5, 0.16, 0, { attack: 0.75, q: 0.9, send: 0.15, out: 0.7 });
      k.t('catch', 0.2, 0.72, 0.42, { lp: 1200, send: 0.3, attack: 0.05 });
      k.t('glass', 0.17, GLASS_A, 0.5, { attack: 0.12, send: 0.7, loose: 0.001, hold: 1.6, release: 1 });
      k.t('glass', 0.2, GLASS_D, 1.3, { attack: 0.12, send: 0.8, loose: 0.001 });
      k.air('bandpass', 1500, 1650, 1.7, 0.035, 1.2, { attack: 0.4, q: 1.1, send: 0.1 });
    },
  },

  /** A small plain ring, off a finger it has been on since she was twelve, and on to old wood. A while; and then a quarter turn, to have it square. */
  ringDown: {
    trim: 0.8,
    make: (k) => {
      k.t('cloth', 0.07, 0.9, 0, { lp: 1700, send: 0.05, hold: 0.4, release: 0.2 });
      k.t('breathIn', 0.05, 0.9, 0.3, { lp: 2400, send: 0.05, hold: 0.45, release: 0.06 });
      k.t('hit_wood', 0.13, 1.5, 1.1, { lp: 2600, hp: 160, send: 0.12, hold: 0.09, release: 0.05 });
      k.t('steel', 0.1, 1.24, 1.1, { take: 0, hp: 1500, send: 0.12, hold: 0.17, release: 0.12, loose: 0.01 });
      k.t('steel', 0.03, 1.27, 1.19, { take: 0, hp: 1500, send: 0.12, hold: 0.07, release: 0.05, loose: 0.01 });
      k.t('grind', 0.2, 2.3, 2.25, { hp: 380, lp: 2600, send: 0.06, attack: 0.03, hold: 0.2, release: 0.05 });
      k.t('hit_wood', 0.03, 1.9, 2.45, { lp: 2600, hp: 300, send: 0.06, hold: 0.05, release: 0.03 });
    },
  },

  /** One cup, on stone, a few trees off; and its pieces, finding where to stop. */
  cupDrops: {
    trim: 0.72,
    make: (k) => {
      k.t('hit_glass', 0.34, 0.92, 0, { lp: 5200, send: 0.8, pan: 0.5 });
      k.t('m_shard', 0.24, 0.86, 0.015, { take: 1, lp: 5200, send: 0.8, pan: 0.5 });
      [0.3, 0.44, 0.7, 1.12].forEach((at, i) => k.t('hit_glass', 0.1 - i * 0.02, 1.35 + i * 0.12, at, { hp: 500, lp: 5000, send: 0.8, pan: 0.4 + i * 0.12, hold: 0.09, release: 0.05 }));
    },
  },

  /** Two clappers with no bell round them, coming up a road at a run: uneven, and nearer. */
  clappersRun: {
    trim: 0.55,
    make: (k) => {
      [0, 0.38, 0.62, 1.04, 1.27, 1.6].forEach((at, i) => {
        const near = (i + 1) / 6;
        const pan = (i % 2 ? 0.75 : 0.5) - near * 0.2;
        k.t('bell_cracked', 0.1 + near * 0.26, i % 2 ? 1.18 : 1.02, at, { hold: 0.26, release: 0.12, lp: 1200 + near * 3000, send: 0.8 - near * 0.4, pan, loose: 0.012 });
        k.t('hit_metal', 0.05 + near * 0.15, 0.62, at, { lp: 900 + near * 2200, send: 0.7 - near * 0.4, pan });
      });
    },
  },

  /** A shelf with all its registers in it, dragged a foot over boards. (What is in it speaks for itself: creatures.ts.) */
  shelvesStep: {
    trim: 0.4,
    make: (k) => {
      k.t('grind', 0.4, 0.95, 0, { lp: 1500, attack: 0.08, hold: 0.95, release: 0.2, send: 0.5, pan: 0.35 });
      k.t('creak', 0.5, 0.82, 0.1, { take: 1, lp: 2400, send: 0.5, pan: 0.35 });
      [0.18, 0.5, 0.86].forEach((at, i) => k.t('bookClose', 0.26 + i * 0.06, 0.8, at, { lp: 2400, send: 0.5, pan: 0.3 + i * 0.08 }));
      k.t('hit_wood', 0.3, 0.6, 1.02, { lp: 1500, send: 0.5, pan: 0.35 });
      k.weight(74, 40, 0.4, 0.16, 1.02, 0.3);
    },
  },
} satisfies Record<string, Made>;

// ------------------------------------------------------------------ two beds of air

/** One take laid into a loop: which, how loud, how fast, when; from where in it and for how long; how dull; and how thin. */
type Laid = readonly [key: string, take: number, gain: number, rate: number, at: number, from: number, len: number, lp: number, hp?: number];

const RATE = 24000;
/** A loop made here, out of short takes there are already, and not recorded: laid round and round, so that it has no join. `pad` is a little more of itself at either end. */
function* lay(desk: Desk, secs: number, pad: number, what: readonly Laid[]): Generator<void, AudioBuffer | null, void> {
  const n = Math.round(secs * RATE);
  const round = new Float32Array(n);
  for (const [key, take, gain, rate, at, from, len, lp, hp = 0] of what) {
    const bufs = desk.takes.get(key);
    if (!bufs?.length) return null;
    const b = bufs[take % bufs.length];
    const d = b.getChannelData(0);
    const step = (rate * b.sampleRate) / RATE;
    const first = Math.round(from * b.sampleRate);
    const much = Math.min(Math.round((len / rate) * RATE), Math.floor((d.length - 2 - first) / step));
    const soft = Math.min(much >> 1, Math.round(RATE * 0.018));
    const a = 1 - Math.exp((-2 * Math.PI * lp) / RATE);
    const start = Math.round(at * RATE);
    const c = 1 - Math.exp((-2 * Math.PI * hp) / RATE);
    let y = 0;
    let z = 0;
    let u = 0;
    let v = 0;
    for (let i = 0; i < much; i++) {
      const p = first + i * step;
      const q = Math.floor(p);
      y += a * (d[q] + (d[q + 1] - d[q]) * (p - q) - y);
      z += a * (y - z);
      u += c * (z - u);
      v += c * (z - u - v);
      round[(start + i) % n] += (z - u - v) * gain * Math.min(1, i / (from ? soft : 24), (much - i) / soft);
    }
    yield;
  }
  const edge = Math.round(pad * RATE);
  const out = desk.ctx.createBuffer(1, n + edge * 2, RATE);
  const o = out.getChannelData(0);
  for (let i = 0; i < o.length; i++) o[i] = round[(((i - edge) % n) + n) % n];
  return out;
}

/** The pen in the drowned Stacks: one big wet nib. Three or four long strokes, a dip, and on; and it never comes to the end of a word. */
const PEN: Laid[] = [];
{
  // (Slightly too even to be a person. Every so often a hard one, through what it has just written.)
  let at = 0.1;
  const words = [3, 4, 3, 4];
  words.forEach((strokes, w) => {
    for (let i = 0; i < strokes; i++) {
      const hard = w === 2 && i === 2;
      // (No stroke is quite the last one: up, down, a long one across.)
      const turn = (w * 3 + i * 2) % 5;
      const rate = hard ? 0.95 : [0.62, 0.71, 0.66, 0.58, 0.76][turn];
      const len = hard ? 0.62 : [0.55, 0.46, 0.6, 0.5, 0.42][turn];
      PEN.push(['m_nib', 0, hard ? 1.7 : [1.25, 1, 1.15, 1.3, 0.95][turn], rate, at, hard ? 0.3 : [0.3, 0.42, 0.33, 0.38, 0.47][turn], len, hard ? 3800 : 3200, 420]);
      PEN.push(['m_wet', 0, 0.06, 0.6, at + 0.05, 0.02, 0.25, 1500, 200]);
      at += 0.94;
    }
    // The dip: the nib on the lip of the well, once going in and once coming out.
    PEN.push(['hit_glass', 1, 0.16, 0.72, at + 0.08, 0, 0.09, 2600]);
    PEN.push(['m_drop', 0, 0.07, 0.8, at + 0.16, 0, 0.2, 1600]);
    PEN.push(['hit_glass', 3, 0.1, 0.8, at + 0.46, 0, 0.09, 2600]);
    at += 0.8;
  });
}

/** The Concordance: brass arms on a stop, and an inked drum going round under them. Two strokes, and a gap. (It keeps the piece's time, three beats of it to a stroke.) */
const BEAT = (60 / 84) * 3;
const HAMMERS: Laid[] = [];
for (let i = 0; i < 6; i++) {
  const at = 0.2 + i * BEAT;
  // The drum, all the way through.
  HAMMERS.push(['wheel', 0, 0.3, 0.5, at + 0.75, 0, 0.55, 1500], ['pageTurn', i, 0.2, 0.5, at + 1.25, 0, 0.3, 1700]);
  if (i % 3 === 2) continue;
  const second = i % 3 === 1;
  HAMMERS.push(
    ['creak', 1, 0.24, 0.7, at - 0.62 + (i === 0 ? BEAT * 6 : 0), 0.5, 0.4, 1300],
    ['steel', 1, second ? 0.42 : 0.52, second ? 0.415 : 0.43, at, 0, 1.2, 1700],
    ['hit_wood', second ? 2 : 0, 0.75, 0.45, at, 0, 0.19, 1100],
    ['doorShut', 1, 0.5, 0.7, at, 0.2, 0.5, 600],
  );
}

/** Loops for ambience.ts that are laid here and not fetched: how long each is, and the laying of it (null: its takes are not in yet). */
export const LATE_LOOPS = {
  pen: { secs: 16.56, lay: (desk: Desk, pad: number) => lay(desk, 16.56, pad, PEN) },
  hammers: { secs: BEAT * 6, lay: (desk: Desk, pad: number) => lay(desk, BEAT * 6, pad, HAMMERS) },
} as const;
