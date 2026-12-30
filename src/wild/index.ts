// The small animals: who comes, when, where to, and what they do there. Nobody asked them to, and nothing depends on them.
//
// One comes now and then, does some small thing that is its own business, and goes. It comes in from off the page, or down
// out of the sky, or out from behind something, or out of the dark, and goes the same way; it is behind the people, on real
// ground (ground.ts measured it); and if she comes too near, or the sky cracks, it is off. lives.ts says who lives where.
//
// Kept apart from the game: its own dice, its own clock, nothing saved, nothing touched. The page tells it how things stand
// (`Now`), it moves whoever is out (`tick`), and lit/fauna.ts draws them.

import type { Mesh, PointLight } from '../lit/gl';
import { drawWild } from '../lit/fauna';
import { hearWild, hushWild } from './heard';
import { Ground } from './ground';
import { EMPTY, FAR, FAST, FLOCK, FLOODED, HOLD, HOLD_CAT, HOP, LET_GO, LIVES, LONG, RISE, SHELTERS, SHY, SIZE, TALL, type Life, type Way } from './lives';
import type { WildBody, WildDoing, WildKind } from './kinds';

const { sin, cos, abs, max, min, hypot, floor, atan2, sqrt, PI } = Math;
const clamp = (v: number, a: number, b: number): number => (v < a ? a : v > b ? b : v);

/** Somebody standing in the street, in cells of the page. */
interface Somebody {
  key: string;
  x: number;
  y: number;
  w: number;
}
/** How things stand, this frame. One record, filled in again each time. */
export interface Now {
  t: number;
  street: string;
  light: string;
  /** How long the street is, and where along it the eye is (m). */
  cells: number;
  camX: number;
  wind: number;
  rain: number;
  storm: boolean;
  /** How bright the lightning is. */
  bolt: number;
  /** A scene that wants quiet: nobody comes. Somebody is speaking. Nothing lives here as it is now. */
  quiet: boolean;
  talk: boolean;
  shut: boolean;
  /** The ground is water wherever no floor is laid; there is a roof over it all; it is flooded as far along as this (m). */
  water: boolean;
  roofed: boolean;
  flood: number;
  /** How far off the sky hangs (m, minus). */
  far: number;
  /** The orchard has been let go. */
  free: boolean;
  stands: readonly Somebody[];
  lights: PointLight[];
}
export const nobody = (): Now => ({ t: 0, street: '', light: 'night', cells: 160, camX: 0, wind: 0, rain: 0, storm: false, bolt: 0, quiet: false, talk: false, shut: true, water: false, roofed: false, flood: -1e9, far: -40, free: false, stands: [], lights: [] });

/** Half of what the page sees, so far off (m). */
const half = (z: number): number => (480 * (14 - z)) / 1160;
const STILL: ReadonlySet<WildDoing> = new Set(['stand', 'sit', 'wash', 'peck', 'look']);
const HOURS: Record<string, string> = { day: 'd', dawn: 'a', dusk: 'u', night: 'n' };
const WINGS: ReadonlySet<WildKind> = new Set(['crow', 'gull', 'heron', 'pigeon', 'owl', 'wader']);
/** Most that go over together. */
const MANY = 6;

let ids = 0;

/** One of them (or a few, a long way off), from when it comes to when it has gone. */
export class Visit {
  id = 0;
  way: Way = 'roof';
  readonly body: WildBody = { kind: 'crow', at: [0, 0, 0], face: 1, yaw: 0, doing: 'stand', was: 'stand', since: 0, gone: 0, speed: 0, climb: 0, t: 0, own: 0, here: 1, size: 1 };
  /** How many are drawn: 0 while it is off the page. */
  shows = 1;
  many = 1;
  readonly apart = new Float32Array(MANY * 3);
  /** What it is in the middle of: a step of its scene, when that is over, and when it has been here long enough. */
  stage = 0;
  till = 0;
  stay = 0;
  leaving = false;
  /** Which way it is turned: 0 right, a quarter turn toward us. */
  turn = 0;
  turnTo = 0;
  /** On the ground: how fast, where to. */
  v = 0;
  toX = 0;
  toZ = 0;
  side = 1;
  /** In the air: the bend it flies along (four places), how far along it is, and what of the speed it has at either end. */
  readonly bend = new Float64Array(12);
  u = 0;
  dur = 0;
  comes = false;
  readonly vel = new Float64Array(3);
  /** What it goes round, or makes for. */
  readonly aim = new Float64Array(3);
  round = 0;
  /** What it was last heard doing. */
  told: WildDoing = 'stand';
  roundV = 4;
  at0 = 0;
  /** How long it has been off the page, or in somebody's ear. */
  away = 0;
  ear = 0;
  wet = false;

  start(kind: WildKind, way: Way, own: number): void {
    const b = this.body;
    this.id = ++ids;
    this.way = way;
    b.kind = kind;
    b.own = own;
    b.size = SIZE[kind] * (0.94 + 0.12 * own);
    b.doing = b.was = 'stand';
    b.since = 9;
    b.gone = 0;
    b.speed = b.climb = 0;
    b.t = own * 50;
    b.here = 1;
    this.shows = this.many = 1;
    this.stage = 0;
    this.till = this.stay = this.away = this.ear = this.v = this.u = this.dur = 0;
    this.leaving = this.wet = this.comes = false;
    this.vel.fill(0);
    this.turn = this.turnTo = 0;
  }
  does(d: WildDoing): void {
    const b = this.body;
    if (b.doing === d) return;
    // (Two changes of mind in one breath are one: it comes out of what it was last seen doing.)
    if (b.since > 0) b.was = b.doing;
    b.doing = d;
    b.since = b.was === d ? 9 : 0;
  }
  /** Turned at once: only where nobody can see it. */
  faces(turn: number): void {
    this.turn = this.turnTo = turn;
    this.show();
  }
  /** Round toward where it means to face, so much this frame. True when it is there. */
  turns(rate: number): boolean {
    let d = this.turnTo - this.turn;
    if (d > PI) d -= 2 * PI;
    else if (d < -PI) d += 2 * PI;
    // On the ground it turns by way of facing us.
    if (!this.vel[1] && this.dur === 0 && abs(d) > 2.6) d = this.turn < PI / 2 ? abs(d) : -abs(d);
    this.turn += clamp(d, -rate, rate);
    if (this.turn > PI) this.turn -= 2 * PI;
    else if (this.turn < -PI) this.turn += 2 * PI;
    this.show();
    return abs(d) <= rate + 1e-6;
  }
  private show(): void {
    const q = this.turn;
    this.body.face = cos(q) >= 0 ? 1 : -1;
    this.body.yaw = cos(q) >= 0 ? q : q > 0 ? PI - q : -PI - q;
  }
}

export class Wild {
  /** Whoever is out now. */
  readonly out: Visit[] = [];
  private readonly spare = [new Visit(), new Visit(), new Visit(), new Visit()];
  now: Now = nobody();
  ground: Ground | null = null;
  mesh: Mesh | null = null;
  private grounds = new WeakMap<Mesh, Ground>();
  /** How many streets have been come into: each time the dice fall another way. */
  count = 0;
  /** Nobody comes by themselves: only whoever is sent for (tests, pictures). */
  still = false;
  /** Where rings want starting in the water: x, z. */
  readonly drops = new Float64Array(8);
  dropped = 0;
  private seed = 1;
  private street = '?';
  private last = -1e9;
  private camWas = 0;
  /** Which way she is walking and how fast (m a second), taken gently. */
  private pace = 0;
  private next = 0;
  private sent: { kind: WildKind; way?: Way; till: number } | null = null;
  /** The row of the page the horizon is on: a street's, or a fight's. */
  private hz = 204;

  private r(): number {
    this.seed = (this.seed * 48271) % 2147483647;
    return this.seed / 2147483647;
  }
  private between(a: number, b: number): number {
    return a + (b - a) * this.r();
  }

  // ---------------------------------------------------------------- the street

  get measured(): boolean {
    return !!this.ground?.done;
  }
  /** A street has been built: take its measure, before the chip has it and the numbers are let go. */
  see(m: Mesh, cells = 330): void {
    if (!this.grounds.has(m) && m.v.length) this.grounds.set(m, new Ground(m, -8.5, cells * 0.0724 + 3));
  }
  /** The same for the field of a fight. */
  seeField(m: Mesh): void {
    if (!this.grounds.has(m) && m.v.length) this.grounds.set(m, new Ground(m, -9, 9, -9));
  }
  /** This is the one they are in. */
  on(m: Mesh | null): void {
    if (m === this.mesh) return;
    this.mesh = m;
    this.ground = (m && this.grounds.get(m)) ?? null;
  }

  /** Everyone is gone, and it is a while before the first of them comes. (The page is dark, or somewhere else.) */
  private clear(): void {
    while (this.out.length) this.spare.push(this.out.pop()!);
    let h = 7 + this.count++ * 7919;
    for (let i = 0; i < this.now.street.length; i++) h = (Math.imul(h, 31) + this.now.street.charCodeAt(i)) >>> 0;
    this.seed = (h % 2147483000) + 1;
    for (let i = 0; i < 3; i++) this.r();
    // (Some streets, some evenings, nobody.)
    const wait = this.now.street === 'delta' ? this.between(3, 7) : this.r() < 0.2 ? this.between(55, 105) : this.between(12.5, 30);
    this.next = max(min(this.next, 40), wait);
  }
  /** How long until the next. */
  private gap(): number {
    const n = this.now;
    const r = this.r();
    return (22 + 50 * r * r) * (n.flood > n.camX ? 1.2 : LIVES[n.street]?.seldom ?? 1) * (n.storm ? 4 : n.rain > 0.25 ? 2.3 : 1);
  }

