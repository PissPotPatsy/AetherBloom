// Moments with a sound of their own (see kit.ts): the tunnels, the halls, the road, the sea and what is under it.

import type { Kit, Made } from './kit';

/** The signs that name a noise, or a want of one: these are made here, in this order. Every other sign is the thing's own voice, from far under the boat (creatures.ts, sign). */
export const SIGNS_MADE = ['bellshard', 'casement', 'mooringwife', 'inkscribe', 'thedeaf', 'saltcrab', 'unwritten', 'brood'];

/** The places that have something to say to whoever has stopped on the road to look at them, in the order `sight` is told them by. Of any other, only the music draws back. */
export const SIGHTS_HEARD = [
  'everbell', 'kilnhold', 'greatkiln', 'choir', 'quire', 'stacks', 'brinehouses', 'motherpane', 'orchard', 'bellwold', 'tollhouse', 'reedways',
  'cinder', 'saltmere', 'hall', 'row', 'market', 'steps', 'court', 'bridge', 'lanternroom', 'inksea', 'edge',
];

/** The place's own air held back, and let in again: for what is heard by what it takes away. */
function holdAir(k: Kit, to: number, at: number, secs: number): void {
  const g = k.desk.air.gain;
  const t = k.desk.now + at;
  g.setTargetAtTime(0.5 * to, t, 0.09);
  g.setTargetAtTime(0.5, t + secs, 0.7);
}

/** A flame taking hold a long way off, under water: the soft of it, and nothing of the crack. */
const wick = (k: Kit, gain: number, at: number, pan: number, lp: number, send: number): void => {
  k.t('catch', gain, 0.72 + Math.random() * 0.16, at, { pan, lp, send });
};

