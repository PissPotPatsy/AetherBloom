import { COLS, INK, ROWS, Screen, bayerAt, grainAt, toScript } from './render';
import { darker, hash3 } from './inks';
import { audio } from './audio';

/**
 * Weather: wind, rain, fog and storms. Each place sets a climate; within it the weather keeps moving,
 * a gust here, the rain thickening there, fog coming off the river. Everyone on the page answers it:
 * cloth and hair blow with the wind (see `env` in fine.ts), rain lands on heads and shoulders and runs,
 * and fog sits between the street and the people on it.
 */

export interface WeatherSet {
  /** Across the page: positive blows to the right. -1 to 1. */
  wind: number;
  rain: number;
  fog: number;
  storm?: boolean;
  /** Not here yet, or going: only the light of it, and the thunder a long way off. */
  far?: boolean;
  /**
   * What the air holds, where a place has its own: 'ash' on the wind (the Scattering Ring), or 'still', dust
   * hanging in air too still to move it (the Blank Parish). Otherwise the wind carries leaves and paper.
   */
  carry?: 'ash' | 'still';
}

export const PRESETS: Record<string, WeatherSet> = {
  clear: { wind: 0.08, rain: 0, fog: 0 },
  breeze: { wind: 0.35, rain: 0, fog: 0 },
  wind: { wind: 0.75, rain: 0, fog: 0.05 },
  mist: { wind: 0.12, rain: 0.08, fog: 0.42 },
  fog: { wind: 0.1, rain: 0, fog: 0.7 },
  rain: { wind: 0.3, rain: 0.6, fog: 0.12 },
  storm: { wind: 0.8, rain: 0.95, fog: 0.15, storm: true },
};

interface Drop {
  x: number;
  y: number;
  vy: number;
  far: boolean;
}

interface Splash {
  x: number;
  y: number;
  life: number;
}

interface Mote {
  x: number;
  y: number;
  vx: number;
  phase: number;
  ch: string;
  ink: number;
  life: number;
}

/** Smooth value noise, 0 to 1. */
/** One row of smooth noise across the page, a bank `step` cells wide, slid along by `drift` and `more`. */
function noiseRow(out: Float64Array, y: number, seed: number, step: number, drift: number, more = 0): void {
  const yi = Math.floor(y);
  const fy = y - yi;
  const sy = fy * fy * (3 - 2 * fy);
  let at = NaN;
  let a = 0;
  let across = 0;
  let down = 0;
  let both = 0;
  for (let i = 0; i < COLS; i++) {
    const x = (i + drift + more) / step;
    const xi = Math.floor(x);
    if (xi !== at) {
      // The four corners of the bank: the same for every cell inside it.
      at = xi;
      a = hash3(xi, yi, seed);
      const b = hash3(xi + 1, yi, seed);
      const c = hash3(xi, yi + 1, seed);
      across = b - a;
      down = (c - a) * sy;
      both = a - b - c + hash3(xi + 1, yi + 1, seed);
    }
    const fx = x - xi;
    const sx = fx * fx * (3 - 2 * fx);
    out[i] = a + across * sx + down + both * sx * sy;
  }
}
const BANKS = new Float64Array(COLS);
const WISPS = new Float64Array(COLS);

class Weather {
  wind = 0;
  rain = 0;
  fog = 0;
  storm = false;
  /** Lightning, 1 at the strike and falling away. */
  flash = 0;
  boltX = 80;
  /** How near it was: 1 overhead, 0.6 over the hill, 0.2 only the light of it. */
  near = 1;
  private base: WeatherSet = PRESETS.clear;
  private target: WeatherSet = PRESETS.clear;
  private clock = 0;
  private next = 6;
  private t = 0;
  forced: WeatherSet | null = null;
  private drops: Drop[] = [];
  private splashes: Splash[] = [];
  private motes: Mote[] = [];
  /** Figures on the page this frame, so rain can land on them. */
  private figures: Array<{ x: number; y: number; w: number }> = [];