  tick(now: Now): void {
    this.now = now;
    this.hz = 204;
    const passed = now.t - this.last;
    const dt = clamp(passed, 0, 0.1);
    this.last = now.t;
    this.dropped = 0;
    if (now.street !== this.street || passed > 1.5 || passed < 0 || abs(now.camX - this.camWas) > 2.5) {
      this.street = now.street;
      this.camWas = now.camX;
      this.pace = 0;
      this.clear();
    }
    if (now.shut || (!LIVES[now.street] && now.flood <= now.camX) || !LIVES[now.street]) {
      if (this.out.length) this.clear();
      this.sent = null;
      return;
    }
    if (dt > 0) this.pace += ((now.camX - this.camWas) / dt - this.pace) * (1 - Math.exp(-dt * 3));
    this.camWas = now.camX;
    if (this.ground && !this.ground.done) this.ground.measure(passed > 0.045 ? 4 : 0.7);
    this.move(dt);
    if (now.quiet && now.street !== 'delta') {
      this.next = max(this.next, 5);
      this.sent = null;
      return;
    }
    if (!this.measured) return;
    if (this.sent) {
      if (this.out.length < 3 && this.bring(this.sent.kind, this.sent.way)) this.sent = null;
      else if (now.t > this.sent.till) this.sent = null;
      return;
    }
    if (this.still) return;
    this.next -= dt;
    if (this.next > 0) return;
    const most = now.street === 'delta' ? 3 : 2;
    if (this.out.length >= most || (this.out.length > 0 && now.street !== 'delta' && this.r() < 0.6)) {
      this.next = this.between(5, 10);
      return;
    }
    const life = this.choose(now.flood > now.camX ? FLOODED : now.free ? LET_GO : LIVES[now.street].of);
    this.next = life && this.come(life.kind, life.way) ? this.gap() : this.between(1.5, 4);
  }

  /** Send for one: it comes as soon as there is a way in. */
  send(kind: WildKind, way?: Way): void {
    this.sent = { kind, way, till: this.now.t + 6 };
  }
  private bring(kind: WildKind, way?: Way): boolean {
    if (way) return this.come(kind, way);
    const own = LIVES[this.now.street].of;
    for (const l of own) if (l.kind === kind && this.come(kind, l.way)) return true;
    const usual: Way = kind === 'cat' ? 'stroll' : kind === 'rat' || kind === 'crab' ? 'wall' : kind === 'hare' ? 'field' : kind === 'frog' ? 'pool' : kind === 'moth' ? 'lamp' : kind === 'bat' || kind === 'dragonfly' ? 'air' : kind === 'heron' || kind === 'wader' ? 'wade' : 'roof';
    return this.come(kind, usual);
  }

  private choose(of: readonly Life[]): Life | null {
    const n = this.now;
    const hour = HOURS[n.light] ?? 'n';
    const fits = (l: Life): boolean => {
      if (!l.at.includes(hour)) return false;
      if (n.storm) return SHELTERS.has(`${l.kind} ${l.way}`);
      if (n.rain > 0.25) return l.way !== 'lamp' && l.way !== 'air' && l.way !== 'field' && l.way !== 'stroll' && l.kind !== 'owl';
      return true;
    };
    let all = 0;
    for (const l of of) if (fits(l)) all += l.w;
    let q = this.r() * all;
    for (const l of of) if (fits(l) && (q -= l.w) <= 0) return l;
    return null;
  }

  /** One comes, if there is anywhere for it here. */
  private come(kind: WildKind, way: Way): boolean {
    const q = this.spare.pop();
    if (!q) return false;
    q.start(kind, way, this.r());
    // (While she is walking on, it may be there already when she comes to it.)
    const ahead = abs(this.pace) > 0.8 && this.r() < 0.6;
    const ok = way === 'roof' || way === 'wade' ? this.comeDown(q, ahead) : way === 'cross' ? this.comeOver(q) : way === 'wall' ? this.comeOut(q) : way === 'stroll' ? (kind === 'crab' ? this.comeOut(q) : this.comeBy(q)) : way === 'found' ? this.beThere(q) : way === 'swim' ? this.comeSwimming(q) : way === 'pool' ? this.comeUp(q) : way === 'field' ? this.comeBy(q) : way === 'lamp' ? this.comeToLamp(q) : this.comeHunting(q);
    q.toZ = q.body.at[2];
    if (ok) this.out.push(q);
    else this.spare.push(q);
    return ok;
  }
  private gone(q: Visit): void {
    const i = this.out.indexOf(q);
    if (i < 0) return;
    this.out.splice(i, 1);
    this.spare.push(q);
  }

  // ---------------------------------------------------------------- where things are

  private px(x: number, z: number): number {
    return 480 + (1160 * (x - this.now.camX)) / (14 - z);
  }
  private py(y: number, z: number): number {
    return this.hz + (1160 * (2.3 - y)) / (14 - z);
  }
  /** How high something so far off has to be to print on that row. */
  private up(py: number, z: number): number {
    return 2.3 + ((this.hz - py) * (14 - z)) / 1160;
  }
  private onPage(q: Visit, room = 0): boolean {
    const [x, y, z] = q.body.at;
    return abs(x - this.now.camX) < half(z) + room && this.py(y, z) > 10 - room * 60;
  }
  /** Whoever carries the light, along the street (m). */
  private get her(): number {
    let at: Somebody | null = null;
    for (const s of this.now.stands) if (s.key === 'sera' || !at) at = s;
    return at ? this.now.camX + ((at.x + at.w / 2) * 6 - 480) * (14 / 1160) : 1e9;
  }
  /** Whether a spot on the page is close about somebody's head. */
  private byHead(px: number, py: number, room = 0): boolean {
    for (const s of this.now.stands) if (abs(px - (s.x + s.w / 2) * 6) < 40 + room && py > s.y * 9 - 34 - room && py < s.y * 9 + 52 + room) return true;
    return false;
  }
  /** Whether there is light enough there to see something small by. */
  private lit(x: number): boolean {
    const n = this.now;
    if (n.light !== 'night' && n.light !== 'dusk' && !n.roofed) return true;
    for (const l of n.lights) if (abs(l.p[0] - x) < 2 && l.p[2] > -5) return true;
    return false;
  }
  /** Whether it would be stood in front of. */
  private behindSomebody(px: number): boolean {
    for (const s of this.now.stands) if (abs(px - (s.x + s.w / 2) * 6) < 36) return true;
    return false;
  }
  private seen(x: number, y: number, z: number): boolean {
    return this.ground!.seen(x, y, z, this.now.camX);
  }
  private dry(x: number, z: number): boolean {
    return !this.now.water || this.ground!.laid(x, z);
  }
  /** How far it could go that way along the ground before its nose is up against something (m). */
  private clearRun(x: number, z: number, dir: number, tall: number, most: number): number {
    const g = this.ground!;
    let d = 0;
    let y = g.floor(x, z);
    // (What is as small as that goes up and down a doorstep.)
    const step = tall < 0.2 ? 0.14 : 0.08;
    for (; d < most; d += 0.05) {
      const f = g.floor(x + dir * d, z);
      if (!this.dry(x + dir * d, z) || abs(f - y) > step || g.blocked(x + dir * d, z, tall)) return max(0, d - 0.1 - tall * 0.55);
      y = f;
    }
    return d;
  }

  // ---------------------------------------------------------------- the air: down onto something, and off it

