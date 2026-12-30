/**
 * Sound and music. The engine the game talks to: `audio.music('dusk')`, `audio.sfx('step')`, `audio.setRoom('cellar')`.
 *
 *   score/      every piece of music, written out
 *   music.ts    the players, on the sampled instruments of bank.ts
 *   foley.ts    blows, footsteps, doors, paper, the lantern, the menus
 *   magic.ts    spells, and what is laid on people
 *   creatures.ts  what each foe sounds like, and how people talk
 *   ambience.ts the air of a place: wind, water, rain, fire
 *   desk.ts     where it all goes through: levels, echoes, the room's own colour
 *   acoustics.ts  what every kind of place does to a sound
 *
 * docs/SOUND.md says what each is for, and who recorded what.
 */

import { Air, AirOf } from './ambience';
import { Bank, SMALL, bytesOf, deaf, decoded } from './bank';
import { Creatures, Moment } from './creatures';
import { Desk } from './desk';
import { Foley } from './foley';
import type { Bell, Material, Set as Moments, Sfx, Surface, Weapon } from './foley';
import { Magic } from './magic';
import { SIGNS_MADE } from './moments/between';
import { Players, Playing } from './music';
import type { Room } from './acoustics';
import { TRACKS, TrackId } from './score';
import { tokens } from './score/types';

export type { Room } from './acoustics';
export type { Material, Sfx, Surface, Weapon } from './foley';
export type { TrackId } from './score';

/** Everything that can make a sound, on one desk: the live page has one, and so does each page rendered ahead of time. */
class Sounds {
  readonly foley: Foley;
  readonly magic: Magic;
  readonly creatures: Creatures;
  readonly air: Air;
  constructor(readonly desk: Desk) {
    this.foley = new Foley(desk);
    this.magic = new Magic(desk);
    this.creatures = new Creatures(desk);
    this.air = new Air(desk, () => this.foley.unpack());
  }
}

/** Every piece of music comes in and goes out; none is cut. A looping piece takes its time; a short one-shot (a win, a loss) comes in quickly so its first note is heard. */
const FADE_IN = 2.2;
const FADE_IN_SHORT = 0.25;
const FADE_OUT = 3;
/** How long a piece waits for its instruments before it goes on with drawn ones. */
const PATIENCE = 4000;

/** Stop a gain where it is now, mid-ramp, so the next ramp starts from what is actually sounding. */
function holdAt(g: AudioParam, now: number): void {
  if (typeof g.cancelAndHoldAtTime === 'function') g.cancelAndHoldAtTime(now);
  else {
    const v = g.value;
    g.cancelScheduledValues(now);
    g.setValueAtTime(v, now);
  }
}

/** Recorded sounds: each id has a few takes. */
type SampleSet = Record<string, string[]>;

/** Something to be rendered ahead of time (render): a piece, a room, and sounds put down at their moments. */
export interface Reel {
  secs: number;
  room?: Room;
  music?: TrackId;
  tension?: number;
  indoors?: boolean;
  /** Which maker of sounds, which of its recipes, and what to tell it. */
  cues?: Array<{ at: number; of: string; call: string; args?: unknown[]; room?: Room; surface?: Surface }>;
}

const LEVEL = 0.7;
const SETTINGS_KEY = 'aetherbloom.sound';

class AudioEngine {
  private ctx: AudioContext | null = null;
  private desk!: Desk;
  private sounds: Sounds | null = null;
  /** Whether the clock has ever run; and whether it has, and is not now. */
  private begun = false;
  private get stopped(): boolean {
    return this.begun && this.ctx?.state !== 'running';
  }
  private quiet: number | undefined;
  private bank!: Bank;
  private players!: Players;
  private current: Playing | null = null;
  /** Tracks on their way out: still played, under a falling gain, until `until`. */
  private fading: Playing[] = [];
  private timer: number | undefined;
  private wanted: TrackId | null = null;
  /** The last piece anyone asked for, or null if the last thing asked for was silence. */
  asked: TrackId | null = null;
  private room: Room = 'street';
  private ground: Surface = 'stone';
  private tight = 0;
  muted = false;
  /** The sounds the game ships recordings of, known before any are decoded (for the sound test). */
  private listed: string[] = [];

  constructor() {
    try {
      this.muted = localStorage.getItem(SETTINGS_KEY) === 'muted';
    } catch {
      this.muted = false;
    }
    try {
      void fetch(new URL('sfx/manifest.json', document.baseURI))
        .then((r) => (r.ok ? r.json() : {}))
        .then((m: SampleSet) => (this.listed = Object.keys(m)))
        .catch(() => undefined);
    } catch {
      /* no manifest: every sound is drawn */
    }
  }

