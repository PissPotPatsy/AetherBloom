import { lookOf } from './looks';
import { FOES } from './data';
import type { Element, Skill, StatusKind } from './data';
import { EMPTY, Fine, thick } from './fine';
import type { DeathKind } from './fine';
import type { Action, Battle, FxEvent, Unit } from './game';
import { NAMES } from './ledger';
import { INK, toScript } from './render';

/**
 * The bosses: the sixteen fights the story turns on. The Choir Warden and Vespera's two forms are
 * drawn and run elsewhere; the other thirteen live here, each with its own painting, its own way of
 * fighting, and its own way of ending (several can be ended by a name instead of a blow).
 */

/** What a boss can do to the fight, handed to it by the battle. */
export interface BossApi {
  b: Battle;
  log(text: string, tone?: 'ink' | 'gold' | 'ember' | 'lilac' | 'sage' | 'dust' | 'frost'): void;
  emit(ev: FxEvent): void;
  rng(): number;
  hit(actor: Unit, target: Unit, base: number, element: Element, physical: boolean): void;
  heal(target: Unit, amount: number): void;
  unmake(t: Unit): void;
  kill(u: Unit): void;
  /** Let a foe go, given back by name; `as` is the name it goes by, if not its own. */
  /** `named` false: it goes without its own name having been said. */
  release(u: Unit, as?: string, named?: boolean): void;
  spawn(id: string, x: number, y: number): Unit | null;
  learn(id: string): void;
  end(text: string): void;
}

export type Pose = 'idle' | 'guard' | 'windup' | 'strike' | 'cast' | 'fallen';

export interface BossDef {
  id: string;
  name: string;
  short: string;
  role: string;
  actNo: 1 | 2 | 3 | 4;
  /** The chance a silence takes on it (0 to 1; 0 is never). Left out, a little under half. Each one that takes makes the next less likely. */
  hush?: number;
  /** Where it is fought: a landmark of the world (its battleground), and the line that opens the fight. */
  place: string;
  where: string;
  lead: string;
  /** In cells. */
  w: number;
  h: number;
  stats: [number, number, number, number, number, number];
  aff: Partial<Record<Element, number>>;
  death: DeathKind;
  /** Foes that come with it, by id. */
  adds?: string[];
  /** The plain account, for the codex. */
  tell: string;
  note: string;
  paint(f: Fine, u: BossPaint): void;
  act(api: BossApi, me: Unit): Action;
  start?(api: BossApi, me: Unit): void;
  round?(api: BossApi, me: Unit): void;
  /** A blow landing on it: change what it does, or how much the blow does. Returns the damage to take. */
  struck?(api: BossApi, me: Unit, by: Unit, amount: number, element: Element): number;
  /** It has just fallen, to anything (a blow, a burn, an answered blow, lightning). */
  felled?(api: BossApi, me: Unit): void;
  /** A name said to it: true if it was the right one (and the boss has handled the ending). */
  named?(api: BossApi, me: Unit, id: string, by: Unit): boolean;
  /** A short line for the boss's label: its count, its phase. */
  meter?(me: Unit): string;
}

export interface BossPaint {
  x: number;
  y: number;
  t: number;
  pose: Pose;
  hurt: boolean;
  /** Free state the boss keeps (its count, phase, what it has eaten). */
  s: Record<string, number>;
  hp: number;
}

// ------------------------------------------------------------------ helpers

const s1 = Math.sin;
const A = (x: number, y: number, ox: number, oy: number): [number, number] => [ox + x, oy + y];

/** A plain skill the boss uses this turn, built on the spot; specials go in the id. */
export function move(name: string, kind: Skill['kind'], element: Element, power: number, target: Skill['target'], special = 'none', status?: StatusKind, turns?: number): Skill {
  // Its own look (looks.ts), or the plain one of its element.
  const fx = lookOf(`b:${name}`) ? `b:${name}` : element === 'ember' ? 'cinderLance' : element === 'frost' ? 'frostbite' : element === 'storm' ? 'squall' : element === 'radiant' ? 'lumen' : kind === 'phys' ? 'strike' : 'lament';
  return { id: `boss_${special}_${name.replace(/\W/g, '')}`, name, cost: 0, element, target, power, kind, status, turns, desc: '', fx };
}

const foe = (api: BossApi): Unit[] => api.b.living('party');
const any = (api: BossApi): Unit => {
  const l = foe(api);
  const taunt = l.find((u) => u.taunt > 0);
  if (taunt && api.rng() < 0.7) return taunt;
  return l[Math.floor(api.rng() * l.length)];
};
const one = (api: BossApi, sk: Skill): Action => ({ kind: 'skill', skill: sk, targets: [any(api)] });
const all = (api: BossApi, sk: Skill): Action => ({ kind: 'skill', skill: sk, targets: foe(api) });
const self = (me: Unit, sk: Skill): Action => ({ kind: 'skill', skill: sk, targets: [me] });

function addName(id: string, name: string, where: string, note: string): void {
  if (!NAMES[id]) NAMES[id] = { name, where, tag: name.toUpperCase(), note };
}

addName('aubel', 'Mother Aubel', "Sera's own memory", 'The lampwright who cut half the names on the Row, and Sera’s. Lampwrights never cut their own names, so there is no shade to read it from. Only Sera knows it.');
addName('benedek', 'Benedek Quaire', 'The Tollhouse wall, in the water’s own hand', 'Ottilie Quaire’s son. A flood lifted his name off its page when he was a baby, and she has not been able to picture him since.');
addName('hesk', 'Hesk Fenn', 'Her own asking', 'Odalys’s sister, the Kiln-mother. She asked for her name to be burned into a stone before it went, freely and without fear.');
addName('ione', 'Ione Vell', 'The Choir’s roll', 'Vespera’s choir-sister, first voice at the Reading. She sang the names of the drowned.');
addName('mabyn', 'Mabyn Rush', 'The Choir’s roll', 'Second voice at the Reading. She laughed in the loft and was told off for it every year.');
addName('cassia', 'Cassia Thorne', 'The Choir’s roll', 'Third voice. She held the longest notes, and held Vespera’s hand when the fever came.');
addName('vesp_mother', 'Orla Vey', 'The Leviathan', 'Vespera’s mother. A seamstress on the Row who mended the Choir’s veils.');
// Her father and her brother are in the ledger's own table (ledger.ts).

// ------------------------------------------------------------------ painters

/** Mother Aubel, become the Wick-mother: her apron, a crown of wicks, wax running to a pool of small heads. */
function paintWickMother(f: Fine, u: BossPaint): void {
  const ox = u.x * 2;
  const oy = u.y * 4;
  const P = (x: number, y: number): [number, number] => A(x, y, ox, oy);
  const lean = u.pose === 'windup' ? -3 : u.pose === 'strike' ? 4 : 0;
  // The pool of wax at her feet, with the tops of wick-heads in it.
  f.ellipse(ox + 28, oy + 96, 26, 5, (x) => ((x + Math.floor(u.t * 3)) % 7 === 0 ? INK.paper : INK.bone));
  for (let i = 0; i < 6; i++) {
    const x = ox + 8 + i * 8;
    f.ellipse(x, oy + 93, 2, 3, INK.paper);
    if (s1(u.t * 6 + i) > -0.4) f.plot(x, oy + 89, i % 2 ? INK.ember : INK.gold);
  }
  // Her body: a long dark dress under Aubel's apron, wax running down both.
  f.poly([P(18 + lean, 34), P(38 + lean, 34), P(44, 60), P(50, 94), P(6, 94), P(12, 60)], (x) => (x < ox + 16 ? INK.lilac : x > ox + 40 ? INK.panel : INK.slate));
  f.poly([P(20 + lean, 44), P(36 + lean, 44), P(40, 88), P(16, 88)], INK.bone);
  f.line(ox + 18 + lean, oy + 44, ox + 38 + lean, oy + 44, INK.dust);
  for (let i = 0; i < 7; i++) {
    const x = ox + 10 + i * 6;
    const len = 6 + Math.round((s1(u.t * 0.6 + i * 1.7) + 1) * 6);
    f.line(x, oy + 60 + (i % 3) * 6, x, oy + 60 + (i % 3) * 6 + len, INK.paper);
  }
  // The knife arm, cutting letters into the air that leave nothing behind.
  const hand: Record<string, [number, number]> = { idle: [50, 52], windup: [40, 24], strike: [60, 46], cast: [48, 20] };
  const [hx, hy] = hand[u.pose] ?? hand.idle;
  thick(f, ox + 36 + lean, oy + 38, ox + hx + lean, oy + hy, INK.slate, 3);
  f.line(ox + hx + lean, oy + hy, ox + hx + lean + 5, oy + hy - 6, INK.frost);
  for (let i = 0; i < 5; i++) {
    const life = (u.t * 0.7 + i / 5) % 1;
    const gx = ox + hx + lean + 6 + i * 4;
    const gy = oy + hy - 10 - life * 18;
    if (life < 0.8) f.plot(gx, gy, life < 0.3 ? INK.paper : life < 0.6 ? INK.bone : INK.dust);
  }
  // The head: wax, running, and where a face was, a face that sometimes comes back.
  const named = u.s.known ?? 0;
  f.ellipse(ox + 28 + lean, oy + 24, 9, 12, (x) => (x > ox + 32 + lean ? INK.bone : INK.paper));
  if (named && s1(u.t * 1.3) > -0.2) {
    f.plot(ox + 25 + lean, oy + 23, INK.ink);
    f.plot(ox + 31 + lean, oy + 23, INK.ink);
    f.line(ox + 26 + lean, oy + 29, ox + 30 + lean, oy + 29, INK.plum);
  }
  // The crown of wicks, each burning a name it can't remember.
  for (let i = 0; i < 7; i++) {
    const a = -Math.PI / 2 + (i - 3) * 0.32;
    const bx = ox + 28 + lean + Math.cos(a) * 9;
    const by = oy + 16 + Math.sin(a) * 10;
    f.line(bx, by, bx + Math.cos(a) * 4, by + Math.sin(a) * 5, INK.ink);
    const low = u.pose === 'cast';
    const h = low ? 1.5 : 2.5 + s1(u.t * 8 + i) * 0.8;
    f.ellipse(bx + Math.cos(a) * 5, by + Math.sin(a) * 6 - h, 1.3, h, u.hurt ? INK.paper : i % 2 ? INK.ember : INK.rose);
    f.plot(bx + Math.cos(a) * 5, by + Math.sin(a) * 6 - 1, INK.gold);
  }
  f.outline(INK.ink);
}