  /** Somewhere to come down. Fills in `aim`. `ahead`: off the page, the way she is going. */
  private landing(q: Visit, ahead: boolean): boolean {
    const g = this.ground!;
    const n = this.now;
    const b = q.body;
    const tall = TALL[b.kind] * b.size;
    const wade = q.way === 'wade';
    const lowest = b.kind === 'gull' ? 0.45 : b.kind === 'owl' ? 1.7 : b.kind === 'crow' ? 0.7 : 1.1;
    const dir = this.pace > 0 ? 1 : -1;
    let best = -1;
    for (let k = 0, found = 0; k < (wade ? 60 : 260) && found < 9; k++) {
      let x: number;
      let y: number;
      let z: number;
      if (wade) {
        z = this.hz < 200 ? 0 : -(b.kind === 'heron' ? this.between(1.9, 5.5) : this.between(1.3, 4.5));
        const w = half(z);
        x = ahead ? n.camX + dir * (w + this.between(0.7, 5)) : n.camX + this.between(-1, 1) * (w - 0.9);
        q.wet = n.water && !g.laid(x, z);
        // (A heron is only ever in the water. The little ones run on the wet sand.)
        if (b.kind === 'heron' && !q.wet) continue;
        if (b.kind === 'wader' && k < 40 && !ahead && !this.lit(x)) continue;
        y = q.wet ? (b.kind === 'heron' ? -0.14 : -0.02) : g.floor(x, z);
        if (g.blocked(x, z, tall, 0.12) || g.blocked(x - 0.25, z, tall) || g.blocked(x + 0.25, z, tall)) continue;
        if (q.wet && (g.laid(x - 0.25, z) || g.laid(x + 0.25, z))) continue;
      } else {
        if (!g.perches) return false;
        const i = floor(this.r() * g.perches) * 3;
        x = g.perch[i];
        y = g.perch[i + 1];
        z = g.perch[i + 2];
        // (The night of the flood there is nothing to be seen but what her lantern shows.)
        if (!ahead && k < 200 && n.flood > n.camX && abs(x - this.her) > 2.5) continue;
        if (y < lowest || z > (this.hz < 200 ? -4.3 : -0.5)) continue;
      }
      const w = half(z);
      const off = (x - n.camX) * dir;
      if (ahead ? off < w + 0.6 || off > w + 6 : abs(x - n.camX) > w - 0.7) continue;
      if (this.py(y + tall, z) < 40 || (this.hz < 200 && this.py(y, z) > 165)) continue;
      const cam = ahead ? x - dir * (w - 1.5) : n.camX;
      if (!g.seen(x, y + 0.1, z, cam) || !g.seen(x, y + tall * 0.8, z, cam)) continue;
      // (Not half behind a post.)
      if (wade && (!g.seen(x - 0.2, y + tall * 0.45, z, cam) || !g.seen(x + 0.2, y + tall * 0.45, z, cam))) continue;
      if (!ahead && this.byHead(this.px(x, z), this.py(y + tall * 0.6, z), this.hz < 200 ? 30 : 10)) continue;
      if (this.hz < 200 && this.behindSomebody(this.px(x, z))) continue;
      // The high places first, and the near ones.
      const good = this.r() + (wade ? 0 : (y / 5) * (b.kind === 'gull' ? 0.3 : 0.9) + (this.hz < 200 ? 0 : clamp(1 + (z + 3) / 4, 0, 1) * 0.7));
      found++;
      if (good > best) {
        best = good;
        q.aim[0] = x;
        q.aim[1] = y;
        q.aim[2] = z;
      }
    }
    return best >= 0;
  }
  /** A bend through the air that goes through nothing. */
  private fits(q: Visit): boolean {
    const g = this.ground!;
    const p = q.bend;
    for (let k = 1; k < 20; k++) {
      const u = k / 20;
      const x = bez(p, 0, u);
      const y = bez(p, 1, u);
      const z = bez(p, 2, u);
      if (hypot(x - p[q.comes ? 9 : 0], y - p[q.comes ? 10 : 1]) < 0.4) continue;
      if (g.solid(x, y - 0.08, z) || g.solid(x, y + 0.12, z)) return false;
    }
    return true;
  }
  private long(q: Visit): number {
    const p = q.bend;
    let l = 0;
    for (let k = 0; k < 12; k++) l += hypot(bez(p, 0, (k + 1) / 12) - bez(p, 0, k / 12), bez(p, 1, (k + 1) / 12) - bez(p, 1, k / 12), bez(p, 2, (k + 1) / 12) - bez(p, 2, k / 12));
    return l;
  }
  private comeDown(q: Visit, ahead: boolean): boolean {
    const b = q.body;
    if (ahead && this.landing(q, true)) {
      b.at[0] = q.aim[0];
      b.at[1] = q.aim[1];
      b.at[2] = q.aim[2];
      q.faces(this.r() < 0.5 ? 0.25 : PI - 0.25);
      this.settled(q);
      return true;
    }
    if (!this.landing(q, false)) return false;
    const [x, y, z] = q.aim;
    q.comes = true;
    for (let k = 0; k < 8; k++) {
      const s = (x > this.now.camX ? 1 : -1) * (k % 3 === 2 ? -1 : 1);
      const z0 = this.hz < 200 ? z - this.between(1, 5) : k < 4 ? clamp(z + this.between(0, 1.2), -7, -0.9) : this.between(-1.9, -0.9);
      const y0 = min(this.up(46, z0), max(y + this.between(0.7, 1.9), 2.7));
      const p = q.bend;
      p[0] = this.now.camX + s * (half(z0) + LONG[b.kind] + 0.35);
      p[1] = y0;
      p[2] = z0;
      p[3] = p[0] + (x - p[0]) * 0.5;
      p[4] = y0 + 0.12;
      p[5] = z0 + (z - z0) * 0.3;
      p[6] = x + s * 0.75;
      p[7] = y + 0.5;
      p[8] = z + (this.hz < 200 ? 0 : 0.22);
      p[9] = x;
      p[10] = y;
      p[11] = z;
      if (!this.fits(q)) continue;
      q.u = 0;
      // (It comes at its own pace, and that is gone by the time it is down.)
      q.dur = max(1, (1.7 * this.long(q)) / FAST[b.kind]);
      b.at[0] = p[0];
      b.at[1] = p[1];
      b.at[2] = p[2];
      q.does('fly');
      q.vel[0] = -s * FAST[b.kind];
      q.faces(s > 0 ? PI : 0);
      return true;
    }
    return false;
  }
  /** Down, or found there: it has the place to itself for a while. */
  private settled(q: Visit): void {
    const k = q.body.kind;
    q.dur = 0;
    q.vel.fill(0);
    q.body.speed = q.body.climb = 0;
    q.does('stand');
    q.till = this.between(0.6, 1.6);
    q.stay = k === 'owl' ? this.between(18, 40) : k === 'heron' ? this.between(16, 34) : this.between(8, 24);
  }
  /** Up and off, away from whatever it was, and out of sight. */
  private leave(q: Visit, from = 0): void {
    const b = q.body;
    const [x, y, z] = b.at;
    q.leaving = true;
    q.comes = false;
    const away = from ? (x > from ? 1 : -1) : this.r() < 0.6 ? (x > this.now.camX ? 1 : -1) : this.r() < 0.5 ? 1 : -1;
    const p = q.bend;
    for (let k = 0; k < 10; k++) {
      const s = k % 4 === 3 ? -away : away;
      const z3 = this.hz < 200 ? z - this.between(0, 4) : k < 3 ? z : clamp(z + 0.6 + 0.3 * k, z, -0.9);
      const x3 = this.now.camX + s * (half(z3) + LONG[b.kind] + 0.6);
      const far = abs(x3 - x);
      p[0] = x;
      p[1] = y;
      p[2] = z;
      p[3] = x + s * min(0.6, far * 0.2);
      p[4] = y + 0.55 + 0.1 * k;
      p[5] = z + (this.hz < 200 ? 0 : min(0.25, (z3 - z) * 0.5 + 0.1));
      p[6] = x + (x3 - x) * 0.5;
      p[7] = max(y + 1.0 + 0.15 * k, 2.8);
      p[8] = z + (z3 - z) * 0.7;
      p[9] = x3;
      p[10] = max(y + 1.5 + 0.25 * k, 3);
      p[11] = z3;
      if (this.ground?.done && !this.fits(q)) continue;
      break;
    }
    q.u = 0;
    q.dur = (1.7 * this.long(q)) / (FAST[b.kind] * (from ? 1.15 : 1));
    q.does('rise');
  }
  /** On along the bend, or straight on past the end of it. */
  private fly(q: Visit, dt: number): void {
    const b = q.body;
    const p = q.bend;
    const [x, y, z] = b.at;
    q.u = q.u + dt / q.dur;
    if (q.u >= 1) {
      if (q.comes) {
        b.at[0] = p[9];
        b.at[1] = p[10];
        b.at[2] = p[11];
        this.settled(q);
        q.turnTo = cos(q.turn) >= 0 ? 0.2 : PI - 0.2;
        return;
      }
      b.at[0] = x + q.vel[0] * dt;
      b.at[1] = y + min(0.4, max(0, q.vel[1])) * dt;
      b.at[2] = z;
    } else {
      const u = q.comes ? 1 - (1 - q.u) ** 1.7 : q.u ** 1.7;
      b.at[0] = bez(p, 0, u);
      b.at[1] = bez(p, 1, u);
      b.at[2] = bez(p, 2, u);
    }
    if (dt > 0 && q.u < 1) for (let k = 0; k < 3; k++) q.vel[k] = (b.at[k] - (k ? (k > 1 ? z : y) : x)) / dt;
    this.heads(q, dt, 8);
    const left = (1 - q.u) * q.dur;
    if (q.comes) q.does(left < (b.kind === 'heron' ? 0.95 : 0.6) ? 'land' : q.dur > 2 && left < 0.6 + q.dur * 0.3 && b.kind !== 'pigeon' && b.kind !== 'wader' ? 'glide' : 'fly');
    else if (b.doing === 'rise' && b.since > (RISE[b.kind] ?? 0.5)) q.does('fly');
  }
  /** It looks where it is going. */
  private heads(q: Visit, dt: number, rate: number): void {
    const b = q.body;
    const v = hypot(q.vel[0], q.vel[2]);
    b.speed = v;
    b.climb = q.vel[1];
    // (Hovering, or coming down on the spot, it keeps the way it was.)
    if (v > 0.5) q.turnTo = clamp(atan2(q.vel[2], q.vel[0]), -PI, PI);
    q.turns(rate * dt);
  }

  // ---------------------------------------------------------------- the air: over, a long way off

