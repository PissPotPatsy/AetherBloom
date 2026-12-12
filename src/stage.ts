import { COLS, INK, Screen, grainAt, toScript } from './render';
import { Room, fillPoly, shade } from './rooms';
import { inscribe, light, written } from './written';

/**
 * The story's places, outdoors, in depth. A camera matched to the view behind them: X across (in
 * cells, negative is left), Z ahead (cells), and heights in rows as they would stand one cell away
 * (the eye is 15 up; a person is about 25). Everything is drawn far to near, so near things cover far.
 */
export class Cam {
  constructor(public horizon: number) {}

  p(X: number, Z: number, H = 0): [number, number] {
    return [80 + (80 * X) / Z, this.horizon + (15 - H) / Z];
  }

  /** A flat face standing across the view at depth Z. */
  face(s: Screen, X0: number, X1: number, Z: number, H0: number, H1: number, ch: string, fg: number, bg: number): void {
    const [a, top] = this.p(X0, Z, H1);
    const [b, bot] = this.p(X1, Z, H0);
    for (let y = Math.round(top); y <= Math.round(bot); y++) for (let x = Math.round(a); x <= Math.round(b); x++) put(s, x, y, ch, fg, bg);
  }

  /** A face running away from the eye along X, from depth Z0 to Z1 (the side of a house on a street). */
  side(s: Screen, X: number, Z0: number, Z1: number, H0: number, H1: number, ch: string, fg: number, bg: number): void {
    fillPoly(s, [this.p(X, Z0, H1), this.p(X, Z1, H1), this.p(X, Z1, H0), this.p(X, Z0, H0)], ch, fg, bg);
  }

  /** A patch of ground or water, from Z0 to Z1, X0 to X1, at height H. */
  floor(s: Screen, X0: number, X1: number, Z0: number, Z1: number, H: number, ch: string, fg: number, bg: number): void {
    fillPoly(s, [this.p(X0, Z0, H), this.p(X1, Z0, H), this.p(X1, Z1, H), this.p(X0, Z1, H)], ch, fg, bg);
  }

  /** A post, pole or trunk standing at (X, Z). */
  pole(s: Screen, X: number, Z: number, H: number, ch: string, fg: number, bg?: number, w = 1): void {
    const [x, top] = this.p(X, Z, H);
    const [, bot] = this.p(X, Z, 0);
    const ww = Math.max(1, Math.round(w / Z));
    for (let y = Math.round(top); y <= Math.round(bot); y++) for (let c = 0; c < ww; c++) put(s, Math.round(x) + c, y, c === 0 ? ch : ' ', fg, bg);
  }

  /** Lines of one height across a face or down a side: brick courses, planks, the bands round a vat. */
  courses(s: Screen, X0: number, X1: number, Z0: number, Z1: number, H0: number, H1: number, step: number, ch: string, fg: number): void {
    for (let h = H0 + step; h < H1 - 1; h += step) {
      const [x0, y0] = this.p(X0, Z0, h);
      const [x1, y1] = this.p(X1, Z1, h);
      const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))));
      for (let i = 0; i <= n; i++) put(s, Math.round(x0 + ((x1 - x0) * i) / n), Math.round(y0 + ((y1 - y0) * i) / n), ch, fg);
    }
  }

  /**
   * A house on a street: the end wall facing you at Z0 with its gable, and the long wall toward the middle of the
   * street running back to Z1, with windows down it. Colours fall away with distance.
   */
  house(s: Screen, X0: number, X1: number, Z0: number, Z1: number, H: number, ramp: [number, number, number], roof: number, win: (k: number) => string | null, night: boolean): void {
    const inner = X1 < 0 ? X1 : X0;
    const wall = fog(Z0, ramp);
    const dark = darker(wall);
    const line = darker(dark);
    this.side(s, inner, Z0, Z1, 0, H, ' ', line, dark);
    this.courses(s, inner, inner, Z0, Z1, 0, H, 9, '_', line);
    for (let k = 0; k < 4; k++) {
      const z = Z0 + ((k + 0.5) / 4) * (Z1 - Z0);
      for (const hw of [H * 0.35, H * 0.7]) {
        const ch = win(k + (hw > H / 2 ? 4 : 0));
        const [wx, wy] = this.p(inner, z, hw);
        put(s, Math.round(wx), Math.round(wy), ch ?? ' ', INK.gold, ch ? INK.brass : INK.ink);
        if (ch && night && written.on) light.add(Math.round(wx), Math.round(wy) + 1, 3, 0.3);
      }
    }
    this.face(s, X0, X1, Z0, 0, H, ' ', line, wall);
    this.courses(s, X0, X1, Z0, Z0, 0, H, 9, '_', dark);
    // The gable.
    const [l, top] = this.p(X0, Z0, H);
    const [r] = this.p(X1, Z0, H);
    const peak = (H * 0.45) / Z0;
    for (let y = 0; y < peak; y++) {
      const k = y / peak;
      const a = l + ((r - l) / 2) * k;
      const b = r - ((r - l) / 2) * k;
      for (let x = Math.round(a); x <= Math.round(b); x++) put(s, x, Math.round(top - y), x === Math.round(a) ? '/' : x === Math.round(b) ? '\\' : ' ', INK.dust, fog(Z0, [roof, darker(roof), INK.panel]));
    }
    // The door, and a window above it.
    const [dx, dy] = this.p((X0 + X1) / 2, Z0, Math.min(22, H * 0.45));
    const [, foot] = this.p(0, Z0, 0);
    for (let y = Math.round(dy); y <= Math.round(foot); y++) put(s, Math.round(dx), y, ' ', INK.ink, INK.ink);
    const ch = win(9);
    const [fx, fy] = this.p(X0 + (X1 - X0) * 0.25, Z0, H * 0.7);
    put(s, Math.round(fx), Math.round(fy), ch ?? ' ', INK.gold, ch ? INK.brass : INK.ink);
  }
}

