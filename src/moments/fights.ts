// Moments with a sound of their own (see kit.ts): fights, and pages.

import type { Kit, Made } from './kit';

const R = Math.random;

/** The Concordance's five rods, as its machine finds them: D, F, A, C, and the E flat that spoils it. (The chime's take, run at these.) */
const ROD = [0.5, 0.5946, 0.7492, 0.8909, 1.0595];
/** One of them struck, or left sounding. */
const rod = (k: Kit, i: number, gain: number, at: number, o: { attack?: number; hold?: number; release?: number; lp?: number; pan?: number; send?: number } = {}): void => {
  k.t('chime', gain, ROD[Math.max(0, Math.min(4, i))], at, { loose: 0.001, send: 0.6, lp: 2200, attack: 0.004, hold: 2.6, release: 1.2, ...o });
};

export const FIGHTS_MOMENTS = {
  // ---- the Hour-Keeper, counting

  // The hour coming round. One: a tower's bell, near enough to touch, with a loose bolt in it. Two: again, and a step lower,
  // and it is let ring. Three: no bell. The works wind, a tooth at a time, and stop dead with the weight still up.
  chimeCount: {
    trim: 0.45,
    make(k, n) {
      const stroke = (at: number, rate: number, gain: number, hold: number): void => {
        k.t('bell', 0.5 * gain, rate, at, { hold, release: 0.12, send: 0.2, loose: 0.002, hp: 90 });
        k.t('bell', 0.44 * gain, rate * 2, at, { hold: hold * 0.8, release: 0.1, send: 0.2, loose: 0.002, lp: 2600 });
        k.t('hit_bell', 0.12 * gain, 0.85, at, { hold: 0.12, release: 0.06, send: 0.15, lp: 2600 });
        k.weight(76, 52, 0.3, 0.16 * gain, at, 0.15);
        k.t('hit_tin', 0.05 * gain, 1.5, at + 0.045, { hold: 0.05, release: 0.03, hp: 900, send: 0.1 });
        k.t('hit_tin', 0.03 * gain, 1.7, at + 0.11, { hold: 0.04, release: 0.03, hp: 900, send: 0.1 });
      };
      if (n <= 1) {
        k.desk.giveWay(0.3, 0.5);
        stroke(0, 0.5207, 1, 0.56);
      } else if (n === 2) {
        k.desk.giveWay(0.35, 0.6);
        stroke(0, 0.5207, 0.85, 0.3);
        stroke(0.29, 0.4639, 1.05, 0.44);
      } else {
        k.desk.giveWay(0.5, 0.5);
        k.t('wheel', 0.3, 0.9, 0, { hold: 0.6, release: 0.008, send: 0.15, lp: 3600 });
        let at = 0.01;
        for (let i = 0; i < 9; i++) {
          k.t('hit_metal', 0.16 + i * 0.012, 1.15 + i * 0.035, at, { hold: 0.03, release: 0.015, hp: 420, lp: 4200, send: 0.12 });
          k.t('skin', 0.1, 1.5 + i * 0.04, at, { hold: 0.04, release: 0.02, send: 0.05 });
          at += 0.088 - i * 0.0045;
        }
        k.t('creak', 0.24, 0.95, 0.02, { attack: 0.3, hold: 0.58, release: 0.01, send: 0.1, lp: 1700, take: 0 });
        k.weight(58, 92, 0.72, 0.12, 0, 0.05, 0.4);
      }
    },
  },

  // ---- those who go, and nobody said their names

  // Somebody leaving: wet cloth drawn back along stone, and a breath going out, and both of them darker as they go. (One: a
  // wick-man, who is mostly wick.)
  goes: {
    trim: 0.34,
    make(k, n) {
      const far = n === 1 ? 0.6 : 1;
      if (n === 1) k.t('puff', 0.17, 0.72, 0.05, { lp: 1800, send: 0.4, pan: -0.35 });
      k.t('squelch', 0.17 * far, 0.55, 0, { lp: 1500, send: 0.3, pan: -0.2, attack: 0.03 });
      k.sink('cloth', 0.5 * far, 0.7, 0.42, 1.05, 0.03, [2600, 380], 0.4);
      k.sink('m_shingle', 0.34 * far, 0.85, 0.5, 1.1, 0.05, [2400, 260], 0.5);
      k.sink('m_sigh', 0.5 * far, 0.8, 0.6, 1.15, 0.14, [2300, 300], 0.6);
    },
  },
  // Hesk, and a brand let fall in the heather: one soft knock. It ticks. Then two steps going off over ash, and the smoke
  // closing after them. There is no note in it anywhere.
  brandDown: {
    trim: 0.6,
    make(k) {
      k.desk.giveWay(0.55, 2.6);
      k.t('step_grass', 0.34, 0.7, 0, { lp: 3400, send: 0.15, pan: -0.15 });
      k.t('hit_metal', 0.16, 0.42, 0.03, { hold: 0.1, release: 0.07, lp: 800, send: 0.15, pan: -0.15 });
      k.t('skin', 0.2, 0.85, 0.03, { lp: 900, send: 0.15, pan: -0.15 });
      k.weight(84, 50, 0.18, 0.13, 0.03, 0.1);
      [0.42, 0.61, 0.95, 1.5, 1.62, 2.3].forEach((at, i) => k.t('m_coal', 0.13 - i * 0.014, 1.25, at, { hold: 0.045, release: 0.03, hp: 700, send: 0.08, pan: -0.15 }));
      [0.98, 1.56].forEach((at, i) => k.t('step_ash', 0.26 - i * 0.09, 0.78 - i * 0.04, at, { lp: 2400 - i * 900, send: 0.35 + i * 0.2, pan: -0.35 - i * 0.2 }));
      k.air('lowpass', 1100, 170, 1.7, 0.075, 1.35, { attack: 0.6, pan: -0.45, send: 0.5 });
      k.t('m_fall', 0.15, 0.55, 1.75, { take: 0, attack: 0.5, lp: 1000, send: 0.6, pan: -0.45 });
    },
  },

  // ---- bells

  // Three of them struck as one, after a whole fight of one at a time: D, and A over it, and under them a B flat with a crack
  // in it. None of them is quite with the others, and the loft hums with the difference.
  threeBells: {
    trim: 0.5,
    make(k) {
      k.desk.giveWay(0.6, 2);
      const ring = { hold: 3.1, release: 1.3, send: 0.75, loose: 0, hp: 150 };
      k.t('bell', 0.46, 0.5207, 0, { ...ring, pan: -0.45 });
      k.t('bell', 0.42, 0.7802, 0.004, { ...ring, pan: 0.05 });
      k.t('bell', 0.46, 1.0414, 0.002, { ...ring, pan: -0.2, hold: 1.8 });
      k.t('bell', 0.2, 0.7871, 0.004, { ...ring, pan: 0.3, attack: 0.05 });
      k.t('bell_cracked', 0.52, 0.4797, 0.007, { ...ring, pan: 0.45 });
      k.t('bell_cracked', 0.22, 0.4868, 0.007, { ...ring, pan: -0.2, attack: 0.05 });
      k.t('m_bronze', 0.2, 0.89, 0.02, { attack: 0.1, hold: 2.6, release: 1.4, send: 0.8, lp: 2400 });
      k.t('hit_bell', 0.34, 0.8, 0, { hold: 0.3, release: 0.2, send: 0.5 });
      k.weight(62, 42, 1.4, 0.18, 0, 0.4, 0.008);
    },
  },

  // A hammer of brass drawn back, and let go on a rod, and the rod left humming; and under it, hardly there, every other one
  // that is still sounding. You can hear how many there are. The last of them does not belong.
  toneUp: {
    trim: 0.22,
    make(k, n) {
      const i = Math.max(1, Math.min(4, n)) - 1;
      k.t('wheel', 0.14, 0.8, 0, { hold: 0.13, release: 0.02, send: 0.2, lp: 3000 });
      k.t('hit_metal', 0.12, 0.7, 0.16, { hold: 0.05, release: 0.04, lp: 2200, send: 0.3 });
      // (A tower's bell chamber sings along with a D: the first of them is struck more softly.)
      rod(k, i, i ? 0.42 : 0.22, 0.16, { hold: 2.4, release: 1.1 });
      for (let j = 0; j < i; j++) rod(k, j, 0.13, 0.3 + j * 0.02, { attack: 0.35, hold: 2.2, release: 1.2, pan: (j % 2 ? 1 : -1) * 0.35, send: 0.8 });
      k.weight(73.4, 73.4, 1.4, 0.05, 0.17, 0.3, 0.06);
    },
  },
  // Palms on bronze, two of them, and one note put out like a wick.
  toneHeld: {
    trim: 0.5,
    make(k, n) {
      rod(k, n, 0.3, 0, { hold: 0.17, release: 0.05, send: 0.25 });
      k.t('slap', 0.2, 0.62, 0.13, { lp: 1300, send: 0.15 });
      k.t('slap', 0.16, 0.56, 0.21, { lp: 1100, send: 0.15, pan: 0.2 });
      k.t('cloth', 0.17, 0.75, 0.14, { lp: 1900, send: 0.15 });
      k.weight(82, 58, 0.35, 0.1, 0.14, 0.15);
    },
  },
  // One rod shaken out of its socket: a knock, and then it is on the floor, ringing, and going away over it.
  toneLoose: {
    trim: 0.5,
    make(k, n) {
      k.t('hit_metal', 0.3, 0.72, 0, { hold: 0.16, release: 0.1, send: 0.4, lp: 3200 });
      rod(k, n, 0.2, 0.02, { hold: 0.5, release: 0.3, pan: -0.1 });
      [0.3, 0.52, 0.68, 0.79, 0.86, 0.91].forEach((at, i) => {
        const pan = 0.1 + i * 0.13;
        k.t('hit_metal', 0.19 - i * 0.026, 1.1 + i * 0.04, at, { hold: 0.09, release: 0.07, hp: 320, lp: 3400 - i * 300, send: 0.45, pan });
        if (i < 3) rod(k, n, 0.12 - i * 0.03, at, { hold: 0.3, release: 0.25, pan });
      });
      k.t('wheel', 0.07, 0.6, 0.95, { attack: 0.05, hold: 0.7, release: 0.4, lp: 1800, send: 0.6, pan: 0.8 });
    },
  },
  // Every name in the registers. All five rods at once, on the great bell's own D, with a crowd whispering inside the sound;
  // and when it has gone there is a long time with nothing in it.
  everyTone: {
    trim: 0.14,
    make(k) {
      k.desk.giveWay(0.85, 5.2);
      k.t('bell', 0.62, 0.5207, 0, { hold: 3.2, release: 1.4, send: 0.7, loose: 0, hp: 160 });
      k.t('gong', 0.4, 0.51, 0, { hold: 3, release: 1.4, send: 0.6, loose: 0, lp: 1400, hp: 110 });
      for (let i = 0; i < 5; i++) rod(k, i, 0.3 - i * 0.012, i * 0.006, { hold: 3, release: 1.4, pan: (i - 2) * 0.3, send: 0.8, lp: 3000 });
      k.weight(58, 34, 1.8, 0.2, 0, 0.35, 0.006);
      k.t('hit_metal', 0.28, 0.5, 0, { hold: 0.3, release: 0.2, send: 0.5, lp: 2600 });
      k.t('m_whisper', 0.3, 0.82, 0.12, { attack: 0.35, send: 0.7, pan: -0.55, lp: 4200 });
      k.t('m_whisper', 0.28, 0.72, 0.7, { attack: 0.3, send: 0.7, pan: 0.55, lp: 3400 });
      k.t('wall', 0.3, 0.74, 0.25, { attack: 0.6, hold: 2.8, release: 1.1, send: 0.6, lp: 3000 });
    },
  },

  // ---- the names that end it

  // Somebody remembering, which is not the same as finding. A breath held; one low note on the rim of a glass; and under it,
  // very near, something of theirs. Nought is Mother Aubel: a knife set down on a bench, and two notes hummed over the work.
  // One is the choir-sisters: the same note, found by three throats, one after another. Two is Hesk: iron on stone, and that is all.
  recalls: {
    trim: 0.8,
    make(k, n) {
      k.desk.giveWay(0.75, 2.2);
      if (n === 0) {
        k.t('blade', 0.17, 0.7, 0.4, { hold: 0.14, release: 0.1, lp: 3600, send: 0.08 });
        k.t('hit_wood', 0.1, 0.95, 0.46, { lp: 2600, hp: 160, send: 0.08 });
        // (Closed-mouthed: a throat with everything over it taken off.)
        k.t('m_choir', 0.85, 0.4454, 0.95, { take: 1, attack: 0.09, hold: 0.42, release: 0.14, lp: 1000, send: 0.1, loose: 0.004 });
        k.t('m_choir', 0.85, 0.3968, 1.42, { take: 1, attack: 0.08, hold: 0.62, release: 0.34, lp: 900, send: 0.1, loose: 0.004 });
      } else if (n === 1) {
        // (The glass is on D. So are they, once they have got there.)
        [[0.7, -0.45, 0.965], [1.05, 0.4, 1.03], [1.42, 0, 0.98]].forEach(([at, pan, off], i) => {
          const rate = i === 2 ? 0.2972 : 0.5943;
          // (Each comes at it from a little to one side.)
          k.t('m_choir', 0.1, rate * off, at - 0.06, { take: 1, attack: 0.08, hold: 0.2, release: 0.12, lp: 1200, send: 0.4, pan, loose: 0.003 });
          k.t('m_choir', 0.3 - i * 0.02 + (i === 2 ? 0.14 : 0), rate, at, { take: 1, attack: 0.16, hold: 1.15 - i * 0.1, release: 0.5, lp: 1300 + i * 200, send: 0.5, pan, loose: 0.003 });
        });
      } else {
        k.t('hit_stone', 0.14, 0.7, 0.62, { lp: 2200, send: 0.12 });
        k.t('hit_metal', 0.13, 0.45, 0.62, { hold: 0.13, release: 0.08, lp: 1300, send: 0.12 });
        k.t('hit_metal', 0.06, 0.46, 0.79, { hold: 0.07, release: 0.05, lp: 1100, send: 0.1 });
      }
    },
  },

  // The Leviathan, and one length of it with a name on: wet vellum drawn off something enormous, slowing as it comes, and the
  // letters ticking off it like shingle. Then the name is in the lantern: a low note on glass, and the flame takes it. One is
  // Vespera's own people, and a breath caught, somewhere behind. Two is the forty-one, off a whole flank of it, and every one ticks.
  peel: {
    trim: 0.42,
    make(k, n) {
      const long = n === 2 ? 3 : 1.4;
      const ticks = n === 2 ? 41 : 13;
      k.desk.giveWay(0.6, long + 1.4);
      const strips = n === 2 ? [0, 0.85, 1.75] : [0];
      strips.forEach((at, i) => {
        const len = n === 2 ? 1.25 : long;
        k.sink('m_rip', 0.4 - i * 0.07, 0.72 - i * 0.08, 0.32 - i * 0.02, len, at, [3600 - i * 700, 800], 0.45);
        k.sink('m_shingle', 0.36 - i * 0.06, 0.9 - i * 0.1, 0.5, len, at, [2600 - i * 500, 420], 0.5);
      });
      k.t('m_wet', 0.32, 0.55, 0, { lp: 2200, send: 0.3 });
      k.t('creak', 0.14, 0.42, 0.1, { attack: 0.3, hold: long, release: 0.4, lp: 900, send: 0.6, take: 0 });
      for (let i = 0; i < ticks; i++) {
        // (Fast, and then slower: the strip is coming to its end.)
        const u = (i + 0.5) / ticks;
        k.t('m_salt', 0.2 - u * 0.08, 0.7 + R() * 0.25, long * (1 - Math.sqrt(1 - u)) * 0.97 + 0.04, { hold: 0.035, release: 0.025, hp: 700, lp: 4400, send: 0.25, pan: -0.5 + u * 0.6 });
      }
      k.weight(66, 44, long, 0.12, 0, 0.3, 0.3);
      if (n === 1) k.t('m_inhale', 0.3, 0.98, 0.5, { take: 0, attack: 0.05, hold: 0.46, release: 0.012, send: 0.12, pan: 0.45, lp: 3600 });
      const read = n === 2 ? 3 : 1.2;
      k.t('glass', 0.5, 0.6826, read, { attack: 0.03, send: 0.8, loose: 0.001 });
      k.t('catch', 0.2, 0.95, read + 0.42, { send: 0.2, lp: 2600, pan: 0.3 });
    },
  },

  // ---- the Everkept, put down a country at a time

  // One: the ink runs off it, a great wet sheet, and pages after it. Two: a crack through bronze, and another, and another, and
  // the pieces roll. Three: a glasshouse coming down, a long way off, and then only sand. Four: a dry shelf giving, and whoever
  // was kept on it sitting down. Five: a stone parts with one knock and the ash runs out; and there is nothing more to break,
  // only every small flame there ever was, and all of them near.
  layer: {
    trim: 0.8,
    make(k, n) {
      k.desk.giveWay(0.6, 2.4);
      if (n <= 1) {
        k.t('rush', 0.34, 0.62, 0, { attack: 0.25, hold: 1.5, release: 0.8, lp: 1700, send: 0.5, pan: -0.15 });
        k.sink('m_sheet', 0.3, 0.42, 0.24, 1.3, 0.05, [2600, 600], 0.5);
        k.t('squelch', 0.3, 0.5, 0.08, { lp: 1600, send: 0.4 });
        k.t('slap', 0.2, 0.42, 1.05, { lp: 1200, send: 0.5 });
        k.t('slosh', 0.2, 0.6, 1.05, { lp: 1500, send: 0.5 });
        k.weight(62, 38, 0.9, 0.2, 1.04, 0.3, 0.03);
        [1.3, 1.62, 1.98, 2.42].forEach((at, i) => k.t('pageTurn', 0.24 - i * 0.045, 0.7 - i * 0.05, at, { lp: 2300 - i * 340, send: 0.5, pan: (i % 2 ? 1 : -1) * 0.3 }));
      } else if (n === 2) {
        [[0, 0.62, -0.35], [0.42, 0.55, 0.3], [0.78, 0.46, 0]].forEach(([at, rate, pan], i) => {
          k.t('bell_cracked', 0.36, rate, at, { hold: i === 2 ? 1 : 0.34, release: i === 2 ? 0.6 : 0.05, send: 0.6, loose: 0.004, pan });
          k.t('icecrack', 0.3, 0.62 - i * 0.06, at, { hold: 0.45, release: 0.2, lp: 4600 - i * 900, send: 0.5, pan });
          k.weight(74 - i * 8, 42, 0.5, 0.2, at, 0.3);
        });
        [1.15, 1.42, 1.62, 1.78, 1.9, 1.99, 2.06].forEach((at, i) => k.t('hit_bell', 0.26 - i * 0.031, 0.62 + (i % 3) * 0.07, at, { hold: 0.22, release: 0.14, lp: 2400 - i * 180, send: 0.6, pan: -0.1 + i * 0.1 }));
        k.t('grind', 0.11, 1.2, 1.5, { attack: 0.2, hold: 0.9, release: 0.5, lp: 1300, send: 0.6, pan: 0.4 });
      } else if (n === 3) {
        [0, 0.3, 0.52, 0.95].forEach((at, i) => k.t('shards', 0.36 - i * 0.05, 0.62 + i * 0.05, at, { lp: 2700 - i * 260, send: 1, pan: -0.5 + i * 0.3 }));
        [0, 0.34, 0.6].forEach((at, i) => k.t('crit_glass', 0.24, 0.5 + i * 0.06, at, { lp: 2100, send: 1, pan: 0.4 - i * 0.35 }));
        k.t('splinter', 0.26, 0.42, 0.12, { lp: 1000, send: 1 });
        k.weight(56, 34, 1.4, 0.18, 0.04, 0.5, 0.06);
        k.t('m_salt', 0.2, 0.5, 1.35, { attack: 0.4, lp: 3800, send: 0.5 });
        k.t('grains', 0.15, 0.5, 1.7, { attack: 0.3, hold: 1.4, release: 0.7, lp: 3200, send: 0.5 });
      } else if (n === 4) {
        k.t('creak', 0.32, 0.62, 0, { hold: 0.5, release: 0.05, lp: 2200, send: 0.3, take: 0 });
        k.t('splinter', 0.3, 0.6, 0.44, { lp: 2400, send: 0.35 });
        k.t('m_salt', 0.36, 0.55, 0.5, { attack: 0.05, send: 0.4, lp: 4600, pan: -0.2 });
        k.t('crumble', 0.34, 0.95, 0.5, { hold: 1.1, release: 0.6, hp: 180, lp: 3400, send: 0.4 });
        k.weight(68, 40, 0.6, 0.18, 0.5, 0.25, 0.02);
        // Whoever stood in it.
        k.t('bodyfall', 0.26, 0.72, 1.55, { lp: 1300, send: 0.3, pan: 0.15 });
        k.t('cloth', 0.24, 0.6, 1.42, { lp: 1700, send: 0.25, pan: 0.15 });
        k.t('breathOut', 0.2, 0.7, 1.85, { lp: 2200, send: 0.3, pan: 0.15 });
      } else {
        k.t('crit_stone', 0.5, 0.5, 0, { send: 0.5 });
        k.t('m_slab', 0.42, 0.95, 0, { send: 0.4 });
        k.weight(66, 34, 0.7, 0.28, 0, 0.35);
        k.t('m_grit', 0.26, 0.7, 0.16, { attack: 0.2, lp: 3000, send: 0.4 });
        k.t('step_ash', 0.2, 0.5, 0.35, { lp: 2400, send: 0.35 });
        k.air('lowpass', 1900, 500, 1.5, 0.09, 0.3, { attack: 0.4, send: 0.4 });
        // (There is no room round these.)
        k.t('m_flame', 0.24, 1.25, 1.7, { attack: 0.8, hold: 1.7, release: 1, lp: 3400, send: 0.05, take: 0 });
        for (let i = 0; i < 26; i++) k.t('catch', 0.035 + R() * 0.045, 1.15 + R() * 0.5, 1.45 + Math.pow(i / 26, 0.8) * 1.5 + R() * 0.05, { hold: 0.2, release: 0.12, lp: 3000, hp: 240, send: 0.06, pan: R() * 1.6 - 0.8 });
      }
    },
  },
  // What everybody carries, heavier than it was. Nothing strikes: old timber taking a load, and a breath pressed out of
  // somebody.
  weighs: {
    trim: 0.5,
    make(k) {
      k.t('creak', 0.4, 0.55, 0, { attack: 0.25, hold: 1.1, release: 0.4, lp: 1500, send: 0.35, take: 0 });
      k.t('groan', 0.34, 0.8, 0.08, { attack: 0.35, hold: 1.1, release: 0.5, lp: 1100, send: 0.35 });
      k.t('m_sigh', 0.36, 0.72, 0.38, { take: 1, attack: 0.09, lp: 2000, send: 0.2 });
      k.weight(64, 46, 1.2, 0.16, 0, 0.25, 0.4);
    },
  },

  // ---- the Overfed Kiln

  // A flue's roar, shoved into the shape of a syllable and out through brick. There is somebody's vowel in it, very nearly;
  // you would not swear that it was a word.
  kilnShout: {
    trim: 0.5,
    make(k) {
      k.desk.giveWay(0.45, 0.7);
      const old = R() < 0.5;
      k.t('roar', 0.5, 0.95, 0, { attack: 0.03, hold: 0.58, release: 0.12, lp: 1300, hp: 130, send: 0.35 });
      k.t('m_groan', 0.44, old ? 0.92 : 1.5, 0.02, { take: 0, attack: 0.05, hold: 0.52, release: 0.13, lp: 1700, send: 0.35 });
      // The mouth of it, opening and closing.
      const up = old ? 1 : 1.3;
      k.air('bandpass', 380 * up, 800 * up, 0.24, 0.34, 0, { attack: 0.05, q: 4.5, send: 0.35, out: 0.05 });
      k.air('bandpass', 800 * up, 470 * up, 0.44, 0.34, 0.2, { attack: 0.05, q: 4.5, send: 0.35, out: 0.2 });
      k.air('bandpass', 1050 * up, 1500 * up, 0.24, 0.13, 0, { attack: 0.05, q: 6, send: 0.35, out: 0.05 });
      k.air('bandpass', 1500 * up, 980 * up, 0.44, 0.13, 0.2, { attack: 0.05, q: 6, send: 0.35, out: 0.2 });
      k.t('m_brick', 0.14, 0.7, 0, { hold: 0.2, release: 0.1, lp: 1200, send: 0.2 });
      k.weight(86, 60, 0.6, 0.1, 0, 0.2, 0.04);
    },
  },
  // A third of it gone: a course of firebrick letting go and coming down over itself, and the ash hissing after. Then the draught
  // finds the hole. It is a higher note than it was; the second time, higher again.
  crumbles: {
    trim: 0.5,
    make(k, n) {
      k.desk.giveWay(0.5, 1.8);
      const less = n >= 2 ? 1.12 : 1;
      k.t('m_brick', 0.4, 0.62 * less, 0, { hold: 0.5, release: 0.2, lp: 2200, send: 0.3 });
      k.t('crit_stone', 0.44, 0.56 * less, 0.14, { send: 0.45 });
      k.t('crumble', 0.5, 0.78 * less, 0.12, { send: 0.45, pan: -0.25 });
      k.t('crumble', 0.32, 0.6 * less, 0.55, { send: 0.5, pan: 0.15, lp: 2400 });
      [0.42, 0.66, 0.84, 1.1, 1.32, 1.7].forEach((at, i) => k.t('hit_stone', 0.22 - i * 0.025, 0.55 + R() * 0.16, at, { send: 0.45, lp: 2800, pan: R() * 0.8 - 0.5 }));
      k.weight(60, 32, 1.5, 0.19, 0.13, 0.35);
      k.t('m_coal', 0.17, 0.8, 1.3, { attack: 0.3, hold: 1.2, release: 0.8, send: 0.4 });
      k.t('m_grit', 0.13, 0.7, 1.2, { attack: 0.3, lp: 3000, send: 0.4 });
      const note = n >= 2 ? 620 : 415;
      k.air('bandpass', note * 0.72, note, 2, 0.3, 1.5, { attack: 0.9, q: 9, send: 0.6, out: 0.9 });
      k.air('bandpass', note * 1.5, note * 2.02, 1.8, 0.1, 1.6, { attack: 0.9, q: 9, send: 0.6, out: 0.8 });
    },
  },

  // ---- a hero gets up off the ground

  // The other half of each one's fall. A breath dragged in as if from under water; cloth; a knee, and then a boot. Then something
  // small that is theirs, by who they are (RISEN in main.ts). None of it is glad. They would rather have stayed down.
  risen: {
    trim: 0.5,
    make(k, n) {
      const on = 0.35;
      k.desk.giveWay(0.3, 1.2, on);
      if (n !== 6) {
        k.t('breathIn', 0.26, 0.74, on, { attack: 0.12, lp: 2500, send: 0.15 });
        k.t('m_inhale', 0.17, 0.8, on + 0.04, { take: 1, lp: 1800, send: 0.15 });
      }
      k.t('cloth', 0.24, 0.72, on + 0.3, { lp: 2300, send: 0.2 });
      k.t('skin', 0.16, 0.75, on + 0.62, { lp: 900, send: 0.15 });
      k.t('step_stone', 0.2, 0.72, on + 0.98, { send: 0.25 });
      k.weight(74, 50, 0.22, 0.09, on + 0.98, 0.12);
      const at = on + 1.18;
      if (n === 0) {
        // Sera: the bail lifted, and the flame finding its height.
        k.t('lantern', 0.2, 0.82, at, { send: 0.2 });
        k.t('catch', 0.13, 0.74, at + 0.26, { lp: 1500, send: 0.25 });
      } else if (n === 1) {
        // Bryn: salt, shaken off.
        [0, 0.16, 0.29].forEach((a, i) => k.t('grains', 0.17 - i * 0.03, 0.95, at + a, { hold: 0.14, release: 0.07, send: 0.15 }));
      } else if (n === 2) {
        // Linnet: her pages, squared on a knee.
        k.t('pageTurn', 0.15, 0.85, at, { lp: 3200, send: 0.15 });
        [0.3, 0.46].forEach((a) => k.t('confirm', 0.15, 0.8, at + a, { lp: 2400, send: 0.1 }));
      } else if (n === 3) {
        // Odalys: a coal, breathed on.
        k.t('breathOut', 0.13, 0.9, at - 0.05, { hold: 0.5, release: 0.2, lp: 2200, send: 0.1 });
        k.t('m_coal', 0.22, 1, at + 0.12, { attack: 0.3, hold: 0.7, release: 0.4, send: 0.15 });
      } else if (n === 4) {
        // Ilm: the book, picked up.
        k.t('bookClose', 0.13, 0.85, at, { lp: 1900, send: 0.15 });
        k.t('pageTurn', 0.09, 0.8, at + 0.24, { lp: 2400, send: 0.2 });
      } else if (n === 5) {
        // Wren: a rim starting to sing, and thinking better of it.
        k.t('m_rim', 0.11, 0.6954, at - 0.05, { attack: 0.5, hold: 0.95, release: 0.4, send: 0.5, loose: 0.002 });
      } else if (n === 6) {
        // Tollen: one knock, a little crooked. He has no breath to drag.
        k.t('creak', 0.12, 0.8, on, { hold: 0.7, release: 0.2, lp: 1500, send: 0.2, take: 1 });
        k.t('bell_cracked', 0.17, 0.83, at + 0.1, { hold: 0.7, release: 0.35, send: 0.5, loose: 0.006, lp: 2600 });
        k.t('hit_wood', 0.09, 0.85, at + 0.1, { lp: 1600, send: 0.2 });
      }
    },
  },

  // ---- the ground itself

  // One wave, up stone stairs out of the dark on the left. It breaks at the knee, and then it goes back down between the treads
  // for a long time, with grit in it. It was not for anybody.
  surge: {
    trim: 0.62,
    make(k) {
      k.desk.giveWay(0.35, 1.8);
      k.t('m_under', 0.3, 0.8, 0, { attack: 0.4, hold: 1.1, release: 0.4, lp: 1100, send: 0.4, pan: -0.7 });
      k.t('rush', 0.4, 0.8, 0, { attack: 0.55, hold: 1.2, release: 0.5, lp: 2200, send: 0.4, pan: -0.6 });
      k.t('m_wave', 0.52, 0.86, 0.42, { take: 1, attack: 0.28, lp: 4200, send: 0.45, pan: -0.25 });
      [0.3, 0.58, 0.82].forEach((at, i) => k.t('slap', 0.17 + i * 0.05, 0.5 + i * 0.04, at, { lp: 1200 + i * 300, send: 0.5, pan: -0.6 + i * 0.25 }));
      k.weight(58, 42, 1.1, 0.2, 0.4, 0.3, 0.3);
      k.t('m_shingle', 0.36, 0.72, 1.55, { attack: 0.35, lp: 3200, send: 0.45, pan: -0.2 });
      k.t('m_grit', 0.16, 0.65, 1.75, { attack: 0.35, lp: 2600, send: 0.4, pan: -0.45 });
      k.sink('m_wave', 0.2, 0.7, 0.4, 2, 1.7, [1800, 260], 0.6);
      [2.3, 2.75, 3.3].forEach((at, i) => k.t('bubbles', 0.1 - i * 0.022, 1.25, at, { hold: 0.12, release: 0.08, lp: 1900, send: 0.6, pan: -0.5 - i * 0.12 }));
    },
  },
  // Lightning, here: the air split, white and quite dry, over your head. One hot tick where it went into the ground. A whole
  // second of nothing, and only then the rest of it, going away. (One: with a roof between.)
  skySplits: {
    trim: 0.38,
    make(k, n) {
      const roof = n === 1;
      const dull = (lp: number): number => (roof ? Math.min(lp, 1100) : lp);
      k.desk.giveWay(0.5, 1.2);
      k.air(roof ? 'lowpass' : 'highpass', roof ? 1100 : 1500, roof ? 300 : 700, 0.07, 0.5, 0, { attack: 0.0015, send: 0.06 });
      k.t('m_sheet', 0.62, 0.95, 0, { take: 0, hold: 0.2, release: 0.12, lp: dull(9000), send: 0.06 });
      k.t('m_rip', 0.42, 1.25, 0.03, { take: 0, hold: 0.26, release: 0.14, lp: dull(7000), send: 0.06 });
      k.t('m_snap', 0.4, 0.8, 0.012, { hold: 0.14, release: 0.08, lp: dull(6000), send: 0.06 });
      k.t('crit_wood', 0.3, 0.6, 0.004, { hold: 0.25, release: 0.12, lp: dull(3200), send: 0.06 });
      k.weight(88, 38, 0.32, 0.34, 0.004, 0.08);
      if (!roof) {
        k.t('hit_metal', 0.17, 1.9, 0.52, { hold: 0.03, release: 0.03, hp: 900, send: 0.05 });
        k.t('m_sizzle', 0.3, 1.1, 0.5, { hold: 0.14, release: 0.12, send: 0.06 });
      }
      k.t('thunder_far', 0.66, 0.95, 1.12, { attack: 0.12, send: 0.35, lp: dull(6000) });
      k.t('thunder_mid', 0.36, 0.7, 1.3, { attack: 0.4, send: 0.35, lp: dull(1500) });
    },
  },

  // ---- the Court, for a breath

  // Heavy cloth, drawn aside very slowly, and by nobody. Three mouths, near, less near and far, each letting go of the last of a
  // breath it has been holding since the Reading. Then all three take it back at once, and the cloth is there again. There is no
  // room round any of it: nothing answers.
  glimpse: {
    trim: 0.5,
    make(k) {
      k.desk.giveWay(0.7, 2.6);
      const dry = { send: 0 };
      k.t('m_fall', 0.34, 0.5, 0, { take: 0, attack: 0.5, hold: 1.05, release: 0.12, lp: 1500, pan: -0.15, ...dry });
      k.t('cloth', 0.3, 0.42, 0.18, { attack: 0.35, hold: 0.85, release: 0.15, lp: 1900, pan: 0.1, ...dry });
      ([[1.08, 0.24, -0.12, 3000, 0.95, 1], [1.2, 0.17, 0.4, 1900, 0.85, 2], [1.3, 0.13, -0.5, 1100, 0.78, 0]] as const).forEach(([at, gain, pan, lp, rate, take]) =>
        k.t('m_sigh', gain, rate, at, { take, attack: 0.06, hold: 0.46, release: 0.16, lp, pan, ...dry }));
      ([[-0.12, 0.34, 3200, 1], [0.4, 0.24, 2000, 0.92], [-0.5, 0.18, 1300, 0.84]] as const).forEach(([pan, gain, lp, rate], i) =>
        k.t('m_inhale', gain, rate, 1.8 + i * 0.015, { take: 0, attack: 0.2, hold: 0.52 - i * 0.015, release: 0.01, lp, pan, ...dry }));
      k.t('m_fall', 0.4, 0.95, 2.29, { take: 1, hold: 0.2, release: 0.12, lp: 900, ...dry });
    },
  },

  // ---- the dark

  // Not there: and, a half second late, cloth moving somewhere else, further back than you were looking. `n` is which side.
  elsewhere: {
    trim: 0.5,
    make(k, n) {
      const pan = n < 0 ? -0.85 : 0.6;
      k.t('step_stone', 0.2, 0.86, 0.17, { send: 0.3, lp: 3000, pan: 0.35 });
      k.t('m_fall', 0.36, 0.85, 0.5, { take: 1, lp: 1500, send: 0.9, pan });
      k.t('cloth', 0.24, 0.7, 0.54, { hold: 0.28, release: 0.14, lp: 1700, hp: 180, send: 0.9, pan });
    },
  },

  // ---- pages

  // One large old leaf, taken by the corner and laid over: rag paper, and nobody else in the room. (One: the last of them. Lower,
  // slower, and the book is left lying open.)
  leafOver: {
    trim: 0.38,
    make(k, n) {
      const slow = n === 1 ? 0.86 : 1;
      k.t('cloth', 0.05, 1.3 * slow, 0, { hold: 0.12, release: 0.06, hp: 600, lp: 3800, send: 0 });
      k.t('m_leaves', 0.09, 0.66 * slow, 0.05, { attack: 0.16, hold: 0.55 / slow, release: 0.2, lp: 2600, send: 0 });
      k.t('pageTurn', 0.24, 0.62 * slow, 0.12, { lp: 4200, send: 0.02 });
      k.t('m_fall', 0.1, 0.9 * slow, 0.62 / slow, { take: 1, lp: 1300, send: 0 });
      if (n === 1) {
        k.t('bookOpen', 0.13, 0.6, 0.9, { lp: 1500, send: 0.02 });
        k.weight(82, 58, 0.16, 0.035, 0.92, 0);
      }
    },
  },
  // A thumb down the fore-edge, and a few leaves falling together: back through the book, or on.
  thumbed: {
    trim: 1.2,
    make(k, n) {
      const way = n < 0 ? 0.92 : 1.05;
      [0, 0.035, 0.066, 0.094, 0.12].forEach((at, i) => k.t('nib', 0.055 - i * 0.004, (0.7 + i * 0.05) * way, at, { lp: 2800, send: 0, pan: (n < 0 ? 0.15 : -0.15) * (1 - i / 2.5) }));
      k.t('m_leaves', 0.2, 1.2 * way, 0.03, { hold: 0.22, release: 0.1, lp: 3600, send: 0.02 });
      k.t('pageTurn', 0.08, 1.12 * way, 0.14, { hold: 0.2, release: 0.09, lp: 3200, send: 0.02 });
    },
  },
} satisfies Record<string, Made>;