  private comeOver(q: Visit): boolean {
    const n = this.now;
    if (n.roofed) return false;
    const b = q.body;
    const back = max(n.far + 0.6, -27);
    const z = back < -12 ? back * this.between(0.62, 1) : back + this.between(0, 0.5);
    const s = this.r() < 0.5 ? 1 : -1;
    const most = FLOCK[b.kind] ?? 1;
    q.many = most > 1 && this.r() < 0.55 ? 2 + floor(this.r() * (most - 1)) : 1;
    let tail = 0;
    for (let k = 1; k < q.many; k++) {
      // Strung out behind the first, not in a line.
      q.apart[k * 3] = -s * (k * this.between(0.6, 1.1));
      q.apart[k * 3 + 1] = this.between(-0.45, 0.45);
      q.apart[k * 3 + 2] = this.between(-1, 1);
      tail = max(tail, abs(q.apart[k * 3]));
    }
    q.stay = tail;
    b.at[0] = n.camX - s * (half(z) + 1.1);
    b.at[1] = this.up(this.hz < 200 ? this.between(62, 100) : this.between(back < -12 ? 46 : 44, back < -12 ? 104 : 66), z);
    b.at[2] = z;
    q.at0 = b.at[1];
    q.side = s;
    q.vel[0] = s * FAST[b.kind] * this.between(0.95, 1.2);
    q.faces(s > 0 ? 0 : PI);
    b.speed = abs(q.vel[0]);
    q.does('fly');
    b.since = 9;
    q.till = this.between(1.5, 4);
    return true;
  }
  private over(q: Visit, dt: number): void {
    const b = q.body;
    b.at[0] += q.vel[0] * dt;
    const y = q.at0 + 0.14 * sin(b.t * 0.8 + b.own * 9);
    b.climb = dt > 0 ? (y - b.at[1]) / dt : 0;
    b.at[1] = y;
    if ((q.till -= dt) < 0) {
      const flaps = b.doing === 'fly';
      const holds = b.kind === 'pigeon' || b.kind === 'wader' || b.kind === 'bat';
      if (!holds) q.does(flaps ? 'glide' : 'fly');
      q.till = flaps ? this.between(0.8, 2.2) : this.between(1.5, 4);
    }
    if ((b.at[0] - this.now.camX) * q.side > half(b.at[2]) + 1.4 + q.stay || q.away > 14) this.gone(q);
  }

  // ---------------------------------------------------------------- the ground

  /** Along the ground toward `toX`. True when it is there. It turns first, and the feet cover just what the body does. */
  private goes(q: Visit, dt: number, fast: number, doing: 'walk' | 'run', push: number): boolean {
    const b = q.body;
    const dx = q.toX - b.at[0];
    const dz = q.toZ - b.at[2];
    const d = hypot(dx, dz);
    if (d < 0.004) {
      q.v = 0;
      b.speed = 0;
      q.does('stand');
      return true;
    }
    if (!this.ready(q)) {
      q.v = 0;
      return false;
    }
    q.turnTo = dz ? atan2(dz, dx) : dx > 0 ? 0 : PI;
    if (abs(apart(q.turnTo, q.turn)) > 0.03) q.turns((doing === 'run' ? 9 : 6.5) * dt);
    if (abs(apart(q.turnTo, q.turn)) > 0.7) {
      // (Not yet facing it: on the spot.)
      q.v = 0;
      b.speed = 0;
      if (!STILL.has(b.doing) || b.doing === 'wash' || b.doing === 'peck') q.does('stand');
      return false;
    }
    q.v = min(q.v + push * dt, fast, sqrt(2 * push * d) + 0.03);
    const go = min(d, q.v * dt);
    b.at[0] += (dx / d) * go;
    b.at[2] += (dz / d) * go;
    b.gone += go;
    b.speed = q.v;
    q.does(doing);
    if (!q.wet) {
      const y = this.ground?.done ? this.ground.floor(b.at[0], b.at[2]) : b.at[1];
      b.at[1] += clamp(y - b.at[1], -0.5 * dt - go * 0.6, 0.5 * dt + go * 0.6);
    }
    if (d - go < 0.004) {
      q.v = 0;
      b.speed = 0;
      q.does('stand');
      return true;
    }
    return false;
  }
  /** Whether it can get up and go: it has been at what it is doing long enough to be seen to, and is not half way through washing. */
  private ready(q: Visit): boolean {
    const b = q.body;
    if (!STILL.has(b.doing)) return true;
    if (b.since < (b.kind === 'cat' ? HOLD_CAT : HOLD)) return false;
    if (b.doing !== 'wash') return true;
    q.does(b.kind === 'cat' ? 'sit' : 'stand');
    return false;
  }
  /** Its feet find the floor, if they are not quite on it. */
  private stands(q: Visit, dt: number): void {
    const at = q.body.at;
    if (!q.wet && this.ground?.done) at[1] += clamp(this.ground.floor(at[0], at[2]) - at[1], -0.4 * dt, 0.4 * dt);
  }
  /** Off the page at one end or the other: the way it is going if it can, or back. Sets `toX`; false if there is no way out. */
  private wayOut(q: Visit, dir: number): boolean {
    const b = q.body;
    const tall = TALL[b.kind] * b.size;
    for (const s of [dir, -dir]) {
      const to = this.now.camX + s * (half(b.at[2]) + LONG[b.kind] + 0.4);
      const d = (to - b.at[0]) * s;
      if (d <= 0) {
        q.toX = to;
        q.side = s;
        return true;
      }
      if (this.clearRun(b.at[0], b.at[2], s, tall, d) >= d - 0.15) {
        q.toX = to;
        q.side = s;
        return true;
      }
    }
    return false;
  }

  /** The cat, or the hare: in at one side, a stop in the middle, and out. */
  private comeBy(q: Visit): boolean {
    const n = this.now;
    const b = q.body;
    const hare = b.kind === 'hare';
    const tall = TALL[b.kind] * b.size;
    for (let k = 0; k < 14; k++) {
      const z = hare ? -this.between(1.5, 4.6) : -1.12 - 0.1 * (k % 6);
      const s = this.r() < 0.5 ? 1 : -1;
      const w = half(z);
      const x = n.camX - s * (w + LONG[b.kind] + 0.2);
      const run = this.clearRun(x, z, s, tall, w * 2 + 1.4);
      if (run < w * 0.75) continue;
      // Where it stops: somewhere it can be seen, short of anything in its way.
      let stop = 0;
      for (let j = 0; j < 10 && !stop; j++) {
        const d = this.between(w * 0.35, min(run - 0.2, w * 1.65));
        const y = this.ground!.floor(x + s * d, z);
        if (!this.behindSomebody(this.px(x + s * d, z)) && this.seen(x + s * d, y + 0.08, z) && this.seen(x + s * d, y + tall * 0.8, z)) stop = d;
      }
      if (!stop) continue;
      b.at[0] = x;
      b.at[1] = this.ground!.floor(x, z);
      b.at[2] = z;
      q.side = s;
      q.toX = x + s * stop;
      q.faces(s > 0 ? 0 : PI);
      return true;
    }
    return false;
  }
  private by(q: Visit, dt: number): void {
    const b = q.body;
    const hare = b.kind === 'hare';
    const near = abs(b.at[0] - this.her) < SHY[b.kind] && (hare || abs(this.pace) > 1.2);
    if (near && !q.leaving && !(q.way === 'found' && this.now.storm)) {
      if (this.wayOut(q, b.at[0] > this.her ? 1 : -1)) {
        q.leaving = true;
        q.till = 0;
        q.stage = 9;
      }
    }
    if (q.leaving) {
      // (The page may be moving too: it goes on until it is off it.)
      if (this.onPage(q, LONG[b.kind] + 0.3) && abs(q.toX - b.at[0]) < 0.3) this.wayOut(q, q.side);
      const quick = q.stage === 9;
      if (this.goes(q, dt, hare ? FAST.hare : quick ? 2.2 : 0.8, hare || quick ? 'run' : 'walk', hare ? 9 : quick ? 5 : 1.6) && !this.onPage(q, 0.2)) this.gone(q);
      return;
    }
    if (q.stage === 0) {
      if (this.goes(q, dt, hare ? 4.4 : 0.8, hare ? 'run' : 'walk', hare ? 7 : 1.6)) {
        q.stage = 1;
        q.till = this.between(0.6, 1);
        // It looks round at the light.
        const h = this.her;
        q.turnTo = hare ? q.turn : atan2(-0.1 - b.at[2], h > 1e8 ? q.side : h - b.at[0]);
      }
      return;
    }
    q.turns(3.2 * dt);
    this.stands(q, dt);
    if ((q.till -= dt) > 0) return;
    q.stage++;
    const step = q.stage;
    if (hare) {
      // Up to listen, down to eat, up again.
      if (step === 2 || step === 5) q.does('look'), (q.till = this.between(1.6, 3.4));
      else if (step === 3) q.does('sit'), (q.till = this.between(1, 3));
      else if (step === 4) q.does('peck'), (q.till = this.between(2, 5));
      else if (this.wayOut(q, q.side)) q.leaving = true;
      else (q.stage = 1), (q.till = 1);
      return;
    }
    const f = q.way === 'found';
    if (step === 2) q.does('look'), (q.till = this.between(1.2, 2.4));
    else if (step === 3) q.does('sit'), (q.till = this.between(1.2, 3)), (q.turnTo = cos(q.turn) >= 0 ? 0.45 : PI - 0.45);
    else if (step === 4) q.does('wash'), (q.till = this.between(3.5, 7));
    else if (step === 5) q.does('sit'), (q.till = this.between(1.5, f ? 9 : 4));
    // (Found sitting on a step, it is in no hurry: it goes when it is tired of us, or stays.)
    else if (f && this.now.t < q.stay) (q.stage = this.r() < 0.5 ? 2 : 3), (q.till = 0.01);
    else if (this.wayOut(q, q.side)) q.leaving = true;
    else (q.stage = 3), (q.till = 0.6);
  }
  /** The cat on the step, that was there before we came. */
  private beThere(q: Visit): boolean {
    const n = this.now;
    const g = this.ground!;
    const b = q.body;
    if (abs(this.pace) < 0.5) return b.kind === 'cat' && !n.storm && n.rain < 0.25 && this.comeBy(((q.way = 'stroll'), q));
    const dir = this.pace > 0 ? 1 : -1;
    const tall = TALL.cat * b.size;
    let best = -1;
    for (let k = 0; k < 70; k++) {
      const z = -this.between(1.2, 2.5);
      const x = n.camX + dir * (half(z) + this.between(0.7, 5.5));
      if (x < g.x0 + 1 || x > n.cells * 0.0724 - 0.2) continue;
      const y = g.floor(x, z);
      if (!this.dry(x, z) || abs(g.floor(x - 0.18, z) - y) > 0.02 || abs(g.floor(x + 0.18, z) - y) > 0.02 || g.blocked(x, z, tall, 0.1) || g.blocked(x - 0.2, z, tall) || g.blocked(x + 0.2, z, tall)) continue;
      const cam = x - dir * (half(z) - 2);
      if (!g.seen(x, y + 0.08, z, cam) || !g.seen(x, y + tall * 0.8, z, cam)) continue;
      // Up on a step, or with a wall at its back.
      const good = this.r() * 0.5 + (y > 0.03 ? 0.6 : 0) + (g.blocked(x, z - 0.35, tall) ? 0.5 : 0);
      if (good > best) {
        best = good;
        b.at[0] = x;
        b.at[1] = y;
        b.at[2] = z;
      }
    }
    if (best < 0) return false;
    q.side = -dir;
    q.stage = 3;
    q.till = this.between(1, 4);
    q.stay = n.t + this.between(25, 60);
    q.does('sit');
    q.faces(dir > 0 ? PI - 0.45 : 0.45);
    return true;
  }