/** Near, middle or far colour by depth: the air takes the colour out of things as they go back. */
export function fog(z: number, ramp: [number, number, number]): number {
  return z < 2.8 ? ramp[0] : z < 4.8 ? ramp[1] : ramp[2];
}

function put(s: Screen, x: number, y: number, ch: string, fg: number, bg?: number): void {
  if (x < 0 || x >= COLS || y < 3 || y > 38) return;
  s.set(x, y, ch, fg, bg);
}

const DARKER: Partial<Record<number, number>> = { [INK.bone]: INK.dust, [INK.dust]: INK.slate, [INK.slate]: INK.panel, [INK.panel]: INK.ink, [INK.plum]: INK.panel, [INK.teal]: INK.slate, [INK.lilac]: INK.plum, [INK.brass]: INK.plum, [INK.sage]: INK.teal };
function darker(ink: number): number {
  return DARKER[ink] ?? INK.ink;
}

function fire(s: Screen, x: number, y: number, w: number, t: number, size = 1): void {
  for (let i = 0; i < 10 * size; i++) {
    const fx = x + Math.floor(grainAt(i, 3) * w) - w / 2;
    const fy = y - Math.floor(grainAt(i, 5) * 4 * size + Math.sin(t * 7 + i) * 1.4);
    put(s, Math.round(fx), fy, ['^', '*', '`', "'"][i % 4], [INK.gold, INK.ember, INK.rose, INK.paper][(i + Math.floor(t * 6)) % 4]);
  }
  if (written.on) light.add(x, y - 2, 14 + w, 0.95, 0.1 * Math.sin(t * 8));
}

const hh = (a: number, b: number): number => grainAt(a * 7 + 3, b * 13 + 5);

// ------------------------------------------------------------------ the places
// Heights: the top row of the screen is about 15 + 21·Z at depth Z, so anything meant to be seen whole is kept under it.

const NIGHT_WALL: [number, number, number] = [INK.slate, INK.panel, INK.panel];
const DAY_WALL: [number, number, number] = [INK.bone, INK.dust, INK.slate];

