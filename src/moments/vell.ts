// Moments with a sound of their own (see kit.ts): the walk from the Row to the Clear, and its cutscenes.

import type { Kit, Made } from './kit';

/** A vowel: where a throat rings, how narrowly, and how much. */
type Vowel = ReadonlyArray<readonly [hz: number, q: number, much: number]>;
const OH: Vowel = [[520, 5, 1], [980, 6, 0.5], [2500, 8, 0.1]];
const EE: Vowel = [[340, 5, 1], [2250, 7, 0.34], [2900, 8, 0.2]];
/** A shut mouth. */
const MM: Vowel = [[260, 2.4, 1], [620, 3, 0.4], [1150, 4, 0.16]];

/** One syllable: from what pitch to what, when, how long, and how it is shaped. */
interface Sung { from: number; to: number; at: number; len: number; vowel: Vowel; peak: number; attack?: number }

/**
 * Somebody's throat, where no recording has the right two notes in it: a buzz and a breath through the shape of a mouth.
 * Nobody sings quite in one place, so it wanders; `old` is how much it shakes, `breath` how much of it is only air (0 to 1).
 */
function throat(k: Kit, notes: Sung[], o: { lp: number; send: number; breath: number; old?: number; pan?: [number, number] }): void {
  const { desk } = k;
  const { ctx } = desk;
  const t0 = desk.now + 0.004;
  const end = Math.max(...notes.map((n) => n.at + n.len));
  const out = ctx.createStereoPanner();
  const [a, b] = o.pan ?? [0, 0];
  out.pan.setValueAtTime(a, t0);
  out.pan.linearRampToValueAtTime(b, t0 + end);
  const wool = desk.filter('lowpass', o.lp, 0.5);
  out.connect(wool).connect(desk.place(0, o.send));
  for (const n of notes) {
    const t = t0 + n.at;
    const stop = t + n.len + 0.08;
    const e = ctx.createGain();
    e.connect(out);
    const attack = n.attack ?? 0.07;
    desk.env(e, t, n.peak, attack, n.len * 0.5, n.len * 0.5);
    const mouth = ctx.createGain();
    for (const [hz, q, much] of n.vowel) {
      const f = desk.filter('bandpass', hz, q);
      const g = ctx.createGain();
      g.gain.value = much;
      mouth.connect(f).connect(g).connect(e);
    }
    if (o.breath < 1) {
      const v = ctx.createGain();
      v.gain.value = 1 - o.breath;
      const s = desk.osc('sawtooth', n.from, t, stop, v);
      const old = o.old ?? 0;
      // Up to the note from a little under it, the shake of it, and down to where it is let go.
      s.frequency.setValueAtTime(n.from * 0.97, t);
      s.frequency.linearRampToValueAtTime(n.from, t + attack);
      for (let u = attack + 0.06; u < n.len; u += 0.055) {
        const way = Math.max(0, (u / n.len - 0.45) / 0.55);
        s.frequency.linearRampToValueAtTime((n.from + (n.to - n.from) * way * way) * (1 + (Math.random() - 0.5) * (0.008 + 0.03 * old) + Math.sin(u * 33) * 0.007 * old), t + u);
      }
      v.connect(mouth);
    }
    const air = ctx.createGain();
    air.gain.value = o.breath * 1.6;
    desk.hiss(t, stop, air);
    air.connect(mouth);
  }
}