/** A Sentry welded to the great bell: the bell for a body, a clock face on it, the hands counting chimes. */
function paintHourKeeper(f: Fine, u: BossPaint): void {
  const ox = u.x * 2;
  const oy = u.y * 4;
  const swing = u.pose === 'windup' ? -0.28 : u.pose === 'strike' ? 0.22 : s1(u.t * 1.2) * 0.06;
  const cx = ox + 30;
  const top = oy + 8;
  // The yoke and chains.
  f.rect(ox + 6, oy + 2, 48, 4, INK.slate);
  f.line(ox + 10, oy + 6, ox + 18, oy + 14, INK.dust);
  f.line(ox + 50, oy + 6, ox + 42, oy + 14, INK.dust);
  const R = (x: number, y: number): [number, number] => {
    const dx = x - 30;
    const dy = y;
    return [cx + dx * Math.cos(swing) - dy * Math.sin(swing), top + dx * Math.sin(swing) + dy * Math.cos(swing)];
  };
  // The bell.
  const rim = 76;
  const pts: Array<[number, number]> = [];
  for (let y = 0; y <= rim; y += 4) {
    const k = y / rim;
    const half = 8 + k * k * 22;
    pts.push(R(30 + half, y));
  }
  for (let y = rim; y >= 0; y -= 4) {
    const k = y / rim;
    const half = 8 + k * k * 22;
    pts.push(R(30 - half, y));
  }
  f.poly(pts, (x) => (x < cx - 12 ? INK.gold : x > cx + 14 ? INK.plum : INK.brass));
  // Lip, bands.
  for (const yy of [rim - 4, rim - 10, 14]) {
    const k = yy / rim;
    const half = 8 + k * k * 22;
    const [ax, ay] = R(30 - half, yy);
    const [bx, by] = R(30 + half, yy);
    f.line(ax, ay, bx, by, INK.gold);
  }
  // The clock face, its hands on the chime it has reached.
  const [fx, fy] = R(30, 40);
  f.ellipse(fx, fy, 10, 9, INK.bone);
  for (let h = 0; h < 12; h++) {
    const a = (h / 12) * Math.PI * 2;
    f.plot(fx + Math.sin(a) * 9, fy - Math.cos(a) * 8, INK.ink);
  }
  const chime = u.s.chime ?? 0;
  const ha = ((chime % 12) / 12) * Math.PI * 2;
  f.line(fx, fy, fx + Math.sin(ha) * 5, fy - Math.cos(ha) * 4, INK.ink);
  const ma = u.t * 0.4;
  f.line(fx, fy, fx + Math.sin(ma) * 8, fy - Math.cos(ma) * 7, INK.slate);
  // The Sentry under it: the slit eye where the clapper should be.
  const [ex, ey] = R(30, 66);
  f.rect(ex - 6, ey, 12, 2, u.pose === 'idle' ? INK.ember : INK.gold);
  f.outline(INK.ink);
  // Rings off the bell when it strikes.
  if (u.pose === 'strike' || u.pose === 'cast') {
    const ring = (u.t * 2) % 1;
    for (let a = 0; a < 6.28; a += 0.2) f.plot(cx + Math.cos(a) * (30 + ring * 20), top + 50 + Math.sin(a) * (14 + ring * 10), INK.gold);
  }
}

/** Hesk Fenn, the Kiln-mother: Odalys's sister, ash-grey and wrapped to both elbows, a brand in her hand. */
function paintHesk(f: Fine, u: BossPaint, fading = false): void {
  const ox = u.x * 2;
  const oy = u.y * 4;
  const P = (x: number, y: number): [number, number] => A(x, y, ox, oy);
  const lean = u.pose === 'windup' ? -3 : u.pose === 'strike' ? 4 : 0;
  const sway = s1(u.t * 1.4) * 1.5;
  const blank = (x: number, y: number): boolean => fading && ((x * 3 + y * 5) % 11 < 3 || y > oy + 60 + s1(u.t + x) * 4);
  // The robe: ash grey, the kiln's light on the near side.
  f.poly([P(16 + lean, 30), P(32 + lean, 30), P(40, 56), P(44 + sway, 92), P(4 + sway, 92), P(10, 56)], (x, y) => (blank(x, y) ? INK.paper : x > ox + 34 ? INK.ember : x < ox + 14 ? INK.dust : INK.slate));
  // Smoke for hair, rising.
  for (let i = 0; i < 10; i++) {
    const life = (u.t * 0.4 + i / 10) % 1;
    const x = ox + 22 + lean + s1(u.t + i) * 4 + (i - 5) * 1.2;
    f.ellipse(x, oy + 12 - life * 18, 2 + life * 3, 1.5 + life * 2, life < 0.5 ? INK.dust : INK.slate);
  }
  // Head.
  f.ellipse(ox + 24 + lean, oy + 20, 6, 9, (x, y) => (blank(x, y) ? INK.paper : x > ox + 26 + lean ? INK.rose : INK.bone));
  f.plot(ox + 22 + lean, oy + 19, INK.ink);
  f.plot(ox + 27 + lean, oy + 19, INK.ink);
  // Both arms wrapped to the elbow, names showing through the wrappings like bruises.
  const hand: Record<string, [number, number]> = { idle: [40, 54], windup: [30, 14], strike: [54, 40], cast: [38, 10] };
  const [hx, hy] = hand[u.pose] ?? hand.idle;
  thick(f, ox + 32 + lean, oy + 34, ox + hx + lean, oy + hy, INK.bone, 3);
  for (let k = 0; k < 4; k++) f.plot(ox + 32 + lean + ((hx - 32) * (k + 1)) / 5, oy + 34 + ((hy - 34) * (k + 1)) / 5, INK.plum);
  thick(f, ox + 16 + lean, oy + 34, ox + 8, oy + 58, INK.bone, 3);
  // The brand: an iron rod with a coal at the end.
  f.line(ox + hx + lean, oy + hy, ox + hx + lean + 8, oy + hy - 12, INK.slate);
  f.ellipse(ox + hx + lean + 9, oy + hy - 14, 2.5, 3, s1(u.t * 9) > 0 ? INK.gold : INK.ember);
  f.outline(INK.ink);
  for (let i = 0; i < 6; i++) {
    const life = (u.t * 0.9 + i / 6) % 1;
    f.plot(ox + hx + lean + 9 + s1(u.t * 3 + i) * 3, oy + hy - 16 - life * 14, life < 0.5 ? INK.gold : INK.ember);
  }
}

/** The Censor: a living blot of ink, pages going white in it, shears and quills sticking out. */
function paintCensor(f: Fine, u: BossPaint): void {
  const ox = u.x * 2;
  const oy = u.y * 4;
  const pulse = s1(u.t * 1.6) * 2 + (u.pose === 'windup' ? 4 : 0);
  // The blot: a lumpy mass of ink, its edge never still.
  for (let a = 0; a < Math.PI * 2; a += 0.04) {
    const r = 24 + pulse + s1(a * 5 + u.t * 2) * 3 + s1(a * 11 - u.t) * 2;
    for (let k = 0; k < r; k += 1) {
      const x = ox + 30 + Math.cos(a) * k * 1.1;
      const y = oy + 52 + Math.sin(a) * k * 1.4;
      f.plot(x, y, k > r - 2 ? INK.plum : (Math.round(x) + Math.round(y)) % 9 === 0 ? INK.panel : INK.ink);
    }
  }
  // Drips off the bottom.
  for (let i = 0; i < 6; i++) {
    const life = (u.t * 0.5 + i / 6) % 1;
    f.line(ox + 12 + i * 7, oy + 86, ox + 12 + i * 7, oy + 86 + life * 10, INK.ink);
  }
  // Pages caught in it, going white from the edges in.
  for (let i = 0; i < 4; i++) {
    const px = ox + 14 + i * 9 + s1(u.t * 0.7 + i) * 2;
    const py = oy + 38 + (i % 2) * 14;
    const erase = (u.t * 0.3 + i * 0.25) % 1;
    f.rect(px, py, 7, 10, INK.paper);
    for (let l = 0; l < 4; l++) if (l / 4 > erase) f.line(px + 1, py + 2 + l * 2, px + 5, py + 2 + l * 2, INK.dust);
  }
  // Two white holes that look at you.
  f.ellipse(ox + 24, oy + 30, 2.5, 3.5, INK.paper);
  f.ellipse(ox + 36, oy + 30, 2.5, 3.5, INK.paper);
  // Shears open over it: they cut words out of your menu.
  const open = u.pose === 'windup' || u.pose === 'cast' ? 0.7 : 0.2 + s1(u.t * 2) * 0.08;
  for (const d of [-1, 1]) {
    const a = -Math.PI / 2 + d * open;
    f.line(ox + 30, oy + 22, ox + 30 + Math.cos(a) * 22, oy + 22 + Math.sin(a) * 26, INK.frost);
  }
  f.plot(ox + 30, oy + 22, INK.gold);
}

/** The Concordance: Ottilie's machine of brass and ink, hammers raised over a section of the bell. */
function paintConcordance(f: Fine, u: BossPaint): void {
  const ox = u.x * 2;
  const oy = u.y * 4;
  const tones = u.s.tones ?? 0;
  // The frame.
  f.rect(ox + 4, oy + 20, 4, 76, INK.brass);
  f.rect(ox + 60, oy + 20, 4, 76, INK.brass);
  f.rect(ox + 4, oy + 18, 60, 4, INK.gold);
  // Ink tanks, one per register, with the level falling as it rings.
  for (let i = 0; i < 3; i++) {
    const x = ox + 10 + i * 17;
    f.rect(x, oy + 26, 12, 22, INK.slate);
    const level = 20 - ((u.t * 2 + i * 3) % 8);
    f.rect(x + 1, oy + 26 + (22 - level), 10, level, INK.ink);
    f.line(x, oy + 26, x + 12, oy + 26, INK.brass);
  }
  // The section of the Ever-Bell it holds, and the hammers raised over it.
  f.ellipse(ox + 34, oy + 80, 24, 10, (x) => (x < ox + 20 ? INK.gold : x > ox + 48 ? INK.plum : INK.brass));
  for (let i = 0; i < 5; i++) {
    const x = ox + 14 + i * 10;
    const up = u.pose === 'windup' || (i < tones && s1(u.t * 6 + i) > 0) ? 10 : u.pose === 'strike' ? 0 : 4;
    f.line(x, oy + 52, x, oy + 66 - up, INK.slate);
    f.rect(x - 2, oy + 66 - up, 5, 4, i < tones ? INK.ember : INK.dust);
  }
  // The gauge: how many tones it has gathered toward ringing everything.
  f.ellipse(ox + 34, oy + 10, 8, 7, INK.bone);
  const a = -Math.PI * 0.8 + (tones / 5) * Math.PI * 1.6;
  f.line(ox + 34, oy + 10, ox + 34 + Math.sin(a) * 6, oy + 10 - Math.cos(a) * 5, INK.ember);
  f.outline(INK.ink);
  // Steam.
  for (let i = 0; i < 5; i++) {
    const life = (u.t * 0.6 + i / 5) % 1;
    f.plot(ox + 8 + i * 12 + s1(u.t + i) * 2, oy + 16 - life * 14, life < 0.5 ? INK.bone : INK.dust);
  }
}