  /** The rat (and the crab): in at the side or out from behind something, along the foot of the wall. */
  private comeOut(q: Visit): boolean {
    const n = this.now;
    const g = this.ground!;
    const b = q.body;
    const crab = b.kind === 'crab';
    const tall = TALL[b.kind] * b.size;
    for (let k = 0; k < 90; k++) {
      // The furthest back first: that is where the wall is.
      const z = crab ? -this.between(1.1, 3.2) : -4.2 + (k / 90) * 3.1;
      const s = this.r() < 0.5 ? 1 : -1;
      const w = half(z);
      const edge = this.r() < (crab ? 0.25 : 0.5);
      const x = edge ? n.camX - s * (w + LONG[b.kind] + 0.15) : n.camX + this.between(-1, 1) * (w - 0.6);
      const y = g.floor(x, z);
      if (!this.dry(x, z) || g.blocked(x, z, tall)) continue;
      if (!edge && !this.hid(x, y, z)) continue;
      const run = this.clearRun(x, z, s, tall, 4);
      if (run < (edge ? 2.2 : 1)) continue;
      // It has to be seen, for most of that.
      let sees = 0;
      for (let j = 1; j <= 5; j++) if (this.seen(x + (s * run * j) / 5, y + 0.06, z)) sees++;
      if (sees < 3) continue;
      if (k < 60 && !this.lit(x + (s * run) / 2)) continue;
      b.at[0] = x;
      b.at[1] = y;
      b.at[2] = z;
      q.side = s;
      q.at0 = x;
      q.toX = x + s * min(run - 0.1, edge ? this.between(1.2, 2.2) : this.between(0.6, 1.4));
      q.stay = n.t + this.between(9, 22);
      q.faces(s > 0 ? 0 : PI);
      return true;
    }
    return false;
  }
  /** Behind something, all of it. */
  private hid(x: number, y: number, z: number): boolean {
    const l = 0.24;
    for (let h = 0.04; h < 0.2; h += 0.04) if (this.seen(x - l, y + h, z) || this.seen(x, y + h, z) || this.seen(x + l, y + h, z)) return false;
    return true;
  }
  private along(q: Visit, dt: number): void {
    const b = q.body;
    const crab = b.kind === 'crab';
    const tall = TALL[b.kind] * b.size;
    const her = this.her;
    const near = abs(b.at[0] - her) < SHY[b.kind] && abs(this.pace) > 0.4;
    if (near && q.stage !== 9 && b.since > 0.2) {
      // Away from her, now.
      q.stage = 9;
      q.leaving = true;
      q.till = 0.001;
      q.side = b.at[0] > her ? 1 : -1;
    }
    if (this.now.t > q.stay) q.leaving = true;
    if (q.till > 0) {
      q.till -= dt;
      this.stands(q, dt);
      if (q.till > 0) return;
      if (q.stage === 8) {
        // Behind something, and nobody has seen it for a moment: that is the last of it.
        q.stage = 0;
        if (this.hid(b.at[0], b.at[1], b.at[2])) return this.gone(q);
      }
      if (q.leaving) {
        // Off the page if there is a way; or back behind whatever it came out from; or it stops where it is a while longer.
        if (!this.wayOut(q, q.side)) {
          const d = q.at0 - b.at[0];
          if (abs(d) > 0.4 && this.clearRun(b.at[0], b.at[2], d > 0 ? 1 : -1, tall, abs(d)) >= abs(d) - 0.12) q.toX = q.at0;
          else return this.lingers(q);
        }
      } else {
        // On again: the same way if it can.
        let run = this.clearRun(b.at[0], b.at[2], q.side, tall, 3);
        if (run < 0.35 && this.round(q, tall)) return;
        if (run < 0.35 || this.r() < 0.05) {
          q.side = -q.side;
          run = this.clearRun(b.at[0], b.at[2], q.side, tall, 3);
        }
        const far = min(run, crab ? this.between(0.36, 0.8) : this.between(0.45, 1.7));
        if (far < 0.35) return this.lingers(q);
        q.toX = b.at[0] + q.side * far;
      }
    }
    const quick = q.stage === 9;
    if (!this.goes(q, dt, crab ? (quick ? 0.55 : 0.2) : quick || q.leaving ? 2 : FAST.rat, crab ? 'walk' : 'run', crab ? 2 : 9)) return;
    if (q.stage === 6) {
      // Round it, and on, without a stop.
      q.stage = 0;
      const run = this.clearRun(b.at[0], b.at[2], q.side, tall, 3);
      if (run > 0.35) {
        q.toX = b.at[0] + q.side * min(run, this.between(0.5, 1.4));
        q.does(crab ? 'walk' : 'run');
        return;
      }
    }
    if (!this.onPage(q, LONG[b.kind])) return this.gone(q);
    if (this.now.t > q.stay - 6 && this.hid(b.at[0], b.at[1], b.at[2])) {
      q.stage = 8;
      q.does('look');
      q.till = 0.5;
      return;
    }
    if (q.leaving) return this.lingers(q);
    const r = this.r();
    q.does(r < 0.55 ? 'look' : r < 0.75 ? 'wash' : r < 0.9 ? 'peck' : 'sit');
    q.till = r >= 0.55 && r < 0.75 ? this.between(1.4, 2.8) : crab ? this.between(1, 3.5) : this.between(0.35, 1.5);
  }
  /** Something in its way: round the front of it, or the back. */
  private round(q: Visit, tall: number): boolean {
    const g = this.ground!;
    const [x, y, z] = q.body.at;
    for (let k = 1; k <= 14; k++) {
      const z1 = z + (k % 2 ? 1 : -1) * 0.1 * ((k + 1) >> 1);
      if (z1 > -1.1 || z1 < -4.5) continue;
      const x1 = x + q.side * 0.12;
      if (g.blocked(x1, z1, tall) || g.blocked((x + x1) / 2, (z + z1) / 2, tall) || !this.dry(x1, z1) || !this.dry((x + x1) / 2, (z + z1) / 2) || abs(g.floor(x1, z1) - y) > 0.14) continue;
      if (this.clearRun(x1, z1, q.side, tall, 1) < 0.7) continue;
      q.toX = x1;
      q.toZ = z1;
      q.stage = 6;
      return true;
    }
    return false;
  }
  /** Nowhere to go just now: it keeps still. */
  private lingers(q: Visit): void {
    q.leaving = false;
    q.stage = 0;
    q.does('look');
    q.till = this.between(1, 3);
    q.stay = max(q.stay, this.now.t + 10);
  }