/** Two notes, the second under the first: A, ma. The same two as in the piece `ama` (score/more_story.ts), an octave down. */
const twoNotes = (k: Kit, at: number, under: boolean): void => {
  throat(k, [
    { from: 196, to: 193, at, len: 0.95, vowel: MM, peak: 0.2, attack: 0.12 },
    { from: 164.8, to: 161, at: at + 1.02, len: 1.75, vowel: MM, peak: 0.18, attack: 0.09 },
  ], { lp: under ? 850 : 1700, send: under ? 0.1 : 0.2, breath: 0.12, old: 1, pan: [0.15, 0.15] });
  if (under) k.t('cloth', 0.05, 0.62, at - 0.05, { lp: 1100, send: 0.1, pan: 0.15 });
};
/** A wooden spoon, once round an iron pot. */
const spoon = (k: Kit, at: number): void => {
  k.t('hit_wood', 0.05, 0.72, at, { lp: 1500, send: 0.2, pan: -0.25 });
  k.t('m_brick', 0.13, 0.8, at + 0.06, { attack: 0.15, hold: 1.25, release: 0.4, lp: 1500, hp: 160, send: 0.2, pan: -0.2 });
  k.t('steel', 0.035, 0.3, at + 0.1, { attack: 0.2, hold: 1.2, release: 0.6, lp: 900, send: 0.3, pan: -0.2 });
  k.t('hit_wood', 0.035, 0.6, at + 1.35, { lp: 1200, send: 0.2, pan: -0.15 });
};
/** A rope drawn through a thumb and a finger, and a stop where the knot is. */
const rope = (k: Kit, at: number): void => {
  k.t('m_rope', 0.16, 0.82, at, { attack: 0.12, hold: 0.95, release: 0.12, lp: 2600, hp: 180, send: 0.12, pan: 0.25 });
  k.air('bandpass', 700, 1350, 0.95, 0.055, at, { attack: 0.3, q: 2.6, send: 0.12, pan: 0.25, out: 0.12 });
  k.t('strap', 0.08, 0.7, at + 0.98, { lp: 1600, send: 0.12, pan: 0.25 });
};