/** The Overfed Kiln: a fire fed so many names it grew a shape: a crumbling beast of ash-letters. */
function paintOverfedKiln(f: Fine, u: BossPaint): void {
  const ox = u.x * 2;
  const oy = u.y * 4;
  const lean = u.pose === 'windup' ? -4 : u.pose === 'strike' ? 5 : 0;
  const breath = s1(u.t * 1.1) * 2;
  const shrink = 1 - (u.s.crumble ?? 0) * 0.08;
  // A heavy body of ash, cracked through with fire.
  f.ellipse(ox + 32 + lean, oy + 56, 28 * shrink, (22 + breath) * shrink, (x, y) => ((x * 3 + y * 7) % 13 === 0 ? INK.ember : (x + y) % 5 === 0 ? INK.dust : y > oy + 64 ? INK.panel : INK.slate));
  // Legs like kiln stacks.
  for (const lx of [12, 24, 40, 52]) f.rect(ox + lx + lean * 0.3, oy + 72, 6, 22, (x, y) => ((x + y) % 4 === 0 ? INK.dust : INK.slate));
  // The head: a kiln door for a mouth, open on the wind-up, shouting.
  const hx = ox + 54 + lean;
  const hy = oy + 40 - (u.pose === 'cast' ? 6 : 0);
  f.ellipse(hx, hy, 12, 11, INK.slate);
  const open = u.pose === 'windup' || u.pose === 'cast' ? 7 : 3 + s1(u.t * 2) * 1;
  f.ellipse(hx + 4, hy + 3, 6, open, (x, y) => ((x + y + Math.floor(u.t * 10)) % 3 === 0 ? INK.gold : INK.ember));
  f.plot(hx - 3, hy - 4, INK.gold);
  f.outline(INK.ink);
  // Ash-letters falling off it as it moves, and glowing in the cracks.
  for (let i = 0; i < 10; i++) {
    const life = (u.t * 0.5 + i / 10) % 1;
    const x = ox + 10 + i * 5;
    const y = oy + 40 + life * 50;
    if (life < 0.9) f.plot(x + s1(u.t + i), y, life < 0.3 ? INK.ember : INK.dust);
  }
}

/** The Register, what Ottilie Quaire became: a body of ink in a clerk's dress, writing a name over everything. */
function paintRegister(f: Fine, u: BossPaint): void {
  const ox = u.x * 2;
  const oy = u.y * 4;
  const P = (x: number, y: number): [number, number] => A(x, y, ox, oy);
  const lean = u.pose === 'windup' ? -2 : u.pose === 'strike' ? 3 : 0;
  // Ink running down off her into the canal.
  f.poly([P(16 + lean, 30), P(36 + lean, 30), P(42, 60), P(50, 96), P(2, 96), P(10, 60)], (x, y) => ((x + y * 2) % 9 === 0 ? INK.plum : x > ox + 36 ? INK.ink : INK.panel));
  for (let i = 0; i < 8; i++) {
    const life = (u.t * 0.4 + i / 8) % 1;
    f.line(ox + 6 + i * 6, oy + 90, ox + 6 + i * 6, oy + 92 + life * 8, INK.ink);
  }
  // A clerk's collar, still white.
  f.poly([P(18 + lean, 30), P(34 + lean, 30), P(26 + lean, 38)], INK.bone);
  // Her face: pale, the features blotted and redrawn.
  f.ellipse(ox + 26 + lean, oy + 20, 7, 10, INK.bone);
  const blot = (Math.floor(u.t * 1.5) % 3) - 1;
  f.ellipse(ox + 23 + lean + blot, oy + 19, 1.6, 2, INK.ink);
  f.ellipse(ox + 29 + lean - blot, oy + 19, 1.6, 2, INK.ink);
  f.line(ox + 24 + lean, oy + 25, ox + 28 + lean, oy + 25, INK.plum);
  // The writing hand, out toward you, and a quill of her own ink.
  const hand: Record<string, [number, number]> = { idle: [44, 46], windup: [34, 22], strike: [56, 38], cast: [42, 18] };
  const [hx, hy] = hand[u.pose] ?? hand.idle;
  thick(f, ox + 34 + lean, oy + 34, ox + hx + lean, oy + hy, INK.panel, 3);
  f.line(ox + hx + lean, oy + hy, ox + hx + lean + 3, oy + hy - 9, INK.bone);
  f.outline(INK.ink);
  // The name she writes on the air, never spelled the same way twice.
  const spellings = ['BENEDIKT', 'BENNADEK', 'BENEDICT', 'BENODEK', 'BENEDEK'];
  const word = spellings[Math.floor(u.t * 0.5) % spellings.length];
  for (let i = 0; i < word.length; i++) {
    const life = (u.t * 0.5) % 1;
    if (i / word.length > life * 1.3) continue;
    const gx = ox + hx + lean + 6 + i * 4;
    const gy = oy + hy - 14 + s1(u.t * 2 + i) * 1.5;
    f.rect(gx, gy, 2, 3, i % 2 ? INK.frost : INK.bone);
  }
}

/** The Overgraft: every root in the orchard knotted into one animal, faces in the knots. */
function paintOvergraft(f: Fine, u: BossPaint): void {
  const ox = u.x * 2;
  const oy = u.y * 4;
  const reach = u.pose === 'windup' ? -4 : u.pose === 'strike' ? 8 : 0;
  // Roots: many glass lines, braided, swaying.
  for (let r = 0; r < 14; r++) {
    const y0 = oy + 40 + (r % 7) * 6;
    const x0 = ox + 4 + (r % 5) * 2;
    let px = x0;
    let py = y0;
    for (let k = 1; k <= 12; k++) {
      const nx = x0 + k * 5 + (k > 8 ? reach * (k - 8) / 4 : 0);
      const ny = y0 + s1(u.t * 1.5 + r + k * 0.6) * 3 - (k > 9 ? (r % 3) * 3 : 0);
      f.line(px, py, nx, ny, r % 3 === 0 ? INK.frost : r % 3 === 1 ? INK.lilac : INK.plum);
      px = nx;
      py = ny;
    }
  }
  // The legs it walks on: roots going into the ground.
  for (let i = 0; i < 6; i++) {
    const x = ox + 10 + i * 9;
    const sw = s1(u.t * 1.2 + i) * 2;
    f.line(x, oy + 72, x + sw - 3, oy + 98, INK.lilac);
    f.line(x + 1, oy + 72, x + sw - 2, oy + 98, INK.frost);
  }
  // Faces in the knots: the grafted dead, their mouths moving.
  for (let i = 0; i < 4; i++) {
    const x = ox + 14 + i * 12;
    const y = oy + 50 + (i % 2) * 10;
    f.ellipse(x, y, 4, 5, INK.paper);
    f.plot(x - 1, y - 1, INK.plum);
    f.plot(x + 1, y - 1, INK.plum);
    f.ellipse(x, y + 2, 1, s1(u.t * 3 + i) > 0 ? 1.4 : 0.6, INK.plum);
  }
  // The head, a knot of glass with one bright eye, reaching toward whoever it means to graft.
  f.ellipse(ox + 68 + reach, oy + 36, 9, 10, (x, y) => ((x + y) % 4 === 0 ? INK.paper : INK.frost));
  f.plot(ox + 70 + reach, oy + 34, INK.gold);
  f.outline(INK.ink);
  for (let i = 0; i < 8; i++) if (s1(u.t * 3 + i * 1.7) > 0.7) f.plot(ox + 8 + i * 9, oy + 44 + (i * 7) % 24, INK.paper);
}

/** One of the Sentry Choir: a ringer worn down to a bell, its slit eye, the rope still on it. */
function paintChoirBell(f: Fine, u: BossPaint): void {
  const ox = u.x * 2;
  const oy = u.y * 4;
  const phase = u.s.part ?? 0;
  const swing = u.pose === 'windup' ? -0.3 : u.pose === 'strike' ? 0.25 : s1(u.t * 2 + phase * 2.1) * 0.12;
  const cx = ox + 16;
  const top = oy + 6;
  const R = (x: number, y: number): [number, number] => [cx + (x - 16) * Math.cos(swing) - y * Math.sin(swing), top + (x - 16) * Math.sin(swing) + y * Math.cos(swing)];
  const pts: Array<[number, number]> = [];
  for (let y = 0; y <= 40; y += 4) pts.push(R(16 + 5 + (y / 40) ** 2 * 11, y));
  for (let y = 40; y >= 0; y -= 4) pts.push(R(16 - 5 - (y / 40) ** 2 * 11, y));
  f.poly(pts, (x) => (x < cx - 6 ? INK.gold : x > cx + 6 ? INK.plum : INK.brass));
  const [ex, ey] = R(16, 30);
  f.rect(ex - 4, ey, 8, 2, u.pose === 'idle' ? INK.ember : INK.gold);
  // The rope, frayed, going up out of sight.
  f.line(cx, top, cx + s1(u.t + phase) * 2, oy, INK.dust);
  f.outline(INK.ink);
  if (u.pose !== 'idle') {
    const ring = (u.t * 2.5) % 1;
    for (let a = 0; a < 6.28; a += 0.3) f.plot(cx + Math.cos(a) * (14 + ring * 12), top + 26 + Math.sin(a) * (8 + ring * 6), INK.gold);
  }
}