  /** Down the flooded street, with only its back and its nose out. */
  private comeSwimming(q: Visit): boolean {
    const n = this.now;
    const b = q.body;
    for (let k = 0; k < 24; k++) {
      const z = -this.between(1.15, 2.3);
      const s = this.r() < 0.5 ? 1 : -1;
      const x = n.camX - s * (half(z) + LONG.rat + 0.15);
      if (x > n.flood || this.openWater(x, z, s) < half(z) * 2 + 0.9) continue;
      q.wet = true;
      b.at[0] = x;
      b.at[1] = -0.05;
      b.at[2] = z;
      q.side = s;
      q.faces(s > 0 ? 0 : PI);
      return true;
    }
    return false;
  }
  /** How far a thing could swim that way. */
  private openWater(x: number, z: number, dir: number): number {
    const g = this.ground!;
    for (let d = 0; d < 14; d += 0.1) for (let q = -0.1; q < 0.11; q += 0.1) if (g.solid(x + dir * d, 0.05, z + q) || g.solid(x + dir * d, 0.15, z + q) || x + dir * d > this.now.flood) return d;
    return 14;
  }
  private swims(q: Visit, dt: number): void {
    const b = q.body;
    if (!q.leaving && (q.till -= dt) < 0) {
      q.till = 0.5;
      // (A wall it has come to: round, and back the way it came.)
      if (this.openWater(b.at[0], b.at[2], q.side) < 0.5) q.side = -q.side;
    }
    q.toX = b.at[0] + q.side * 2;
    const was = b.gone;
    this.goes(q, dt, 0.52, 'walk', 0.8);
    b.at[1] = -0.05 + 0.006 * sin(b.t * 2.1);
    if (floor(was / 0.42) !== floor(b.gone / 0.42)) this.drop(b.at[0], b.at[2]);
    if (b.gone > 1 && !this.onPage(q, 0.5)) this.gone(q);
  }
  private drop(x: number, z: number): void {
    if (this.dropped > 3) return;
    this.drops[this.dropped * 2] = x;
    this.drops[this.dropped++ * 2 + 1] = z;
  }

  /** The frog: up out of the water at the edge of the boards. */
  private comeUp(q: Visit): boolean {
    const n = this.now;
    const g = this.ground!;
    const b = q.body;
    if (!n.water) return false;
    const hop = HOP.frog! * b.size;
    for (let k = 0; k < 400; k++) {
      const z = -this.between(1.1, 3.6);
      const x = n.camX + this.between(-1, 1) * (half(z) - 0.9);
      if (g.laid(x, z) || g.blocked(x, z, 0.3, 0.12) || (k < 300 && !this.lit(x))) continue;
      const s = this.r() < 0.5 ? 1 : -1;
      const a = this.between(0.15, 0.9);
      const x1 = x + s * cos(a) * hop;
      const z1 = z + sin(a) * hop;
      if (!g.laid(x1, z1) || !g.laid(x1, z1 - 0.12) || g.floor(x1, z1) > 0.16 || g.blocked(x1, z1, 0.2, 0.1) || !this.seen(x, 0.04, z) || !this.seen(x1, 0.08, z1) || z1 > -0.55 || this.behindSomebody(this.px(x1, z1))) continue;
      // (Nothing in the way of the leap, neither.)
      if (g.solid((x + x1) / 2, 0.15, (z + z1) / 2)) continue;
      b.at[0] = x;
      b.at[1] = -0.15;
      b.at[2] = z;
      q.aim[0] = x1;
      q.aim[1] = g.floor(x1, z1);
      q.aim[2] = z1;
      q.side = s;
      b.here = 0;
      q.does('sit');
      q.faces(s > 0 ? a : PI - a);
      q.wet = true;
      return true;
    }
    return false;
  }
  private frogs(q: Visit, dt: number): void {
    const b = q.body;
    if (q.stage === 0) {
      // Eyes first.
      b.here = min(1, b.here + dt * 1.6);
      b.at[1] = min(-0.02, b.at[1] + dt * 0.11);
      if (b.at[1] >= -0.02) {
        q.stage = 1;
        q.till = this.between(1.5, 5);
        this.drop(b.at[0], b.at[2]);
      }
      return;
    }
    if (q.stage === 2 || q.stage === 4) {
      if (!this.hops(q, dt)) return;
      if (q.stage === 4) {
        this.drop(b.at[0], b.at[2]);
        q.stage = 5;
        return;
      }
      q.stage = 3;
      q.does('sit');
      q.till = this.between(5, 14);
      return;
    }
    if (q.stage === 5) {
      b.at[1] -= dt * 0.35;
      b.here = max(0, b.here - dt * 1.9);
      if (b.here <= 0) this.gone(q);
      return;
    }
    q.till -= dt;
    const near = abs(b.at[0] - this.her) < SHY.frog && abs(this.pace) > 0.4;
    if (q.stage === 1) {
      if (near) q.stage = 5;
      else if (q.till < 0) {
        this.leap(q, q.aim[0], q.aim[1], q.aim[2]);
        q.stage = 2;
        this.drop(b.at[0], b.at[2]);
      }
      return;
    }
    // On the boards: a call, a look, and back in where it came from.
    if (b.since > 3.4 && q.till > 1) q.does(b.doing === 'sit' ? 'look' : 'sit');
    if ((q.till > 0 && !near) || !this.ready(q)) return;
    q.turnTo = q.side > 0 ? -PI + atan2(q.bend[2] - b.at[2], q.bend[0] - b.at[0]) + PI : atan2(q.bend[2] - b.at[2], q.bend[0] - b.at[0]);
    if (!q.turns(8 * dt)) return;
    this.leap(q, q.bend[0], -0.02, q.bend[2]);
    q.stage = 4;
  }
  /** One hop, always as long as the body is drawn to hop. */
  private leap(q: Visit, x: number, y: number, z: number): void {
    const b = q.body;
    q.bend[0] = b.at[0];
    q.bend[1] = b.at[1];
    q.bend[2] = b.at[2];
    q.bend[3] = x;
    q.bend[4] = y;
    q.bend[5] = z;
    q.u = 0;
    q.at0 = b.gone;
    q.does('hop');
  }
  private hops(q: Visit, dt: number): boolean {
    const b = q.body;
    const p = q.bend;
    const l = HOP[b.kind]! * b.size;
    q.u = min(1, q.u + dt / (b.kind === 'frog' ? 0.5 : 0.3));
    b.at[0] = p[0] + (p[3] - p[0]) * q.u;
    b.at[1] = p[1] + (p[4] - p[1]) * q.u;
    b.at[2] = p[2] + (p[5] - p[2]) * q.u;
    b.gone = q.at0 + l * q.u;
    b.speed = l / 0.4;
    if (q.u < 1) return false;
    b.speed = 0;
    q.u = 0;
    return true;
  }

  /** A bird that is down: a look round, a peck, its feathers, a hop along. */
  private perched(q: Visit, dt: number): void {
    const b = q.body;
    const k = b.kind;
    if (b.doing === 'hop') {
      if (this.hops(q, dt)) {
        q.does('look');
        q.till = this.between(0.8, 2);
      }
      return;
    }
    // It has heard her, or the sky has cracked, or it is in the way of what is being said.
    const her = this.her;
    const fright = abs(b.at[0] - her) < SHY[k] + (k === 'crow' ? b.own : 0) && abs(this.pace) > 0.5;
    if ((fright || this.now.bolt > 0.4 || q.ear > 0.5) && b.doing !== 'walk' && b.doing !== 'run' && this.onPage(q, -0.1)) {
      if (this.ready(q)) this.leave(q, fright ? her : this.now.camX);
      return;
    }
    q.stay -= dt;
    q.till -= dt;
    if (b.doing === 'walk' || b.doing === 'run' || q.stage === 7) {
      if (this.goes(q, dt, k === 'heron' ? 0.3 : 0.95, k === 'heron' ? 'walk' : 'run', k === 'heron' ? 0.6 : 5)) {
        q.stage = 0;
        q.does(k === 'heron' ? 'look' : 'peck');
        q.till = k === 'heron' ? this.between(2, 5) : this.between(1.3, 2.8);
        if (q.wet) this.drop(b.at[0], b.at[2]);
      }
      return;
    }
    if (q.turnTo !== q.turn) q.turns(5 * dt);
    if (q.till > 0) return;
    if (b.doing === 'wash') {
      q.does('stand');
      q.till = 0.4;
      return;
    }
    if (q.stay <= 0) return this.leave(q);
    const r = this.r();
    if (q.way === 'wade') {
      if (r < 0.45) {
        // A few steps, where it is as deep as here.
        const s = this.r() < 0.7 ? (cos(q.turn) >= 0 ? 1 : -1) : this.r() < 0.5 ? 1 : -1;
        const want = k === 'heron' ? this.between(0.35, 1) : this.between(0.35, 1.3);
        const g = this.ground!;
        let d = 0;
        for (; d < want; d += 0.1) if (g.blocked(b.at[0] + s * (d + 0.2), b.at[2], TALL[k] * b.size, 0.1) || (q.wet ? g.laid(b.at[0] + s * (d + 0.2), b.at[2]) : !this.dry(b.at[0] + s * (d + 0.2), b.at[2]))) break;
        const y = b.at[1] + TALL[k] * b.size * 0.45;
        if (d > 0.25 && this.seen(b.at[0] + s * d - 0.2, y, b.at[2]) && this.seen(b.at[0] + s * d + 0.2, y, b.at[2])) {
          q.toX = b.at[0] + s * d;
          q.stage = 7;
          return;
        }
      }
      q.does(r < 0.62 ? 'peck' : r < 0.85 ? 'look' : r < 0.93 ? 'stand' : 'wash');
      q.till = k === 'heron' ? (b.doing === 'peck' ? 5.6 : this.between(2.5, 6)) : this.between(1, 2.6);
      return;
    }
    if (k === 'owl') {
      q.does(b.doing === 'look' ? 'stand' : r < 0.15 ? 'wash' : 'look');
      q.till = this.between(3, 7);
      return;
    }
    if (r < 0.2 && this.along2(q)) return;
    const d: WildDoing = r < 0.5 ? 'look' : r < 0.72 ? 'peck' : r < 0.85 ? 'stand' : k === 'pigeon' && r < 0.93 ? 'sit' : 'wash';
    q.does(d);
    q.till = d === 'peck' ? this.between(1.2, 2.8) : d === 'wash' || d === 'sit' ? this.between(2.2, 4.5) : this.between(0.9, 2.6);
  }
  /** A hop along the ridge, if there is ridge to hop to. */
  private along2(q: Visit): boolean {
    const g = this.ground;
    const b = q.body;
    const l = (HOP[b.kind] ?? 0) * b.size;
    if (!g?.done || !l) return false;
    const s = cos(q.turn) >= 0 ? 1 : -1;
    for (let k = 0; k < g.perches; k++) {
      const i = k * 3;
      const dx = g.perch[i] - b.at[0];
      if (abs(dx * s - l) > 0.02 || abs(g.perch[i + 1] - b.at[1]) > 0.02 || abs(g.perch[i + 2] - b.at[2]) > 0.05) continue;
      // (As far as the body hops, near enough.)
      const x = g.perch[i];
      if (g.solid(x, b.at[1] + 0.2, b.at[2]) || !this.seen(x, b.at[1] + 0.1, b.at[2])) continue;
      this.leap(q, x, g.perch[i + 1], g.perch[i + 2]);
      return true;
    }
    return false;
  }

