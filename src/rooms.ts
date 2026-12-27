import { COLS, INK, ROWS, Screen, grainAt, toScript } from './render';
import { light, written } from './written';
import { weather } from './weather';

/**
 * Rooms in depth. A room is a box seen from one end: floor, two walls, a ceiling and a far wall,
 * all going back to one vanishing point. For every cell of the picture the renderer works out which
 * surface the eye meets there and where on it (across, up, and how far), so boards, panels, beams,
 * shelves, and even the names papered on a wall are laid on the room itself and run back into it.
 * Furniture is placed at real depths with proj().
 */

export type Surf = 'floor' | 'ceil' | 'left' | 'right' | 'far';
export interface Hit {
  surf: Surf;
  /** Across (negative left), up (0 at eye level), and how far, in the room's units. */
  X: number;
  Y: number;
  Z: number;
}

const rooms = new Map<string, Hit[]>();

export class Room {
  constructor(
    public vx = 74,
    public vy = 17,
    public w = 1.3,
    public floor = -1,
    public ceil = 1.4,
    public far = 6,
    public sx = 56,
    public sy = 20,
  ) {}

  proj(X: number, Y: number, Z: number): [number, number] {
    return [this.vx + (X * this.sx) / Z, this.vy - (Y * this.sy) / Z];
  }

  hit(x: number, y: number): Hit {
    const dx = x + 0.5 - this.vx;
    const dy = y + 0.5 - this.vy;
    let Z = Infinity;
    let surf: Surf = 'far';
    if (dy > 0) {
      const z = (-this.floor * this.sy) / dy;
      if (z < Z) {
        Z = z;
        surf = 'floor';
      }
    } else if (dy < 0) {
      const z = (this.ceil * this.sy) / -dy;
      if (z < Z) {
        Z = z;
        surf = 'ceil';
      }
    }
    if (dx !== 0) {
      const z = (this.w * this.sx) / Math.abs(dx);
      if (z < Z) {
        Z = z;
        surf = dx < 0 ? 'left' : 'right';
      }
    }
    if (Z > this.far) {
      Z = this.far;
      surf = 'far';
    }
    return { surf, X: (dx * Z) / this.sx, Y: (-dy * Z) / this.sy, Z };
  }

  /** What every cell of the picture shows, for a room of these measures: a room does not move, so it is worked out once. */
  private hits(): Hit[] {
    const key = `${this.vx} ${this.vy} ${this.w} ${this.floor} ${this.ceil} ${this.far} ${this.sx} ${this.sy}`;
    let all = rooms.get(key);
    if (!all) {
      all = [];
      for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) all.push(this.hit(x, y));
      rooms.set(key, all);
    }
    return all;
  }

  /** Paint every cell of the battle area through a look-up from the surface it shows. */
  paint(s: Screen, look: (h: Hit, x: number, y: number) => [string, number, number] | null, y0 = 3, y1 = 39): void {
    const hits = this.hits();
    for (let y = y0; y < y1; y++) {
      for (let x = 0; x < COLS; x++) {
        const c = look(hits[y * COLS + x], x, y);
        if (c) s.set(x, y, c[0], c[1], c[2]);
      }
    }
  }

  /** A flat quad given by four corners in the room (x, y, z), filled. */
  quad(s: Screen, pts: Array<[number, number, number]>, ch: string, fg: number, bg: number): void {
    const sp = pts.map(([X, Y, Z]) => this.proj(X, Y, Z));
    fillPoly(s, sp, ch, fg, bg);
  }
}

/** Darker with distance: three steps along a ramp of inks. */
export function shade(Z: number, ramp: [number, number, number]): number {
  return Z < 2 ? ramp[0] : Z < 3.6 ? ramp[1] : ramp[2];
}