/** One of the three voices: a mask on a long throat rising out of a pool of veil. */
function paintVoice(f: Fine, u: BossPaint): void {
  const ox = u.x * 2;
  const oy = u.y * 4;
  const part = u.s.part ?? 0;
  const lean = u.pose === 'windup' ? -5 : u.pose === 'strike' ? 6 : 0;
  // The veil pooled on the water.
  f.ellipse(ox + 16, oy + 92, 16, 5, (x) => ((x + Math.floor(u.t * 2)) % 6 === 0 ? INK.lilac : INK.plum));
  // The throat: long, curving, swaying with the song.
  let px = ox + 16;
  let py = oy + 90;
  for (let k = 1; k <= 14; k++) {
    const nx = ox + 16 + s1(u.t * 1.2 + k * 0.4 + part * 2) * (k * 0.6) + lean * (k / 14);
    const ny = oy + 90 - k * 5.2;
    thick(f, px, py, nx, ny, k % 3 === 0 ? INK.lilac : INK.plum, 3);
    px = nx;
    py = ny;
  }
  // The mask: each voice has its own face.
  f.ellipse(px, py - 6, 7, 9, (x) => (x > px + 3 ? INK.bone : INK.paper));
  f.ellipse(px - 2.5, py - 8, 1.4, 1.8, INK.ink);
  f.ellipse(px + 2.5, py - 8, 1.4, 1.8, INK.ink);
  const sing = u.pose === 'cast' || u.pose === 'windup' ? 3 : 1.2 + s1(u.t * 3 + part) * 0.8;
  if (part === 0) f.ellipse(px, py - 2, 2, sing, INK.ink);
  else if (part === 1) {
    f.line(px - 3, py - 3, px, py - 1, INK.ink);
    f.line(px, py - 1, px + 3, py - 3, INK.ink);
  } else {
    f.line(px - 3, py - 1, px, py - 3, INK.ink);
    f.line(px, py - 3, px + 3, py - 1, INK.ink);
  }
  f.outline(INK.ink);
  // The note it holds, drifting off.
  for (let i = 0; i < 4; i++) {
    const life = (u.t * 0.6 + i / 4 + part * 0.3) % 1;
    f.plot(px + 8 + life * 12, py - 6 - life * 8 + s1(u.t * 4 + i), life < 0.5 ? INK.lilac : INK.plum);
  }
}

/** The Leviathan: a serpent of every unmade name, its body written in glyphs, some of them familiar. */
function paintLeviathan(f: Fine, u: BossPaint): void {
  const ox = u.x * 2;
  const oy = u.y * 4;
  const peel = u.s.peeled ?? 0;
  const strike = u.pose === 'strike' ? 1 : u.pose === 'windup' ? -0.6 : 0;
  // Coils rising out of the black water and going back under, three humps.
  const pts: Array<[number, number]> = [];
  for (let i = 0; i <= 60; i++) {
    const k = i / 60;
    const x = ox + 4 + k * 76;
    const y = oy + 70 - Math.abs(s1(k * Math.PI * 3 + u.t * 0.6)) * 28 * (0.6 + k * 0.5) - (k > 0.85 ? (k - 0.85) * 120 * (1 + strike * 0.4) : 0);
    pts.push([x, y]);
  }
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, ay] = pts[i];
    const [bx, by] = pts[i + 1];
    const r = 6 - i / 20;
    f.ellipse(ax, ay, r, r * 1.2, (x, y) => ((Math.round(x) * 3 + Math.round(y) * 5 + i) % 7 === 0 ? INK.rose : y < ay - r * 0.4 ? INK.lilac : INK.plum));
    // Glyphs on its back, fewer as names are read off it.
    if (i % 3 === 0 && i / 60 > peel * 0.12) {
      f.plot(ax, ay - r, INK.paper);
      f.plot(ax + 1, ay - r - 1, INK.paper);
    }
    void bx;
    void by;
  }
  // The head: an open mouth full of half-words.
  const [hx, hy] = pts[pts.length - 1];
  f.ellipse(hx + 4, hy, 9, 7, INK.plum);
  f.ellipse(hx + 8, hy + 2, 4, u.pose === 'idle' ? 1.5 : 4, INK.ink);
  for (let i = 0; i < 4; i++) f.plot(hx + 6 + i * 2, hy + 1, INK.paper);
  f.plot(hx + 2, hy - 3, INK.gold);
  f.outline(INK.ink);
  // The water.
  for (let x = 0; x < 84; x += 2) if (s1(u.t * 2 + x * 0.4) > -0.3) f.plot(ox + x, oy + 92, INK.rose);
}

/** The First Name: the first thing ever sung, curled on the floor of the aether like something asleep. Threads of light
 * go up off it: every name since was lit off one. Its eye opens when it wakes; while it sleeps, it breathes. */
function paintFirstName(f: Fine, u: BossPaint): void {
  const ox = u.x * 2;
  const oy = u.y * 4;
  const s = u.s;
  const asleep = (s.sleep ?? 0) > 0;
  const awake = (s.awake ?? 0) > 0;
  const breath = s1(u.t * (asleep ? 0.5 : 0.9)) * (asleep ? 3 : 1.5) + (u.pose === 'cast' ? 3 : 0);
  // The body: a great curl, ring inside ring, pale at the heart where it was sung hardest.
  const cx = ox + 46;
  const cy = oy + 68;
  const rx = 42 + breath;
  const ry = 30 + breath * 0.6;
  f.ellipse(cx, cy, rx, ry, (x, y) => {
    const d = Math.hypot((x - cx) / rx, (y - cy) / ry);
    const ring = Math.floor(d * 7 + u.t * (awake ? 0.6 : 0.2)) % 3;
    if (d < 0.28) return asleep ? INK.bone : INK.paper;
    if (d < 0.55) return ring === 0 ? INK.paper : INK.bone;
    if (d < 0.8) return ring === 0 ? INK.bone : INK.lilac;
    return ring === 0 ? INK.lilac : INK.plum;
  });
  // The curl's tail, wrapped round under it.
  for (let i = 0; i < 30; i++) {
    const a = i / 30;
    f.ellipse(cx + 40 - a * 70, cy + 24 - s1(a * Math.PI) * 6, 7 - a * 4, 5 - a * 3, a > 0.5 ? INK.plum : INK.lilac);
  }
  // The eye, far up on the curl: shut, a line; open, gold, and it looks at you.
  const ex = cx - 18;
  const ey = cy - 16;
  if (asleep || (!awake && u.pose === 'idle')) f.line(ex - 6, ey, ex + 6, ey, INK.plum);
  else {
    f.ellipse(ex, ey, 7, awake ? 4 : 2.5, INK.gold);
    f.ellipse(ex + (u.pose === 'strike' ? 1 : 0), ey, 2, awake ? 3 : 2, INK.ink);
  }
  f.outline(INK.ink);
  // The threads going up off it, thin and many: drawn after the outline, so they stay threads and not a fence.
  for (let i = 0; i < 22; i++) {
    const x = ox + 10 + ((i * 37) % 72) + s1(u.t * 0.4 + i) * 1.5;
    const top = oy + 2 + ((i * 13) % 18);
    for (let y = top; y < oy + 44; y += 3) if ((y + i) % 5) f.plot(x + s1(y * 0.2 + i) * 0.8, y, (i + y) % 7 === 0 ? INK.paper : INK.bone);
  }
}

/** The Everkept: the weight itself, everything the world would not put down, fused. Its phase lights its layer. */
function paintEverkept(f: Fine, u: BossPaint): void {
  const ox = u.x * 2;
  const oy = u.y * 4;
  const phase = u.s.phase ?? 0; // 0 ink, 1 bells, 2 glass, 3 salt, 4 ash, 5 lamps
  const breath = s1(u.t * 0.8) * 2;
  const lit = (p: number): boolean => p === phase;
  // Salted bodies at the base, standing close, hands on each other's shoulders.
  for (let i = 0; i < 9; i++) {
    const x = ox + 6 + i * 8;
    f.ellipse(x, oy + 86, 3.5, 8, lit(3) ? INK.paper : INK.sage);
    f.ellipse(x, oy + 76, 2.5, 3, lit(3) ? INK.paper : INK.bone);
  }
  // Ash-stones above them.
  for (let i = 0; i < 6; i++) f.rect(ox + 8 + i * 11, oy + 60 - (i % 2) * 3, 8, 12, lit(4) ? INK.ember : INK.slate);
  // Glass trees growing out of the stones.
  for (let i = 0; i < 4; i++) {
    const x = ox + 14 + i * 17;
    f.poly([[x - 7, oy + 58], [x, oy + 34 + breath], [x + 7, oy + 58]], lit(2) ? INK.paper : INK.lilac);
    f.line(x, oy + 34 + breath, x, oy + 58, INK.frost);
  }
  // Bells hung among them.
  for (let i = 0; i < 3; i++) {
    const x = ox + 22 + i * 18;
    f.poly([[x - 3, oy + 26], [x + 3, oy + 26], [x + 6, oy + 36], [x - 6, oy + 36]], lit(1) ? INK.gold : INK.brass);
  }
  // Register pages, everywhere, fluttering.
  for (let i = 0; i < 12; i++) {
    const x = ox + 6 + ((i * 13) % 76) + s1(u.t + i) * 2;
    const y = oy + 20 + ((i * 17) % 60);
    f.rect(x, y, 4, 5, lit(0) ? INK.paper : INK.bone);
    f.line(x + 1, y + 2, x + 3, y + 2, INK.ink);
  }
  // And on top, every lamp anyone ever lit for anyone, burning.
  for (let i = 0; i < 7; i++) {
    const x = ox + 12 + i * 10;
    const y = oy + 12 + (i % 2) * 4 + breath;
    f.rect(x, y, 4, 6, lit(5) ? INK.gold : INK.brass);
    f.plot(x + 2, y + 2, s1(u.t * 7 + i) > 0 ? INK.paper : INK.ember);
  }
  f.outline(INK.ink);
  if (u.pose !== 'idle') for (let i = 0; i < 6; i++) f.plot(ox + 10 + i * 14, oy + 6 + s1(u.t * 5 + i) * 3, INK.lilac);
}

// ------------------------------------------------------------------ the bosses

const st = (b: Unit): Record<string, number> => {
  const u = b as Unit & { bossState?: Record<string, number> };
  if (!u.bossState) u.bossState = {};
  return u.bossState;
};
export const bossState = st;