/** The Ferry Steps: stone stairs going down into the river, mooring posts along the edge, the pyre barge. */
export function steps(s: Screen, c: Cam, t: number, night: boolean): void {
  for (let z = 10; z >= 2.2; z -= 1) c.pole(s, -0.45, z, 16, '#', fog(z, [INK.brass, INK.plum, INK.slate]), undefined, 0.3);
  // The barge on the water, burning.
  c.floor(s, 0, 0.7, 4.4, 5.4, 3, '=', INK.brass, INK.plum);
  c.face(s, 0, 0.7, 4.4, -2, 3, '_', INK.brass, INK.plum);
  const [bx, by] = c.p(0.35, 4.9, 5);
  fire(s, Math.round(bx), Math.round(by), 9, t, 1.6);
  for (let i = 0; i < 6; i++) {
    const [rx, ry] = c.p(0.35 + Math.sin(t * 0.9 + i) * 0.25, 3 + i * 0.25, -0.5);
    put(s, Math.round(rx), Math.round(ry), '~', i % 2 ? INK.ember : INK.gold);
  }
  // The stairs, seen from the side: a wide flight going back from the quay edge, stepping down from the
  // left into the river. You look down on every tread, and each lip catches the barge's light.
  const tread = night ? INK.dust : INK.bone;
  for (let k = 0; k < 8; k++) {
    const X0 = -2.5 + k * 0.28;
    const X1 = X0 + 0.28;
    const top = 6 - k * 1.9;
    const dry = top > 0;
    c.floor(s, X0, X1, 1.8, 3.6, top, ' ', INK.slate, dry ? tread : night ? INK.panel : INK.slate);
    c.face(s, X0, X1, 1.8, -8, top, ' ', INK.panel, night ? INK.slate : INK.dust);
    // The lip of each tread, and the joints in the stone going back.
    c.courses(s, X0, X1, 1.8, 1.8, top - 0.6, top + 0.4, 0.5, '_', night ? INK.brass : INK.slate);
    for (const z of [2.4, 3]) {
      const [jx, jy] = c.p(X0 + 0.02, z, top);
      put(s, Math.round(jx), Math.round(jy), dry ? '.' : '~', dry ? INK.slate : INK.frost);
    }
  }
  // A brazier at the head of the stairs, the one light the steps still keep.
  c.pole(s, -2.4, 2.2, 34, '|', INK.brass);
  const [hx, hy] = c.p(-2.4, 2.2, 36);
  fire(s, Math.round(hx), Math.round(hy), 5, t, 0.8);
  // The ferrymen's poles, leaning out over the river.
  for (const [x, z] of [[0.9, 3], [1.1, 4.4], [1.5, 6]] as Array<[number, number]>) {
    const [x0, y0] = c.p(x, z, 0);
    const [x1, y1] = c.p(x - 0.35, z, 60);
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
    for (let i = 0; i <= n; i++) put(s, Math.round(x0 + ((x1 - x0) * i) / n), Math.round(y0 + ((y1 - y0) * i) / n), '/', fog(z, [INK.brass, INK.dust, INK.slate]));
  }
}

/** The Oil Market: great vats in two rows going back, pipes across, a striped awning near. */
export function market(s: Screen, c: Cam, t: number, night: boolean): void {
  for (let z = 8.4; z >= 2.2; z -= 1.15) {
    for (const x0 of [-1.8, 0.8]) {
      const x1 = x0 + 0.55;
      const face = fog(z, [INK.plum, INK.slate, INK.panel]);
      c.side(s, x0 < 0 ? x1 : x0, z, z + 0.5, 0, 40, ' ', INK.panel, darker(face));
      c.face(s, x0, x1, z, 0, 40, ' ', INK.brass, face);
      c.courses(s, x0, x1, z, z, 0, 40, 12, '=', fog(z, [INK.brass, INK.dust, INK.slate]));
      const [vx, vy] = c.p((x0 + x1) / 2, z, 42);
      put(s, Math.round(vx), Math.round(vy), 'o', night ? INK.ember : INK.slate);
      if (night && written.on && z < 4) light.add(Math.round(vx), Math.round(vy) + 1, 4, 0.4);
    }
    const [a, py] = c.p(-1.25, z + 0.25, 50);
    const [b] = c.p(0.8, z + 0.25, 50);
    for (let x = Math.round(a); x <= Math.round(b); x++) put(s, x, Math.round(py), '=', fog(z, [INK.dust, INK.slate, INK.panel]));
  }
  // The near stall: a striped awning on two poles.
  const z = 2.1;
  c.pole(s, -1.5, z, 34, '|', INK.brass);
  c.pole(s, -0.7, z, 34, '|', INK.brass);
  const [a, y] = c.p(-1.6, z, 36);
  const [b] = c.p(-0.6, z, 36);
  for (let x = Math.round(a); x <= Math.round(b); x++) for (let r = 0; r < 3; r++) put(s, x, Math.round(y) + r, r === 2 ? (x % 2 ? 'v' : ' ') : ' ', INK.bone, Math.floor(x / 3) % 2 ? INK.rose : INK.bone);
  void t;
}

/** Lampwrights' Row: workshops down both sides of the street, a shade in every window, cut or uncut. */
export function row(s: Screen, c: Cam, t: number, night: boolean): void {
  for (let z = 10.4; z >= 3.2; z -= 1.2) {
    for (const [x0, x1] of [[-2.2, -0.85], [0.85, 2.2]] as Array<[number, number]>) {
      c.house(s, x0, x1, z, z + 1, 52, night ? NIGHT_WALL : DAY_WALL, INK.plum, (k) => {
        const cut = hh(Math.round(z * 10) + k, x0 > 0 ? 3 : 1) > 0.45;
        return cut ? toScript('aeilnorst'[(k + Math.round(z)) % 9]) : '^';
      }, night);
    }
  }
  void t;
}