  /** The ground underfoot, set by whatever scene is walking. */
  get surface(): Surface {
    return this.ground;
  }
  set surface(s: Surface) {
    this.ground = s;
    if (this.sounds) this.sounds.foley.surface = s;
  }

  /** Browsers only allow sound after a key or a click: call on the first one. (With the sound off there is nothing to open, or to fetch, until it is on.) */
  unlock(): void {
    if (this.muted) return;
    if (!this.ctx) this.open();
    // 'interrupted' as well as 'suspended': a phone call or a switch of apps leaves it so on iOS.
    else if (this.ctx.state !== 'running') this.ctx.resume().catch(() => undefined);
  }

  private open(): void {
    // (Only the real thing: the old prefixed one of iOS 14.4 and before has no panner and hands nothing back when it decodes, and the game is better silent on it than stopped.)
    const AC = window.AudioContext;
    if (this.ctx || !AC) return;
    // A small phone works the whole desk at the rate its sounds are kept at, a third less work, and a little further ahead,
    // so that a busy moment on the page is not heard.
    let ctx: AudioContext;
    try {
      ctx = SMALL ? new AC({ sampleRate: 32000, latencyHint: 'balanced' }) : new AC();
    } catch {
      try {
        ctx = new AC();
      } catch {
        // Refused (too many pages with sound, or nothing to play it on): asked again at the next key.
        return;
      }
    }
    this.ctx = ctx;
    ctx.addEventListener('statechange', () => { this.begun ||= ctx.state === 'running'; });
    this.desk = new Desk(ctx, this.muted ? 0 : LEVEL);
    this.desk.enter(this.room, true);
    this.sounds = new Sounds(this.desk);
    this.sounds.foley.surface = this.ground;
    this.bank = new Bank(ctx);
    this.players = new Players(this.desk, this.bank);
    this.players.setIndoors(this.roofed, []);
    this.players.setTension(this.tight, []);
    void this.loadTakes();
    this.timer = window.setInterval(() => this.schedule(), 30);
    if (this.wanted) {
      const w = this.wanted;
      this.wanted = null;
      this.music(w);
    }
  }

  /** The company has come somewhere that sounds different. */
  setRoom(room: Room): void {
    if (room === this.room) return;
    this.room = room;
    if (this.ctx) this.desk.enter(room);
  }

  /** Somewhere the company may be in a moment (through a door, over an edge): its echo is made ready. */
  near(room: Room): boolean {
    return this.ctx ? this.desk.near(room) : true;
  }

  /** Load whatever recorded takes the game ships with (public/sfx/manifest.json); missing ones stay drawn. */
  private async loadTakes(): Promise<void> {
    const { ctx, desk } = this;
    if (!ctx) return;
    try {
      const list = await bytesOf('sfx/manifest.json');
      if (!list) return;
      const set = JSON.parse(new TextDecoder().decode(list)) as SampleSet;
      // The small far-off things of a place have nothing above 11 kHz to lose, and take half the room at half the rate.
      const half = new OfflineAudioContext(1, 1, 24000);
      const most = SMALL ? new OfflineAudioContext(1, 1, 32000) : ctx;
      const at = (id: string): BaseAudioContext => (id.startsWith('air_') || (SMALL && /^(cry|say)_/.test(id)) ? half : /^(m|foley)_/.test(id) ? most : ctx);
      // A take that will not come is skipped, and put in its place if it comes later.
      const load = async (id: string): Promise<void> => {
        const files = set[id] ?? [];
        const got: Array<AudioBuffer | null> = [];
        for (const tries of [1, 4]) {
          let more = false;
          for (let i = 0; i < files.length; i++) {
            if (got[i]) continue;
            const b = await bytesOf(`sfx/${files[i]}`, tries);
            got[i] = b && (await decoded(at(id), b));
            if (got[i]) more = true;
          }
          const bufs = got.filter((b): b is AudioBuffer => !!b);
          if (more) desk.takes.set(id, bufs);
          if (bufs.length === files.length || deaf()) return;
        }
      };
      // The menus and the feet first; and if this browser cannot read those, it cannot read the rest.
      const first = ['foley_small', 'foley_steps'];
      for (const id of first) await load(id);
      if (!deaf()) await Promise.all(Object.keys(set).filter((id) => !first.includes(id)).map(load));
    } catch {
      /* no recordings shipped: every sound is drawn */
    }
  }

  // ---------------------------------------------------------------- effects