export const BOSSES: Record<string, BossDef> = {
  wickmother: {
    id: 'wickmother', hush: 0.6, name: 'The Wick-mother', short: 'WICK-MOTHER', role: 'Mother Aubel, become what she cut', actNo: 1, place: 'market', where: 'The Oil Market',
    lead: 'In the market square, a woman in Aubel’s apron is cutting letters into the air.', w: 30, h: 26, stats: [1303, 51, 20, 58, 22, 18], aff: { radiant: 1.6, ember: 0, umbral: 0.55 }, death: 'melt',
    adds: ['wickman', 'wickman'],
    tell: 'Her crown of wicks drops low before she lights her wick-men; the knife goes back before it cuts.',
    note: 'She lights the wick-men to heal them, and relights the fallen. Radiant hurts her, and every radiant hit makes Sera’s lantern gutter. After three rounds Sera remembers a name no shade carries: say it to her.',
    paint: paintWickMother,
    start(api) {
      api.log('Wax runs between the vats toward her. Every wick-man turns to the woman in the apron.', 'lilac');
    },
    round(api, me) {
      if (api.b.round === 4 && !st(me).known) {
        st(me).known = 1;
        api.learn('aubel');
        api.log('Sera knows her. Lampwrights never cut their own names, so there is no shade to read. Only Sera knows it. (NAME: Aubel)', 'gold');
      }
    },
    act(api, me) {
      const wicks = api.b.foes.filter((f) => f.def.id === 'wickman');
      const down = wicks.find((w) => w.hp <= 0 && !w.gone);
      const hurt = wicks.some((w) => w.hp > 0 && w.hp < w.def.stats.hp * 0.6);
      if ((down || hurt) && api.rng() < 0.5) return self(me, move('Lights the Wicks', 'buff', 'ember', 0, 'self', 'relight'));
      if (api.rng() < 0.35) return all(api, move('Cuts the Air', 'mag', 'umbral', 9, 'foes'));
      return one(api, move('The Knife', 'phys', 'none', 12, 'foe', 'unmake'));
    },
    struck(api, me, by, amount, element) {
      if (element === 'radiant' && by.side === 'party') {
        api.b.oil = Math.max(0, api.b.oil - 6);
        api.log('Sera’s lantern gutters.', 'dust');
      }
      return amount;
    },
    named(api, me, id) {
      if (id !== 'aubel') return false;
      api.log('"Aubel." The face comes back. It looks at Sera’s lamp, and reads it.', 'gold');
      api.log('"Oh. There it is. It suits you." She goes out gently, into ash and cooling wax.', 'gold');
      api.b.saidBack.push(id);
      // Her wick-men go out with her; nobody said their names.
      for (const w of api.b.foes) if (w.def.id === 'wickman' && w.hp > 0) api.release(w, undefined, false);
      api.release(me, 'Aubel');
      return true;
    },
    meter: (me) => (st(me).known ? 'SAY HER NAME' : ''),
  },
  hourkeeper: {
    id: 'hourkeeper', hush: 0.5, name: 'The Hour-Keeper', short: 'HOUR-KEEPER', role: 'A Sentry welded to the great bell', actNo: 1, place: 'clock', where: 'The Clock Tower',
    lead: 'Above the stopped gearworks, a Sentry hangs welded to the great bell. The hands on its face begin to move.', w: 30, h: 25, stats: [907, 68, 26, 22, 22, 14], aff: { storm: 1.6, umbral: 0.55, ember: 0.7 }, death: 'shatter',
    tell: 'It chimes once a turn, and the hand moves round. Every third chime is the hour, and the hour strikes everyone. Count them.',
    note: 'Its attacks come on the chimes. On the first and second it tolls one of you; on the third it strikes the hour across the whole party. Guard on the hour, or turn it with Z as it lands.',
    paint: paintHourKeeper,
    act(api, me) {
      const s = st(me);
      s.chime = (s.chime ?? 0) + 1;
      if (s.chime % 3 === 0) {
        api.log(`The bell strikes ${['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'][(s.chime / 3 - 1) % 12]}.`, 'ember');
        return all(api, move('The Hour', 'phys', 'storm', 16, 'foes'));
      }
      api.log(`${'Chime. '.repeat(s.chime % 3)}`.trim(), 'dust');
      return api.rng() < 0.4 ? one(api, move('Tolls', 'status', 'umbral', 0, 'foe', 'none', 'slow', 2)) : one(api, move('Swings', 'phys', 'none', 10, 'foe'));
    },
    meter: (me) => `CHIMES ${'|'.repeat((st(me).chime ?? 0) % 3)}${'.'.repeat(2 - ((st(me).chime ?? 0) % 3))}`,
  },
  hesk: {
    id: 'hesk', hush: 0.5, name: 'Hesk Fenn', short: 'HESK', role: 'The Kiln-mother, Odalys’s sister', actNo: 2, place: 'greatkiln', where: 'The Great Kiln',
    lead: 'Hesk Fenn stands at the Kiln’s mouth with the lantern in her hand. "Let me keep her, Odalys. Ash doesn’t forget."', w: 26, h: 25, stats: [1998, 58, 26, 58, 28, 24], aff: { frost: 1.5, ember: 0 }, death: 'collapse',
    tell: 'She raises the brand before she feeds the Kiln; she draws back before she strikes.',
    note: 'She feeds the lantern to the Kiln: each time, the oil drains and the flame drops. Odalys hits her twice as hard: her sister is the one person she won’t guard against. When she is low, she steps back into the smoke.',
    paint: (f, u) => paintHesk(f, u),
    start(api) {
      if (api.b.party.some((u) => u.def.id === 'odalys') || api.b.reserve.some((u) => u.def.id === 'odalys')) api.log('Odalys does not look away from her sister.', 'ember');
    },
    act(api) {
      const r = api.rng();
      if (r < 0.3 && api.b.flame > 0) return all(api, move('Feeds the Kiln', 'mag', 'ember', 8, 'foes', 'kiln'));
      if (r < 0.55) return one(api, move('Brand', 'phys', 'ember', 13, 'foe', 'none', 'burn', 3));
      if (r < 0.75) return all(api, move('Ash on the Wind', 'status', 'ember', 0, 'foes', 'none', 'burn', 2));
      return one(api, move('Kiln-hand', 'phys', 'none', 14, 'foe'));
    },
    struck(api, me, by, amount) {
      const m = by.def.id === 'odalys' ? 2 : 1;
      if (me.hp - amount * m <= me.def.stats.hp * 0.25 && !st(me).gone) {
        st(me).gone = 1;
        api.log('Hesk steps back into the smoke. "You’ll come home when it’s your own name burning."', 'ember');
        api.end('The lantern lies in the heather where she dropped it. It is still lit.');
        return 0;
      }
      return amount * m;
    },
  },
  censor: {
    id: 'censor', hush: 0.3, name: 'The Censor', short: 'CENSOR', role: 'A living blot of ink that erases', actNo: 2, place: 'stacks', where: 'The Stacks',
    lead: 'Between the shelves the ink has stood up. Where it touches the pages, the names go white.', w: 32, h: 24, stats: [1949, 61, 28, 85, 32, 22], aff: { ember: 1.4, radiant: 1.4, umbral: 0.4 }, death: 'unravel',
    tell: 'The shears open wide before it cuts a word.',
    note: 'It cuts the party’s commands out of their menus, one by one. Every quarter of its ink you take off gives a word back, and radiant light shows a word again where it was cut.',
    paint: paintCensor,
    act(api, me) {
      const s = st(me);
      if (api.rng() < 0.45 && api.b.erased.size < 5) return all(api, move('Cuts a Word', 'buff', 'umbral', 0, 'foes', 'erase'));
      if (api.rng() < 0.5) return all(api, move('Blots', 'mag', 'umbral', 10, 'foes'));
      void s;
      return one(api, move('Drowns in Ink', 'mag', 'umbral', 15, 'foe', 'none', 'silence', 1));
    },
    struck(api, me, _by, amount, element) {
      // The quarter it has been brought to is remembered, so a line crossed by a burn or a turned blow still counts.
      const s = st(me);
      const tier = Math.max(0, Math.ceil(((me.hp - amount) / me.def.stats.hp) * 4));
      const crossed = tier < (s.tier ?? 4);
      if (crossed) s.tier = tier;
      if ((crossed || element === 'radiant') && api.b.erased.size) {
        const word = [...api.b.erased][0];
        api.b.erased.delete(word);
        api.log(`The word comes back: ${word.toUpperCase()}.`, 'gold');
      }
      return amount;
    },
    meter: (_me) => '',
  },
  concordance: {
    id: 'concordance', hush: 0.25, name: 'The Concordance', short: 'CONCORDANCE', role: 'Ottilie’s machine, to ring every name at once', actNo: 2, place: 'everbell', where: 'The Ever-Bell',
    lead: 'Under the Ever-Bell, Ottilie’s machine of brass and ink raises its hammers. "No one will ever be forgotten again."', w: 34, h: 25, stats: [1894, 47, 34, 52, 30, 16], aff: { storm: 1.6, frost: 1.2, ember: 0.7 }, death: 'shatter',
    adds: ['inkscribe', 'inkscribe'],
    tell: 'The gauge climbs a tone every turn. At five, it rings every name at once.',
    note: 'It gathers tones toward ringing everything: the more names the party holds, the harder that lands. Every guard in the party dampens it a tone; storm jars a tone loose. It cannot be fully stopped, only made to ring less.',
    paint: paintConcordance,
    act(api, me) {
      const s = st(me);
      s.tones = (s.tones ?? 0) + 1;
      if (s.tones >= 5) {
        s.tones = 0;
        const weight = api.b.namesToSay().length;
        api.log(`It rings every name in the registers at once. You can hear the ones you carry in it.`, 'ember');
        return all(api, move('Every Name at Once', 'mag', 'storm', 18 + weight * 2, 'foes'));
      }
      api.log(`The gauge climbs: ${s.tones} of 5.`, 'dust');
      return api.rng() < 0.5 ? one(api, move('Hammer', 'phys', 'none', 13, 'foe')) : all(api, move('Ink Spray', 'mag', 'umbral', 8, 'foes'));
    },
    round(api, me) {
      const guards = api.b.party.filter((u) => u.guard && u.hp > 0).length;
      if (guards && (st(me).tones ?? 0) > 0) {
        st(me).tones = Math.max(0, (st(me).tones ?? 0) - guards);
        api.log(`The party leans on the bell. The gauge drops to ${st(me).tones}.`, 'frost');
      }
    },
    struck(api, me, _by, amount, element) {
      if (element === 'storm' && (st(me).tones ?? 0) > 0) {
        st(me).tones! -= 1;
        api.log('The storm jars a tone loose.', 'frost');
      }
      return amount;
    },
    meter: (me) => `TONES ${'#'.repeat(st(me).tones ?? 0)}${'.'.repeat(5 - (st(me).tones ?? 0))}`,
  },
  overfedkiln: {
    id: 'overfedkiln', hush: 0.4, name: 'The Overfed Kiln', short: 'OVERFED KILN', role: 'A fire fed so many names it grew a shape', actNo: 3, place: 'greatkiln', where: 'The Kiln Island',
    lead: 'The Great Kiln stands up out of its own fire. It shouts the last name it ate.', w: 36, h: 25, stats: [2508, 83, 30, 62, 26, 14], aff: { frost: 1.8, storm: 1.2, ember: -1 }, death: 'collapse',
    tell: 'Its kiln-door mouth opens wide before it swallows.',
    note: 'It swallows: a party member loses a piece of their name and it heals. Every third of it you knock off crumbles away, and what is left is faster. Fire feeds it; frost cracks it.',
    paint: paintOverfedKiln,
    act(api, me) {
      const shouts = ['DACE', 'MARREN', 'HOLLIS', 'ADA', 'TAMSIN', 'PIP', 'OSK'];
      api.log(`It shouts: "${shouts[Math.floor(api.rng() * shouts.length)]}!"`, 'ember');
      if (api.rng() < 0.35) return one(api, move('Swallows a Name', 'mag', 'ember', 10, 'foe', 'swallow'));
      if (api.rng() < 0.5) return all(api, move('Coughs Ash', 'mag', 'ember', 11, 'foes', 'none', 'burn', 2));
      return one(api, move('Kiln-stamp', 'phys', 'none', 18, 'foe'));
    },
    struck(api, me, _by, amount) {
      // Each third crumbles once, however often it swallows its way back over the line.
      const s = st(me);
      const tier = Math.ceil(((me.hp - amount) / me.def.stats.hp) * 3);
      if (tier > 0 && tier < (s.tier ?? 3)) {
        s.tier = tier;
        s.crumble = 3 - tier;
        api.log('A third of it crumbles away into ash-letters. What is left moves faster.', 'ember');
        me.statuses = me.statuses.filter((x) => x.kind !== 'slow' && x.kind !== 'haste');
        me.statuses.push({ kind: 'haste', turns: 9 });
      }
      return amount;
    },
  },
  register: {
    id: 'register', hush: 0.45, name: 'The Register', short: 'REGISTER', role: 'What Ottilie Quaire became', actNo: 3, place: 'quire', where: 'The Drowned Registry',
    lead: 'In the drowned halls a body of ink in a clerk’s collar is writing one name over every wall, and never spelling it the same way.', w: 28, h: 25, stats: [5455, 58, 26, 103, 36, 22], aff: { ember: 1.4, radiant: 1.3, frost: 0.7 }, death: 'unravel',
    tell: 'She lifts the quill before she writes someone down.',
    note: 'She writes the party into her register: whoever is written down is held still for a turn. Once her ink is half spent, her son’s name, read off the Tollhouse wall, can be given back to her.',
    paint: paintRegister,
    start(api) {
      api.learn('benedek');
      api.log('You carry a name from the Tollhouse wall: Benedek Quaire.', 'gold');
    },
    act(api) {
      const r = api.rng();
      if (r < 0.35) return one(api, move('Writes You Down', 'status', 'umbral', 0, 'foe', 'none', 'slow', 2));
      if (r < 0.7) return all(api, move('Every Wall', 'mag', 'umbral', 12, 'foes'));
      return one(api, move('Strikes Through', 'mag', 'umbral', 18, 'foe', 'unmake'));
    },
    named(api, me, id, by) {
      if (id !== 'benedek') return false;
      if (me.hp > me.def.stats.hp * 0.5) {
        api.log('She is writing too fast to hear it. Not yet.', 'dust');
        return true;
      }
      api.log(`${by.def.id === 'linnet' ? 'Linnet' : by.def.short} reads it to her: "Benedek."`, 'gold');
      api.log('"Benedek. Oh. Of course. Benedek." Her ink runs out into the canal, and she goes, at peace.', 'gold');
      api.b.saidBack.push(id);
      api.release(me, 'Ottilie Quaire');
      return true;
    },
    meter: (me) => (me.hp <= me.def.stats.hp * 0.5 ? 'SAY HIS NAME' : ''),
  },
  overgraft: {
    id: 'overgraft', hush: 0.3, name: 'The Overgraft', short: 'OVERGRAFT', role: 'Every root in the orchard, knotted into one animal', actNo: 3, place: 'motherpane', where: 'The Glass Reef',
    lead: 'The roots of the orchard have knotted into one animal. It reaches for you the way a gardener reaches for a cutting.', w: 40, h: 25, stats: [3924, 27, 30, 24, 26, 18], aff: { storm: 1.8, ember: 0.6 }, death: 'shatter',
    tell: 'Its head pulls back, and the roots tighten.',
    note: 'It grafts one of the party in: they are held, and drained to feed it, until someone breaks the graft with storm or Together. Shardlings grow off it, and break when it falls.',
    paint: paintOvergraft,
    act(api, me) {
      const r = api.rng();
      if (r < 0.3) return one(api, move('Grafts You In', 'phys', 'verdant', 10, 'foe', 'graft'));
      // Against one or two it keeps fewer shardlings walking: they are as many as the company, never more.
      if (r < 0.5 && api.b.living('foes').length < Math.min(3, 1 + api.b.living('party').length)) return self(me, move('Seeds', 'buff', 'verdant', 0, 'self', 'seed'));
      return all(api, move('Root-whip', 'phys', 'none', 12, 'foes'));
    },
    round(api, me) {
      for (const u of api.b.party) {
        if (u.hp > 0 && (u as Unit & { grafted?: number }).grafted) {
          const take = Math.round(u.def.stats.hp * 0.08);
          u.hp = Math.max(1, u.hp - take);
          api.heal(me, take * 2);
          api.log(`The graft drinks from ${u.def.short}.`, 'lilac');
        }
      }
    },
    struck(api, me, by, amount, element) {
      if (element === 'storm' || by.side !== 'party') {
        for (const u of api.b.party) {
          const g = u as Unit & { grafted?: number };
          if (g.grafted) {
            g.grafted = 0;
            api.log(`The graft on ${u.def.short} shatters.`, 'frost');
          }
        }
      }
      return amount;
    },
    felled(api) {
      // What it grew was grown off it: when the roots let go, the shardlings walking on them break where they stand.
      const grown = api.b.living('foes').filter((f) => f.def.id === 'shardling');
      for (const f of grown) api.kill(f);
      if (grown.length) api.log(grown.length > 1 ? 'Its shardlings break where they stand.' : 'Its shardling breaks where it stands.', 'frost');
    },
  },
  sentrychoir: {
    id: 'sentrychoir', hush: 0, name: 'The Sentry Choir', short: 'SENTRY CHOIR', role: 'Every Sentry in the sea, ringing over each other', actNo: 3, place: 'everbell', where: 'The Bell Shards',
    lead: 'Drawn to the broken bell, every Sentry in the sea has come. They begin to ring, one after another, in canon.', w: 18, h: 14, stats: [1194, 56, 28, 0, 22, 18], aff: { storm: 1.6, umbral: 0.55 }, death: 'shatter',
    adds: ['sentrychoir', 'sentrychoir'],
    tell: 'Each bell swings back in turn. When all three are still standing at the end of a round, they ring together.',
    note: 'Three bells in canon. While all three stand, every round ends with them ringing together across the whole party. Break one and the canon breaks.',
    paint: paintChoirBell,
    start(api, me) {
      let i = 0;
      for (const f of api.b.foes) if (f.def.id === 'sentrychoir') st(f).part = i++;
      void me;
    },
    act(api) {
      return api.rng() < 0.5 ? one(api, move('Toll', 'phys', 'storm', 11, 'foe')) : one(api, move('Undertone', 'status', 'umbral', 0, 'foe', 'none', 'slow', 2));
    },
    round(api, me) {
      const bells = api.b.foes.filter((f) => f.def.id === 'sentrychoir' && f.hp > 0);
      if (bells.length === 3 && st(me).part === 0) {
        api.log('All three ring together.', 'ember');
        for (const u of api.b.living('party')) api.hit(me, u, 22, 'storm', false);
      }
    },
  },
  hesk2: {
    id: 'hesk2', hush: 0.45, name: 'Hesk Fenn, slipping', short: 'HESK', role: 'The Kiln-mother, losing her name', actNo: 3, place: 'greatkiln', where: 'The Kiln Island',
    lead: 'Hesk is burning the living to keep them. Her own name is slipping: the blank is on her too.', w: 26, h: 25, stats: [4913, 67, 26, 67, 28, 22], aff: { frost: 1.5, ember: 0 }, death: 'collapse',
    tell: 'She raises the brand before she burns someone.',
    note: 'Every turn she loses a little more of herself. When she is low enough to listen, she asks Odalys to burn her name into a stone: say it, and it is kept, chosen rather than grabbed.',
    paint: (f, u) => paintHesk(f, u, true),
    act(api, me) {
      if (st(me).peace) {
        const lines = ['Hesk waits. She has her hands folded, the way she taught the novices to stand at a pressing.', 'Hesk says the back half of her name, to see if it is still there. It is.', 'Hesk looks at the stone, and then at her sister.'];
        api.log(lines[Math.floor(api.rng() * lines.length)], 'dust');
        return { kind: 'defend' };
      }
      me.hp = Math.max(1, me.hp - Math.round(me.def.stats.hp * 0.03));
      return api.rng() < 0.5 ? one(api, move('Brand', 'phys', 'ember', 15, 'foe', 'none', 'burn', 3)) : all(api, move('To Keep You', 'mag', 'ember', 12, 'foes', 'unmake'));
    },
    struck(api, me, _by, amount) {
      // Asking, she will not be struck down: that would be taking it.
      if (!st(me).peace) return amount;
      if (!st(me).said) api.log('Hesk does not lift a hand. "Not like that. I’m asking."', 'ember');
      st(me).said = 1;
      return Math.max(0, Math.min(amount, me.hp - 1));
    },
    start(api, me) {
      if (!api.b.asking) return;
      // Chapter 16, after the Kiln: there is no fight in her. The brand is on the ground.
      st(me).peace = 1;
      st(me).asked = 1;
      me.hp = Math.round(me.def.stats.hp * 0.45);
      // The one she asked is on her feet for it, whatever the Kiln did to her.
      for (const u of [...api.b.party, ...api.b.reserve]) {
        if (u.def.id === 'odalys' && u.hp <= 0) {
          u.hp = Math.max(1, Math.round(u.def.stats.hp * 0.25));
          u.pose = 'idle';
        }
      }
      api.learn('hesk');
      api.log('Hesk has put the brand down. "Odalys. Burn mine into a stone, before it goes. I’m asking." (NAME: Hesk)', 'ember');
    },
    round(api, me) {
      if (me.hp <= me.def.stats.hp * 0.45 && !st(me).asked) {
        st(me).asked = 1;
        api.learn('hesk');
        api.log('Hesk lowers the brand. "Odalys. Burn mine into a stone, before it goes. I’m asking." (NAME: Hesk)', 'ember');
      }
    },
    named(api, me, id, by) {
      if (id !== 'hesk' || !st(me).asked) return false;
      if (st(me).peace && by.def.id !== 'odalys' && api.b.party.some((u) => u.def.id === 'odalys' && u.hp > 0)) {
        api.log(`Hesk shakes her head. "Not you, ${by.def.id === 'sera' ? 'lamp' : by.def.name.split(' ')[0]}. I asked her."`, 'ember');
        return true;
      }
      api.log(by.def.id === 'odalys' ? 'Odalys burns her sister’s name into a stone, because she asked. It is the first holding chosen rather than grabbed.' : `${by.def.short} burns Hesk’s name into a stone, because she asked. It is the first holding chosen rather than grabbed.`, 'gold');
      api.b.saidBack.push(id);
      api.release(me, 'Hesk Fenn');
      return true;
    },
    meter: (me) => (st(me).asked ? 'SHE IS ASKING' : ''),
  },
  voices: {
    id: 'voices', hush: 0, name: 'The three voices', short: 'VOICE', role: 'Vespera’s choir-sisters, masks on long throats', actNo: 4, place: 'choir', where: 'The Drowned Choir',
    lead: 'In the organ loft three masks rise on long throats out of their veils, and take up the parts they sang at the Reading.', w: 18, h: 25, stats: [550, 45, 24, 64, 32, 24], aff: { radiant: 1.6, umbral: -1 }, death: 'unravel',
    adds: ['voices', 'voices'],
    tell: 'A mask opens its mouth wide before it sings at you.',
    note: 'Three linked voices. If one falls and the others still stand two rounds later, they sing it back. Bring them down close together, or say their names: after two rounds of listening, Ilm knows each one from the Choir’s roll.',
    paint: paintVoice,
    start(api) {
      let i = 0;
      for (const f of api.b.foes) {
        if (f.def.id !== 'voices') continue;
        st(f).part = i;
        f.nameId = ['ione', 'mabyn', 'cassia'][i];
        i++;
      }
      api.log(api.b.party.concat(api.b.reserve).some((u) => u.def.id === 'ilm') ? 'Ilm is listening to them. He has heard these voices before, in the Choir’s roll.' : 'Linnet is listening to them, pen up. She has the Choir’s roll in the ledger, from Quire.', 'dust');
    },
    act(api) {
      const r = api.rng();
      if (r < 0.4) return one(api, move('Her Part', 'mag', 'umbral', 13, 'foe'));
      if (r < 0.7) return all(api, move('Harmony', 'mag', 'umbral', 9, 'foes'));
      return one(api, move('Held Note', 'status', 'umbral', 0, 'foe', 'none', 'silence', 2));
    },
    round(api) {
      const voices = api.b.foes.filter((f) => f.def.id === 'voices');
      // Two rounds of listening, and Ilm has them: the names from the Choir's roll.
      if (api.b.round === 3 && !voices.some((v) => st(v).heard)) {
        for (const v of voices) {
          st(v).heard = 1;
          if (v.nameId) api.learn(v.nameId);
        }
        api.log(`${api.b.party.concat(api.b.reserve).some((u) => u.def.id === 'ilm') ? 'Ilm knows them now, from the Choir’s roll' : 'Linnet has found them in the roll'}: Ione, Mabyn and Cassia. (NAMES)`, 'gold');
      }
      const standing = voices.filter((v) => v.hp > 0);
      for (const v of voices) {
        if (v.hp > 0 || st(v).named || v.statuses.some((x) => x.kind === 'regen' && x.turns > 90)) continue;
        st(v).down = (st(v).down ?? 0) + 1;
        if (st(v).down >= 2 && standing.length) {
          v.hp = Math.round(v.def.stats.hp * 0.5);
          v.pose = 'idle';
          st(v).down = 0;
          api.log('The others sing her part, and she comes back.', 'lilac');
          api.emit({ kind: 'spawn', unit: v, element: 'umbral' });
        }
      }
    },
    named(api, me, id) {
      if (me.nameId !== id) return false;
      st(me).named = 1;
      api.b.saidBack.push(id);
      api.log(`"${NAMES[id].name}." The mask stops singing. It turns to look for Vespera, and goes quiet.`, 'gold');
      api.release(me);
      return true;
    },
  },
  leviathan: {
    id: 'leviathan', hush: 0.25, name: 'The Leviathan', short: 'LEVIATHAN', role: 'A serpent of every unmade name', actNo: 4, place: 'inksea', where: 'The Ink Sea',
    lead: 'Out of the black water, under the red eclipse, a serpent rises written all over in names. Some of them you know.', w: 44, h: 25, stats: [5011, 103, 36, 103, 34, 20], aff: { radiant: 1.4 }, death: 'unravel',
    tell: 'It rears its head back before it bites; it opens its mouth of half-words before it speaks.',
    note: 'Its armour is names: while it wears them, blows do a third. Read a name you know off it (Name, to it) and that piece peels away with a blaze of light. Among them: Dace Rook, Aubel, Ellis Ferrow, Vespera’s family, and, if Odalys is with you, the forty-one on her arm.',
    paint: paintLeviathan,
    start(api) {
      for (const id of ['dace', 'aubel', 'ellis', 'vesp_mother', 'vesp_father', 'vesp_brother']) api.learn(id);
      api.log('Among its glyphs you can read: DACE ROOK. AUBEL. ELLIS FERROW. And three names Vespera has not said in years. (NAMES)', 'gold');
      // Ilm went into the Choir's song in the loft: what was left of his name washed up here with the rest.
      if (api.b.told.has('ilm:last')) {
        api.learn('ilm_whole');
        api.log('And low on its throat, three words in a cantor’s hand: OSSIAN VAEL ILM. (NAMES)', 'gold');
      }
      // The forty-one Odalys pressed at Hesk since the water: they came up on her arm, and when they went they came here.
      if ([...api.b.party, ...api.b.reserve].some((u) => u.def.id === 'odalys')) {
        api.learn('forty_one');
        api.log('Down one flank, close-written, in a hand Odalys knows because it is hers: forty-one names. (NAMES)', 'gold');
      }
    },
    act(api) {
      const r = api.rng();
      if (r < 0.35) return all(api, move('Half-words', 'mag', 'umbral', 14, 'foes', 'unmake'));
      if (r < 0.7) return one(api, move('Bite', 'phys', 'none', 20, 'foe'));
      return all(api, move('Undertow', 'status', 'umbral', 0, 'foes', 'none', 'slow', 2));
    },
    struck(_api, me, _by, amount) {
      const left = 6 - (st(me).peeled ?? 0);
      return left > 0 ? amount / 3 : amount;
    },
    named(api, me, id) {
      const known = ['dace', 'aubel', 'ellis', 'vesp_mother', 'vesp_father', 'vesp_brother', 'pip', 'hask', 'marren', 'tobin', 'corin', 'crane', 'hesper', 'ilm_whole', 'forty_one'];
      const s = st(me);
      const read = (s.readMask ?? 0) | 0;
      const bit = known.indexOf(id);
      if (bit < 0 || read & (1 << bit)) return false;
      s.readMask = read | (1 << bit);
      s.peeled = (s.peeled ?? 0) + 1;
      const line: Record<string, string> = {
        dace: 'Dace Rook, read off it. Somewhere, his Echo’s line changes for the first and last time: "Sera. You ran."',
        aubel: 'Aubel. The piece of it that was her comes away like cooling wax.',
        ellis: 'Ellis Ferrow. Somewhere upriver, a lamp in Maud’s window steadies.',
        vesp_mother: 'Orla Vey. Vespera makes a sound, and does not know why.',
        vesp_father: 'Teague Vey. Vespera puts her hand to where her mouth was.',
        vesp_brother: '"Little Wil." Vespera remembers them, and the pain comes back with them. "Oh. It’s heavy. I’d forgotten it was heavy because I loved them."',
        ilm_whole: 'Ossian Vael Ilm. Sera reads it into the lantern, not out over the water, and it burns there with the rest. It will not be lost.',
        forty_one: 'Odalys reads them herself: forty-one names, one after another, in the hand she pressed them in, and does not stop until they are all said. That whole flank of it comes away.',
      };
      api.b.readOff.push(id);
      api.log(line[id] ?? `${NAMES[id]?.name ?? id}. That piece of it peels away.`, 'gold');
      api.hit(me, me, me.def.stats.hp * 0.1, 'radiant', false);
      return true;
    },
    meter: (me) => `NAMES ON IT ${Math.max(0, 6 - (st(me).peeled ?? 0))}`,
  },
  // A side story's superboss (The First Name, after Chapter 23): met at level 90, for a company that has grown that far.
  firstname: {
    id: 'firstname', hush: 0.12, name: 'The First Name', short: 'FIRST NAME', role: 'The first thing ever sung, held ten thousand years', actNo: 4, place: 'inksea', where: 'Under the Ink Sea',
    lead: 'On the floor of the aether, the first thing ever sung opens one eye. It is very tired, and it is the size of the dark.', w: 46, h: 25, stats: [4200, 125, 44, 125, 44, 14], aff: { umbral: 0.5, radiant: 0.8 }, death: 'fold',
    tell: 'It draws breath before it sings: the aether goes still for a round. Every third turn it sleeps.',
    note: 'Sung by everyone at once, it barely hears one voice: blows struck alone do half, two together (Together) land in full and more. Every third turn it sleeps, and lies open. Halfway down it wakes and sings, drawing breath first. It cannot be named; fire goes out on it after a turn.',
    paint: paintFirstName,
    start(api) {
      api.log('Pell, from the Quiet: "It was sung by everybody at once. One voice is nothing to it. Two together, it hears." (TOGETHER)', 'gold');
    },
    round(api, me) {
      const s = st(me);
      // It was sung before there was fire: fire goes out on it after one turn.
      if (me.statuses.some((x) => x.kind === 'burn')) {
        me.statuses = me.statuses.filter((x) => x.kind !== 'burn');
        api.log('The fire on it goes out. It was sung before there was fire.', 'dust');
      }
      if (!s.awake && me.hp < me.def.stats.hp * 0.5) {
        s.awake = 1;
        s.beat = 0;
        api.log('It is awake. It has not been awake since the world was sung, and it remembers how.', 'lilac');
      }
    },
    act(api, me) {
      const s = st(me);
      s.beat = (s.beat ?? 0) + 1;
      s.sleep = 0;
      if (s.breath) {
        s.breath = 0;
        return all(api, move('The First Song', 'mag', 'radiant', 30, 'foes'));
      }
      // Tired: every third turn it sleeps (asleep, it lies open).
      if (s.beat % 3 === 0) {
        s.sleep = 1;
        api.log('It sleeps. Its breath is the whole aether going in, and out.', 'dust');
        return self(me, move('Sleeps', 'buff', 'none', 0, 'self'));
      }
      // Awake, it sings: one turn drawing breath, the next the song.
      if (s.awake && s.beat % 3 === 1) {
        s.breath = 1;
        api.log('It draws breath. The aether goes still from one end of the sea to the other.', 'lilac');
        return self(me, move('Draws Breath', 'buff', 'none', 0, 'self'));
      }
      const r = api.rng();
      if (r < 0.4) return all(api, move('It Turns Over', 'phys', 'none', 16, 'foes', 'none', 'slow', 1));
      if (r < 0.8) return one(api, move('A Word of It', 'mag', 'radiant', 30, 'foe'));
      return all(api, move('Ten Thousand Years', 'status', 'none', 0, 'foes', 'none', 'slow', 2));
    },
    struck(api, me, _by, amount) {
      const s = st(me);
      let k = api.b.together ? 1.25 : 0.5;
      if (api.b.together && !s.heard) {
        s.heard = 1;
        api.log('Two voices at once. It hears that.', 'gold');
      }
      if (s.sleep) k *= 1.5;
      return amount * k;
    },
    named(api) {
      api.log('It has no letters. Nobody ever knew it; it was only ever sung.', 'dust');
      return true;
    },
    meter: (me) => (st(me).sleep ? 'ASLEEP' : st(me).breath ? 'DRAWS BREATH' : st(me).awake ? 'AWAKE' : 'TIRED'),
  },
  everkept: {
    id: 'everkept', hush: 0.2, name: 'The Everkept', short: 'EVERKEPT', role: 'The weight itself', actNo: 4, place: 'edge', where: 'The Sea’s Edge',
    lead: 'Out of the aether rises the weight itself: every lamp, ash-stone, glass tree, bell, register page and salted body the world would not put down, fused into one shape that wants nothing ever to end.', w: 42, h: 25, stats: [3570, 93, 34, 93, 34, 18], aff: {}, death: 'unravel',
    tell: 'The layer that is speaking lights up before it acts.',
    note: 'Its phases are the regions in reverse: ink, bells, glass, salt, ash, lamps. Each is weak to whoever learned that place’s lesson: ink to Linnet, salt to Bryn, ash to Odalys, lamps to Sera, bells to Tollen, glass to Wren (and both to storm). Whoever is not there, that layer gives to nobody. Every round everything the company carries gets heavier: a little health off everyone, never the last of it. In its last phase it speaks in every loving voice.',
    paint: paintEverkept,
    round(api, me) {
      // The weight: every round, everything the company carries gets heavier. It never kills; it wears.
      if (api.b.round < 2 || me.hp <= 0) return;
      let any = false;
      for (const u of api.b.party) {
        if (u.hp <= 1) continue;
        const dmg = Math.max(1, Math.round(u.def.stats.hp * 0.04));
        u.hp = Math.max(1, u.hp - dmg);
        api.emit({ kind: 'hit', unit: u, element: 'none', amount: dmg });
        any = true;
      }
      if (any && api.b.round % 3 === 2) api.log('Everything they carry gets heavier.', 'dust');
    },
    act(api, me) {
      const phase = st(me).phase ?? 0;
      const names = ['Every Page', 'Every Bell', 'Every Tree', 'Every Body Kept', 'Every Stone', 'Every Lamp'];
      if (phase === 5) {
        const voices = ['"Don’t go. Stay as you are."', '"Keep me. Please keep me."', '"I can’t lose you too."', '"Remember me exactly."'];
        api.log(voices[Math.floor(api.rng() * voices.length)], 'lilac');
      }
      return api.rng() < 0.5 ? all(api, move(names[phase], 'mag', phase === 1 ? 'storm' : phase === 4 ? 'ember' : 'umbral', 14 + phase * 2, 'foes')) : one(api, move('The Weight', 'phys', 'none', 22, 'foe', 'none', 'slow', 2));
    },
    struck(api, me, by, amount, element) {
      const phase = st(me).phase ?? 0;
      // Each layer gives to whoever learned that country's lesson; bells and glass give to storm as well.
      const who = ['linnet', 'tollen', 'wren', 'bryn', 'odalys', 'sera'][phase];
      const weak = by.def.id === who || ((phase === 1 || phase === 2) && element === 'storm');
      const out = amount * (weak ? 2.5 : 0.6);
      const next = Math.min(5, Math.floor((1 - (me.hp - out) / me.def.stats.hp) * 6));
      if (next > phase) {
        st(me).phase = next;
        const said = ['The ink runs off it. Under it, bells.', 'The bells crack. Under them, glass.', 'The glass breaks. Under it, salt, and the kept.', 'The salt falls away. Under it, ash-stones.', 'The stones split. Under them, every lamp anyone ever lit for anyone.'][next - 1];
        api.log(said, 'gold');
      }
      return out;
    },
    meter: (me) => ['INK · LINNET', 'BELLS · TOLLEN', 'GLASS · WREN', 'SALT · BRYN', 'ASH · ODALYS', 'LAMPS · SERA'][st(me).phase ?? 0],
  },
};

