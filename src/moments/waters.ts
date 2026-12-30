// What the outer waters have to say for themselves (see kit.ts).

import type { Kit, Made } from './kit';

/** What she called her, before there were names: how high, when, and for how long. The fifth is not an end. */
const HERS: Array<[hz: number, at: number, len: number]> = [[293.66, 0, 1.25], [220, 1.25, 0.6], [261.63, 1.9, 1.2], [220, 3.1, 0.6], [329.63, 3.75, 1.9]];
/** The two notes of one woman's voice it is made from (foleysheet.ts, air_voice), and what they were sung at. */
const SUNG = [246.94, 311.13];

/** One note of it, with her mouth shut. */
function hummed(k: Kit, hz: number, at: number, len: number, peak: number): void {
  const i = hz < 270 ? 0 : 1;
  const rate = hz / SUNG[i];
  const as = { take: i, loose: 0.003, attack: 0.09, hold: len + 0.12, release: len > 1.5 ? 0.6 : 0.22 };
  if (k.t('oneVoice', peak, rate, at, { ...as, lp: 620, send: 0.03 })) {
    // What of it comes down her nose.
    k.t('oneVoice', peak * 0.2, rate, at, { ...as, hp: 900, lp: 2300, send: 0.03 });
    return;
  }
  // (Without her, a reed with a hand over it.)
  const { desk } = k;
  const t = desk.now + at + 0.004;
  const e = desk.ctx.createGain();
  const f = desk.filter('lowpass', 560, 0.9);
  f.connect(e).connect(desk.place(0, 0.03));
  desk.env(e, t, peak * 0.22, 0.1, len, 0.24);
  desk.osc('sawtooth', hz, t, t + len + 0.3, f, -4);
  desk.osc('triangle', hz, t, t + len + 0.3, f, 5);
}

/** When it was last heard, by the desk's clock: nobody is to be hummed over. */
const last = new WeakMap<object, number>();

export const WATERS_MOMENTS = {
  // A woman humming, close by, to somebody who is not there: five notes, and the last of them goes up and is left. Then
  // everything stops to hear if there is an answer, for three seconds, the sea as well. (1: the company, trying it over.)
  fiveNotes: {
    trim: 1,
    make: (k, n) => {
      const { desk } = k;
      const now = desk.now;
      if (n && now - (last.get(desk) ?? -99) < 9.5) return;
      last.set(desk, now);
      if (n) {
        HERS.forEach(([hz, at, len]) => hummed(k, hz, at * 0.62, len * 0.62, 0.17));
        return;
      }
      desk.giveWay(1, 9.4);
      k.t('breathIn', 0.035, 0.92, 0, { lp: 2600, send: 0.05 });
      HERS.forEach(([hz, at, len], i) => hummed(k, hz, 0.75 + at, len, i === 4 ? 0.26 : 0.3 - i * 0.012));
      const air = desk.air.gain;
      const was = air.value;
      air.cancelScheduledValues(now);
      air.setTargetAtTime(was * 0.35, now, 0.4);
      air.setTargetAtTime(0, now + 5.6, 0.25);
      air.setTargetAtTime(was, now + 9.5, 1.2);
    },
  },
} satisfies Record<string, Made>;