  /** What makes the sounds; nothing, while the clock is stopped (a phone call, the sound turned off), or all of them would be heard at once when it goes on. */
  private get maker(): Sounds | null {
    return this.stopped ? null : this.sounds;
  }

  sfx(name: Sfx): void {
    this.maker?.foley.sfx(name);
  }
  blow(mat: Material, crit = false, weapon: Weapon | null = null, light = false): void {
    this.maker?.foley.blow(mat, crit, weapon, light);
  }
  /** A bell with a name in it: a stroke for each syllable, `gap` seconds apart. */
  toll(how: Bell, strokes = 2, gap?: number): void {
    this.maker?.foley.toll(how, strokes, gap);
  }
  /** A step, and as many as two of whoever is behind her: later, and quieter. */
  step(behind = 0): void {
    const m = this.maker;
    m?.foley.sfx('step');
    m?.foley.behind(behind);
  }
  fall(mat: Material): void {
    this.maker?.foley.fall(mat);
  }
  /** One of the company going down: by who they are. */
  fallen(who: string): void {
    this.maker?.foley.fallen(who);
  }
  /** The lantern's own flame, for as long as it is lit: how much light there is, 0 (out, or not hers) to 1. Told every frame; it acts on a change. */
  lantern(level: number): void {
    this.sounds?.foley.lantern(level);
  }
  /** One of the story's large moments: the bell splitting, the Flood, the last wick. `n`: which stage of it. */
  scene(what: Moments, n = 0): void {
    this.maker?.foley.scene(what, n);
  }
  /** Thunder, `after` seconds from now. (Under a roof ambience.ts has its own, through the wall.) */
  thunder(how: 'near' | 'mid' | 'far', after = 0): void {
    if (!this.roofed) this.maker?.foley.thunder(how, after);
  }
  stoneDoor(): void {
    this.maker?.foley.stoneDoor();
  }
  /** `below`: heard through the planks (the drowned, telling it). */
  voice(v: { wave: OscillatorType; pitch: number; spread: number; len: number }, below = false): void {
    // (Whoever creatures.ts knows by their voice talks in their own; anybody else is drawn.)
    const m = this.maker;
    if (m && !m.creatures.speak(v, below)) m.foley.voice(v);
  }

  /** A spell or move by its motif, in flight or landing; something laid on somebody; a foe heard. False: nothing made for it, so the caller's old sound stands. */
  spell(motif: string, phase: 'go' | 'land', power = 1, x = 80): boolean {
    return this.maker?.magic.spell(motif, phase, power, x) ?? false;
  }
  state(what: string, on: boolean, x = 80): boolean {
    return this.maker?.magic.state(what, on, x) ?? false;
  }
  cry(id: string, moment: Moment, x = 40): boolean {
    return this.maker?.creatures.cry(id, moment, x) ?? false;
  }
  /** One of the company says a name aloud to a foe, `n` syllables of it; or it was not theirs, and it comes `back`. */
  called(who: string, n: number, back = false, x = 40): boolean {
    return this.maker?.creatures.called(who, n, back, x) ?? false;
  }
  /** Something has seen the lantern, and is coming up to it; or (`passing`) the lamp is covered, and it goes by underneath. */
  sign(id: string, passing = false): void {
    const m = this.maker;
    if (!m) return;
    const made = passing ? -1 : SIGNS_MADE.indexOf(id);
    if (made >= 0) return this.scene('sign', made);
    const secs = m.creatures.sign(id, passing);
    if (passing) this.scene('goneBy', secs || 2.5);
    else if (secs && id !== 'lowing') this.scene('hullKnock', secs);
  }
  /** The air of wherever the company is. */
  air(a: AirOf): void {
    this.sounds?.air.be(a);
  }

  /**
   * For tests and the mix check: a tap on the final output. `level(ms)` reports the loudest peak and the
   * average loudness (RMS) of what plays in the next ms; `stream` carries the output so it can be recorded.
   */
  tap(): { level: (ms: number) => Promise<{ peak: number; rms: number }>; stream: MediaStream } | null {
    const ctx = this.ctx;
    if (!ctx) return null;
    const an = ctx.createAnalyser();
    an.fftSize = 2048;
    const dest = ctx.createMediaStreamDestination();
    this.desk.master.connect(an);
    this.desk.master.connect(dest);
    const buf = new Float32Array(an.fftSize);
    const level = (ms: number): Promise<{ peak: number; rms: number }> =>
      new Promise((done) => {
        let peak = 0;
        let sum = 0;
        let n = 0;
        const end = performance.now() + ms;
        const tick = (): void => {
          an.getFloatTimeDomainData(buf);
          for (const v of buf) {
            peak = Math.max(peak, Math.abs(v));
            sum += v * v;
            n++;
          }
          if (performance.now() < end) window.setTimeout(tick, 20);
          else done({ peak, rms: Math.sqrt(sum / Math.max(1, n)) });
        };
        tick();
      });
    return { level, stream: dest.stream };
  }

