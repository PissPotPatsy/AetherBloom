// How a piece of music is written down. See docs/SOUND.md.

/** What can play a line. The sampled ones are in public/bank; the last row is drawn by the engine, and stands in for any of them that will not load. */
export type Inst =
  | 'violin' | 'viola' | 'cello' | 'bass' | 'tremhigh' | 'tremlow' | 'pizz'
  | 'flute' | 'recorder' | 'clarinet' | 'bassoon' | 'horn'
  | 'organ' | 'pedal' | 'piano' | 'harp' | 'psaltery'
  | 'tubular' | 'handbell' | 'glass' | 'vibes' | 'musicbox' | 'marimba' | 'timpani' | 'drum' | 'frame' | 'gong' | 'swell' | 'anvil'
  | 'choir' | 'men' | 'hum' | 'voice' | 'child'
  | 'bell' | 'lead' | 'pluck' | 'pad' | 'low' | 'kick' | 'snare' | 'hat';

export interface Part {
  inst: Inst;
  gain: number;
  /** One token per step: a note ('D4'), a chord ('D3+F3+A3'), '-' to hold, '.' to rest, 'x' for an unpitched hit. Bars are marked with '|'. A note may carry how hard it is played: D4_pp _p _mp _f _ff. */
  pattern: string;
  /** Which times round it plays in, from 0 (all of them if left out). */
  on?: number[];
  /** Where it sits, -1 left to 1 right. */
  pan?: number;
  /** How much of it goes to the echo. */
  send?: number;
  /** Loose timing, in seconds. */
  human?: number;
  /** How much each held note grows and falls back, 0 to 1. */
  swell?: number;
  /** A low-pass over the whole part, in Hz. */
  tone?: number;
  /** Whole octaves up or down. */
  octave?: number;
  /** Plays only while the fight's tension is over (or under) this. It comes and goes slowly, never cuts. */
  above?: number;
  below?: number;
  /** Heard only under the open sky: left out when the company is indoors, as if the country were outside the wall. */
  open?: true;
  attack?: number;
  release?: number;
  /** Each note begins under the end of the one before. */
  slur?: boolean;
}

export interface Track {
  bpm: number;
  /** Steps per beat: 1 for quarter notes, 2 for eighths. */
  steps: number;
  parts: Part[];
  loop: boolean;
  /** How many times round before it repeats exactly: parts come and go by their `on`. */
  passes?: number;
  /** How far the end of each phrase leans back, 0 to 1. */
  sway?: number;
  /** Steps to a phrase, for the leaning (default 32). */
  phrase?: number;
  /** More echo over the whole piece, 0 to 1. */
  room?: number;
}

/**
 * The hymn of the Reading: the game's one melody (docs/CRAFT.md). Three lines, one bar a beat:
 *   lamp by lamp we read you home / the river keeps what we let go / say the name and it stays lit.
 * The second line ends on the leading note, unresolved. Only the third resolves it, and the third is
 * heard once in the whole game, at the end of the Bloom. Everything else quotes the first two.
 */
export const HYMN = [
  'A4 - D5 - | D5 - C5 Bb4 | A4 - - - | G4 - E4 - |',
  'F4 - A4 - | Bb4 - D5 - | C5 - Bb4 A4 | C#5 - - - |',
  'D5 - F5 E5 | D5 - C5 Bb4 | A4 - G4 E4 | D4 - - - |',
];

/** A pattern moved by whole octaves. */
export function octave(pattern: string, by: number): string {
  return pattern.replace(/([A-G][#b]?)(\d)/g, (_m, n: string, o: string) => n + (Number(o) + by));
}

/** The same music with every step made n steps long. */
export function slower(pattern: string, n: number): string {
  return tokens(pattern).map((t) => (t === '.' ? Array(n).fill('.') : [t, ...Array(n - 1).fill('-')]).join(' ')).join(' ');
}

/** A line of the hymn run backwards, the way Vespera sang the Reading: the same notes, last to first. */
export function backwardsOf(pattern: string, stretch = 1): string {
  const events: Array<[string, number]> = [];
  for (const t of tokens(pattern)) {
    if (t === '-' && events.length) events[events.length - 1][1] += 1;
    else events.push([t, 1]);
  }
  return events
    .reverse()
    .map(([n, len]) => [n, ...Array(len * stretch - 1).fill('-')].join(' '))
    .join(' ');
}

export function tokens(pattern: string): string[] {
  return pattern.split(/\s+/).filter((t) => t && t !== '|');
}

const NOTE: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const HOW: Record<string, number> = { ppp: 0.25, pp: 0.38, p: 0.55, mp: 0.75, mf: 1, f: 1.3, ff: 1.65 };
/** A written note as its number and how hard it is played; null if it is not one. */
export function noteOf(token: string): { midi: number; hard: number } | null {
  const m = /^([A-G])([#b]?)(-?\d)(?:_(ppp|pp|p|mp|mf|f|ff))?$/.exec(token);
  if (!m) return null;
  return { midi: NOTE[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + (Number(m[3]) + 1) * 12, hard: HOW[m[4] ?? 'mf'] };
}