export function fillPoly(s: Screen, pts: Array<[number, number]>, ch: string, fg: number, bg: number): void {
  const ys = pts.map((p) => p[1]);
  const y0 = Math.max(3, Math.ceil(Math.min(...ys)));
  const y1 = Math.min(38, Math.floor(Math.max(...ys)));
  for (let y = y0; y <= y1; y++) {
    const xs: number[] = [];
    for (let i = 0; i < pts.length; i++) {
      const [ax, ay] = pts[i];
      const [bx, by] = pts[(i + 1) % pts.length];
      if ((ay <= y && by > y) || (by <= y && ay > y)) xs.push(ax + ((y - ay) / (by - ay)) * (bx - ax));
    }
    xs.sort((a, b) => a - b);
    for (let k = 0; k + 1 < xs.length; k += 2) for (let x = Math.ceil(xs[k]); x <= Math.floor(xs[k + 1]); x++) if (x >= 0 && x < COLS) s.set(x, y, ch, fg, bg);
  }
}

const frac = (v: number): number => v - Math.floor(v);

/** Black water standing in a room, with rings and a little light lying in it. */
function waterLook(h: Hit, t: number): [string, number, number] {
  const ring = Math.sin(h.X * 9 + h.Z * 5 + t * 1.3) * Math.sin(h.Z * 3 - t * 0.7);
  return [ring > 0.82 ? '~' : ' ', h.Z < 2.5 ? INK.slate : INK.panel, INK.ink];
}

// ------------------------------------------------------------------ the rooms

/** The Lamplighters' Hall, water to the knee: lamp hooks down both walls, a long table, the tall doors. */
export function drawHall(s: Screen, t: number, flooded: number): void {
  const r = new Room(74, 17, 1.35, -1, 1.5, 6);
  const water = -1 + flooded;
  r.paint(s, (h) => {
    if (h.surf === 'floor') return waterLook(h, t);
    if (h.surf === 'ceil') return [frac(h.Z * 1.25) < 0.12 ? '=' : ' ', INK.brass, frac(h.Z * 1.25) < 0.12 ? shade(h.Z, [INK.plum, INK.panel, INK.ink]) : INK.ink];
    if (h.surf === 'far') {
      const door = Math.abs(h.X) < 0.38 && h.Y < 0.95;
      if (door) return [Math.abs(h.X) > 0.34 || h.Y > 0.9 ? '|' : ' ', INK.brass, Math.abs(h.X) < 0.05 ? INK.slate : INK.panel];
      return [' ', INK.slate, INK.panel];
    }
    // Wood panelling: a rail at waist height, panels every few feet, water at the foot.
    if (h.Y < water) return waterLook(h, t);
    const panel = frac(h.Z * 1.6) < 0.06;
    const rail = Math.abs(h.Y + 0.1) < 0.04;
    return [panel ? '|' : rail ? '_' : ' ', shade(h.Z, [INK.dust, INK.slate, INK.panel]), shade(h.Z, [INK.plum, INK.panel, INK.ink])];
  });
  // The long table down the middle, half in the water.
  r.quad(s, [[-0.35, -0.4, 1.25], [0.35, -0.4, 1.25], [0.35, -0.4, 4.8], [-0.35, -0.4, 4.8]], '=', INK.brass, INK.plum);
  r.quad(s, [[-0.35, -0.4, 1.25], [0.35, -0.4, 1.25], [0.35, -0.48, 1.25], [-0.35, -0.48, 1.25]], '_', INK.brass, INK.panel);
  for (const z of [1.3, 2.6, 3.8, 4.7]) for (const xx of [-0.31, 0.31]) {
    const [lx, ly] = r.proj(xx, -0.42, z);
    const [, ly2] = r.proj(xx, water, z);
    for (let y = Math.round(ly) + 1; y <= ly2; y++) s.set(Math.round(lx), y, '|', INK.brass);
  }
  // Lamp hooks down both walls, a lamp on each; nearly all of them out.
  for (let z = 1.3; z < 6; z += 0.75) {
    for (const side of [-1, 1]) {
      const [x, y] = r.proj(side * 1.3, 0.55, z);
      const lit = Math.round(z * 4) % 7 === 0;
      s.set(Math.round(x), Math.round(y), 'J', INK.brass);
      s.set(Math.round(x), Math.round(y) + 1, 'o', lit ? (Math.sin(t * 7 + z) > -0.5 ? INK.gold : INK.ember) : INK.slate);
      if (lit && written.on) light.add(Math.round(x), Math.round(y) + 2, 8, 0.6);
    }
  }
  // Chairs adrift.
  for (const [cx, cz] of [[-0.8, 2.2], [0.7, 3.6], [-0.5, 5]] as Array<[number, number]>) {
    const [x, y] = r.proj(cx, water, cz);
    s.set(Math.round(x), Math.round(y) - 1, 'h', INK.dust);
  }
}

