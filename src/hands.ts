// The hands of whoever plays at a computer: which key is which, what the page calls them, and the mouse.
//
// Every key in the game is one of a few words ('up', 'confirm', 'cancel' ...) put on main.ts's list, whoever put it there:
// the keyboard, the pad drawn round the page on a phone, or the mouse. The mouse knows nothing about any screen. While a
// screen is drawn it leaves the boxes that can be clicked (`hit`), and they are gone at the next frame; the pointer only
// looks them up. On a phone none of this is asked: the page there is as it always was (main.ts, battleTap and the pad).

import { audio } from './audio';
import { COLS, ROWS, INK, type Screen } from './render';

export const onTouch = (): boolean => document.body.classList.contains('touch');

// ------------------------------------------------------------------ keys

const BY_CODE: Record<string, string> = { KeyW: 'up', KeyA: 'left', KeyS: 'down', KeyD: 'right' };
const BY_KEY: Record<string, string> = {
  arrowup: 'up', arrowdown: 'down', arrowleft: 'left', arrowright: 'right',
  e: 'confirm', enter: 'confirm', ' ': 'confirm', z: 'confirm',
  escape: 'cancel', backspace: 'cancel', x: 'cancel',
  c: 'codex', f: 'still', b: 'shop', g: 'atlas', r: 'retry', l: 'ledger', j: 'journey', q: 'auto', m: 'mute', v: 'full',
  w: 'up', a: 'left', s: 'down', d: 'right',
};

/**
 * What a key means. Where WASD lie on the board is asked first, so that they are under the same fingers on a French or a
 * Dvorak board; everything else is by the letter printed on it, in either case.
 */
export function mapKey(e: { key: string; code?: string }): string | null {
  const code = e.code ?? '';
  if (BY_CODE[code]) return BY_CODE[code];
  // (On a French board the Q is where the A is, and walks: Auto stays where the Q is on every other.)
  if (code === 'KeyQ' && e.key.toLowerCase() === 'a') return 'auto';
  // The key by the fingers that walk talks, whatever is printed on it, unless that is something else the game knows.
  const known = BY_KEY[e.key.toLowerCase()] ?? (code === 'KeyE' ? 'confirm' : null);
  // Where the letters are not these letters at all (Greek, Cyrillic), each is where it would have been.
  return known ?? (e.key.length === 1 && e.key > '\u024f' && code.startsWith('Key') ? BY_KEY[code.slice(3).toLowerCase()] ?? null : null);
}

// ------------------------------------------------------------------ what the page calls them

/** The game's words name the pad's buttons, Z and X, and ARROWS. At a computer they name the keys people reach for. */
export function said(line: string, room = 0): string {
  if (onTouch()) return line;
  // (In full screen the browser keeps Esc for itself: there it is X that goes back.)
  const text = line.replace(/(?<![\w'’])Z(?![\w'’])/g, 'E').replace(/(?<![\w'’])X(?![\w'’])/g, document.fullscreenElement ? 'X' : 'Esc');
  if (!room) return text;
  const tight = (s: string): string => s.replace(/ {4,}/g, '   ');
  const long = text.replace(/\bARROWS\b/, 'WASD or arrows');
  return [long, tight(long), text].find((s) => s.length <= room) ?? tight(text);
}

const HINT_KEY: Record<string, string> = {
  E: 'confirm', Z: 'confirm', Esc: 'cancel', X: 'cancel', 'L or Esc': 'cancel', 'L or X': 'cancel', 'E/Esc': 'cancel', 'E/X': 'cancel',
  C: 'codex', F: 'still', B: 'shop', G: 'atlas', R: 'retry', L: 'ledger', J: 'journey', Q: 'auto', M: 'mute', V: 'full', DOWN: 'down', UP: 'up',
};

/** A line of hints ("Z  choose     X  back"), no longer than `room`. At a computer each of them is also a button. */
export function hints(s: Screen, x: number, y: number, line: string, ink: number, room = 0, touch = false): void {
  const text = said(line, room);
  s.text(x, y, text, ink);
  if (onTouch() && !touch) return;
  const more = touch ? 0.8 : 0;
  for (const m of text.matchAll(/\S+(?: {1,2}\S+)*/g)) {
    const key = HINT_KEY[m[0].split('  ')[0]];
    if (key && m[0].includes('  ')) hit(x + m.index - 1, y - 0.4 - more, x + m.index + m[0].length + 1, y + 1.4 + more, undefined, () => press(key), { key, touch });
  }
}