/** The Lamplighters' Bridge: one stone arch over the canal, a lamp on its crown. */
export function bridge(s: Screen, c: Cam, t: number, night: boolean): void {
  const z = 3.6;
  const stone = night ? INK.slate : INK.dust;
  const [l, deck] = c.p(-2.4, z, 24);
  const [r] = c.p(2.4, z, 24);
  const [, foot] = c.p(0, z, -4);
  for (let x = Math.round(l); x <= Math.round(r); x++) {
    const k = (x - l) / (r - l);
    const arch = Math.sqrt(Math.max(0, 1 - ((k - 0.5) / 0.36) ** 2));
    const under = c.p(0, z, 20 * (1 - arch) - 4 + 0.01)[1];
    const bottom = arch > 0 ? Math.min(foot, under) : foot;
    for (let y = Math.round(deck); y <= Math.round(bottom); y++) put(s, x, y, y === Math.round(deck) ? '=' : (x * 2 + y * 3) % 7 === 0 ? '_' : ' ', INK.panel, stone);
    if (arch > 0) for (let y = Math.round(bottom) + 1; y <= Math.round(foot); y++) put(s, x, y, (x + y + Math.floor(t * 2)) % 6 === 0 ? '~' : ' ', INK.frost, INK.ink);
    put(s, x, Math.round(deck) - 1, x % 3 ? '-' : '+', INK.dust);
  }
  c.pole(s, 0, z, 44, '|', INK.brass);
  const [lx, ly] = c.p(0, z, 46);
  put(s, Math.round(lx), Math.round(ly), 'o', night ? (Math.sin(t * 7) > -0.5 ? INK.gold : INK.ember) : INK.slate);
  if (night && written.on) light.add(Math.round(lx), Math.round(ly) + 2, 12, 0.7);
}

/**
 * The Reedways: a calm channel of black water going straight back between two rows of stilt houses, reed
 * beds along both banks, a lamp in most windows doubled in the water. The channel is laid over whatever
 * the view put there, so the middle of the field is quiet and the houses carry the depth.
 */
export function reedways(s: Screen, c: Cam, t: number, night: boolean): void {
  const water = night ? INK.ink : INK.slate;
  // The channel, and the banks either side of it.
  c.floor(s, -0.75, 0.75, 1.02, 14, 0, ' ', INK.panel, water);
  c.floor(s, -2.6, -0.75, 1.02, 14, 0, ' ', INK.panel, night ? INK.panel : INK.teal);
  c.floor(s, 0.75, 2.6, 1.02, 14, 0, ' ', INK.panel, night ? INK.panel : INK.teal);
  // Ripples, fewer and finer with distance.
  for (let i = 0; i < 26; i++) {
    const z = 1.2 + grainAt(i, 41) * 9;
    const X = -0.6 + grainAt(i, 42) * 1.2 + Math.sin(t * 0.6 + i) * 0.05;
    const [rx, ry] = c.p(X, z, 0);
    if (Math.sin(t * 1.1 + i * 1.7) > 0.2) put(s, Math.round(rx), Math.round(ry), z < 3 ? '~' : '-', z < 4 ? INK.teal : INK.slate);
  }
  for (let z = 9.5; z >= 2.4; z -= 1.4) {
    for (const [x0, x1] of [[-2.2, -1], [1, 2.2]] as Array<[number, number]>) {
      const wood = fog(z, night ? [INK.slate, INK.panel, INK.panel] : [INK.dust, INK.slate, INK.slate]);
      const inner = x0 < 0 ? x1 : x0;
      // Stilts, then the house on them: its end wall, and the long wall along the channel.
      c.pole(s, x0 + 0.12, z, 16, '|', INK.brass);
      c.pole(s, x1 - 0.12, z, 16, '|', INK.brass);
      c.pole(s, inner, z + 0.7, 16, '|', fog(z, [INK.brass, INK.plum, INK.slate]));
      c.side(s, inner, z, z + 0.8, 16, 38, ' ', INK.panel, darker(wood));
      c.courses(s, inner, inner, z, z + 0.8, 16, 38, 5, '-', darker(darker(wood)));
      c.face(s, x0, x1, z, 16, 38, ' ', INK.panel, wood);
      c.courses(s, x0, x1, z, z, 16, 38, 5, '-', darker(wood));
      // A thatched roof, sage, overhanging.
      const [a, top] = c.p(x0 - 0.08, z, 38);
      const [b] = c.p(x1 + 0.08, z, 38);
      const peak = 10 / z;
      for (let y = 0; y < peak; y++) {
        const k = y / peak;
        for (let x = Math.round(a + ((b - a) / 2) * k); x <= Math.round(b - ((b - a) / 2) * k); x++) put(s, x, Math.round(top - y), y === 0 ? '"' : ' ', INK.sage, fog(z, [INK.sage, INK.teal, INK.slate]));
      }
      // The window on the channel, lit, and its light doubled in the water.
      const lit = night && hh(Math.round(z), x0 > 0 ? 1 : 0) > 0.25;
      const [wx, wy] = c.p(inner, z + 0.4, 28);
      put(s, Math.round(wx), Math.round(wy), lit ? ':' : ' ', INK.gold, lit ? INK.brass : INK.ink);
      if (lit) {
        const [qx, qy] = c.p(inner * 0.8, z + 0.4, -2);
        if (Math.sin(t * 2 + z) > -0.4) put(s, Math.round(qx), Math.round(qy), '~', INK.brass);
        if (written.on) light.add(Math.round(wx), Math.round(wy) + 1, 4, 0.35);
      }
    }
  }
  // Reed beds on the near banks: plain upright strokes, not a tangle.
  for (let i = 0; i < 30; i++) {
    const side = i % 2 ? 1 : -1;
    const z = 1.15 + (i >> 1) * 0.16;
    const X = side * (0.82 + grainAt(i, 7) * 0.5);
    const hgt = 9 + grainAt(i, 8) * 6;
    const [x0, y0] = c.p(X, z, 0);
    const [, y1] = c.p(X, z, hgt);
    for (let y = Math.round(y1); y <= Math.round(y0); y++) put(s, Math.round(x0 + Math.sin(t * 1.4 + i) * (y === Math.round(y1) ? 1 : 0)), y, y === Math.round(y1) ? ',' : '|', y === Math.round(y1) ? INK.brass : INK.sage);
  }
}