/** Inside the Clock Tower: gears on the walls, the back of the great dial, the bell overhead. */
export function drawClockRoom(s: Screen, t: number): void {
  const r = new Room(74, 18, 1.3, -1, 1.6, 5.5);
  r.paint(s, (h) => {
    if (h.surf === 'floor') return [frac(h.X * 5) < 0.08 ? '|' : frac(h.Z * 2) < 0.05 ? '_' : ' ', shade(h.Z, [INK.brass, INK.dust, INK.slate]), shade(h.Z, [INK.plum, INK.panel, INK.ink])];
    if (h.surf === 'ceil') return [frac(h.X * 2.5) < 0.1 ? '|' : ' ', INK.slate, INK.ink];
    if (h.surf === 'far') return [' ', INK.slate, INK.panel];
    const course = Math.floor(h.Y * 6);
    const joint = frac(h.Y * 6) < 0.12 || frac(h.Z * 3 + (course % 2) * 0.5) < 0.06;
    return [joint ? '_' : ' ', shade(h.Z, [INK.dust, INK.slate, INK.panel]), shade(h.Z, [INK.slate, INK.panel, INK.ink])];
  });
  // The back of the great dial on the far wall, numerals mirrored, hands stopped at the hour.
  const [dx, dy] = r.proj(0, 0.35, 5.5);
  const rad = 7;
  for (let a = 0; a < 64; a++) {
    const th = (a / 64) * Math.PI * 2;
    s.set(Math.round(dx + Math.cos(th) * rad * 1.7), Math.round(dy + Math.sin(th) * rad), 'o', INK.bone);
  }
  for (let k = 0; k < 12; k++) {
    const th = (k / 12) * Math.PI * 2;
    s.set(Math.round(dx - Math.cos(th) * rad * 1.35), Math.round(dy + Math.sin(th) * rad * 0.78), 'XIIVXIIVXIIV'[k], INK.dust);
  }
  for (let i = 1; i < 5; i++) s.set(Math.round(dx), Math.round(dy) - i, '|', INK.bone);
  for (let i = 1; i < 4; i++) s.set(Math.round(dx) - i, Math.round(dy) + Math.round(i * 0.4), '-', INK.bone);
  // Gears turning on both walls, seen edge-on as they go back.
  for (const [side, z, y, rr, sp] of [[-1, 1.9, 0.2, 0.5, 0.2], [-1, 3.6, 0.6, 0.35, -0.3], [1, 2.6, 0.1, 0.55, -0.15], [1, 4.4, 0.7, 0.3, 0.35]] as Array<[number, number, number, number, number]>) {
    const [gx, gy] = r.proj(side * 1.28, y, z);
    const rx = (rr * r.sx * 0.32) / z;
    const ry = (rr * r.sy) / z;
    for (let k = 0; k < 18; k++) {
      const th = (k / 18) * Math.PI * 2 + t * sp;
      s.set(Math.round(gx + Math.cos(th) * rx), Math.round(gy + Math.sin(th) * ry), k % 2 ? '#' : 'o', INK.brass);
    }
  }
  // The great bell, hanging in the middle of the room.
  const [bx, btop] = r.proj(0, 1.55, 3);
  const [, bbot] = r.proj(0, 0.5, 3);
  for (let y = Math.round(btop); y <= bbot; y++) {
    const k = (y - btop) / Math.max(1, bbot - btop);
    const half = 1 + k * k * 7;
    for (let c = -half; c <= half; c++) s.set(Math.round(bx + c), y, ' ', INK.gold, Math.abs(c) > half - 1 ? INK.ember : INK.brass);
  }
  const swing = Math.sin(t * 1.2) * 3;
  for (let i = 1; i < 4; i++) s.set(Math.round(bx + swing * (i / 3)), Math.round(bbot) + i, i === 3 ? 'o' : '|', INK.brass);
}