  // ---------------------------------------------------------------- the lamp

  private comeToLamp(q: Visit): boolean {
    const n = this.now;
    const b = q.body;
    let best = 1e9;
    for (const l of n.lights) {
      const [x, y, z] = l.p;
      if (z > -0.4 || z < -6 || y < 1 || y > 4 || l.r < 1.2 || l.c[0] <= l.c[2] || abs(x - n.camX) > half(z) - 1) continue;
      const d = abs(x - n.camX) + 3 * this.r();
      if (d > best || (n.talk && this.byHead(this.px(x, z), this.py(y, z), 24)) || !this.seen(x, y, z)) continue;
      best = d;
      q.aim[0] = x;
      q.aim[1] = y;
      // (The light is held a little out from the lamp.)
      q.aim[2] = min(-0.35, z - 0.12);
    }
    if (best > 1e8) {
      // No lamp lit but hers.
      const h = this.lantern();
      if (!h) return false;
      q.stage = 1;
      q.till = this.between(8, 16);
      q.aim[0] = h.p[0];
      q.aim[1] = h.p[1];
      q.aim[2] = -0.22;
    }
    q.stay = this.between(18, 36);
    q.round = this.r() * 6.28;
    q.roundV = (this.r() < 0.5 ? -1 : 1) * this.between(2.8, 4);
    // In from off the page, over everybody's heads.
    const s = q.aim[0] > n.camX === this.r() < 0.75 ? 1 : -1;
    b.at[2] = this.between(-1.7, -1);
    b.at[0] = n.camX + s * (half(b.at[2]) + 0.35);
    b.at[1] = max(q.aim[1] + 0.3, 2.6) + this.between(0, 0.6);
    q.does('fly');
    b.since = 9;
    q.vel[0] = -s;
    q.faces(s > 0 ? PI : 0);
    return true;
  }
  /** The light she carries, if she has it lit. */
  private lantern(): PointLight | null {
    const h = this.her;
    for (const l of this.now.lights) if (l.p[2] > -0.35 && abs(l.p[0] - h) < 1 && l.p[1] > 0.5 && l.p[1] < 1.8 && l.c[0] > 0.3) return l;
    return null;
  }
  private atLamp(q: Visit, dt: number): void {
    const b = q.body;
    const n = this.now;
    q.stay -= dt;
    const h = q.leaving || n.talk ? null : this.lantern();
    let [x, y, z] = q.aim;
    if (q.stage === 1) {
      // Gone after her lantern for a while.
      q.till -= dt;
      if (h && q.till > 0) {
        x = h.p[0];
        y = h.p[1] + 0.06;
        z = -0.24;
        if (abs(x - q.aim[0]) > 2.2) q.leaving = true;
      } else if (q.till > -900) {
        q.stage = 2;
      }
    } else if (q.stage === 0 && h && abs(h.p[0] - x) < 1.1 && this.r() < dt * 0.5) {
      q.stage = 1;
      q.till = this.between(3.5, 8);
    }
    q.roundV += (sin(b.t * 1.7 + b.own * 40) * 1.5) * dt;
    q.roundV = clamp(q.roundV, -5, 5);
    q.round += q.roundV * dt;
    const R = 0.27 + 0.12 * sin(b.t * 0.83 + b.own * 20) + 0.05 * sin(b.t * 2.9);
    const tx = x + R * cos(q.round);
    const ty = y + 0.05 + R * 0.6 * sin(q.round * 1.31 + b.own * 6) + 0.03 * sin(b.t * 11);
    const tz = min(-0.13, z + R * 0.5 * sin(q.round));
    // Tired of it, or nothing burning there any more, or by the ear of somebody speaking: off, up over the roofs.
    if (!q.leaving && (q.stay < 0 || q.ear > 0.15 || (q.stage !== 1 && !this.burns(q.aim[0], q.aim[1])))) q.leaving = true;
    if (q.leaving) {
      if (q.stage !== 3) {
        q.stage = 3;
        q.side = b.at[0] > n.camX ? 1 : -1;
      }
      this.makesFor(q, dt, n.camX + q.side * (half(b.at[2]) + 1), max(b.at[1] + 0.6, 2.9) + 0.25 * sin(b.t * 4.1), b.at[2], 1.6, 3);
      if (q.ear > 0) b.at[1] += 0.5 * dt;
      if (!this.onPage(q, 0.25)) this.gone(q);
      return;
    }
    this.makesFor(q, dt, tx, ty, tz, 1.9, 9);
    if (!this.onPage(q, 1.5)) this.gone(q);
  }
  private burns(x: number, y: number): boolean {
    for (const l of this.now.lights) if (abs(l.p[0] - x) < 0.6 && abs(l.p[1] - y) < 0.6) return true;
    return false;
  }

  /** Toward a place through the air, as something with weight goes. */
  private makesFor(q: Visit, dt: number, x: number, y: number, z: number, fast: number, push: number): void {
    const b = q.body;
    const v = q.vel;
    const dx = x - b.at[0];
    const dy = y - b.at[1];
    const dz = z - b.at[2];
    const k = min(4.5, fast / (hypot(dx, dy, dz) + 1e-6));
    const e = 1 - Math.exp(-dt * push);
    v[0] += (dx * k - v[0]) * e;
    v[1] += (dy * k - v[1]) * e;
    v[2] += (dz * k - v[2]) * e;
    b.at[0] += v[0] * dt;
    b.at[1] += v[1] * dt;
    b.at[2] = min(-0.13, b.at[2] + v[2] * dt);
    this.heads(q, dt, 8);
  }

  // ---------------------------------------------------------------- hunting