/** A ring of standing stones pressed with ash-names; at the Great Kiln, the kiln in the middle of it. */
export function kilnRing(s: Screen, c: Cam, t: number, great: boolean): void {
  const cx = -0.4;
  const cz = 4.6;
  const stones: Array<[number, number]> = [];
  for (let i = 0; i < 11; i++) {
    const a = (i / 11) * Math.PI * 2 + 0.2;
    stones.push([cx + Math.cos(a) * 1.7, cz + Math.sin(a) * 1.4]);
  }
  stones.sort((a, b) => b[1] - a[1]);
  const drawStone = ([x, z]: [number, number], i: number): void => {
    const hgt = 26 + (i % 3) * 7;
    const col = fog(z, [INK.dust, INK.slate, INK.panel]);
    c.face(s, x - 0.12, x + 0.12, z, 0, hgt, ' ', INK.ink, col);
    c.side(s, x + 0.12, z, z + 0.15, 0, hgt, ' ', INK.ink, darker(col));
    const [tx, ty] = c.p(x, z, hgt - 5);
    for (let r = 0; r < hgt / z - 3; r += 2) put(s, Math.round(tx), Math.round(ty + r), toScript('ash'[r % 3]), INK.ink, col);
  };
  stones.filter((st) => st[1] > cz).forEach(drawStone);
  const [kx, ky] = c.p(cx, cz, 0);
  if (great) {
    const R = 70 / cz;
    for (let r = 0; r < R; r++) {
      const half = Math.sqrt(Math.max(0, R * R - (R - r) ** 2)) * 1.4;
      for (let k = -half; k <= half; k++) put(s, Math.round(kx + k), Math.round(ky - R + r), (Math.round(k) * 3 + r * 2) % 7 === 0 ? '_' : ' ', INK.plum, (Math.round(k) + r) % 5 ? INK.plum : INK.rose);
    }
    fire(s, Math.round(kx), Math.round(ky) - 1, Math.round(R * 0.6), t, 1.2);
    fire(s, Math.round(kx), Math.round(ky - R), 6, t, 1.3);
  } else {
    fire(s, Math.round(kx), Math.round(ky), 8, t, 1);
  }
  stones.filter((st) => st[1] <= cz).forEach(drawStone);
}

/** The Watchtower: a stone tower on the left, slits lit, the beacon burning on top. */
export function watchtower(s: Screen, c: Cam, t: number, night: boolean): void {
  const z = 3.6;
  const stone = night ? INK.slate : INK.dust;
  c.side(s, -1.1, z, z + 0.6, 0, 82, ' ', INK.panel, darker(stone));
  c.face(s, -1.7, -1.1, z, 0, 82, ' ', INK.panel, stone);
  c.courses(s, -1.7, -1.1, z, z, 0, 82, 8, '_', darker(stone));
  c.courses(s, -1.1, -1.1, z, z + 0.6, 0, 82, 8, '_', INK.panel);
  for (let h = 20; h < 76; h += 18) {
    const [x, y] = c.p(-1.4, z, h);
    put(s, Math.round(x), Math.round(y), ':', night ? INK.gold : INK.ink, INK.ink);
  }
  // Crenels, and the beacon.
  for (let k = 0; k < 4; k++) c.face(s, -1.7 + k * 0.17, -1.62 + k * 0.17, z, 82, 88, ' ', INK.panel, stone);
  const [bx, by] = c.p(-1.4, z, 86);
  fire(s, Math.round(bx), Math.round(by), 8, t, 1.2);
}