// ------------------------------------------------------------------ the boxes

/** A place on the page, in cells and parts of cells. */
export interface Spot {
  x: number;
  y: number;
}
interface More {
  /** Asked before the box counts: something in it is under the pointer. */
  is?: (c: Spot) => boolean;
  /** While the button is held down: asked every frame. */
  hold?: (c: Spot) => void;
  /** The pointer stays an arrow over it (most of the page, as often as not), or is asked. */
  plain?: boolean | ((c: Spot) => boolean);
  key?: string;
  /** A finger may do it as well. (Lists are the pad's: their rows are too thin to touch.) */
  touch?: boolean;
}
interface Hit extends More {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  over?: (c: Spot) => void;
  go?: (c: Spot) => void;
}
let hits: Hit[] = [];
let wheels: Array<{ hit: Hit; turn: (d: number) => boolean }> = [];

/** A box that can be clicked, from (x0, y0) up to but not including (x1, y1). What is laid down later lies on top. */
export function hit(x0: number, y0: number, x1: number, y1: number, over?: (c: Spot) => void, go?: (c: Spot) => void, more: More = {}): void {
  if (!onTouch() || more.touch) hits.push({ x0, y0, x1, y1, over, go, ...more });
}
/** The whole page goes on, as Z does. */
export function anywhere(plain = false): void {
  hit(0, 0, COLS, ROWS, undefined, () => press('confirm'), { plain, touch: true });
}
/** A row of a list: under the pointer it is the one chosen; a click takes it. */
export function row(x0: number, y0: number, x1: number, y1: number, on: boolean, choose: () => void, go: () => void = () => press('confirm')): void {
  const over = (): void => {
    if (on) return;
    on = true;
    choose();
    audio.sfx('move');
  };
  hit(x0, y0, x1, y1, over, go);
}
/** An answer to a question. A click takes it; a finger is thicker than a pointer, so it chooses first, and takes what is chosen. */
let picked = '';
let asked = false;
let askedAt = 0;
export function answer(x0: number, y0: number, x1: number, y1: number, on: boolean, choose: () => void): void {
  const id = `${x0},${y0}`;
  asked = true;
  askedAt ||= performance.now();
  if (!onTouch()) row(x0, y0, x1, y1, on, choose);
  else
    hit(x0, y0, x1, y1, undefined, () => {
      // (Taps still coming from the line before answer nothing.)
      if (performance.now() - askedAt < 600) return;
      // (One that merely stood first has not been chosen: a tap meant for the line before must not take it.)
      if (on && picked === id) press('confirm');
      else {
        picked = id;
        choose();
        audio.sfx('move');
      }
    }, { touch: true });
}
/** A finger on the page, outside a fight. False: there was nothing there for it. */
export function touched(c: Spot): boolean {
  if (!host || host.shut()) return false;
  halt();
  const what = under(c);
  what?.go?.(c);
  return !!what?.go;
}
/** What was laid down before this lies under something: none of it can be reached. */
export function clearHits(): void {
  if (!asked) {
    picked = '';
    askedAt = 0;
  }
  asked = false;
  hits = [];
  wheels = [];
}

/** Where each long list stands. */
const lists = new Map<string, number>();
/**
 * The first row to show of a list longer than its page. Moved through with the keys it keeps the chosen row in the middle
 * (`first`); under a mouse it stays where it is, or the row pointed at would slide away from the pointer. The wheel moves it.
 */
export function listFrom(id: string, first: number, sel: number, shown: number, n: number, choose: (i: number) => void, at: [number, number, number, number]): number {
  if (onTouch() || n <= shown) return first;
  const was = lists.get(id);
  const from = !mouse.on || was === undefined ? first : Math.max(0, Math.min(n - shown, Math.max(sel - shown + 1, Math.min(sel, was))));
  lists.set(id, from);
  wheels.push({
    hit: { x0: at[0], y0: at[1], x1: at[2], y1: at[3] },
    turn: (d) => {
      const to = Math.max(0, Math.min(n - shown, from + d * (shown > 10 ? 3 : 1)));
      if (to === from) return false;
      lists.set(id, to);
      choose(Math.max(to, Math.min(to + shown - 1, sel)));
      return true;
    },
  });
  return from;
}