export const VELL_MOMENTS = {
  /** Chapter 6. Tower bells with the river over them, none of them in step, and all of them coming. */
  sentries: {
    trim: 0.62,
    make: (k) => {
      k.desk.giveWay(0.55, 4);
      const strokes: Array<[at: number, rate: number, gain: number, pan: number]> = [[0, 0.5, 0.2, -0.6], [0.85, 0.42, 0.26, 0.5], [1.5, 0.565, 0.28, -0.15], [2.05, 0.5, 0.34, -0.55], [2.6, 0.42, 0.4, 0.45], [2.95, 0.36, 0.5, 0]];
      strokes.forEach(([at, rate, gain, pan], i) => {
        k.t('bell', gain, rate, at, { lp: 620 + i * 230, hold: 2.3, release: 1.6, send: 0.4, pan, loose: 0.004 });
        k.t('hit_bell', gain * 0.34, rate * 0.7, at, { lp: 1100 + i * 260, send: 0.35, pan });
        k.weight(58 * (rate / 0.42), 44 * (rate / 0.42), 1.1, gain * 0.15, at, 0.3, 0.02);
      });
      k.t('swell', 0.2, 0.6, 0.2, { attack: 2.4, hold: 4, release: 1.6, lp: 520, send: 0.4 });
    },
  },
  /** Chapter 3. She has her face for one breath: the breath, and the low bell of it, and not the second note. */
  nameBreath: {
    trim: 0.52,
    make: (k) => {
      k.desk.giveWay(0.45, 2.2);
      k.t('breathOut', 0.2, 0.8, 0, { send: 0.3, lp: 2800 });
      k.t('chime', 0.3, 0.3746, 0.7, { attack: 0.01, send: 0.85, loose: 0.001, hold: 2.2, release: 1.5 });
    },
  },
  /** Chapter 4. A tallow flame going down by itself: it flutters, lets out its breath, and the wax ticks as it cools. Nobody blew. */
  waxOut: {
    trim: 1,
    make: (k) => {
      [0, 0.21, 0.5].forEach((at, i) => k.air('lowpass', 900 - i * 160, 300, 0.24 + i * 0.04, 0.1 - i * 0.017, at, { attack: 0.07, send: 0.15 }));
      k.t('breathOut', 0.13, 0.66, 0.7, { attack: 0.12, lp: 1500, send: 0.3 });
      k.air('lowpass', 900, 190, 1.7, 0.07, 0.72, { attack: 0.25, send: 0.3 });
      [1.5, 1.86, 2.42, 3.3].forEach((at, i) => k.t('air_ember', 0.105 - i * 0.013, 0.62 - i * 0.03, at, { lp: 1900, send: 0.25, pan: i % 2 ? 0.12 : -0.1 }));
      k.t('grains', 0.07, 0.55, 2.0, { attack: 0.2, lp: 1500, send: 0.25 });
      k.t('step_ash', 0.08, 0.6, 2.75, { lp: 1200, send: 0.2 });
    },
  },
  /** And what is left of her: a small knife, shifting once as the ash under it settles. */
  knifeInAsh: {
    trim: 1,
    make: (k) => {
      k.t('step_ash', 0.09, 0.72, 0, { lp: 1700, send: 0.15 });
      k.t('steel', 0.13, 0.62, 0.17, { hold: 0.2, release: 0.13, lp: 2300, send: 0.25, loose: 0.01 });
      k.t('grains', 0.05, 0.7, 0.24, { hold: 0.5, release: 0.3, lp: 1700, send: 0.2 });
    },
  },
  /**
   * The Reading. The lamp off the altar, its bail knocking once; two dry old hands shutting two young ones round warm brass; and a
   * hard shove of wool. `n` 1: the same lamp and the same hands, eight chapters on, letting go of it.
   */
  lampGiven: {
    trim: 0.85,
    make: (k, n) => {
      k.desk.giveWay(0.5, 1.4);
      if (!n) k.t('hit_stone', 0.05, 0.6, 0, { lp: 900, send: 0.3 });
      k.t('lantern', 0.17, 0.84, 0.03, { send: 0.25, take: 0 });
      k.t('hit_tin', 0.1, 0.92, 0.2, { lp: 3000, send: 0.25 });
      k.air('lowpass', 420, 260, 0.6, 0.05, 0.08, { attack: 0.12, send: 0.15 });
      // Hands: skin on skin, and the brass under them, which stops ringing.
      k.t('cloth', 0.13, 0.82, 0.34, { lp: 2400, send: 0.08 });
      k.t('slap', 0.1, 0.62, 0.46, { lp: 1500, send: 0.06 });
      k.t('slap', 0.08, 0.55, 0.6, { lp: 1200, send: 0.06 });
      if (n) {
        k.t('breathOut', 0.13, 0.84, 0.72, { lp: 2400, send: 0.15 });
        return;
      }
      k.t('breathIn', 0.13, 1.15, 0.62, { hold: 0.36, release: 0.05, lp: 3000, send: 0.08 });
      k.t('m_fall', 0.2, 0.86, 1.0, { lp: 2200, send: 0.2 });
      k.t('cloth', 0.24, 0.74, 1.0, { lp: 2600, send: 0.12 });
      k.weight(92, 52, 0.22, 0.12, 1.02, 0.1);
    },
  },
  /**
   * Chapter 2. A name spent, politely: four syllables too low to make out, close to; and a thin note nobody had noticed until then
   * goes down with them, and is under the water before the last.
   */
  farePaid: {
    trim: 1,
    make: (k) => {
      const low = [[112, 0.05, 0.3], [118, 0.42, 0.24], [104, 0.74, 0.32], [92, 1.22, 0.5]] as const;
      throat(k, low.map(([hz, at, len], i) => ({ from: hz, to: hz * 0.93, at, len, vowel: i % 2 ? EE : OH, peak: 0.3 - i * 0.03, attack: 0.05 })), { lp: 760, send: 0.12, breath: 0.35, pan: [-0.2, -0.2] });
      k.t('air_whisper', 0.045, 0.68, 0, { attack: 0.08, hold: 1.8, release: 0.5, lp: 1700, send: 0.12, pan: -0.2 });
      // (The note is there before it is noticed, so nothing strikes it.)
      const { desk } = k;
      const t = desk.now + 0.004;
      const e = desk.ctx.createGain();
      const f = desk.filter('lowpass', 2400, 0.5);
      f.frequency.setValueAtTime(2400, t + 0.6);
      f.frequency.exponentialRampToValueAtTime(240, t + 1.6);
      e.connect(f).connect(desk.place(0.1, 0.6));
      desk.env(e, t, 0.05, 0.5, 0.9, 0.75);
      for (const [much, by] of [[1, 1], [0.2, 2.004], [0.1, 3.01]] as const) {
        const g = desk.ctx.createGain();
        g.gain.value = much;
        g.connect(e);
        const o = desk.osc('sine', 587.3 * by, t, t + 1.75, g);
        o.frequency.setValueAtTime(587.3 * by, t + 0.45);
        o.frequency.exponentialRampToValueAtTime(392 * by, t + 1.65);
      }
      k.t('slosh', 0.06, 0.6, 1.15, { attack: 0.3, lp: 620, send: 0.5, pan: 0.25 });
    },
  },
  /** Chapter 9. A name written on the back of a hand, slowly: `n` 0 a burnt stick, 1 a nib. */
  ashWrite: {
    trim: 1,
    make: (k, n) => {
      [0, 0.66, 1.2, 1.98, 2.62].forEach((at, i) => {
        if (n) k.t('write', 0.12 - i * 0.006, 0.62 + (i % 2) * 0.06, at, { attack: 0.03, hold: 0.46, release: 0.12, lp: 2500, send: 0.05 });
        else {
          k.t('m_nib', 0.8 - i * 0.05, 0.5 + (i % 2) * 0.05, at, { take: 0, attack: 0.06, hold: 0.48, release: 0.14, lp: 1500, hp: 160, send: 0.05 });
          k.t('m_rub', 0.24, 1.3 - (i % 2) * 0.1, at, { attack: 0.06, hold: 0.44, release: 0.14, lp: 1100, hp: 90, send: 0.05 });
        }
      });
    },
  },
  /** And in the morning: a little grey dust. `n` 1, where it was ink: one drop. */
  ashFlake: {
    trim: 1.7,
    make: (k, n) => {
      if (n) k.t('m_drop', 0.05, 0.62, 0, { lp: 1000, send: 0.1 });
      else {
        k.t('grains', 0.05, 0.85, 0, { attack: 0.03, hold: 0.3, release: 0.16, lp: 2600, send: 0.08 });
        k.t('step_ash', 0.03, 1.1, 0.02, { lp: 2200, hp: 300, send: 0.08 });
      }
    },
  },
  /** The Kiln Island. The one who hums: two notes, under her breath; `n` 1, from under a blanket. */
  twoNotes: { trim: 1, make: (k, n) => twoNotes(k, 0, n === 1) },
  /**
   * What the four of them do every day. `n` 0, one after another, round the fire: a spoon, a count that is only breath, a rope,
   * two notes. 1 and 2, on the morning after: the spoon by itself, and the rope.
   */
  fourMornings: {
    trim: 1,
    make: (k, n) => {
      if (n !== 2) spoon(k, 0);
      if (n === 0) throat(k, [
        { from: 104, to: 100, at: 1.75, len: 0.4, vowel: EE, peak: 0.15, attack: 0.08 },
        { from: 100, to: 90, at: 2.4, len: 0.48, vowel: OH, peak: 0.15, attack: 0.08 },
      ], { lp: 2400, send: 0.12, breath: 0.86, pan: [0.05, 0.05] });
      if (n !== 1) rope(k, n ? 0 : 3.05);
      if (n === 0) twoNotes(k, 4.4, false);
    },
  },
  /**
   * What was in the jar. Old wax, a stopper; then a child of eight answering somebody up a stair, a long way off, going by, and too
   * short to have a word in it; then ash, with nothing falling on it. Everything else in the place holds still.
   */
  griefPoured: {
    trim: 1,
    make: (k) => {
      k.desk.giveWay(0.8, 3);
      k.t('m_press', 0.07, 1.15, 0, { hold: 0.42, release: 0.05, lp: 3200, send: 0.1 });
      k.t('m_cork', 0.22, 0.86, 0.5, { lp: 2400, send: 0.15 });
      throat(k, [
        { from: 452, to: 470, at: 1.15, len: 0.42, vowel: OH, peak: 0.2, attack: 0.05 },
        { from: 392, to: 352, at: 1.55, len: 0.85, vowel: EE, peak: 0.19, attack: 0.06 },
      ], { lp: 1900, send: 1.1, breath: 0.16, old: 0.25, pan: [-0.8, 0.8] });
      k.t('grains', 0.06, 0.6, 2.75, { attack: 0.12, hold: 0.8, release: 0.5, lp: 1700, send: 0.2 });
      k.t('step_ash', 0.05, 0.55, 2.8, { lp: 900, send: 0.2 });
    },
  },
  /**
   * The Last Hour. `n` 0: the great key, a turn and a rest and a turn, each heavier than the last. 1: the escapement lets go; half a
   * second with nothing in it; and the clock's own beat, the wrong way round, slowing down into the water. 2: the plain tick again.
   * 3: the Hour-Keeper's chime, struck once by nothing, at the right time.
   */
  wound: {
    trim: 1,
    make: (k, n) => {
      if (n === 0) {
        [0, 2.05, 4.3].forEach((from, turn) => {
          const heavy = 1 + turn * 0.22;
          for (let i = 0; i < 6; i++) k.t('wheel', (0.1 + i * 0.008) * heavy, 0.66 - turn * 0.07 - i * 0.015, from + i * (0.2 + turn * 0.035), { hold: 0.3, release: 0.12, lp: 2300, send: 0.45, pan: -0.1 });
          k.t('groan', 0.075 * heavy, 0.8 - turn * 0.1, from + 0.15, { attack: 0.3, hold: 1.2, release: 0.5, lp: 900, send: 0.5 });
          // The pawl drops, and holds it.
          k.t('hit_metal', 0.1 * heavy, 0.42 - turn * 0.04, from + 1.3 + turn * 0.2, { lp: 1700, send: 0.55 });
          k.weight(74 - turn * 6, 44, 0.32, 0.05 * heavy, from + 1.3 + turn * 0.2, 0.3);
        });
      } else if (n === 1) {
        k.t('hit_metal', 0.13, 0.5, 0, { lp: 2200, send: 0.5 });
        k.t('wheel', 0.07, 0.9, 0.02, { hold: 0.2, release: 0.05, lp: 2600, send: 0.4 });
        [0.62, 1.22, 1.86, 2.58, 3.42, 4.42, 5.66].forEach((at, i) => {
          k.t('air_tick', 0.24 - i * 0.022, 0.92 - i * 0.075, at, { back: true, lp: 4200 * Math.pow(0.66, i) + 260, send: 0.35 + i * 0.1, loose: 0.005, pan: i % 2 ? 0.1 : -0.1 });
          k.weight(48, 66, 0.3, 0.06, at + 0.14, 0.3, 0.2);
        });
        k.t('swell', 0.11, 0.46, 2.4, { attack: 1.8, hold: 4.6, release: 2, lp: 420, send: 0.5 });
      } else if (n === 2) {
        [0, 0.98, 1.96, 2.94].forEach((at, i) => k.t('air_tick', 0.17 - i * 0.03, 0.92, at, { lp: 3800, send: 0.4, loose: 0.005 }));
      } else {
        k.t('chime', 0.026, 1, 0, { send: 0.8, loose: 0.001 });
        k.t('chime', 0.011, 0.5, 0.01, { attack: 0.02, lp: 900, send: 0.8, loose: 0.001 });
      }
    },
  },
  /** The Tollhouse. The foot of a lantern, flat, over a sheet on a plank: three rubs, and the salt coming up. */
  saltRubbed: {
    trim: 1,
    make: (k) => {
      [0, 0.7, 1.45].forEach((at, i) => {
        k.t('m_rub', 0.2, 1.3 - i * 0.08, at, { attack: 0.08, hold: 0.55, release: 0.16, lp: 1500, hp: 110, send: 0.15 });
        k.t('m_brick', 0.09, 0.9 - i * 0.05, at, { attack: 0.1, hold: 0.55, release: 0.16, lp: 1800, hp: 200, send: 0.15 });
        k.t('m_salt', 0.09, 0.6, at + 0.06, { attack: 0.08, hold: 0.45, release: 0.15, lp: 3000, send: 0.12, pan: i * 0.1 - 0.1 });
      });
      k.t('pageTurn', 0.1, 0.75, 2.4, { lp: 2400, send: 0.2 });
    },
  },
} satisfies Record<string, Made>;