/** Inside the Tollhouse: every wall papered with names paid as fares, read nearer, script farther. */
export function drawTollRoom(s: Screen, t: number): void {
  const r = new Room(74, 17, 1.25, -1, 1.3, 5);
  const fares = 'MARREN HASK ORIEL TOLLY QUILL SEDGE BRANNOCH LISLE CORD VANE HARROW CRANE FERROW ASH ';
  r.paint(s, (h, x) => {
    if (h.surf === 'floor') {
      const gap = frac(h.X * 4) < 0.07;
      if (gap) return [Math.sin(t * 2 + h.Z * 4) > 0.6 ? '~' : ' ', INK.teal, INK.ink];
      return [frac(h.Z * 1.5) < 0.04 ? '_' : ' ', INK.brass, shade(h.Z, [INK.plum, INK.panel, INK.ink])];
    }
    if (h.surf === 'ceil') return [' ', INK.slate, INK.ink];
    if (h.surf === 'far') return [frac(h.Y * 4) < 0.25 ? '_' : ' ', INK.dust, INK.panel];
    // The names, in rows down the wall; you can read the near ones, the far ones are still script.
    const row = Math.floor((h.Y + 1) * 4.5);
    if (frac((h.Y + 1) * 4.5) < 0.3) return [' ', INK.slate, shade(h.Z, [INK.slate, INK.panel, INK.ink])];
    const col = x + row * 13;
    const ch = fares[((col % fares.length) + fares.length) % fares.length];
    const near = h.Z < 2.6;
    return [near ? ch : toScript(ch.toLowerCase()), shade(h.Z, [INK.bone, INK.dust, INK.slate]), shade(h.Z, [INK.slate, INK.panel, INK.ink])];
  });
  // The stilts come up through the floor as posts.
  for (const [px, pz] of [[-0.85, 1.9], [0.85, 1.9], [-0.85, 3.8], [0.85, 3.8]] as Array<[number, number]>) {
    const [x0, ytop] = r.proj(px, 1.3, pz);
    const [, ybot] = r.proj(px, -1, pz);
    const w = Math.max(1, Math.round(3 / pz));
    for (let y = Math.round(ytop); y <= ybot; y++) for (let c = 0; c < w; c++) s.set(Math.round(x0) + c, y, c === 0 ? '|' : ' ', INK.brass, INK.plum);
  }
  // The toll desk at the far end, the fare book open, a lamp lit on it.
  r.quad(s, [[-0.5, -0.4, 4.2], [0.5, -0.4, 4.2], [0.5, -0.4, 4.8], [-0.5, -0.4, 4.8]], '=', INK.brass, INK.plum);
  r.quad(s, [[-0.5, -0.4, 4.2], [0.5, -0.4, 4.2], [0.5, -1, 4.2], [-0.5, -1, 4.2]], ' ', INK.brass, INK.plum);
  const [lx, ly] = r.proj(0.3, -0.3, 4.4);
  s.set(Math.round(lx), Math.round(ly), 'o', Math.sin(t * 6) > -0.5 ? INK.gold : INK.ember, INK.brass);
  if (written.on) light.add(Math.round(lx), Math.round(ly) + 2, 10, 0.7);
  const [bx, by] = r.proj(-0.15, -0.38, 4.4);
  s.set(Math.round(bx), Math.round(by), '[', INK.bone);
  s.set(Math.round(bx) + 1, Math.round(by), ']', INK.bone);
}