/** Cinder's camp: the fire, ragged shelters round it, and the Nameburnt sitting close. */
export function cinder(s: Screen, c: Cam, t: number): void {
  const cx = -0.5;
  const cz = 3.6;
  const around: Array<[number, number, string]> = [];
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2 + 0.3;
    around.push([cx + Math.cos(a) * 1.3, cz + Math.sin(a) * 1.1, i % 3 === 0 ? 'tent' : 'body']);
  }
  around.sort((a, b) => b[1] - a[1]);
  const draw = ([x, z, kind]: [number, number, string]): void => {
    if (kind === 'tent') {
      const hgt = 30;
      const rows = hgt / z;
      const [, base] = c.p(x, z, 0);
      const [cx2] = c.p(x, z, 0);
      for (let r = 0; r < rows; r++) {
        const w = ((0.32 * 80) / z) * (r / rows);
        for (let k = -w; k <= w; k++) put(s, Math.round(cx2 + k), Math.round(base - rows + r), k <= -w + 1 ? '/' : k >= w - 1 ? '\\' : (Math.round(k) + r) % 4 === 0 ? '.' : ' ', INK.dust, fog(z, [INK.panel, INK.panel, INK.ink]));
      }
    } else {
      c.face(s, x - 0.07, x + 0.07, z, 0, 18, ' ', INK.ink, INK.ink);
      const [hx, hy] = c.p(x, z, 22);
      put(s, Math.round(hx), Math.round(hy), 'o', INK.ink, INK.ink);
      put(s, Math.round(hx), Math.round(hy) + 1, '.', INK.ember);
    }
  };
  around.filter((a) => a[1] > cz).forEach(draw);
  const [fx, fy] = c.p(cx, cz, 0);
  fire(s, Math.round(fx), Math.round(fy), 8, t, 1.6);
  around.filter((a) => a[1] <= cz).forEach(draw);
}

/** The Brine-Houses: tanks of green water going back in rows, an elder sitting still in each. */
export function brine(s: Screen, c: Cam, t: number): void {
  for (let z = 8.4; z >= 2.3; z -= 1.2) {
    for (const x0 of [-1.9, 0.8]) {
      const x1 = x0 + 0.7;
      const glass = fog(z, [INK.teal, INK.sage, INK.slate]);
      c.side(s, x0 < 0 ? x1 : x0, z, z + 0.6, 0, 36, ' ', INK.teal, darker(glass));
      c.face(s, x0, x1, z, 0, 36, ' ', INK.frost, glass);
      c.courses(s, x0, x1, z, z, 0, 36, 34, '~', INK.frost);
      const [ex, ey] = c.p((x0 + x1) / 2, z, 20);
      put(s, Math.round(ex), Math.round(ey), 'o', INK.bone, glass);
      for (let r = 1; r < 9 / z; r++) put(s, Math.round(ex), Math.round(ey) + r, ' ', INK.sage, darker(glass));
      const [bx, by] = c.p(x0 + 0.15, z, 28 + Math.sin(t + z) * 3);
      put(s, Math.round(bx), Math.round(by), 'o', INK.frost);
    }
  }
}

/** Saltmere: salt heaped in cones along the pans, and the wind-pump turning. */
export function saltmere(s: Screen, c: Cam, t: number): void {
  for (let z = 8; z >= 2.4; z -= 1.1) {
    for (const x of [-2, -1.2, 1.1]) {
      const rows = 14 / z;
      const [cx, base] = c.p(x, z, 0);
      for (let r = 0; r < rows; r++) {
        const w = ((0.25 * 80) / z) * (r / rows);
        for (let k = -w; k <= w; k++) put(s, Math.round(cx + k), Math.round(base - rows + r), k <= -w + 1 ? '/' : k >= w - 1 ? '\\' : ' ', INK.dust, fog(z, [INK.paper, INK.bone, INK.dust]));
      }
    }
  }
  const z = 3.2;
  c.pole(s, -0.6, z, 66, '|', INK.brass, undefined, 2);
  const [px, py] = c.p(-0.6, z, 66);
  for (let k = 0; k < 4; k++) {
    const a = t * 2 + (k * Math.PI) / 2;
    for (let r = 1; r < 8; r++) put(s, Math.round(px + Math.cos(a) * r * 1.7), Math.round(py + Math.sin(a) * r), '*', INK.bone);
  }
}