// ------------------------------------------------------------------ the mouse

export interface Host {
  canvas: HTMLCanvasElement;
  /** What the pointer's shape is set on: everything round the page as well. */
  stage: HTMLElement;
  /** Not now: one page is turning into another. */
  shut: () => boolean;
  /** Held still (F): a click lets everything go on. */
  still: () => boolean;
  /** The wheel is up and down here. */
  wheel: () => boolean;
  /** She can walk: a pointer left alone goes away. */
  strolling: () => boolean;
  /** Right click has nothing to go back from here, and would lose something. */
  noBack: () => boolean;
  /** A page bigger than its window, which the wheel pans. */
  pans: () => boolean;
  /** A key, as if it had been pressed. */
  press: (k: string) => void;
}
let host: Host | null = null;
export const press = (k: string): void => host?.press(k);

const mouse = {
  /** It is the mouse that was used last, and not a key. */
  on: false,
  at: null as Spot | null,
  moved: false,
  movedAt: 0,
  /** When the button went down on something that can be held, or 0. */
  downAt: 0,
  holding: false,
  /** Frames until what is under a pointer that has not moved is asked again, after a click. */
  again: 0,
  turned: 0,
};
/** How long the button is down before it is a hold and not a click (ms), and how long a pointer lies still before it goes. */
const HOLD = 250;
const REST = 2500;

/** Where the mouse is on the page, if it is on it and is what is being used. */
export const pointed = (): Spot | null => (mouse.on && !onTouch() ? mouse.at : null);

const inside = (h: Hit, c: Spot): boolean => c.x >= h.x0 && c.x < h.x1 && c.y >= h.y0 && c.y < h.y1 && (!h.is || h.is(c));
function under(c: Spot | null): Hit | undefined {
  if (c) for (let i = hits.length - 1; i >= 0; i--) if (inside(hits[i], c)) return hits[i];
  return undefined;
}

/** A key was pressed: whatever the mouse had sent her to do, she stops, if it was a key to walk with. */
export function keyed(k: string): void {
  mouse.on = false;
  if (k === 'up' || k === 'down' || k === 'left' || k === 'right') halt();
}

/** Whoever is walking because of a click stops: scenes that walk by cells keep their own way, and ask for this. */
export const halts: Record<string, () => void> = {};
export function halt(): void {
  course.stop();
  for (const f of Object.values(halts)) f();
}
/** The button is let go, or taken away. */
export function letGo(): void {
  if (mouse.holding) halt();
  mouse.holding = false;
  mouse.downAt = 0;
}