  /** Set where we are. With `snap`, the weather is already there instead of rolling in. */
  climate(c: WeatherSet, snap = false): void {
    const set = this.forced ?? c;
    const same = set.wind === this.base.wind && set.rain === this.base.rain && set.fog === this.base.fog && !!set.storm === !!this.base.storm && !!set.far === !!this.base.far && set.carry === this.base.carry;
    if (same && !snap) return;
    this.base = set;
    this.target = set;
    this.storm = !!set.storm;
    this.next = 4 + Math.random() * 4;
    if (snap) {
      this.wind = set.wind;
      this.rain = set.rain;
      this.fog = set.fog;
      // Arriving somewhere dry and still: nothing blows in after them from the last place.
      if (set.rain <= 0) {
        this.drops.length = 0;
        this.splashes.length = 0;
      }
      if (!set.storm) this.flash = 0;
    }
  }

  /** One stroke of lightning, from overhead (0) to the edge of hearing (1). `heard` false: whoever asked has a sound of their own for it. */
  bolt(d: number, heard = true): void {
    this.flash = 1;
    this.boltX = 10 + Math.random() * (COLS - 20);
    // The light first, and then however far off it was.
    this.near = d < 0.2 ? 1 : d < 0.6 ? 0.6 : 0.2;
    if (!heard) return;
    if (d < 0.2) audio.thunder('near', 0.12);
    else if (d < 0.6) audio.thunder('mid', 0.7 + Math.random() * 0.6);
    else audio.thunder('far', 1.6 + Math.random() * 1.6);
  }

  /** The wind right now, gusts included. */
  get gusting(): number {
    const g = Math.sin(this.t * 0.7) * 0.18 + Math.sin(this.t * 2.3 + 1) * 0.1 + Math.sin(this.t * 5.1) * 0.05;
    return this.wind + g * Math.max(0.2, Math.abs(this.wind));
  }

  update(dt: number): void {
    this.t += dt;
    this.clock += dt;
    // Every so often the weather turns a little within its climate.
    if (this.clock > this.next) {
      this.clock = 0;
      this.next = 9 + Math.random() * 8;
      const b = this.base;
      const v = (a: number, spread: number): number => Math.max(0, Math.min(1, a + (Math.random() * 2 - 1) * spread));
      const wind = b.wind + (Math.random() * 2 - 1) * 0.25;
      this.target = { wind: Math.max(-1, Math.min(1, wind)), rain: b.rain > 0 ? v(b.rain, 0.2) : 0, fog: b.fog > 0 ? v(b.fog, 0.15) : 0, storm: b.storm, carry: b.carry };
    }
    const ease = (from: number, to: number, rate: number): number => from + Math.max(-rate * dt, Math.min(rate * dt, to - from));
    this.wind = ease(this.wind, this.target.wind, 0.25);
    this.rain = ease(this.rain, this.target.rain, 0.15);
    this.fog = ease(this.fog, this.target.fog, 0.08);

    // Lightning, now and then, in a storm.
    this.flash = Math.max(0, this.flash - dt * 2.5);
    if (this.storm && this.rain > 0.5 && Math.random() < dt * 0.09) this.bolt(this.base.far ? 1 : Math.random());

    // Rain.
    const w = this.gusting;
    const spawn = this.rain * 300 * dt;
    for (let i = 0; i < spawn; i++) {
      const far = Math.random() < 0.45;
      this.drops.push({ x: Math.random() * (COLS + 40) - 20 - w * 20, y: 2 + Math.random() * 3, vy: far ? 30 : 46 + Math.random() * 10, far });
    }
    // A drop that has fallen off the page is gone, whether or not this scene draws the rain (the road map,
    // the shop and the codex do not, and the drops used to pile up there by the hundred thousand).
    let live = 0;
    for (const d of this.drops) {
      d.y += d.vy * dt;
      d.x += w * (d.far ? 14 : 24) * dt;
      if (d.y < ROWS + 2) this.drops[live++] = d;
    }
    this.drops.length = live;
    for (const sp of this.splashes) sp.life -= dt;
    this.splashes = this.splashes.filter((sp) => sp.life > 0);

    // Still air: dust that hangs in the light and barely drifts, rising and settling. It doesn't blow in; it is
    // already there, everywhere at once, catching the moon.
    if (this.base.carry === 'still' && this.motes.length < 60 && Math.random() < dt * 30) {
      this.motes.push({
        x: Math.random() * COLS,
        y: 6 + Math.random() * 32,
        vx: (Math.random() - 0.5) * 1.6,
        phase: Math.random() * 6,
        ch: ['.', '.', '.', '\'', '+'][Math.floor(Math.random() * 5)],
        ink: [INK.bone, INK.bone, INK.frost, INK.dust][Math.floor(Math.random() * 4)],
        life: 5 + Math.random() * 5,
      });
    }
    // Things carried on the wind: leaves, paper, ash, loose letters.
    if (Math.abs(w) > 0.25) {
      // A few a second, by the wind's strength (n is a fraction of one per frame: the loop used to take it for a
      // whole one, sixty a second, and the cap then killed each before it had crossed a tenth of the page).
      const n = (Math.abs(w) - 0.2) * 14 * dt * (this.base.carry === 'ash' ? 3 : 1);
      const count = Math.floor(n) + (Math.random() < n % 1 ? 1 : 0);
      for (let i = 0; i < count; i++) {
        const kind = Math.random();
        if (this.base.carry === 'ash') {
          // Ash, mostly grey and pale, an ember still lit in one of every eight; more of it, and quicker.
          this.motes.push({
            x: w > 0 ? -2 : COLS + 1,
            y: 4 + Math.random() * 38,
            vx: w * (24 + Math.random() * 22),
            phase: Math.random() * 6,
            ch: ['.', '.', ',', '~', '*'][Math.floor(kind * 5)],
            ink: kind < 0.12 ? INK.ember : kind < 0.55 ? INK.dust : INK.bone,
            life: 9,
          });
          continue;
        }
        const leaf = kind < 0.45;
        const paper = kind > 0.8;
        this.motes.push({
          x: w > 0 ? -2 : COLS + 1,
          y: 6 + Math.random() * 36,
          vx: w * (18 + Math.random() * 16),
          phase: Math.random() * 6,
          ch: leaf ? [',', '`', '~'][Math.floor(Math.random() * 3)] : paper ? '=' : 'letter',
          ink: leaf ? [INK.sage, INK.brass, INK.ember][Math.floor(Math.random() * 3)] : paper ? INK.bone : INK.dust,
          life: 9,
        });
      }
    }
    for (const m of this.motes) {
      m.x += m.vx * dt;
      m.y += this.base.carry === 'still' ? Math.sin(this.t * 0.8 + m.phase) * 0.9 * dt : Math.sin(this.t * 3 + m.phase) * 3 * dt + 0.6 * dt;
      m.life -= dt;
    }
    this.motes = this.motes.filter((m) => m.life > 0 && m.x > -4 && m.x < COLS + 4);
    if (this.motes.length > 60) this.motes.splice(0, this.motes.length - 60);
    this.figures = [];
  }

