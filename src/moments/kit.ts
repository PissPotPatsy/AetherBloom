// What a moment is made with: foley.ts hands these to every recipe in this folder. A moment is played with
// audio.scene('name', n), and is made once, for one place in the story.

import type { Desk, TakeOpts } from '../desk';

export interface Kit {
  readonly desk: Desk;
  /** One recorded take: how loud, how fast, when (seconds from now). False if there is none. */
  t(key: string, gain: number, rate?: number, at?: number, more?: TakeOpts): boolean;
  /** Weight: something low that gives as it lands, from one pitch to another. */
  weight(from: number, to: number, len: number, peak: number, at?: number, send?: number, attack?: number): void;
  /** Air: moving, or let out, or burning. Noise through one filter that opens or closes as it goes. */
  air(type: BiquadFilterType, from: number, to: number, len: number, peak: number, at?: number, o?: { attack?: number; q?: number; pan?: number; send?: number; out?: number }): void;
  /** A take dragged down (or up) as it sounds. */
  sink(key: string, gain: number, from: number, to: number, len: number, at: number, lp: [number, number], send?: number): void;
  /** Two beats of a heart. */
  beat(at: number, peak: number): void;
  /** Two fingers on a wick. */
  pinch(at: number): void;
}

/** A moment: how loud it sits over what its recipe says (measured: docs/SOUND.md), and the recipe. `n` is which stage of it. */
export interface Made {
  trim: number;
  make: (k: Kit, n: number) => void;
}