  /** Which sounds have a recording loaded (for the sound test), and which instruments. */
  recorded(): string[] {
    return [...new Set([...(this.ctx ? this.desk.takes.keys() : []), ...this.listed])].sort();
  }
  instruments(): string[] {
    return this.ctx ? this.bank.loaded() : [];
  }

  toggleMute(): boolean {
    this.muted = !this.muted;
    try {
      localStorage.setItem(SETTINGS_KEY, this.muted ? 'muted' : 'on');
    } catch {
      // Storage can be unavailable; the setting simply won't persist.
    }
    window.clearTimeout(this.quiet);
    const { ctx } = this;
    if (ctx) this.desk.master.gain.setTargetAtTime(this.muted ? 0 : LEVEL, ctx.currentTime, 0.05);
    // Off is off: once it has died away nothing is worked out behind it, and it goes on from there when it is wanted again.
    if (this.muted) this.quiet = window.setTimeout(() => void ctx?.suspend().catch(() => undefined), 600);
    else this.unlock();
    return this.muted;
  }

  // ---------------------------------------------------------------- music

  /** `late`: seconds before it is let begin. `over`: how long it takes to come up. `out`: how long what is playing takes to go. (After a fight, all are long.) */
  music(id: TrackId | null, how: { late?: number; over?: number; out?: number } = {}): void {
    this.asked = id;
    if (!this.ctx) {
      this.wanted = id;
      if (id && !this.muted) void Bank.ahead(Players.cast(id));
      return;
    }
    if (this.current?.id === id) return;
    const now = this.ctx.currentTime;
    const leaving = this.current;
    if (leaving && this.stopped) {
      // Nobody can hear it go, and a stopped clock would never let go of it.
      leaving.gain.disconnect();
      this.current = null;
    } else if (leaving) {
      // The old piece goes on playing while it falls away: a fade, not a stop with an echo.
      const g = leaving.gain.gain;
      holdAt(g, now);
      const out = how.out ?? FADE_OUT;
      g.linearRampToValueAtTime(0, now + out);
      leaving.until = now + out;
      this.fading.push(leaving);
      this.current = null;
    }
    if (!id) return;
    // Coming back to a piece that is still fading out: it turns round where it is, instead of starting over on top of itself.
    const back = this.fading.find((f) => f.id === id);
    if (back) {
      this.fading = this.fading.filter((f) => f !== back);
      const g = back.gain.gain;
      holdAt(g, now);
      g.linearRampToValueAtTime(1, now + (how.over ?? FADE_IN));
      back.until = undefined;
      this.current = back;
      return;
    }
    // The new piece waits a breath for the old one to thin, then comes up under it.
    const over = how.over ?? (TRACKS[id].loop ? FADE_IN : FADE_IN_SHORT);
    const p = this.players.begin(id, now + (how.late ?? (leaving ? 0.8 : 0.12)), over);
    this.current = p;
    const cast = Players.cast(id);
    const have = new Set(this.bank.loaded());
    if (cast.every((c) => have.has(c))) return;
    // Its players are still coming in: it holds its first note for them, but not for ever.
    p.waiting = true;
    const go = (): void => {
      if (!p.waiting || !this.ctx) return;
      p.waiting = false;
      const t = this.ctx.currentTime;
      if (p.next > t) return;
      p.next = t + 0.05;
      if (p.until === undefined) {
        holdAt(p.gain.gain, t);
        p.gain.gain.setValueAtTime(0, t);
        p.gain.gain.linearRampToValueAtTime(1, t + over);
      }
    };
    // (Asked when they are all here, and not now: another piece may have been put on while these were coming.)
    const inUse = (): Set<string> => new Set([this.current, ...this.fading].flatMap((q) => (q ? Players.cast(q.id) : [])));
    void this.bank.need(cast, inUse).then(go);
    window.setTimeout(go, PATIENCE);
  }

  /** How the fight stands, 0 to 1: the music leans in as it goes badly. */
  tension(v: number): void {
    if (Math.abs(v - this.tight) < 0.02) return;
    this.tight = v;
    if (this.ctx) this.players.setTension(v, this.current ? [this.current, ...this.fading] : this.fading);
  }