  /** A figure stands here this frame: rain will find it. */
  figure(x: number, y: number, w: number): void {
    if (this.rain > 0.05) this.figures.push({ x, y, w });
  }

  /** Fog behind the people: thickest low down, drifting with the wind. Part of the scene, so light can reveal it. */
  drawFogBack(s: Screen, y0: number, y1: number, cam = 0): void {
    if (this.fog < 0.03) return;
    const drift = this.t * (1.2 + this.wind * 5) + cam * 0.5;
    for (let y = Math.max(0, y0); y < Math.min(ROWS, y1); y++) {
      const low = 0.4 + 0.8 * ((y - y0) / Math.max(1, y1 - y0));
      noiseRow(BANKS, y / 5, 61, 14, drift);
      noiseRow(WISPS, y / 3, 62, 6, drift * 0.6);
      for (let x = 0; x < COLS; x++) {
        // Smooth drifting banks, printed as an even grain so it reads as haze, not blocks or stripes.
        const n = BANKS[x] * 0.65 + WISPS[x] * 0.35;
        const d = Math.max(0, Math.min(1, (this.fog * low * 1.5 - n * 0.6) * 1.6));
        if (d <= 0.02) continue;
        const i = y * COLS + x;
        const dot = grainAt(Math.floor((x + drift) / 3), y) < d;
        if (s.g[i] && d > 0.35) s.fg[i] = darker(s.fg[i], d > 0.7 ? 2 : 1);
        const bg = s.bg[i];
        if (bg === INK.ink || bg === 255) s.bg[i] = dot ? (d > 0.6 ? INK.slate : INK.panel) : bg === 255 ? INK.ink : bg;
        else if (bg === INK.panel && dot && d > 0.35) s.bg[i] = INK.slate;
        else if (bg === INK.slate && dot && d > 0.7) s.bg[i] = INK.dust;
      }
    }
  }

