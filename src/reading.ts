// Writing in the world is in Vellish, and is read: as Sera comes near, English runs through it from its first letter to
// its last, and when she has gone by it goes back the same way. This keeps how far each piece of writing has been read.
// The streets, the lit look, the halls, the maps and the page of talk all ask here; Screen.sweep (render.ts) and
// lit/letters.ts print the answer. (No dice in here, and nothing made per frame: a piece is made once and kept.)

/** Where the reader stands (cells along the street, the middle of her) and the time. The walk says, every frame it draws. */
export const reader = { x: 0, t: 0 };

/** How many cells short of a piece of writing the reading of it begins, and how many past it before it starts to go. */
export const NEAR = 26;
const KEEP = 2;
/** It goes back this many times slower than it came. */
const BACK = 1.7;

/** How long a piece of so many letters takes to read, in seconds: a short sign is not over in a blink, a long one is not a wait. */
export const secsFor = (letters: number): number => Math.max(0.7, Math.min(1.4, 0.5 + letters * 0.055));

interface Piece {
  /** 0 all script, 1 all English. */
  p: number;
  on: boolean;
  t: number;
}
/** By whatever it is that is written on: a house, a stone, a constant string. Never by a string made on the spot. */
const pieces = new Map<unknown, Piece>();

function turn(q: Piece, letters: number, on: boolean, t: number, quick: number): number {
  const dt = Math.max(0, t - q.t);
  q.t = t;
  q.on = on;
  const secs = secsFor(letters) * quick;
  // (A frame that took long moves it a little, not all the way; but what nobody has looked at for a while has gone back.)
  q.p = on ? Math.min(1, q.p + Math.min(0.1, dt) / secs) : Math.max(0, q.p - dt / (secs * BACK));
  return q.p * letters;
}

/** How many letters of it are in English now, for writing that is read while `on` holds. `known`: it was read long ago. */
export function readIf(key: unknown, letters: number, on: boolean, t: number, known = false): number {
  let q = pieces.get(key);
  if (!q) pieces.set(key, (q = { p: known ? 1 : 0, on, t }));
  return turn(q, letters, on, t, 1);
}

/** The same for writing at a place in the street: `cell` is its middle, `half` how far it reaches either side. */
export function readNear(key: unknown, letters: number, cell: number, half = letters / 2): number {
  let q = pieces.get(key);
  if (!q) pieces.set(key, (q = { p: 0, on: false, t: reader.t }));
  return turn(q, letters, Math.abs(reader.x - cell) - half < (q.on ? NEAR + KEEP : NEAR), reader.t, 1);
}

/** For tests: every piece met so far, by what it says, and how far each has been read (0 to 1). */
export function readings(): Record<string, number> {
  const out: Record<string, number> = {};
  for (const [key, q] of pieces) {
    const k = key as { sign?: string; x?: number; kind?: string; title?: string; place?: { name: string } };
    out[typeof key === 'string' ? key : k.sign ? `${k.sign} ${k.x}` : k.place?.name ?? k.title ?? k.kind ?? '?'] = q.p;
  }
  return out;
}

interface Fresh {
  text: string;
  age: number;
  t: number;
}
const slots = new Map<string, Fresh>();
/**
 * For a heading: how much of it has been read since it changed, or came back to the page. It stands in script for a
 * moment first. `cps` 0 reads it as a sign is read; otherwise so many letters a second.
 */
export function readFresh(slot: string, text: string, t: number, cps = 0, beat = 0.25): number {
  let q = slots.get(slot);
  if (!q) slots.set(slot, (q = { text: '', age: 0, t }));
  const dt = t - q.t;
  q.t = t;
  if (q.text !== text || dt > 1 || dt < 0) {
    q.text = text;
    q.age = 0;
  } else q.age += Math.min(0.1, dt);
  const letters = Math.max(0, q.age - beat) * (cps || text.length / secsFor(text.length));
  return Math.min(text.length, letters);
}

/** How long a line of talk stands in script before the reading starts through it. */
export const BEAT = 0.25;
const NAME = 0.35;

/** A page of talk: the line is there whole, in script, for a beat; then it is read at the speaker's pace. */
export class Telling {
  private line: { who?: string; text: string } | null = null;
  private who: string | undefined;
  private newcomer = false;
  private age = 0;

  /** How far the line has been told, `dt` further on. (Told whole by a key, it stays told.) */
  tell(line: { who?: string; text: string }, told: number, dt: number, pace = 1): number {
    if (this.line !== line) {
      this.newcomer = line.who !== this.who;
      this.line = line;
      this.who = line.who;
      this.age = 0;
    }
    this.age += dt;
    const n = line.text.length;
    if (told >= n || (told <= 0 && this.age < BEAT)) return told;
    // What the beat took is made up on the way, so a line of any length is done when it would have been without it.
    const whole = n / (60 * pace);
    return Math.min(n, told + (dt * n) / Math.max(whole - BEAT, whole * 0.75));
  }

  /** Nobody is talking: whoever speaks next has their name read again. */
  rest(): void {
    this.line = null;
    this.who = undefined;
  }

  /** How many letters of the speaker's name are read: first of all, and once for as long as they go on talking. */
  name(letters: number): number {
    return this.newcomer ? letters * Math.min(1, this.age / NAME) : letters;
  }
}