  /** The bat overhead, the dragonfly over the reeds; a moth going through by itself. */
  private comeHunting(q: Visit): boolean {
    const n = this.now;
    const b = q.body;
    const k = b.kind;
    for (let j = 0; j < 12; j++) {
      const s = this.r() < 0.5 ? 1 : -1;
      const z = k === 'bat' ? -this.between(1, 2.1) : -this.between(1.1, 2.8);
      const y = k === 'bat' ? this.between(3, 4) : k === 'moth' ? this.between(1.6, 2.9) : this.between(0.55, 1.2);
      const x = n.camX + s * (half(z) + LONG[k] + 0.3);
      if (this.ground!.solid(x, y, z) || this.ground!.solid(x - s * 0.5, y, z)) continue;
      b.at[0] = x;
      b.at[1] = y;
      b.at[2] = z;
      q.side = -s;
      q.vel[0] = -s * FAST[k] * 0.8;
      q.faces(s > 0 ? PI : 0);
      q.does('fly');
      b.since = 9;
      q.stay = k === 'bat' ? this.between(6, 13) : this.between(10, 22);
      q.aim[0] = x - s * 1.6;
      q.aim[1] = y;
      q.aim[2] = z;
      q.till = 1.2;
      return true;
    }
    return false;
  }
  private hunts(q: Visit, dt: number): void {
    const b = q.body;
    const n = this.now;
    const k = b.kind;
    q.stay -= dt;
    q.till -= dt;
    if (q.stay < 0 && !q.leaving) {
      q.leaving = true;
      q.side = q.vel[0] >= 0 ? 1 : -1;
    }
    if (q.leaving) {
      q.aim[0] = n.camX + q.side * (half(b.at[2]) + 3);
      if (!this.onPage(q, LONG[k] + 0.2)) return this.gone(q);
    } else if (q.till < 0 || hypot(q.aim[0] - b.at[0], q.aim[1] - b.at[1], q.aim[2] - b.at[2]) < (k === 'bat' ? 0.55 : 0.12)) {
      if (k === 'dragonfly' && q.till > 0 && q.stage === 0) {
        // It hangs where it is, and then is somewhere else.
        q.stage = 1;
        q.till = this.between(0.6, 2);
        return;
      }
      if (q.stage === 1 && q.till > 0) return this.makesFor(q, dt, q.aim[0], q.aim[1], q.aim[2], 0.6, 6);
      q.stage = 0;
      this.nextTurn(q);
    }
    // (While somebody speaks it goes by over their heads.)
    if (n.talk && k === 'moth') q.aim[1] = max(q.aim[1], 2.65);
    if (q.ear > 0.05 && k !== 'bat') {
      if (!q.leaving) q.aim[0] = b.at[0];
      q.aim[1] = k === 'moth' ? 2.8 : 0.5;
      b.at[1] += (k === 'moth' ? 0.7 : -0.5) * dt;
    }
    const fast = k === 'moth' ? 0.9 : k === 'bat' ? FAST.bat * (0.85 + 0.3 * sin(b.t * 1.3 + b.own * 9)) : FAST.dragonfly;
    this.makesFor(q, dt, q.aim[0], q.aim[1] + (k === 'moth' ? 0.16 * sin(b.t * 4.1) : k === 'bat' ? 0.1 * sin(b.t * 6.3) : 0), q.aim[2], q.stage === 1 ? 0.6 : fast, k === 'bat' ? 4.5 : k === 'moth' ? 3 : 8);
    if (q.ear > 0.3 && k === 'bat' && !q.leaving) this.nextTurn(q);
  }
  /** Somewhere else to be, with nothing in between. */
  private nextTurn(q: Visit): void {
    const b = q.body;
    const n = this.now;
    const k = b.kind;
    q.ear = 0;
    const lo = k === 'bat' ? 2.75 : k === 'moth' ? 1.5 : 0.45;
    const hi = k === 'bat' ? 4.2 : k === 'moth' ? 3 : 1.35;
    q.till = k === 'bat' ? 1.6 : 2.2;
    for (let j = 0; j < 10; j++) {
      const z = clamp(b.at[2] + this.between(-0.7, 0.7), k === 'bat' ? -2.2 : -3, -0.9);
      const x = clamp(b.at[0] + this.between(-1, 1) * (k === 'bat' ? 4 : 2.4) + (k === 'bat' ? q.vel[0] * 0.5 : clamp((n.camX - b.at[0]) * 0.35, -1.3, 1.3)), n.camX - half(z) + 0.7, n.camX + half(z) - 0.7);
      const y = this.between(lo, hi);
      if (n.talk && this.byHead(this.px(x, z), this.py(y, z), 16)) continue;
      let clear = true;
      for (let i = 1; i <= 10 && clear; i++) {
        const u = i / 10;
        const [cx, cy, cz] = [b.at[0] + (x - b.at[0]) * u, b.at[1] + (y - b.at[1]) * u, b.at[2] + (z - b.at[2]) * u];
        if (this.ground?.done && (this.ground.solid(cx, cy, cz) || this.ground.solid(cx, cy - 0.12, cz))) clear = false;
      }
      if (!clear) continue;
      q.aim[0] = x;
      q.aim[1] = y;
      q.aim[2] = z;
      return;
    }
    q.leaving = true;
    q.side = q.vel[0] >= 0 ? 1 : -1;
  }

  // ---------------------------------------------------------------- every frame

  private move(dt: number): void {
    for (let i = this.out.length - 1; i >= 0; i--) {
      const q = this.out[i];
      const b = q.body;
      b.since += dt;
      b.t += dt;
      const on = this.onPage(q, 0.6 + (q.way === 'cross' ? q.stay : 0));
      q.away = on ? 0 : q.away + dt;
      q.shows = on ? q.many : 0;
      if (this.now.talk && q.way !== 'cross' && this.byHead(this.px(b.at[0], b.at[2]), this.py(b.at[1] + TALL[b.kind] * 0.6, b.at[2]))) q.ear += dt;
      else q.ear = max(0, q.ear - dt * 0.2);
      // Left behind, or never come to.
      if (q.away > 5 && q.way !== 'cross' && (abs(b.at[0] - this.now.camX) > half(b.at[2]) + 7 || q.away > 45 || q.leaving || (b.at[0] - this.now.camX) * this.pace < -0.5)) {
        this.gone(q);
        continue;
      }
      if (q.way === 'cross') this.over(q, dt);
      else if (q.way === 'swim') this.swims(q, dt);
      else if (q.way === 'pool') this.frogs(q, dt);
      else if (q.way === 'lamp') this.atLamp(q, dt);
      else if (q.way === 'air') this.hunts(q, dt);
      else if (WINGS.has(b.kind)) {
        if (q.dur) {
          this.fly(q, dt);
          if (q.leaving && q.u > 0.5 && !this.onPage(q, LONG[b.kind] + 0.35)) this.gone(q);
        } else this.perched(q, dt);
      } else if (b.kind === 'rat' || b.kind === 'crab') {
        this.along(q, dt);
        if (b.gone > 1 && this.out[i] === q && !this.onPage(q, LONG[b.kind]) && (q.leaving || q.away > 1)) this.gone(q);
      } else this.by(q, dt);
    }
  }

  /** Something new is being done: what little there is of it to hear, from where it is. Not while anyone speaks, nor under a scene that wants quiet. */
  private hear(q: Visit): void {
    const b = q.body;
    const n = this.now;
    q.told = b.doing;
    if (n.talk || n.quiet) return;
    const off = b.at[0] - n.camX;
    const pan = clamp(off / half(b.at[2]), -1, 1) * 0.8;
    const far = clamp((hypot(off, b.at[2] - 0.6) - 1.5) / 9, 0, 1);
    const d = b.doing;
    if (d === 'rise') hearWild(b.kind, 'wings', pan, far);
    else if (d === 'land') hearWild(b.kind, 'land', pan, far);
    else if (d === 'run' || (d === 'walk' && b.kind === 'crab')) hearWild(b.kind, 'feet', pan, far);
    else if (b.kind === 'frog' && d === 'hop') hushWild('frog');
    else if ((d === 'look' || (b.kind === 'frog' && d === 'sit')) && this.r() < 0.4) hearWild(b.kind, 'call', pan, far);
  }

  /** Put them on the page. (`now` has been told how things stand.) */
  draw(m: Mesh, lights: PointLight[], wind: number): void {
    for (const q of this.out) {
      if (!q.shows) continue;
      const b = q.body;
      if (b.doing !== q.told) this.hear(q);
      drawWild(m, lights, b, wind);
      if (q.many < 2) continue;
      const [x, y, z] = b.at;
      const t = b.t;
      const own = b.own;
      for (let k = 1; k < q.many; k++) {
        b.at[0] = x + q.apart[k * 3];
        b.at[1] = y + q.apart[k * 3 + 1] + 0.1 * sin(t * 0.9 + k * 2);
        b.at[2] = z + q.apart[k * 3 + 2];
        b.t = t + k * 1.37;
        b.own = (own + k * 0.37) % 1;
        drawWild(m, lights, b, wind);
      }
      b.at[0] = x;
      b.at[1] = y;
      b.at[2] = z;
      b.t = t;
      b.own = own;
    }
  }

  // ---------------------------------------------------------------- behind a fight

  private readonly field: Now = nobody();
  /** The same, over the field of a fight: one at a time, far off, and seldom. */
  fight(f: { t: number; key: string; place: { terrain: string; region: string; landmark?: string; light: string; rain: number; indoor: boolean; hall?: unknown; deep?: boolean; gone?: boolean }; wind: number; bolt: number; camX?: number; stands?: readonly Somebody[] }): void {
    const n = this.field;
    const p = f.place;
    this.now = n;
    this.hz = 133;
    const passed = f.t - this.last;
    const dt = clamp(passed, 0, 0.1);
    this.last = f.t;
    const of = FAR[p.region];
    if (f.key !== this.street || passed > 1.5 || passed < 0) {
      this.street = n.street = f.key;
      this.clear();
      this.next = this.between(9, 40);
    }
    n.t = f.t;
    n.light = p.light;
    n.camX = f.camX ?? 0;
    n.far = -26;
    n.stands = f.stands ?? n.stands;
    n.rain = p.rain;
    n.bolt = f.bolt;
    if (!of || p.indoor || p.hall || p.deep || p.gone || p.rain > 0.7 || p.terrain === 'cathedral' || EMPTY.has(p.landmark ?? '')) {
      if (this.out.length) this.clear();
      return;
    }
    if (this.ground && !this.ground.done) this.ground.measure(0.7);
    this.move(dt);
    if (this.sent && !this.out.length) {
      if (this.come(this.sent.kind, this.sent.way ?? 'cross') || n.t > this.sent.till) this.sent = null;
      return;
    }
    if (this.still || this.out.length || (this.next -= dt) > 0) return;
    const life = this.choose(of);
    const ok = !!life && (life.way === 'cross' ? this.come(life.kind, 'cross') : this.measured && this.come(life.kind, life.way));
    this.next = ok ? this.between(35, 90) * (p.rain > 0.25 ? 2 : 1) : this.between(2, 6);
  }
}

/** How far round from one way to another, the short way. */
function apart(a: number, b: number): number {
  const d = a - b;
  return d > PI ? d - 2 * PI : d < -PI ? d + 2 * PI : d;
}
/** One of the four places' numbers, so far along the bend. */
function bez(p: Float64Array, k: number, u: number): number {
  const v = 1 - u;
  return v * v * v * p[k] + 3 * v * v * u * p[3 + k] + 3 * v * u * u * p[6 + k] + u * u * u * p[9 + k];
}

/** The ones in the street, and the ones over a fight. */
export const wild = new Wild();
export const overhead = new Wild();