export function wire(h: Host): void {
  host = h;
  const spot = (e: { clientX: number; clientY: number }): Spot => {
    const r = h.canvas.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * COLS, y: ((e.clientY - r.top) / r.height) * ROWS };
  };
  const mine = (e: PointerEvent): boolean => !onTouch() && e.pointerType !== 'touch';
  window.addEventListener('pointermove', (e) => {
    if (!mine(e)) return;
    const c = spot(e);
    // (A page drawn anew under a mouse nobody has touched can send this too.)
    if (mouse.at && Math.abs(c.x - mouse.at.x) + Math.abs(c.y - mouse.at.y) < 0.02) return;
    mouse.at = c;
    mouse.on = true;
    mouse.moved = true;
    mouse.movedAt = performance.now();
  });
  document.documentElement.addEventListener('pointerleave', () => (mouse.at = mouse.holding || mouse.downAt ? mouse.at : null));
  h.stage.addEventListener('pointerdown', (e) => {
    if (!mine(e) || (e.target as HTMLElement).closest?.('button')) return;
    h.canvas.focus({ preventScroll: true });
    mouse.at = spot(e);
    mouse.on = true;
    mouse.movedAt = performance.now();
    if (h.shut()) return;
    if (e.button === 2 || (e.button === 0 && e.ctrlKey)) {
      halt();
      if (!h.noBack()) press('cancel');
      mouse.again = 3;
      return;
    }
    if (e.button !== 0) return;
    halt();
    const what = under(mouse.at);
    if (h.still() && what?.key !== 'still') press('still');
    what?.over?.(mouse.at);
    what?.go?.(mouse.at);
    mouse.again = 3;
    if (!what?.hold) return;
    // Pressed on somebody, or on a thing to be done, it is an errand, however long the button is down: only bare ground is
    // walked over for as long as it is held.
    if (typeof what.plain === 'function' && !what.plain(mouse.at)) return;
    mouse.downAt = performance.now();
    try {
      // Let go of outside the window (or the frame it is in), it is still let go of.
      h.canvas.setPointerCapture(e.pointerId);
    } catch {
      // The press still counts.
    }
  });
  for (const ev of ['pointerup', 'pointercancel', 'blur'] as const) window.addEventListener(ev, letGo);
  h.stage.addEventListener('contextmenu', (e) => !onTouch() && e.preventDefault());
  h.canvas.addEventListener('wheel', (e) => {
    if (onTouch() || h.pans() || e.ctrlKey) return;
    e.preventDefault();
    if (h.shut()) return;
    mouse.at = spot(e);
    mouse.on = true;
    // A notch of a wheel is one; a finger on a pad is one for as far as a notch would have gone.
    mouse.turned += e.deltaY * (e.deltaMode === 1 ? 30 : e.deltaMode === 2 ? 300 : 1);
    if (Math.abs(mouse.turned) < 50) return;
    const d = Math.sign(mouse.turned);
    mouse.turned = 0;
    const list = wheels.find((w) => inside(w.hit, mouse.at!));
    if (list?.turn(d)) mouse.again = 3;
    else if (h.wheel()) press(d < 0 ? 'up' : 'down');
  }, { passive: false });
}

/** Once a frame, with the page drawn: what is under the pointer now, and its shape. */
export function handsFrame(): void {
  if (!host || onTouch()) {
    if (host?.stage.style.cursor) host.stage.style.cursor = '';
    return;
  }
  const now = performance.now();
  const shut = host.shut();
  if (mouse.downAt && now - mouse.downAt > HOLD && !shut && mouse.at) {
    mouse.holding = true;
    under(mouse.at)?.hold?.(mouse.at);
  }
  const what = under(mouse.at);
  const again = mouse.again > 0 && --mouse.again === 0;
  if (mouse.on && mouse.at && !shut && (mouse.moved || again)) what?.over?.(mouse.at);
  mouse.moved = false;
  const away = host.strolling() && !mouse.downAt && now - mouse.movedAt > REST;
  const plain = typeof what?.plain === 'function' ? what.plain(mouse.at!) : what?.plain;
  const shape = away ? 'none' : what?.go && !plain && !shut ? 'pointer' : 'default';
  if (host.stage.style.cursor !== shape) host.stage.style.cursor = shape;
}

// ------------------------------------------------------------------ walking where the mouse says

/** Along a street or a hall: how far, and what to do when she is there. */
interface Way {
  x: number;
  then?: () => void;
  /** Near enough to do it, if something keeps her from going all the way. */
  reach: number;
  was: number;
  stuck: number;
}
let way: Way | null = null;
export const course = {
  set(x: number, then?: () => void, reach = 0): void {
    if (way && way.x === x && !!way.then === !!then) return;
    way = { x, then, reach, was: NaN, stuck: 0 };
  },
  stop(): void {
    way = null;
  },
  /** Which way to walk from x, when a frame's walking is `step` long. There, she does what she came for. */
  steer(x: number, step: number): number {
    if (!way || step <= 0) return 0;
    const d = way.x - x;
    way.stuck = x === way.was ? way.stuck + 1 : 0;
    way.was = x;
    if (Math.abs(d) > step && way.stuck < 3) return Math.sign(d);
    const { then, reach } = way;
    way = null;
    if (then && Math.abs(d) <= Math.max(step, reach)) then();
    return 0;
  },
};