/** Every boss, in story order, with the three drawn elsewhere, for the codex and its rehearsals. */
export const BOSS_ORDER: Array<{ id: string; title: string; act: number; where: string }> = [
  { id: 'wickmother', title: 'The Wick-mother', act: 1, where: 'The Oil Market' },
  { id: 'hourkeeper', title: 'The Hour-Keeper', act: 1, where: 'The Clock Tower' },
  { id: 'warden', title: 'The Choir Warden', act: 1, where: 'The Drowned Court' },
  { id: 'vespera1', title: 'Vespera, the Veil', act: 1, where: 'The Drowned Court' },
  { id: 'hesk', title: 'Hesk Fenn', act: 2, where: 'The Great Kiln' },
  { id: 'censor', title: 'The Censor', act: 2, where: 'The Stacks' },
  { id: 'concordance', title: 'The Concordance', act: 2, where: 'The Ever-Bell' },
  { id: 'overfedkiln', title: 'The Overfed Kiln', act: 3, where: 'The Kiln Island' },
  { id: 'register', title: 'The Register', act: 3, where: 'The Drowned Registry' },
  { id: 'overgraft', title: 'The Overgraft', act: 3, where: 'The Glass Reef' },
  { id: 'sentrychoir', title: 'The Sentry Choir', act: 3, where: 'The Bell Shards' },
  { id: 'hesk2', title: 'Hesk Fenn, again', act: 3, where: 'The Kiln Island' },
  { id: 'voices', title: 'The three voices', act: 4, where: 'The Drowned Choir' },
  { id: 'vespera2', title: 'Vespera, the Choir', act: 4, where: 'The Drowned Choir' },
  { id: 'leviathan', title: 'The Leviathan', act: 4, where: 'The Ink Sea' },
  { id: 'everkept', title: 'The Everkept', act: 4, where: 'The Sea’s Edge' },
  { id: 'firstname', title: 'The First Name', act: 4, where: 'Under the Ink Sea' },
];