/** The Lantern Room in Quire: Sera's lamp in a brass soot-collector at the far end, the glass cell. */
export function drawLanternRoom(s: Screen, t: number): void {
  const r = new Room(74, 18, 1.3, -1, 1.5, 5);
  r.paint(s, (h) => {
    if (h.surf === 'floor') return [frac(h.X * 2.5) < 0.06 || frac(h.Z * 1.5) < 0.05 ? '+' : ' ', shade(h.Z, [INK.slate, INK.panel, INK.panel]), INK.ink];
    if (h.surf === 'ceil') return [frac(h.X * 3) < 0.1 ? '=' : ' ', INK.brass, INK.ink];
    if (h.surf === 'far') return [' ', INK.slate, INK.panel];
    if (h.surf === 'left' && h.Z > 1.4 && h.Z < 3.6) {
      // The glass cell: bars of glass, and frost on them.
      const bar = frac(h.Z * 6) < 0.18;
      return [bar ? '|' : grainAt(Math.round(h.Z * 30), Math.round(h.Y * 20)) < 0.05 ? '*' : ' ', INK.frost, bar ? INK.slate : INK.ink];
    }
    return [frac(h.Y * 4) < 0.1 ? '_' : ' ', INK.panel, shade(h.Z, [INK.slate, INK.panel, INK.ink])];
  });
  // The soot-collector: a brass bell-jar on the far wall with the lamp burning inside it, pipes up.
  const [cx, cy] = r.proj(0, -0.1, 4.6);
  for (let y = -8; y <= 4; y++) {
    const half = y < -5 ? 2 : 5 + Math.min(0, y) * 0.2;
    for (let c = -half; c <= half; c++) s.set(Math.round(cx + c), Math.round(cy + y), Math.abs(c) > half - 1 ? '|' : ' ', INK.gold, INK.brass);
  }
  for (let y = 3; y < Math.round(cy) - 8; y++) s.set(Math.round(cx), y, '|', INK.brass);
  s.set(Math.round(cx), Math.round(cy), 'o', Math.sin(t * 8) > -0.4 ? INK.gold : INK.ember, INK.ember);
  s.set(Math.round(cx) - 1, Math.round(cy) - 1, '^', INK.gold, INK.brass);
  if (written.on) light.add(Math.round(cx), Math.round(cy) + 2, 22, 0.9);
}

/** The Stacks: shelves floor to ceiling down both sides, a ladder, pages adrift, a tall window. */
export function drawStacksRoom(s: Screen, t: number, seed: number): void {
  const r = new Room(74, 17, 1.2, -1, 1.7, 7);
  const spines = [INK.rose, INK.teal, INK.plum, INK.dust, INK.brass, INK.sage, INK.lilac];
  r.paint(s, (h) => {
    if (h.surf === 'floor') return [frac(h.X * 3) < 0.07 ? '|' : ' ', shade(h.Z, [INK.brass, INK.dust, INK.slate]), shade(h.Z, [INK.plum, INK.panel, INK.ink])];
    if (h.surf === 'ceil') return [frac(h.Z * 1.2) < 0.1 ? '=' : ' ', INK.slate, INK.ink];
    if (h.surf === 'far') {
      const win = Math.abs(h.X) < 0.4 && h.Y > -0.4 && h.Y < 1.3;
      return win ? [frac(h.X * 5) < 0.12 ? '|' : ' ', INK.slate, weather.flash > 0.5 ? INK.lilac : INK.frost] : [' ', INK.slate, INK.panel];
    }
    // Shelves: a board every so often, and the spines of the books between, each its own colour.
    const shelf = frac((h.Y + 1) * 2.2);
    if (shelf < 0.12) return ['_', INK.brass, shade(h.Z, [INK.brass, INK.plum, INK.panel])];
    const book = Math.floor(h.Z * 14);
    const col = spines[Math.floor(grainAt(book, Math.floor((h.Y + 1) * 2.2) + seed) * spines.length)];
    const gap = grainAt(book * 3, Math.floor((h.Y + 1) * 2.2)) < 0.08;
    return [gap ? ' ' : '|', h.Z < 3.5 ? col : INK.slate, gap ? INK.ink : shade(h.Z, [INK.panel, INK.panel, INK.ink])];
  });
  // A ladder against the right-hand shelves.
  for (const dx of [0, 0.25]) {
    const [x0, y0] = r.proj(1.15, 1.6, 2.3 + dx);
    const [, y1] = r.proj(1.15, -1, 2.3 + dx);
    for (let y = Math.round(y0); y <= y1; y++) s.set(Math.round(x0), y, (y % 2 === 0 && dx === 0) ? '=' : '|', INK.brass);
  }
  // Pages adrift in the air.
  for (let i = 0; i < 12; i++) {
    const z = 1.4 + grainAt(i, seed) * 4.5;
    const X = (grainAt(i, 3) - 0.5) * 2;
    const Y = 1.4 - ((t * 0.15 + grainAt(i, 7)) % 1) * 2.4;
    const [x, y] = r.proj(X + Math.sin(t + i) * 0.1, Y, z);
    if (y >= 3 && y < 38) s.set(Math.round(x), Math.round(y), '=', z < 3 ? INK.bone : INK.dust);
  }
}