/** The Mother Pane: one tree of glass far bigger than the rest, faces in its facets, the orchard around it. */
export function motherPane(s: Screen, c: Cam, t: number): void {
  const tree = (x: number, z: number, hgt: number, big: boolean): void => {
    const [cx, base] = c.p(x, z, 0);
    const top = base - hgt / z;
    const crown = (hgt * 0.72) / z;
    const glass: [number, number, number] = big ? [INK.lilac, INK.lilac, INK.lilac] : [INK.lilac, INK.plum, INK.panel];
    for (let r = 0; r < crown; r++) {
      const w = ((hgt * 0.5) / z) * (r / crown) * 1.4;
      for (let k = -w; k <= w; k++) {
        const g = Math.sin(t * 1.3 + k * 0.7 + r) > 0.93;
        const facet = (Math.round(k) + r * 2) % 7 === 0;
        put(s, Math.round(cx + k), Math.round(top + r), k <= -w + 1 ? '/' : k >= w - 1 ? '\\' : g ? '*' : big && (Math.round(k) * 3 + r) % 11 === 0 ? 'o' : facet ? '.' : ' ', g ? INK.paper : INK.frost, Math.round(k) % 3 === 0 ? fog(z, [INK.frost, INK.lilac, INK.plum]) : fog(z, glass));
      }
    }
    const tw = Math.max(1, Math.round(6 / z));
    for (let y = Math.round(top + crown); y <= base; y++) for (let k = -tw; k <= tw; k++) put(s, Math.round(cx + k), y, k === -tw ? '|' : ' ', INK.lilac, fog(z, [INK.plum, INK.panel, INK.panel]));
  };
  for (let z = 10; z >= 3.6; z -= 1.6) for (const x of [-2.6, -1.6, 1.3, 2.3]) tree(x, z, 56, false);
  tree(-0.5, 5.2, 104, true);
  for (const x of [-2, 1.5]) tree(x, 2.6, 46, false);
}

/** Quire: the glass arcade over the canal, census pages on every wall, the water going back under it. */
export function quire(s: Screen, t: number, night: boolean, drowned = false): void {
  const r = new Room(74, 18, 1.4, drowned ? -0.45 : -1, 1.6, 9);
  r.paint(s, (h, x, y) => {
    if (drowned && h.surf === 'ceil' && grainAt(Math.floor(h.Z * 2), Math.floor(h.X * 3 + 4)) < 0.45) return [' ', INK.frost, night ? INK.ink : INK.frost];
    if (h.surf === 'floor') {
      const g = Math.sin(h.X * 6 + h.Z * 4 + t);
      return [g > 0.85 ? '~' : ' ', INK.frost, shade(h.Z, [INK.lilac, INK.plum, INK.panel])];
    }
    if (h.surf === 'ceil') {
      const rib = (h.Z * 1.4) % 1 < 0.1 || (h.X * 3) % 1 < 0.06;
      return [rib ? '_' : ' ', INK.frost, rib ? INK.slate : night ? INK.ink : INK.frost];
    }
    if (h.surf === 'far') return [' ', INK.dust, night ? INK.panel : INK.bone];
    if (h.Y < -0.55) return [' ', INK.slate, INK.slate];
    const line = ((h.Y + 1) * 6) % 1 < 0.45;
    const words = 'name born died entered name born died ';
    return [line ? toScript(words[(x + y * 7) % words.length]) : ' ', shade(h.Z, [INK.dust, INK.slate, INK.panel]), shade(h.Z, night ? [INK.dust, INK.slate, INK.panel] : [INK.bone, INK.dust, INK.slate])];
  });
  if (drowned) {
    for (let i = 0; i < 10; i++) {
      const z = 1.4 + grainAt(i, 31) * 6;
      const X = -1.2 + ((grainAt(i, 32) * 2.4 + t * 0.05 * (1 + grainAt(i, 33))) % 2.4);
      const [lx, ly] = r.proj(X, -0.45, z);
      if (ly < 39) {
        s.set(Math.round(lx), Math.round(ly), '=', INK.bone);
        for (let k = 1; k < 4; k++) s.set(Math.round(lx) - k, Math.round(ly), '~', k === 1 ? INK.dust : INK.slate);
      }
    }
  }
  if (written.on) light.add(74, 30, 30, 0.4);
  void inscribe;
}