export type Dir = 'up' | 'down' | 'left' | 'right';
const STEPS: Array<[Dir, number, number]> = [['left', -1, 0], ['right', 1, 0], ['up', 0, -1], ['down', 0, 1]];
/**
 * The shortest way over a grid, a cell at a time, through cells that are `open`, to the nearest one that is what is
 * wanted (`far` is 0 there): or, if none can be come to, to the one that is least far from it.
 */
export function route(x: number, y: number, w: number, h: number, open: (x: number, y: number) => boolean, far: (x: number, y: number) => number): { steps: Dir[]; x: number; y: number; far: number } {
  const from = new Int32Array(w * h).fill(-1);
  const by = new Uint8Array(w * h);
  const queue = [y * w + x];
  from[queue[0]] = queue[0];
  let best = queue[0];
  let least = far(x, y);
  for (let q = 0; q < queue.length && least > 0; q++) {
    const at = queue[q];
    const cx = at % w;
    const cy = (at - cx) / w;
    const d = q ? far(cx, cy) : least;
    if (d < least) {
      least = d;
      best = at;
      if (d <= 0) break;
    }
    for (let k = 0; k < 4; k++) {
      const nx = cx + STEPS[k][1];
      const ny = cy + STEPS[k][2];
      if (nx < 0 || ny < 0 || nx >= w || ny >= h || from[ny * w + nx] >= 0 || !open(nx, ny)) continue;
      from[ny * w + nx] = at;
      by[ny * w + nx] = k;
      queue.push(ny * w + nx);
    }
  }
  const steps: Dir[] = [];
  for (let at = best; at !== from[at]; at = from[at]) steps.unshift(STEPS[by[at]][0]);
  return { steps, x: best % w, y: Math.floor(best / w), far: least };
}

// ------------------------------------------------------------------ the first time at a computer

/** Whoever has never played here is told how, on the first street, until they have walked and talked. */
const FIRST = 'aether.hands';
let told = 0;
try {
  told = Number(localStorage.getItem(FIRST)) || 0;
} catch {
  /* nothing kept: told again each time */
}
/** Lines of talk gone on from, this time: after a few, nobody needs telling how. */
let turned = 0;
export const learned = {
  /** She has been walked, and has talked to somebody. */
  get all(): boolean {
    return (told & 3) === 3;
  },
  /** How to go on to the next line is known. */
  get turns(): boolean {
    return (told & 4) > 0;
  },
  did(what: 'walked' | 'talked' | 'turned'): void {
    if (what === 'turned' && ++turned < 4) return;
    const now = told | { walked: 1, talked: 2, turned: 4 }[what];
    if (now === told) return;
    told = now;
    try {
      localStorage.setItem(FIRST, String(told));
    } catch {
      /* nothing kept */
    }
  },
};
export const how = (): string => (onTouch() ? 'Touch the street to walk there, and a person to talk. Or use the pad.' : 'WASD or arrows to walk. E, or a click, to talk.');
export const onward = (): string => (onTouch() ? 'touch to go on' : 'E, or a click');

/** The codex's page of controls: what is pressed, and what it does. */
const CONTROLS: Array<[string, string]> = [
  ['WASD or arrows', 'Walk, and move through any list.'],
  ['E, Enter, Space or Z', 'Talk, read, go on, choose. In a fight, guard as a blow lands.'],
  ['Esc, X or Backspace', 'Back, close. Walking, or on a map: the menu, to save and load.'],
  ['Click', 'Go there. A person, a door: go to it, and do it. A row: choose it. Anywhere, to go on; or, as a blow lands, to guard.'],
  ['Hold the button', 'Keep walking toward the pointer. A key, or another click, stops her.'],
  ['Right click, wheel', 'Right click goes back. The wheel goes through a list.'],
  ['V or Alt+Enter', 'Full screen, and out of it. (There Esc leaves it, and X is back.)'],
  ['C, L, Q', 'The codex. The ledger of names, below the streets. Auto battle.'],
  ['J, G, B', 'On the map: the road, the atlas, Nan Tolly’s stall.'],
  ['R, F, M', 'Retry, after a defeat. Hold everything still. Sound.'],
];
export function drawControls(s: Screen, x: number, y: number): void {
  for (const [keys, what] of CONTROLS) {
    s.text(x, y, keys, INK.brass);
    y += s.paragraph(x + 23, y, 67, what, INK.ink) + 1;
  }
}