export const BETWEEN_MOMENTS = {
  // ---------------------------------------------------------------- aboard the Quiet

  /** Something has seen the lantern, and what is heard of it is the noise the page says. It is over before the choice is. */
  sign: {
    trim: 0.6,
    make: (k, n) => {
      if (n < 6) k.desk.giveWay(0.35, 2.2, 0.5);
      switch (n) {
        case 0:
          // Bronze, struck in another room: three rings of it, each wider than the last, coming up through the water.
          [0, 0.72, 1.44].forEach((at, i) => k.t('bell_cracked', 0.2 + i * 0.05, 0.62, 0.6 + at, { attack: 0.03, lp: 420 + i * 160, send: 0.9, hold: 0.95, release: 0.6, loose: 0.004, pan: 0.25 - i * 0.12 }));
          k.weight(98, 92, 2.2, 0.07, 0.6, 0.4, 0.7);
          break;
        case 1:
          // A sash, a long way down; and one knuckle on the glass of it.
          k.t('m_creak', 0.24, 0.6, 0.6, { attack: 0.3, lp: 560, send: 0.7, take: 0, hold: 1.5, release: 0.5 });
          k.t('m_shard', 0.42, 0.62, 2.2, { lp: 900, hp: 180, send: 0.8, take: 1, hold: 0.5, release: 0.4 });
          k.t('hit_wood', 0.16, 0.9, 2.2, { lp: 700, send: 0.5 });
          break;
        case 2:
          // The way comes off her all at once; and then the rope over the stern takes the weight of the boat, and goes on taking it.
          k.t('hit_wood', 0.3, 0.42, 0.55, { lp: 620, send: 0.4 });
          k.t('slosh', 0.09, 0.62, 0.55, { lp: 900, send: 0.3, take: 1 });
          k.t('m_rope', 0.4, 0.62, 0.95, { attack: 0.12, lp: 1100, send: 0.35, take: 1, pan: -0.35 });
          k.t('m_rope', 0.3, 0.7, 1.5, { attack: 0.1, lp: 1500, hp: 180, send: 0.4, take: 0, pan: -0.25 });
          k.weight(74, 58, 1.8, 0.06, 1.1, 0.3, 0.5);
          break;
        case 3:
          // A nib on the wrong side of the planks: a stroke, a stroke, and a long one, in time with the pole.
          [0.6, 1.25, 1.9].forEach((at, i) => k.t('m_nib', 0.34 + i * 0.04, 0.52, at, { attack: 0.04, lp: 1250, hp: 170, send: 0.3, take: i === 2 ? 0 : 1, hold: i === 2 ? 1.1 : 0.42, release: 0.07, pan: -0.3 + i * 0.3 }));
          k.t('m_brick', 0.09, 0.6, 1.9, { lp: 420, send: 0.3, hold: 1.1, release: 0.1 });
          break;
        case 4:
          // A crowd with its mouths open under forty feet of water, and nobody in it waiting for anybody.
          k.t('wall', 0.26, 0.62, 0.6, { attack: 1.2, lp: 520, send: 0.6, pan: -0.35 });
          k.t('hall', 0.3, 0.55, 0.9, { attack: 0.5, lp: 460, send: 0.6, pan: 0.4 });
          k.t('m_chant', 0.24, 0.84, 0.8, { attack: 0.7, lp: 640, send: 0.7, hold: 2.1, release: 0.07, loose: 0.03 });
          k.t('m_chant', 0.2, 0.71, 1.1, { attack: 0.5, lp: 560, send: 0.7, hold: 1.8, release: 0.07, pan: 0.3, loose: 0.03 });
          break;
        case 5:
          // Salt drying along one side of the boat, a tick at a time, and then all of it.
          [0.6, 1.1, 1.42, 1.66, 1.83, 1.97, 2.08, 2.17].forEach((at, i) => k.t('m_salt', 0.24 + i * 0.035, 0.42, at, { lp: 2500, hp: 300, send: 0.25, hold: 0.12, release: 0.05, pan: 0.65 - i * 0.02 }));
          k.t('creak', 0.3, 0.8, 1.5, { lp: 900, send: 0.3, take: 1, pan: 0.5 });
          break;
        default:
          // Nothing. The lapping stops, all round the boat, for as long as somebody might stand there; and goes on again.
          k.desk.giveWay(0.6, 2.3, 0.4);
          holdAir(k, 0.02, 0.4, 2.3);
          // (Two of a kind: the one that is a gap, and the ones that have eaten the light. They leave a pressure behind them.)
          if (n === 7) k.weight(66, 47, 2.4, 0.09, 0.6, 0.3, 1.1);
      }
    },
  },
  /** It has come up against the hull, and it stops there. `n`: how many seconds from now. */
  hullKnock: {
    trim: 0.42,
    make: (k, n) => {
      k.t('air_knock', 0.34, 0.62, n, { lp: 700, send: 0.35, take: 1 });
      k.t('hit_wood', 0.2, 0.5, n, { lp: 520, send: 0.3 });
      k.t('air_plank', 0.05, 0.8, n + 0.1, { lp: 900, send: 0.3, take: 0, hold: 0.9, release: 0.4 });
    },
  },
  /** The coat over the lamp, and nobody breathing. Somebody does, once it has gone. `n`: how many seconds that takes. */
  goneBy: {
    trim: 0.75,
    make: (k, n) => {
      k.t('slosh', 0.1, 0.42, 0.7, { attack: 0.9, lp: 420, send: 0.4, take: 0, pan: -0.3 });
      k.t('air_plank', 0.05, 0.7, n * 0.55, { lp: 700, send: 0.3, take: 0, hold: 1.2, release: 0.4 });
      k.t('breathOut', 0.13, 0.78, n + 0.35, { lp: 2400, hp: 160, send: 0.12, take: 0, loose: 0.01 });
    },
  },

  // ---------------------------------------------------------------- down the rope

  /** A breath taken, close to the ear; and the water shut over it, and the top gone off everything. */
  goUnder: {
    trim: 0.62,
    make: (k) => {
      k.t('breathIn', 0.2, 1.25, 0, { send: 0.05, lp: 3400, hold: 0.4, release: 0.04 });
      k.t('slosh', 0.3, 0.72, 0.36, { send: 0.3, lp: 1500, take: 1 });
      k.sink('rush', 0.34, 0.9, 0.36, 1.1, 0.38, [2600, 240], 0.35);
      k.t('bubbles', 0.2, 0.72, 0.62, { send: 0.2, lp: 1100, pan: 0.2, hold: 1.5, release: 0.6 });
      k.weight(88, 44, 0.7, 0.09, 0.4, 0.2, 0.02);
    },
  },
  /** One hand over the other on wet hemp. It is felt in the palm. */
  ropeHand: {
    trim: 0.5,
    make: (k) => {
      k.t('m_rope', 0.3, 0.66 + Math.random() * 0.08, 0, { attack: 0.03, lp: 1300, send: 0.15, hold: 0.62, release: 0.18, pan: 0.08 });
      k.t('squelch', 0.07, 0.7, 0.02, { lp: 900, send: 0.1 });
      k.t('cloth', 0.09, 0.55, 0.24, { lp: 800, hp: 90, send: 0.1 });
    },
  },
  /** Up: the water breaking off her, and a breath dragged in from the bottom of it. */
  surface: {
    trim: 0.5,
    make: (k) => {
      k.t('slosh', 0.26, 0.95, 0, { send: 0.35, lp: 3600, take: 1 });
      k.t('m_wave', 0.13, 1.1, 0.04, { send: 0.3, lp: 3000, hold: 1.1, release: 0.7, take: 0 });
      k.t('m_inhale', 0.34, 0.92, 0.3, { send: 0.08, lp: 4200, take: 0, loose: 0.01 });
      [0.95, 1.24, 1.7].forEach((at, i) => k.t('air_drip', 0.05 - i * 0.01, 0.9, at, { send: 0.3, pan: -0.2 + i * 0.2 }));
      k.t('breathOut', 0.1, 0.95, 1.55, { send: 0.08, lp: 2600 });
    },
  },
  /**
   * The light has gone. Then the rope on the gunwale, three long pulls with a person on the end of it, and nobody saying
   * anything; then water, running off cloth, on boards. There is no breath. There is no breath. Then there is.
   */
  hauled: {
    trim: 0.62,
    make: (k) => {
      k.desk.giveWay(0.75, 6.4);
      [0, 0.24].forEach((at, i) => k.air('bandpass', 900 - i * 200, 320, 0.2, 0.13, at, { attack: 0.03, send: 0.1, q: 1.1 }));
      k.t('puff', 0.34, 0.6, 0.5, { lp: 900, send: 0.4 });
      k.t('bubbles', 0.16, 0.6, 0.55, { lp: 700, send: 0.3, hold: 1.2, release: 0.5 });
      [0.95, 1.95, 2.95].forEach((at, i) => {
        k.t('m_rope', 0.4, 0.6 + i * 0.03, at, { attack: 0.06, lp: 1500 + i * 400, send: 0.25, take: 1, hold: 0.85, release: 0.1 });
        k.t('hit_wood', 0.16 + i * 0.03, 0.55, at + 0.78, { lp: 900, send: 0.3 });
        k.weight(70, 52, 0.7, 0.12, at + 0.1, 0.2, 0.25);
      });
      k.t('slosh', 0.26, 0.8, 3.55, { lp: 2600, send: 0.35, take: 1 });
      k.t('bodyfall', 0.4, 0.8, 4.05, { send: 0.3 });
      k.t('m_pour', 0.13, 0.95, 4.15, { lp: 3000, send: 0.25, hold: 1.05, release: 0.5 });
      [4.9, 5.2, 5.62].forEach((at, i) => k.t('air_drip', 0.06 - i * 0.012, 0.8, at, { send: 0.3, pan: 0.25 - i * 0.2 }));
      k.t('m_inhale', 0.42, 0.8, 6.15, { send: 0.08, lp: 4200, take: 0, loose: 0.01 });
      k.t('m_cough', 0.12, 0.92, 7.35, { send: 0.12, lp: 2400, take: 0 });
    },
  },

  /** One thing at each bottom, dull and slow, as the lantern finds it. `n`: which (Dive.bottom). */
  bottom: {
    trim: 0.55,
    make: (k, n) => {
      switch (n) {
        case 0:
          // A table laid for four. The cloth fills, and falls; and a cup moves on its saucer.
          [0.1, 2.2].forEach((at, i) => {
            k.t('m_swing', 0.32 - i * 0.05, 0.36, at, { lp: 700, send: 0.4, attack: 0.3, take: 1, pan: -0.2 });
            k.t('cloth', 0.38 - i * 0.06, 0.42, at + 0.9, { lp: 900, send: 0.4, take: 3, pan: 0.1 });
          });
          k.t('hit_glass', 0.1, 0.62, 1.62, { lp: 1500, send: 0.5, pan: 0.25 });
          k.t('hit_glass', 0.06, 0.58, 3.74, { lp: 1300, send: 0.5, pan: 0.25 });
          break;
        case 1:
          // Every page is blank, and every page is turning: a hundred of them, like wings.
          for (let i = 0; i < 16; i++) {
            const u = i / 15;
            k.t('pageTurn', 0.34 * (0.45 + 0.55 * Math.sin(u * 3.14)), 0.34 + Math.random() * 0.1, 0.05 + i * 0.21 + Math.random() * 0.1, { lp: 1500 - 500 * u, send: 0.5, pan: Math.sin(i * 2.3) * 0.8 });
          }
          k.t('m_leaves', 0.16, 0.42, 0.4, { attack: 0.8, lp: 900, send: 0.5 });
          break;
        case 2:
          // The Ever-Bell, in pieces, and one of them still going: more in the jaw than in the ear, and the piece beside it not quite with it.
          k.t('air_bell', 0.2, 0.58, 0.05, { attack: 1.1, lp: 520, send: 0.4, take: 0, loose: 0, hold: 5, release: 1.8, pan: -0.25 });
          k.t('air_bell', 0.17, 0.592, 0.4, { attack: 1.4, lp: 520, send: 0.4, take: 0, loose: 0, hold: 4.6, release: 1.8, pan: 0.3 });
          k.weight(91.5, 91.5, 5.2, 0.06, 0.1, 0.2, 1.2);
          k.weight(274, 274, 4.6, 0.1, 0.3, 0.4, 1.4);
          k.weight(279.5, 279.5, 4.4, 0.085, 0.4, 0.4, 1.4);
          break;
        case 3:
          // A lamp's bracket, going to and fro in no wind. She waits for the flame, and there is no flame.
          k.t('m_creak', 0.5, 0.5, 0.1, { attack: 0.15, lp: 900, send: 0.5, take: 0, pan: -0.25 });
          k.t('steel', 0.09, 0.3, 1.7, { lp: 900, send: 0.6, take: 0, pan: -0.2 });
          k.t('m_creak', 0.4, 0.44, 2.4, { attack: 0.2, lp: 760, send: 0.5, take: 0, pan: -0.25, back: true, hold: 2.4, release: 0.8 });
          break;
        case 4:
          // A knee put down on a road.
          k.t('m_grit', 0.27, 0.5, 0.05, { attack: 0.02, lp: 1300, send: 0.35, take: 1 });
          k.t('step_gravel', 0.26, 0.5, 0.1, { lp: 1100, send: 0.3 });
          k.t('cloth', 0.2, 0.55, 0.5, { lp: 900, send: 0.3 });
          k.t('m_grit', 0.12, 0.42, 1.3, { attack: 0.2, lp: 800, send: 0.4, take: 1 });
          break;
        case 5:
          // Nothing was ever built here. Letters, that have drifted into ripples; the ripples go over by one.
          k.t('m_shingle', 0.3, 0.42, 0.1, { attack: 1.2, lp: 620, send: 0.6, hold: 3.6, release: 1.8 });
          break;
        default:
          // Lamps lit, forty feet down: a low flame on a bracket, and another, and another, as far as the end of the street.
          k.t('m_flame', 0.3, 0.6, 0.05, { attack: 0.9, lp: 720, send: 0.4, hold: 3, release: 1, pan: -0.2 });
          k.t('m_flame', 0.16, 0.52, 0.7, { attack: 1, lp: 520, send: 0.6, hold: 3, release: 1, pan: 0.5 });
          k.t('m_creak', 0.12, 0.5, 1.1, { attack: 0.2, lp: 700, send: 0.5, take: 0, pan: -0.2 });
      }
    },
  },
  /** Something small that was somebody's, turned over on the bottom to see the name. It weighs what it weighed on the road. */
  traceBelow: {
    trim: 0.45,
    make: (k) => {
      k.t('m_grit', 0.2, 0.6, 0, { lp: 1200, send: 0.3, take: 1, hold: 0.8, release: 0.3 });
      k.t('cloth', 0.3, 0.6, 0.12, { lp: 1200, send: 0.3 });
      k.t('m_snap', 0.2, 0.62, 0.72, { lp: 1200, hp: 140, send: 0.35, take: 1, hold: 0.2, release: 0.1 });
      k.t('hit_wood', 0.26, 0.95, 0.74, { lp: 1300, send: 0.35 });
      k.t('hit_wood', 0.18, 0.8, 1.16, { lp: 1000, send: 0.35 });
      k.weight(120, 74, 0.4, 0.06, 0.74, 0.3, 0.01);
    },
  },

  // ---------------------------------------------------------------- relighting Vell

  /** The third lamp has taken, and the rest of the street takes from it, one from another, away along the drowned house fronts. */
  streetLit: {
    trim: 0.42,
    make: (k) => {
      k.desk.giveWay(0.3, 2.4, 1.6);
      for (let i = 0; i < 6; i++) wick(k, 0.62 - i * 0.075, 1.6 + i * 0.4 - i * i * 0.012, -0.55 + i * 0.23, 1500 - i * 190, 0.3 + i * 0.13);
      k.t('m_flame', 0.2, 0.62, 2.1, { attack: 1, lp: 700, send: 0.7, hold: 2, release: 1.4, pan: 0.15 });
    },
  },
  /**
   * All forty-one. They take a long way off, street by street, wide of the boat on both sides, and come nearer; and nearer;
   * until it is one low breath of fire under the whole of her, and one glass note under that. Then it is only water. It is
   * seen by the people who lost it.
   */
  cityLit: {
    trim: 1,
    make: (k) => {
      k.desk.giveWay(0.88, 9.6, 0.8);
      for (let i = 0; i < 41; i++) {
        const u = i / 40;
        const near = u * u;
        // (Slowly at first, a street and a street; then faster than they can be told apart.)
        wick(k, 0.05 + 0.24 * near, 1.4 + 4.9 * Math.pow(u, 0.72) + Math.random() * 0.08, Math.sin(i * 2.4) * (0.95 - 0.45 * u), 420 + 1100 * near, 1 - 0.55 * u);
      }
      k.t('m_flame', 0.34, 0.6, 4.1, { attack: 1.8, lp: 950, send: 0.6, hold: 3.6, release: 1.6, pan: -0.35 });
      k.t('m_flame', 0.34, 0.54, 5, { attack: 1.7, lp: 850, send: 0.6, hold: 3.8, release: 2, pan: 0.35 });
      k.t('roar', 0.15, 0.55, 4.4, { attack: 2.2, lp: 520, send: 0.6, hold: 4.6, release: 2.4 });
      k.air('bandpass', 260, 380, 5, 0.09, 3.9, { attack: 2.6, send: 0.7, q: 1.2, out: 2.2 });
      k.weight(73.4, 73.4, 5, 0.07, 5.4, 0.5, 1.4);
      k.t('glass', 0.42, 0.3413, 6.3, { attack: 0.5, send: 0.95, loose: 0.001 });
    },
  },

  // ---------------------------------------------------------------- the road

  /** What there is to hear on coming to where a rumour pointed, if the page says there is anything. `n`: which errand, in the order of ERRANDS (journey.ts). */
  errandHere: {
    trim: 0.45,
    make: (k, n) => {
      if (n === 3) {
        // Thornbury. A stroke under the river, slow; and the same stroke; and the same.
        [0.35, 1.95, 3.55].forEach((at) => {
          k.t('bell_cracked', 0.34, 0.6, at, { attack: 0.02, lp: 640, send: 0.9, loose: 0, pan: 0.2 });
          k.t('air_bell', 0.16, 1.02, at, { attack: 0.05, lp: 420, send: 0.7, take: 0, loose: 0, hold: 1.5, release: 0.9, pan: 0.2 });
        });
      } else if (n === 6) {
        // Between the shelves, shears.
        [0.3, 1.15, 1.75].forEach((at, i) => k.t('snip', 0.2 - i * 0.02, 0.62 - i * 0.03, at, { lp: 2600, send: 0.9, pan: -0.4 }));
        [0.95, 2.1].forEach((at) => k.t('pageTurn', 0.12, 0.6, at, { lp: 2400, send: 0.8, pan: -0.25 }));
      } else if (n === 7) {
        // Among the roots, small things of glass, going round, and touching.
        [0.3, 0.98, 1.3, 2.3].forEach((at, i) => k.t('glass', 0.2 - i * 0.024, [1.36, 1.02, 1.21, 0.91][i], at, { attack: 0.01, hold: 0.7, release: 0.5, lp: 2600, send: 0.9, pan: Math.sin(i * 2.4) * 0.5 }));
      }
    },
  },
  /** How each errand ends: one thing, done quietly, and room after it. `n`: which, as above. */
  errandEnd: {
    trim: 0.6,
    make: (k, n) => {
      const at = 0.5;
      k.desk.giveWay(0.4, 3, at);
      switch (n) {
        case 0:
          // Ferrow Green. A child's lamp going out, on a sill, as near as that; and then the house.
          k.t('puff', 0.24, 1.18, at, { send: 0.12, lp: 3000, take: 2 });
          k.air('bandpass', 1900, 800, 0.8, 0.016, at + 0.14, { attack: 0.1, send: 0.1, q: 1.4 });
          k.t('air_plank', 0.08, 0.72, at + 1.5, { lp: 1100, send: 0.9, take: 0, pan: 0.35 });
          break;
        case 1:
          // Wickham Lees. The wings have gone from round it, and forty names steady down to one flame.
          k.t('m_torch', 0.2, 0.8, at, { attack: 0.1, lp: 1300, send: 0.35, take: 0 });
          k.t('m_flame', 0.2, 0.72, at + 0.45, { attack: 0.8, lp: 1100, send: 0.35, hold: 2.1, release: 1.1 });
          break;
        case 2:
          // Heron Bend. A wet coat, folded: over, and over, and a hand laid flat on it.
          k.t('cloth', 0.3, 0.62, at, { lp: 1700, send: 0.2, take: 3 });
          k.t('squelch', 0.05, 0.6, at + 0.12, { lp: 900, send: 0.15 });
          k.t('cloth', 0.26, 0.56, at + 0.85, { lp: 1500, send: 0.2, take: 0 });
          k.t('m_fall', 0.16, 0.7, at + 1.75, { lp: 800, send: 0.2, take: 0 });
          break;
        case 3:
          // Thornbury. The same stroke; and a hand on it.
          k.t('bell_cracked', 0.34, 0.6, at, { attack: 0.01, lp: 900, send: 0.7, loose: 0, hold: 0.62, release: 0.07 });
          k.t('cloth', 0.2, 0.55, at + 0.56, { lp: 900, send: 0.1 });
          k.t('air_drip', 0.06, 0.7, at + 1.9, { send: 0.6, pan: 0.3 });
          break;
        case 4:
          // Ashby Rood. The cap set back on the stone: the edge of it, the turn of it, and home.
          k.t('m_slab', 0.3, 0.9, at, { send: 0.3, take: 0 });
          k.t('grind', 0.2, 0.9, at + 0.2, { attack: 0.08, lp: 1400, hp: 90, send: 0.3, hold: 0.75, release: 0.15 });
          k.t('hit_stone', 0.34, 0.6, at + 1.05, { lp: 1800, hp: 110, send: 0.45 });
          k.weight(82, 52, 0.3, 0.06, at + 1.05, 0.3);
          k.t('grains', 0.03, 0.7, at + 1.2, { lp: 3000, send: 0.3 });
          break;
        case 5:
          // The pans. Green water, closing round somebody who has been helped down into it.
          k.t('slosh', 0.16, 0.6, at, { attack: 0.2, lp: 1200, send: 0.4, take: 1 });
          k.t('m_wave', 0.14, 0.55, at + 0.5, { attack: 0.4, lp: 900, send: 0.45, take: 2 });
          k.t('bubbles', 0.07, 0.62, at + 1.2, { lp: 900, send: 0.4, hold: 1.4, release: 0.7 });
          break;
        case 6:
          // The Stacks. The names, all of them, into an envelope; and the flap of it pressed down.
          k.t('m_leaves', 0.14, 0.72, at, { lp: 2800, send: 0.3 });
          k.t('pageTurn', 0.18, 0.66, at + 0.95, { lp: 2600, send: 0.3 });
          k.t('m_fall', 0.13, 0.95, at + 1.75, { lp: 1200, send: 0.25, take: 1 });
          break;
        case 7:
          // The Mother Pane. Earth put back with two hands. One small note of glass, that stays.
          k.t('step_mud', 0.24, 0.55, at, { lp: 1300, send: 0.2 });
          k.t('step_mud', 0.2, 0.5, at + 0.6, { lp: 1100, send: 0.2 });
          k.t('glass', 0.09, 1.0232, at + 1.3, { attack: 0.12, lp: 2200, send: 0.9, loose: 0.002 });
          break;
        default:
          // Low Sedge. She laughs, if it is that: one breath, through the nose. And then bare feet, going home up the shingle.
          k.t('m_sigh', 0.34, 1.16, at, { lp: 3000, hp: 300, send: 0.15, take: 1, hold: 0.3, release: 0.12, pan: 0.15 });
          [1.05, 1.62, 2.2, 2.8].forEach((s, i) => k.t('step_gravel', 0.24 - i * 0.05, 0.86, at + s, { lp: 1900 - i * 330, send: 0.25 + i * 0.15, pan: 0.2 + i * 0.13 }));
      }
    },
  },
  /**
   * A place, the first time it is come to. The music draws back, and the place says one thing, far off, as it would to
   * anybody who has stopped on the road. `n`: which (SIGHTS_HEARD); less than nothing: it has nothing to say, and there is the wind.
   */
  sight: {
    trim: 1,
    make: (k, n) => {
      k.desk.giveWay(0.5, 4);
      const at = 0.7;
      const far = (key: string, gain: number, rate: number, more: Parameters<Kit['t']>[4] = {}, s = 0): boolean => k.t(key, gain, rate, at + s, { lp: 1600, send: 1, pan: 0.25, ...more });
      switch (SIGHTS_HEARD[n]) {
        case 'everbell':
          // Its lip, in the wind. It does not ring.
          far('air_bell', 0.2, 1.05, { attack: 1.3, take: 1, hold: 2.6, release: 1.4, lp: 900, hp: 170 });
          far('air_chain', 0.1, 0.6, { take: 1, lp: 1500 }, 0.6);
          break;
        case 'kilnhold':
          far('m_grit', 0.13, 0.55, { attack: 0.3, lp: 1500 });
          far('m_wind', 0.16, 0.6, { attack: 0.6, take: 1, lp: 900 }, 0.3);
          break;
        case 'greatkiln':
          // The Kiln, drawing breath.
          far('roar', 0.12, 0.6, { back: true, attack: 1, lp: 700, hold: 2.6, release: 0.12 });
          far('m_flame', 0.24, 0.62, { back: true, attack: 1.2, lp: 900, hold: 2.6, release: 0.12 });
          far('m_coal', 0.05, 0.6, { lp: 1800 }, 2.7);
          break;
        case 'choir':
          // One note, held by somebody, across the water.
          far('m_chant', 0.22, 0.79, { attack: 0.8, lp: 1100, hold: 2.6, release: 0.9, loose: 0.002 });
          break;
        case 'quire':
          // A pen, behind a wall; and it stops.
          far('write', 0.17, 0.8, { lp: 2400, hp: 200, hold: 0.95, release: 0.02 });
          far('write', 0.15, 0.8, { lp: 2400, hp: 200, hold: 0.5, release: 0.01 }, 1.35);
          break;
        case 'stacks':
          far('air_plank', 0.16, 0.8, { take: 0 });
          far('pageTurn', 0.08, 0.6, { lp: 2200 }, 1.6);
          break;
        case 'brinehouses':
          // A knuckle, on the inside of a tank.
          [0, 0.46].forEach((s) => far('air_glass', 0.26, 0.92, { take: 0, lp: 1500, hold: 0.7, release: 0.4 }, 0.3 + s));
          break;
        case 'motherpane':
          far('glass', 0.13, 0.5114, { attack: 0.5, lp: 1200 });
          far('m_creak', 0.09, 0.5, { take: 0, attack: 0.3, lp: 900 }, 0.8);
          break;
        case 'orchard':
          [0, 0.5, 1.4].forEach((s, i) => far('air_glass', 0.18 - i * 0.03, [0.9, 0.72, 0.8][i], { take: 0, lp: 2200, pan: 0.5 - i * 0.4 }, s));
          break;
        case 'bellwold':
          far('air_bell', 0.16, 1.9, { take: 0, lp: 1000, hold: 2.4, release: 1.4 });
          far('air_bell', 0.09, 1.76, { take: 0, lp: 800, hold: 2, release: 1.4, pan: -0.5 }, 1.1);
          break;
        case 'tollhouse':
          far('m_leaves', 0.11, 0.8, { lp: 2400 });
          far('air_plank', 0.13, 0.75, { take: 0 }, 0.7);
          break;
        case 'reedways':
          far('air_plank', 0.17, 0.85, { take: 0 });
          far('m_wind', 0.09, 0.9, { take: 0, attack: 0.7, lp: 2200 }, 0.2);
          break;
        case 'cinder':
          far('m_coal', 0.09, 0.7, { take: 0, lp: 2000 });
          far('m_sigh', 0.06, 0.7, { take: 0, lp: 900 }, 1);
          break;
        case 'saltmere':
          far('air_pump', 0.12, 0.9, { lp: 1200 });
          break;
        case 'hall':
          far('air_lid', 0.07, 0.8, { lp: 1500, hold: 1.6, release: 0.8 });
          break;
        case 'row':
          // Knocking, on the inside of a door.
          [0, 0.95, 1.9].forEach((s) => far('air_knock', 0.13, 0.95, { take: 0, lp: 1500, pan: -0.4 }, s));
          break;
        case 'market':
          [0.1, 1.3].forEach((s) => far('air_drip', 0.16, 0.55, { take: 1, lp: 1800 }, s));
          break;
        case 'steps':
          far('slosh', 0.09, 0.7, { take: 1, lp: 1300 });
          break;
        case 'court':
          // A hall with nobody in it.
          far('hall', 0.12, 0.72, { lp: 900, attack: 0.3 });
          break;
        case 'bridge':
          // A lamp with nobody to it, on its hook.
          far('m_creak', 0.13, 0.7, { take: 0, lp: 1400 });
          break;
        case 'lanternroom':
          far('m_flame', 0.14, 0.7, { attack: 0.7, lp: 1100, hold: 2, release: 0.9 });
          break;
        case 'inksea':
          far('air_whisper', 0.1, 0.7, { lp: 1200, back: true });
          break;
        case 'edge':
          // The breath before the first word, and no word.
          far('m_inhale', 0.13, 0.6, { take: 0, lp: 1500, attack: 0.3 });
          break;
        default:
          // (The Still, the stopped Clock, a high hill: there is nothing there to be heard, and it is a long way across.)
          k.t('m_wind', 0.15, 0.72, 0.5, { take: 1, attack: 1, lp: 1000, send: 0.5, hold: 3, release: 1.4 });
      }
    },
  },

  // ---------------------------------------------------------------- under Vell

  /**
   * Hesper takes her hands off it. The wheel goes on a little by itself, as if it had not heard, and stops. Then the lamps
   * of the drowned gallery, row after row, each further away and lower, and each only water closing where a flame was. Then
   * nothing, and the hum gone out of the pipes. It is eleven years of work, put down.
   * (It begins when the breath and the two notes of the name are over.)
   */
  lastLines: {
    trim: 0.75,
    make: (k) => {
      const at = 2.9;
      k.desk.giveWay(0.8, 9.4, at - 0.3);
      [0, 0.52, 1.18, 2.05].forEach((s, i) => k.t('wheel', 0.3 - i * 0.045, 0.46 - i * 0.05, at + s, { lp: 1700 - i * 230, send: 0.25, pan: 0.1 }));
      k.t('creak', 0.22, 0.52, at + 0.1, { lp: 900, send: 0.25, take: 0, pan: 0.1 });
      k.t('steel', 0.1, 0.24, at + 2.55, { lp: 700, send: 0.3, take: 0, pan: 0.1 });
      k.weight(80, 52, 0.5, 0.1, at + 2.55, 0.2);
      for (let row = 0; row < 7; row++) {
        const far = row / 6;
        const s = at + 3.25 + row * 0.46 + row * row * 0.018;
        // (No room round any of them.)
        k.t('puff', 0.58 * (1 - far * 0.62), 0.78 - far * 0.26, s, { lp: 950 - far * 520, send: 0, pan: -0.45 + far * 0.4 });
        k.t('m_drop', 0.24 * (1 - far * 0.6), 0.5 - far * 0.14, s + 0.05, { lp: 1000 - far * 500, send: 0, take: 0, pan: -0.45 + far * 0.4 });
        k.t('puff', 0.38 * (1 - far * 0.62), 0.72 - far * 0.26, s + 0.13, { lp: 850 - far * 470, send: 0, pan: 0.4 - far * 0.25 });
      }
      holdAir(k, 0.15, at + 6.5, 3.2);
    },
  },

  // ---------------------------------------------------------------- the halls

  /** A wall has been read to its end, and it answers: not with a voice. Its own note, a fifth over the one the halls are always holding, up out of the floor, and back into it; and a little dust. */
  wallRead: {
    trim: 0.62,
    make: (k) => {
      k.desk.giveWay(0.35, 3.4);
      k.t('grind', 0.17, 0.6, 0, { attack: 1.3, lp: 560, hp: 90, send: 0.7, hold: 3, release: 1.3 });
      k.t('m_gong', 0.34, 1.068, 0.1, { attack: 1.7, lp: 520, send: 0.9, loose: 0.001, hold: 3.4, release: 1.6 });
      k.t('glass', 0.16, 0.5114, 0.5, { attack: 1.6, lp: 700, send: 0.95, loose: 0.001, hold: 3.6, release: 1.8 });
      k.weight(110, 110, 3.6, 0.05, 0, 0.5, 1.7);
      k.weight(220, 220, 3.4, 0.05, 0.2, 0.7, 1.8);
      k.t('grains', 0.05, 0.5, 2, { lp: 2600, send: 0.6, pan: 0.2 });
      k.t('grains', 0.034, 0.44, 2.9, { lp: 2000, send: 0.6, pan: -0.2 });
    },
  },
  /** Old glass with no wick in it. The lantern leans over to it; and round the rim of it a note comes from nowhere, warm underneath, and is there when she has gone on. */
  bowlWakes: {
    trim: 0.55,
    make: (k) => {
      k.air('bandpass', 2600, 1500, 1.1, 0.03, 0, { attack: 0.5, send: 0.15, q: 0.9, pan: 0.2 });
      k.t('m_rim', 0.42, 0.6955, 0.3, { attack: 1.4, lp: 1700, send: 0.85, loose: 0.001, hold: 3.2, release: 1.6 });
      k.t('glass', 0.24, 0.5114, 0.35, { attack: 1.5, lp: 1300, send: 0.95, loose: 0.001, hold: 4.6, release: 2.6 });
      k.t('glass', 0.15, 0.3413, 0.7, { attack: 1.5, lp: 900, send: 0.95, loose: 0.001, hold: 5.6, release: 3 });
      k.air('lowpass', 420, 330, 3.4, 0.05, 0.3, { attack: 1.5, send: 0.5 });
    },
  },
} satisfies Record<string, Made>;