/** The Ever-Bell in its frame on the crown: bigger than a house, every name in the river cut round it. */
export function everbell(s: Screen, c: Cam, t: number): void {
  const z = 4.2;
  c.pole(s, -1.5, z, 94, '|', INK.brass, INK.brass, 10);
  c.pole(s, 0.8, z, 94, '|', INK.brass, INK.brass, 10);
  c.face(s, -1.55, 0.95, z, 90, 96, '=', INK.gold, INK.brass);
  const swing = Math.sin(t * 0.6) * 1.2;
  const [bx, btop] = c.p(-0.3, z, 88);
  const [, bbot] = c.p(-0.3, z, 20);
  for (let y = Math.round(btop); y <= bbot; y++) {
    const k = (y - btop) / Math.max(1, bbot - btop);
    const half = 4 + k * k * 12;
    const cx = bx + swing * k;
    for (let x = -half; x <= half; x++) put(s, Math.round(cx + x), y, ' ', INK.gold, Math.abs(x) > half - 1.5 ? INK.ember : x < -half + 3 ? INK.gold : INK.brass);
  }
  const [ix, iy] = c.p(-0.3, z, 50);
  const words = 'every name in the river ';
  for (let i = 0; i < 2; i++) for (let k = 0; k < 16; k++) put(s, Math.round(ix - 8 + k + swing * 0.5), Math.round(iy) + i * 2, toScript(words[(k + i * 5) % words.length]), INK.ink);
}

/** The Shoal: what is left of the crown after the Flood, rocks going back into the sea. */
export function shoal(s: Screen, c: Cam): void {
  for (let z = 8; z >= 2.4; z -= 1.1) {
    for (const x of [-2, -1, 0.7, 1.7]) {
      const w = 0.3 + hh(Math.round(z * 3), Math.round(x * 3)) * 0.4;
      const [cx, base] = c.p(x, z, 0);
      const rows = (12 + hh(Math.round(x), Math.round(z)) * 14) / z;
      const span = (w * 40) / z;
      for (let k = -span; k <= span; k++) {
        const hgt = Math.round(Math.sqrt(Math.max(0, 1 - (k / span) ** 2)) * rows);
        for (let r = 0; r <= hgt; r++) put(s, Math.round(cx + k), Math.round(base - r), r === hgt ? '_' : r === 0 ? '~' : ' ', r === 0 ? INK.frost : INK.sage, fog(z, [INK.sage, INK.slate, INK.panel]));
      }
    }
  }
}

/** The Still: neat cottages down both sides of a calm street; window boxes; nobody visiting anybody. */
export function still(s: Screen, c: Cam, t: number, night = false): void {
  for (let z = 10; z >= 3.4; z -= 1.3) {
    for (const [x0, x1] of [[-2, -0.8], [0.8, 2]] as Array<[number, number]>) {
      c.house(s, x0, x1, z, z + 1, 34, night ? NIGHT_WALL : DAY_WALL, INK.rose, (k) => (k % 4 === 1 ? ':' : null), night);
      const [fx, fy] = c.p(x0 < 0 ? x1 : x0, z + 0.3, 12);
      put(s, Math.round(fx), Math.round(fy), '*', [INK.rose, INK.gold][Math.round(z) % 2]);
    }
  }
  void t;
}

/** Drowned Vell: the roofs of the houses Sera walked past, in rows going back, lamp posts standing up out of the water. */
export function drownedStreets(s: Screen, c: Cam, t: number, night: boolean): void {
  for (let z = 9; z >= 2.2; z -= 1.15) {
    for (const [x0, x1] of [[-2.2, -0.8], [0.8, 2.2]] as Array<[number, number]>) {
      const rise = 8 + hh(Math.round(z * 2), x0 > 0 ? 1 : 0) * 14;
      const [a, base] = c.p(x0, z, 0);
      const [b] = c.p(x1, z, 0);
      const rows = rise / z;
      for (let r = 0; r < rows; r++) {
        const k = r / rows;
        for (let x = Math.round(a + ((b - a) / 2) * (1 - k)); x <= Math.round(b - ((b - a) / 2) * (1 - k)); x++) put(s, x, Math.round(base - rows + r), r === 0 ? '^' : ' ', INK.dust, fog(z, night ? [INK.slate, INK.panel, INK.panel] : [INK.dust, INK.slate, INK.slate]));
      }
    }
    c.pole(s, -0.5, z, 36, '|', INK.brass);
    const [lx, ly] = c.p(-0.5, z, 36);
    put(s, Math.round(lx), Math.round(ly), 'o', night && z < 5 ? INK.gold : INK.slate);
  }
  for (let i = 0; i < 8; i++) {
    const [x, y] = c.p(-1.5 + grainAt(i, 4) * 3, 2.3 + grainAt(i, 5) * 4, 0);
    put(s, Math.round(x + Math.sin(t * 0.8 + i)), Math.round(y), '~', INK.frost);
  }
}