/** A mask of a boss for the page (dust, frames, bounds). */
export function bossRows(d: BossDef): string[] {
  const rows: string[] = [];
  for (let r = 0; r < d.h; r++) {
    let line = '';
    for (let c = 0; c < d.w; c++) {
      const dx = (c + 0.5) / d.w - 0.5;
      const dy = (r + 0.5) / d.h - 0.5;
      line += dx * dx * 2.4 + dy * dy * 2 < 0.62 ? '#' : ' ';
    }
    rows.push(line);
  }
  return rows;
}

export const BOSS_EMPTY = EMPTY;
export { toScript };

/** The balance dials for every boss at once: health, and the force of blows and spells. */
export const BOSS_TUNE = { hp: 1, atk: 1, mag: 1 };
/** The same dials for one boss, on top of the shared ones (used by the balance bench while fitting). */
export const BOSS_TUNE_ID: Record<string, { hp?: number; atk?: number; mag?: number }> = {};

/** Each boss into the battle's list of foes (again, after the dials move). */
export function registerBosses(): void {
  for (const d of Object.values(BOSSES)) {
    const [hp, atk, def, mag, res, spd] = d.stats;
    const o = BOSS_TUNE_ID[d.id] ?? {};
    FOES[d.id] = { id: d.id, name: d.name, short: d.short, role: d.role, sprite: d.id, stats: { hp: Math.round(hp * BOSS_TUNE.hp * (o.hp ?? 1)), mp: 60, atk: Math.round(atk * BOSS_TUNE.atk * (o.atk ?? 1)), def, mag: Math.round(mag * BOSS_TUNE.mag * (o.mag ?? 1)), res, spd, lck: 10 }, affinities: d.aff, skills: [], foe: true };
  }
}
registerBosses();