  /** Wisps of fog in front of everyone, rain, its splashes, lightning, and whatever the wind carries. */
  drawFront(s: Screen, y0: number, y1: number, ground: [number, number], script: boolean, x1 = COLS): void {
    // Lightning: the sky goes white for a breath and a bolt stands in it.
    if (this.flash > 0.55) {
      for (let y = y0; y < Math.min(y1, ground[0]); y++) {
        for (let x = 0; x < x1; x++) {
          const i = y * COLS + x;
          if (s.bg[i] === INK.ink || s.bg[i] === INK.panel) s.bg[i] = this.flash > 0.85 ? INK.lilac : INK.slate;
        }
      }
      let bx = this.boltX;
      for (let y = y0; y < ground[0] - 4; y++) {
        bx += Math.round((hash3(y, Math.floor(this.boltX), 3) - 0.5) * 3);
        if (bx < x1) s.set(Math.round(bx), y, hash3(y, 1, 5) > 0.5 ? '/' : '\\', INK.paper);
      }
    }

    // Fog wisps across the figures.
    if (this.fog > 0.15) {
      const drift = this.t * (2 + this.wind * 8);
      for (let y = y0 + 6; y < y1; y += 3) {
        noiseRow(WISPS, y / 2, 71, 7, drift, y * 7);
        for (let x = 0; x < x1; x++) {
          const n = WISPS[x];
          if (n < this.fog * 0.22 && bayerAt(x, y) < 0.5) s.set(x, y, n < this.fog * 0.1 ? '~' : '-', INK.dust);
        }
      }
    }

    // Rain: streaks leaning with the wind; the far rain fainter.
    const w = this.gusting;
    const lean = w > 0.25 ? '\\' : w < -0.25 ? '/' : '|';
    const keep: Drop[] = [];
    for (const d of this.drops) {
      const x = Math.round(d.x);
      const y = Math.round(d.y);
      // Landing on someone: a head, a hood, a shoulder.
      const hit = !d.far && this.figures.find((f) => x >= f.x && x < f.x + f.w && y >= f.y && y <= f.y + 1);
      if (hit) {
        this.splashes.push({ x, y: hit.y - 1, life: 0.12 });
        continue;
      }
      const g0 = d.far ? ground[0] : ground[0] + Math.floor(hash3(Math.floor(d.x), 7, 7) * (ground[1] - ground[0] + 1));
      if (y >= g0) {
        if (!d.far || Math.random() < 0.3) this.splashes.push({ x, y: g0, life: 0.16 });
        continue;
      }
      if (y >= y0 && y < y1 && x >= 0 && x < x1) {
        s.set(x, y, lean, d.far ? INK.slate : INK.frost);
        if (!d.far && this.rain > 0.6 && y - 1 >= y0) s.set(x - (lean === '\\' ? 1 : lean === '/' ? -1 : 0), y - 1, lean, INK.dust);
      }
      keep.push(d);
    }
    this.drops = keep.length > 900 ? keep.slice(keep.length - 900) : keep;
    for (const sp of this.splashes) {
      if (sp.y < y0 || sp.y >= y1 || sp.x >= x1) continue;
      s.set(sp.x, sp.y, sp.life > 0.08 ? 'o' : '.', sp.life > 0.08 ? INK.frost : INK.dust);
      if (sp.life > 0.08) {
        s.set(sp.x - 1, sp.y, '\'', INK.dust);
        s.set(sp.x + 1, sp.y, '`', INK.dust);
      }
    }

    // On the wind.
    for (const m of this.motes) {
      const x = Math.round(m.x);
      const y = Math.round(m.y);
      if (y < y0 || y >= y1 || x >= x1) continue;
      const ch = m.ch === 'letter' ? (script ? toScript('aeilnorstu'[Math.floor(m.phase * 10) % 10]) : '`') : m.ch;
      s.set(x, y, ch, m.ink);
    }
  }

  /** How much the fog takes from the light, for the written world. */
  get dimming(): number {
    return this.fog * 0.35 + this.rain * 0.08;
  }
}

export const weather = new Weather();

/** ?weather=storm (or rain, fog, mist, wind, breeze, clear) holds the weather there, for looking at it. */
try {
  const w = new URLSearchParams(location.search).get('weather');
  if (w && PRESETS[w]) weather.forced = PRESETS[w];
} catch {
  /* not in a browser */
}