  private roofed = false;
  /** Under a roof, a country's piece loses its top line and is heard through the wall (the room does the rest). */
  indoors(v: boolean): void {
    if (v === this.roofed) return;
    this.roofed = v;
    if (this.ctx) this.players.setIndoors(v, this.current ? [this.current, ...this.fading] : this.fading);
  }

  /** What is sounding now, or would be if the page had been let sound: null for silence, and for a one-shot that has run out. */
  tune(): TrackId | null {
    return this.ctx ? this.current?.id ?? null : this.wanted;
  }

  /** Whether this piece is being heard now: not on a page that has not been let sound, or has been told to be quiet. */
  hearing(id: TrackId): boolean {
    return !!this.ctx && this.ctx.state === 'running' && !this.muted && this.current?.id === id;
  }

  /** Everything that is playing stops dead, and its echo with it. There is one place for this in the game (walk.ts, singHer). */
  cut(): void {
    this.music(null, { out: 0.03 });
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    for (const f of this.fading) {
      holdAt(f.gain.gain, now);
      f.gain.gain.linearRampToValueAtTime(0, now + 0.03);
      f.until = now + 0.03;
    }
    this.desk.giveWay(1, 3);
    this.desk.still(3);
  }

  /** For the suite: the room, the ground and the roof. */
  where(): { room: Room; surface: Surface; indoors: boolean } {
    return { room: this.room, surface: this.ground, indoors: this.roofed };
  }

  /** For the suite and the reel: what is playing, what is on its way out, and how loud each is now. */
  playing(): { now: string | null; level: number; leaving: Array<{ id: string; level: number }> } {
    return { now: this.current?.id ?? null, level: this.current?.gain.gain.value ?? 0, leaving: this.fading.map((f) => ({ id: f.id, level: f.gain.gain.value })) };
  }

  private schedule(): void {
    const ctx = this.ctx;
    if (!ctx) return;
    const to = ctx.currentTime + 0.18;
    if (this.fading.length) {
      for (const f of this.fading) {
        if (ctx.currentTime < (f.until ?? 0) && this.players.play(f, to)) continue;
        f.until = -1;
        const g = f.gain;
        window.setTimeout(() => g.disconnect(), 2500);
      }
      this.fading = this.fading.filter((f) => f.until !== -1);
    }
    if (this.current && !this.players.play(this.current, to)) this.current = null;
  }

  // ---------------------------------------------------------------- rendering ahead of time

  /** Render a reel faster than it plays, through the same desk: for measuring, and for hearing a change before it ships. */
  async render(r: Reel): Promise<{ rate: number; left: Float32Array; right: Float32Array }> {
    this.open();
    const rate = 44100;
    const ctx = new OfflineAudioContext(2, Math.ceil(r.secs * rate), rate);
    const desk = new Desk(ctx, LEVEL);
    desk.enter(r.room ?? 'street', true);
    await this.loadTakes();
    for (const [k, v] of this.desk.takes) desk.takes.set(k, v);
    const sounds = new Sounds(desk);
    if (r.music) {
      const bank = new Bank(ctx);
      await bank.need(Players.cast(r.music));
      const players = new Players(desk, bank);
      players.setTension(r.tension ?? 0, []);
      players.setIndoors(!!r.indoors, []);
      const p = players.begin(r.music, 0.05, TRACKS[r.music].loop ? FADE_IN : FADE_IN_SHORT);
      players.play(p, r.secs);
    }
    for (const c of [...(r.cues ?? [])].sort((a, b) => a.at - b.at)) {
      desk.clock = c.at;
      if (c.room) desk.enter(c.room);
      if (c.surface) sounds.foley.surface = c.surface;
      const maker = (sounds as unknown as Record<string, Record<string, (...a: unknown[]) => unknown>>)[c.of];
      maker?.[c.call]?.(...(c.args ?? []));
    }
    desk.clock = null;
    const b = await ctx.startRendering();
    return { rate, left: b.getChannelData(0), right: b.getChannelData(1) };
  }
}

/** For the suite: each track's part lengths in steps, and whether it loops. */
export function trackShapes(): Record<string, { loop: boolean; lengths: number[]; passes: number }> {
  const out: Record<string, { loop: boolean; lengths: number[]; passes: number }> = {};
  for (const [id, tr] of Object.entries(TRACKS)) out[id] = { loop: tr.loop, lengths: tr.parts.map((p) => tokens(p.pattern).length), passes: tr.passes ?? 1 };
  return out;
}

export const audio = new AudioEngine();
