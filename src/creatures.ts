// What the creatures sound like, and how people talk.
//
// Most of what walks at Sera was somebody once, so nobody in here roars. A foe has five things to say: that it is
// there, that it is about to strike (short, opening, and cut dead: the one sound the player must learn), the blow,
// that it is hurt (surprised, or sorry, before it is in pain), and that it is going. All of them are recordings laid
// end to end, four voices to a file (public/sfx/cry_*.ogg; src/cries.ts says where each one is), so eighty foes
// are thirty-nine voices, slowed or quickened to the size of whoever has them.
//
// People talk in half-syllables cut from eight drawn throats (public/sfx/say_1.ogg): a grain to a word, not a letter,
// in phrases that fall. Nothing is said; it is only heard who is saying it.

import { CRIES, CRY_IN, GRAINS, TRIM } from './cries';
import type { Desk } from './desk';
import { NARRATOR, PERSONAS, STRANGERS, UNBODIED } from './personality';
import type { Voice } from './personality';

export type Moment = 'appear' | 'windup' | 'strike' | 'hurt' | 'gone' | 'named';

/** Whose recordings, how fast (1 as made; lower is bigger), and what is done to them. */
interface Throat {
  v: string;
  rate?: number;
  gain?: number;
  lp?: number;
  hp?: number;
  back?: boolean;
  /** Something under it that is not its own: another voice, how loud against the first, and how fast. */
  under?: [voice: string, gain: number, rate: number];
  /** Something large is in the room: a low note under its arrival and its going, Hz. */
  weight?: number;
  /** How far away it stands: its share of the room. */
  far?: number;
}

/** Every foe in the game (kin.ts, bosses.ts and data.ts), by id. `voicesFor` in the suite's hook checks that none is missing. */
export const THROATS: Record<string, Throat> = {
  // Wax and wick: tallow in a man's throat.
  wickman: { v: 'wax' },
  shadecutter: { v: 'wax', rate: 1.16 },
  thedeaf: { v: 'man', rate: 0.82, lp: 1500, under: ['wax', 0.7, 0.86] },
  wickmother: { v: 'wickmother', weight: 58 },
  // Mouths that will not open.
  smoothface: { v: 'mouth' },
  drowned: { v: 'mouth', rate: 0.82, lp: 1300, under: ['eel', 0.35, 0.8] },
  brined: { v: 'mouth', rate: 0.92, under: ['salt', 0.4, 0.9] },
  // Bronze.
  sentry: { v: 'bronze', far: 0.7 },
  bellhound: { v: 'bronze', rate: 1.32 },
  bellshard: { v: 'bronze', rate: 1.14, under: ['glass', 0.3, 0.8] },
  sentrychoir: { v: 'sentrychoir', far: 0.8, weight: 62 },
  // Iron and clockwork.
  valvewight: { v: 'iron', rate: 0.94 },
  clapperhound: { v: 'iron', rate: 1.16, under: ['bronze', 0.35, 1.1] },
  hourkeeper: { v: 'hourkeeper', far: 0.8, weight: 52 },
  concordance: { v: 'concordance', far: 0.7, weight: 49 },
  // Loose brass.
  tagswarm: { v: 'tags', rate: 1.06 },
  faretaker: { v: 'tags', rate: 0.84, under: ['hull', 0.6, 1] },
  // Dust wings.
  lampmoth: { v: 'wings' },
  // Eel and leech.
  lineleech: { v: 'eel', rate: 1.2 },
  weireel: { v: 'eel', rate: 0.84, under: ['tags', 0.22, 0.8] },
  brineeel: { v: 'eel', under: ['glass', 0.3, 0.75] },
  // Silt and drains.
  gutterlost: { v: 'silt', rate: 1.12, under: ['words', 0.3, 0.8] },
  mudmourner: { v: 'silt', rate: 0.86 },
  // Reed and hedge.
  reedwraith: { v: 'reed' },
  hedgeecho: { v: 'reed', rate: 1.1, under: ['words', 0.6, 0.95] },
  // Coals, and a woman who has worked in smoke.
  nameburnt: { v: 'coal', rate: 1.08 },
  ashhound: { v: 'coal', rate: 1.22, under: ['beast', 0.4, 1.3] },
  hearthsitter: { v: 'coal', rate: 0.78, lp: 2200 },
  hesk: { v: 'hesk' },
  hesk2: { v: 'hesk', rate: 0.92, gain: 0.8, lp: 2400 },
  // Ash on wind.
  smokewife: { v: 'ash' },
  ashwind: { v: 'ash', rate: 0.82 },
  scatterer: { v: 'ash', rate: 1.05, under: ['stone', 0.35, 1.2] },
  // Stone and fired clay.
  kilngolem: { v: 'stone', rate: 1.05 },
  footing: { v: 'stone', rate: 0.78, weight: 46 },
  ringstone: { v: 'stone', rate: 0.68, lp: 1400, weight: 44 },
  overfedkiln: { v: 'overfedkiln', weight: 48 },
  steepleback: { v: 'stone', rate: 0.86, under: ['bronze', 0.4, 0.7] },
  // Salt.
  saltwight: { v: 'salt', rate: 0.9 },
  saltcrab: { v: 'salt', rate: 1.24 },
  // Living glass.
  grafted: { v: 'glass', rate: 0.92, under: ['mouth', 0.3, 1] },
  prismmoth: { v: 'glass', rate: 1.26, under: ['wings', 0.4, 1.2] },
  shardling: { v: 'glass', rate: 1.42 },
  glassfox: { v: 'glass', rate: 1.1, gain: 0.8, lp: 2400 },
  weightgolem: { v: 'glass', rate: 0.68, lp: 1800, weight: 50 },
  casement: { v: 'glass', rate: 0.96, under: ['hull', 0.5, 1.1] },
  overgraft: { v: 'overgraft', weight: 47 },
  // Shelf and paper.
  shelfgolem: { v: 'paper', rate: 0.84 },
  indexcrawler: { v: 'paper', rate: 1.18 },
  pageray: { v: 'paper', rate: 0.95, lp: 1500, under: ['silt', 0.35, 1] },
  // Ink and pen.
  inkscribe: { v: 'ink' },
  censorling: { v: 'ink', rate: 1.28 },
  marginghost: { v: 'ink', rate: 1.1, lp: 2600, under: ['words', 0.35, 1.1] },
  censor: { v: 'censor', weight: 45 },
  register: { v: 'register' },
  // Birds and tall things.
  embercrow: { v: 'bird', under: ['coal', 0.25, 1.2] },
  belfrybat: { v: 'bird', rate: 1.24, under: ['bronze', 0.25, 1.4] },
  heronthing: { v: 'bird', rate: 0.72, far: 0.8 },
  // The only ordinary person you fight.
  tollbandit: { v: 'man' },
  // Hull and rope.
  ferryghost: { v: 'hull', far: 0.7 },
  mooringwife: { v: 'hull', rate: 1.12, under: ['mouth', 0.4, 0.95] },
  // Half-words and borrowed voices.
  echo: { v: 'words', far: 0.8 },
  letterkin: { v: 'words', rate: 1.16, under: ['tags', 0.3, 0.75] },
  unwritten: { v: 'words', rate: 0.72, back: true, lp: 1200 },
  // The Choir. (Only they may sing.)
  warden: { v: 'warden', far: 0.9 },
  pruner: { v: 'warden', rate: 1.07, under: ['ink', 0.35, 0.8], far: 0.8 },
  duskvoice: { v: 'choir', far: 0.8 },
  voices: { v: 'voices', far: 0.9 },
  vespera1: { v: 'vespera', far: 0.7 },
  vespera2: { v: 'vespera', under: ['voices', 0.5, 0.94], far: 1, weight: 55 },
  lull: { v: 'choir', rate: 0.9, lp: 1300, under: ['hull', 0.3, 0.85] },
  // Coral.
  reefgrafted: { v: 'coral' },
  // Kept bodies: nothing monstrous on top.
  lowing: { v: 'beast' },
  sitter: { v: 'hull', rate: 0.88, under: ['glass', 0.25, 1.1] },
  notyet: { v: 'beast', rate: 1.24, under: ['bird', 0.45, 0.9] },
  // Names under weight.
  kept: { v: 'names', rate: 0.86, under: ['stone', 0.5, 0.8] },
  brood: { v: 'names', rate: 1.28, under: ['eel', 0.4, 1.2] },
  leviathan: { v: 'leviathan', far: 0.9, weight: 41 },
  everkept: { v: 'everkept', far: 0.8, weight: 43 },
  firstname: { v: 'firstname', far: 1, weight: 37 },
};

/** How someone talks: whose throat, how fast it is run, how long they take over a word, and what is in the voice besides the voice. */
interface Speech {
  v: string;
  rate: number;
  /** Seconds from one word to the next, and how many go to a phrase. */
  beat: number;
  words: number;
  gain?: number;
  lp?: number;
  hp?: number;
  /** Breath over it, 0 to 1. */
  air?: number;
  /** Bronze in it. */
  ring?: number;
  /** A pen going under it. */
  nib?: number;
  /** Closed-mouthed: only these grains. */
  only?: number[];
  far?: number;
}

const SPEECH: Record<string, Speech> = {
  sera: { v: 'high', rate: 0.95, beat: 0.21, words: 4, lp: 3000, air: 0.25 },
  bryn: { v: 'low', rate: 0.92, beat: 0.19, words: 4, lp: 2200 },
  linnet: { v: 'high', rate: 1.06, beat: 0.125, words: 7, gain: 0.85, nib: 0.5 },
  ilm: { v: 'man', rate: 0.94, beat: 0.27, words: 3, lp: 2300, air: 0.2, far: 0.3 },
  odalys: { v: 'low', rate: 1.05, beat: 0.145, words: 5, lp: 2600, air: 0.55 },
  tollen: { v: 'deep', rate: 0.94, beat: 0.33, words: 3, lp: 1700, ring: 0.16, far: 0.3 },
  wren: { v: 'high', rate: 0.86, beat: 0.23, words: 5, gain: 0.85, lp: 2400, air: 0.45 },
  hesper: { v: 'mid', rate: 0.95, beat: 0.22, words: 6, lp: 2600 },
  corin: { v: 'man', rate: 1.04, beat: 0.28, words: 3, lp: 1300, air: 0.3 },
  aubel: { v: 'low', rate: 0.98, beat: 0.2, words: 5, lp: 2000, air: 0.2 },
  dace: { v: 'man', rate: 1.13, beat: 0.14, words: 6, lp: 3000 },
  maud: { v: 'mid', rate: 1.03, beat: 0.24, words: 5, gain: 0.75, lp: 1900, air: 0.4, far: 0.3 },
  baker: { v: 'man', rate: 1.05, beat: 0.17, words: 6, lp: 2600 },
  vespera: { v: 'sung', rate: 1, beat: 0.34, words: 5, lp: 3200, far: 0.6 },
  ottilie: { v: 'mid', rate: 0.99, beat: 0.2, words: 7, lp: 2800, nib: 0.35 },
  pell: { v: 'deep', rate: 1.1, beat: 0.34, words: 3, lp: 900, only: [5, 3, 5, 4] },
  hesk: { v: 'low', rate: 1, beat: 0.2, words: 3, lp: 2400, air: 0.6 },
  cinder: { v: 'child', rate: 0.96, beat: 0.15, words: 3, lp: 3000, air: 0.2 },
  tamsin: { v: 'high', rate: 0.92, beat: 0.15, words: 6 },
  sallow: { v: 'man', rate: 0.88, beat: 0.25, words: 5, lp: 1800, air: 0.45 },
  effie: { v: 'high', rate: 1.02, beat: 0.15, words: 6, gain: 1.12 },
  isk: { v: 'low', rate: 0.88, beat: 0.23, words: 4, lp: 2000 },
  amos: { v: 'deep', rate: 0.99, beat: 0.42, words: 3, lp: 1500, air: 0.6 },
  ashgrey: { v: 'mid', rate: 1.06, beat: 0.24, words: 6, gain: 0.85, lp: 2200, air: 0.35, far: 0.4 },
  nan: { v: 'mid', rate: 1.1, beat: 0.135, words: 9, lp: 2800 },
  // People met once.
  woman: { v: 'low', rate: 1.08, beat: 0.19, words: 5, gain: 0.9, lp: 2300, air: 0.2 },
  man: { v: 'man', rate: 0.99, beat: 0.2, words: 5, gain: 0.9, lp: 2100, air: 0.15 },
  child: { v: 'child', rate: 1.05, beat: 0.17, words: 5, gain: 0.8, lp: 2700, air: 0.2 },
  oldwoman: { v: 'mid', rate: 0.88, beat: 0.27, words: 4, gain: 0.9, lp: 1900, air: 0.6 },
  oldman: { v: 'deep', rate: 1.18, beat: 0.28, words: 4, gain: 0.9, lp: 1700, air: 0.55 },
  clerk: { v: 'man', rate: 1.2, beat: 0.14, words: 7, gain: 0.8, lp: 2700, nib: 0.4 },
  // Ilm in the drowned Registry, before Sera says who she is: his pace and his mouth, and no voice left in it.
  unbodied: { v: 'none', rate: 1, beat: 0.31, words: 3, gain: 1, hp: 300, far: 1.1 },
};

/** Whose voice this is. (Anybody else is drawn, by foley.ts.) */
const WHOSE = new Map<Voice, string>([[UNBODIED, 'unbodied']]);
for (const [k, p] of Object.entries(PERSONAS)) WHOSE.set(p.voice, k);
for (const [k, v] of Object.entries(STRANGERS)) WHOSE.set(v, k);

const KEY: Record<Moment, string> = { appear: 'a', windup: 'w', strike: 's', hurt: 'h', gone: 'g', named: 'a' };
/** How loud each is: a blow lands on top of a strike and a hurt, so they sit under it; the wind-up is alone. */
const LEVEL: Record<Moment, number> = { appear: 0.42, windup: 0.44, strike: 0.36, hurt: 0.4, gone: 0.46, named: 0.3 };
/** A wind-up is heard this long before the blow (game.ts), and is cut off just short of it. */
const TELL = 0.31;

const R = Math.random;
const about = (v: number, by: number): number => v * (1 - by + R() * 2 * by);
const within = (v: number, lo: number, hi: number): number => Math.max(lo, Math.min(hi, v));

/** What is wrong with the voices as they stand: foes with none, voices with no recording. Nothing, if all is well. */
export function voiceFaults(ids: string[]): string[] {
  const out: string[] = [];
  for (const id of ids) if (!THROATS[id]) out.push(`foe ${id} has no voice`);
  for (const [id, h] of Object.entries(THROATS))
    for (const v of [h.v, ...(h.under ? [h.under[0]] : [])])
      for (const k of ['a', 'w', 's', 'h', 'i', 'g']) if (!CRIES[v]?.[k]) out.push(`${id}: no ${v}.${k}`);
  for (const [k, p] of Object.entries(PERSONAS)) if (!WHOSE.has(p.voice) || !SPEECH[k]) out.push(`${k} has no way of talking`);
  for (const [k, s] of Object.entries(SPEECH)) if (!GRAINS[s.v]?.length) out.push(`${k}: no throat ${s.v}`);
  return out;
}

/**
 * A sign at sea (Creatures.sign): how much of each voice is let up through the water (Hz; most of them 480), and how much more
 * of it that takes: what is all ticks and wings has little left at the bottom. By measurement.
 */
const SIGN_LEVEL = 0.42;
const SIGN_TOP: Record<string, number> = { mouth: 620, coral: 640, paper: 640, words: 700, salt: 760, bronze: 800, reed: 560, man: 560 };
const SIGN_GAIN: Record<string, number> = { silt: 1.25, eel: 1.1, mouth: 1.6, coral: 1.6, glass: 1.2, paper: 1.6, beast: 0.65, reed: 1.5, words: 1.4, ink: 1.15, choir: 0.72, man: 2.1, salt: 1.8, bronze: 2.2, names: 1.15 };
/** And one that is not under the water at all, but a long way off across it. */
const FAR_OFF: Record<string, { lp: number; gain: number } | undefined> = { lowing: { lp: 1100, gain: 0.5 } };

export class Creatures {
  constructor(private readonly desk: Desk) {}

  /** Which hurt was heard last from each voice: it has two, turn about. */
  private readonly turn = new Map<string, boolean>();

  /** A foe is heard. `x` is a page cell, 0 to 160. False if it has no voice of its own. */
  cry(id: string, moment: Moment, x = 40): boolean {
    const h = THROATS[id];
    if (!h || !this.desk.takes.get(CRY_IN[h.v])?.length) return false;
    let part = KEY[moment];
    if (moment === 'hurt') {
      const other = !this.turn.get(id);
      this.turn.set(id, other);
      if (other) part = 'i';
    }
    const pan = within((x - 80) / 110, -0.8, 0.8);
    const send = 0.45 * (1 + (h.far ?? 0)) * (moment === 'windup' ? 0.4 : 1);
    const loud = LEVEL[moment] * (h.gain ?? 1) * (TRIM[id]?.['awshig'.indexOf(part)] ?? 1);
    // The wind-up keeps its length, near enough, whoever makes it: it has a blow to be on time for.
    const quick = moment === 'windup' ? within(h.rate ?? 1, 0.95, 1.2) : h.rate ?? 1;
    const rate = about(quick, 0.03) * (moment === 'named' ? 0.96 : 1);
    const lp = moment === 'windup' && h.lp ? h.lp * 1.6 : h.lp;
    const at = moment === 'windup' ? Math.max(0, TELL - (CRIES[h.v]?.w?.[1] ?? 0.28) / rate) : 0;
    if (!this.piece(CRY_IN[h.v], CRIES[h.v]?.[part], { rate, gain: loud, at, pan, send, lp, hp: h.hp, back: h.back && moment !== 'windup' })) return false;
    if (h.under) {
      const [v, g, r] = h.under;
      const q = moment === 'windup' ? within(r, 0.95, 1.2) : r;
      this.piece(CRY_IN[v], CRIES[v]?.[part], { rate: about(q, 0.03), gain: loud * g, at: moment === 'windup' ? Math.max(0, TELL - 0.285 / q) : 0.03, pan, send, lp });
    }
    // Let go of by name: the going comes after the voice, whole once, and is hardly there.
    if (moment === 'named') this.piece(CRY_IN[h.v], CRIES[h.v]?.g, { rate: rate * 0.92, gain: loud * 0.6, at: 0.7, pan, send: send * 1.4, lp: 1600 });
    if (h.weight && (moment === 'appear' || moment === 'gone')) this.under(h.weight, moment === 'gone' ? 2.4 : 1.6, pan);
    if (h.weight && moment !== 'hurt' && moment !== 'windup') this.desk.giveWay(moment === 'strike' ? 0.2 : 0.35, moment === 'strike' ? 0.5 : 1.6);
    return true;
  }

  /**
   * The same voice from under the boat, before anybody knows whose it is: slowed, rising, with its edges left behind in forty
   * feet of water, and stopped short. `passing`: the lamp is covered, and it goes by, left to right, lower. Says how many
   * seconds it is until it is over (0: nothing was heard).
   */
  sign(id: string, passing = false): number {
    const { desk } = this;
    const h = THROATS[id];
    const buf = h && desk.takes.get(CRY_IN[h.v])?.[0];
    const [from, len] = (h && CRIES[h.v]?.a) ?? [0, 0];
    if (!buf || !len) return 0;
    const { ctx } = desk;
    const far = FAR_OFF[id];
    const secs = passing ? 3.1 : 1.9;
    const t = desk.now + (passing ? 0.8 : 0.6);
    if (!passing) desk.giveWay(0.35, 2.2, 0.5);
    // (Up through the water: twice, the second nearer. Going by: once, as long as it takes.)
    const goes = passing ? [[0, 1]] : [[0, 0.4], [0.75, 1]];
    for (const [at, k] of goes) {
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const rate = (h.rate ?? 1) * (passing ? 0.5 : at ? 0.75 : 0.66);
      src.playbackRate.setValueAtTime(rate * (passing ? 1.06 : 0.97), t + at);
      src.playbackRate.linearRampToValueAtTime(rate * (passing ? 0.94 : 1.03), t + secs);
      const f = desk.filter('lowpass', 300);
      const top = far && !passing ? far.lp : (SIGN_TOP[h.v] ?? 480) * (passing ? 0.8 : 1);
      f.frequency.setValueAtTime(top * 0.5, t + at);
      f.frequency.linearRampToValueAtTime(top, t + at + (passing ? secs * 0.5 : 0.5));
      if (passing) f.frequency.linearRampToValueAtTime(top * 0.45, t + secs);
      const g = ctx.createGain();
      const peak = SIGN_LEVEL * (SIGN_GAIN[h.v] ?? 1) * k * (far && !passing ? far.gain : 1) * (passing ? 0.8 : 1);
      const over = Math.min(len / rate, secs - at);
      g.gain.setValueAtTime(0, t + at);
      g.gain.linearRampToValueAtTime(peak, t + at + (passing ? over * 0.4 : 0.35));
      g.gain.setValueAtTime(peak, t + at + over * (passing ? 0.5 : 0.9));
      g.gain.linearRampToValueAtTime(0, t + at + over);
      const pan = ctx.createStereoPanner();
      pan.pan.setValueAtTime(passing ? -0.8 : 0.2, t + at);
      pan.pan.linearRampToValueAtTime(passing ? 0.8 : 0, t + secs);
      // (The very bottom of it is left where it is: the sea has enough of that.)
      src.connect(desk.filter('highpass', 130)).connect(f).connect(g).connect(pan).connect(desk.place(0, far && !passing ? 1 : 0.6));
      src.start(t + at, from, len);
      src.stop(t + at + over + 0.02);
    }
    return (passing ? 0.8 : 0.6) + secs;
  }

  /** A low note with no edge to it. */
  private under(f: number, len: number, pan: number): void {
    const { desk } = this;
    const t = desk.now + 0.005;
    const e = desk.ctx.createGain();
    e.connect(desk.place(pan * 0.4, 0.3));
    desk.env(e, t, 0.1, 0.4, len * 0.4, len * 0.6);
    desk.osc('sine', f, t, t + len * 1.1, e);
    // (A phone has nothing under 200 Hz: the octaves above say where the note would be.)
    const s = desk.ctx.createGain();
    s.gain.value = 0.16;
    s.connect(e);
    desk.osc('sine', f * 3, t, t + len * 1.1, s, 4);
  }

  /** One stretch of a recording that holds several. */
  private piece(key: string, where: readonly [number, number] | undefined, o: { rate: number; gain: number; at?: number; pan?: number; send?: number; lp?: number; hp?: number; back?: boolean; fade?: number }): boolean {
    const { desk } = this;
    const buf = desk.takes.get(key)?.[0];
    if (!buf || !where) return false;
    const { ctx } = desk;
    const src = ctx.createBufferSource();
    let [from, len] = where;
    len = Math.min(len, buf.duration - from);
    if (o.back) {
      src.buffer = this.turned(key, buf);
      from = buf.duration - from - len;
    } else src.buffer = buf;
    src.playbackRate.value = o.rate;
    const t = desk.now + 0.004 + (o.at ?? 0);
    const secs = len / o.rate;
    src.start(t, from, len);
    const g = ctx.createGain();
    // (The ends are shut by hand: a stretch of a file does not begin and end on nothing by itself once it has been filtered.)
    const out = Math.min(secs * 0.3, o.fade ?? 0.012);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(o.gain, t + 0.004);
    g.gain.setValueAtTime(o.gain, t + secs - out);
    g.gain.linearRampToValueAtTime(0, t + secs);
    let node: AudioNode = src;
    if (o.hp) { const f = desk.filter('highpass', o.hp); node.connect(f); node = f; }
    if (o.lp) { const f = desk.filter('lowpass', o.lp); node.connect(f); node = f; }
    node.connect(g).connect(desk.place(o.pan ?? 0, o.send ?? 0.4));
    return true;
  }

  private readonly backs = new Map<string, AudioBuffer>();
  private turned(key: string, b: AudioBuffer): AudioBuffer {
    let r = this.backs.get(key);
    if (!r) {
      r = this.desk.ctx.createBuffer(1, b.length, b.sampleRate);
      r.copyToChannel(Float32Array.from(b.getChannelData(0)).reverse(), 0);
      this.backs.set(key, r);
    }
    return r;
  }

  // ---------------------------------------------------------------- people talking

  private next = 0;
  private word = 0;
  private phrase = 4;
  private last = -1;
  private talker: Speech | null = null;

  /**
   * Someone is talking: called for every letter that prints, and heard once a word, if that. A phrase falls as it goes,
   * its last word is longer, and there is a breath after it. Narration is only read, so it is the nib and nothing else.
   * (A reel, which is only text, asks for them by name.) False: nobody here is known by that voice, or their throat has not loaded.
   * `below`: whoever it is is under the boat, and is heard through the planks of it.
   */
  speak(voice: Voice | string, below = false): boolean {
    const { desk } = this;
    if (voice === NARRATOR || voice === 'page') {
      this.talker = null;
      if (desk.now >= this.next || desk.now < this.next - 3) {
        this.next = desk.now + about(0.24, 0.4);
        desk.take('nib', { rate: about(0.84, 0.12), gain: 0.022, send: 0.03, lp: 3200 });
      }
      return true;
    }
    const key = typeof voice === 'string' ? voice : WHOSE.get(voice);
    if (!key) return false;
    const s = SPEECH[key];
    const now = desk.now;
    const grains = s && GRAINS[s.v];
    if (!grains || !desk.takes.get('say')?.length) return false;
    // A new speaker, or a new line: begin again, at the top of a phrase.
    if (s !== this.talker || now > this.next + 0.7 || now < this.next - 3) {
      this.talker = s;
      this.word = 0;
      this.phrase = s.words;
      this.next = now;
    }
    if (now < this.next) return true;
    const end = this.word >= this.phrase - 1;
    let i = end ? (R() < 0.5 ? 6 : 7) : Math.floor(R() * 6);
    if (s.only) i = s.only[Math.floor(R() * s.only.length)];
    else if (i === this.last) i = (i + 1) % 6;
    this.last = i;
    const fall = 1.03 - 0.07 * (this.word / Math.max(1, this.phrase - 1));
    const rate = about(s.rate * fall, s.v === 'sung' ? 0.004 : 0.018);
    const loud = 0.095 * (s.gain ?? 1) * about(end ? 0.8 : 0.95, 0.08);
    const send = 0.12 + ((s.far ?? 0) + (below ? 0.8 : 0)) * 0.4;
    this.piece('say', grains[i], { rate, gain: loud, send, lp: below ? 1150 : s.lp, hp: s.hp, fade: 0.03 });
    if (s.air) this.piece('say', GRAINS.none?.[i], { rate: rate * (s.v === 'deep' || s.v === 'man' ? 1 : 1.16), gain: loud * s.air * 0.6, send, lp: below ? 1500 : undefined, fade: 0.03 });
    if (s.nib && R() < 0.7) desk.take('nib', { rate: about(1, 0.12), gain: 0.03 * s.nib, send: 0.04 });
    if (s.ring) this.bronze(rate, s.ring * loud, end ? 0.9 : 0.45);
    this.word += 1;
    this.next = now + about(s.beat, 0.14);
    if (end) {
      this.next += s.beat * 1.5;
      this.word = 0;
      this.phrase = Math.max(2, s.words + Math.floor(R() * 3) - 1);
    }
    return true;
  }

  /**
   * One of the company says a name aloud: their own voice, close, a grain to a syllable, `n` of them. `back`: it was not
   * that one's name, and the same syllables come back off the dark, a tone lower, and stop short. There is nobody there.
   */
  called(who: string, n: number, back = false, x = 40): boolean {
    const s = SPEECH[who];
    const grains = s && GRAINS[s.v];
    if (!grains || !this.desk.takes.get('say')?.length) return false;
    const many = within(n, 2, 4);
    // (All of it is out before the name lands: game.ts, landName, at 0.7.)
    const gap = many === 2 ? 0.2 : many === 3 ? 0.165 : 0.135;
    const near = { gain: 0.3 * (s.gain ?? 1), send: 0.06, lp: s.lp, pan: 0.12 };
    const far = { gain: 0.24 * (s.gain ?? 1), send: 1.1, lp: 1500, pan: within((x - 80) / 110, -0.8, 0.8) };
    const o = back ? far : near;
    this.desk.giveWay(0.65, back ? 1.3 : 0.75);
    // (The breath it is said with.)
    if (!back) this.desk.take('breathIn', { gain: 0.1, rate: 1.35, send: 0.04, lp: 3000, hold: 0.2, release: 0.04 });
    for (let i = 0; i < many; i++) {
      const last = i === many - 1;
      const rate = s.rate * (0.98 - 0.045 * i) * (back ? 0.8909 : 1);
      const at = 0.12 + i * gap * (back ? 1.25 : 1);
      const [from, len] = grains[last ? 6 : (i * 2 + 1) % 6];
      this.piece('say', [from, last && back ? len * 0.34 : len], { rate, at, ...o, gain: o.gain * (last ? 0.85 : 1), fade: last && back ? 0.008 : 0.03 });
      if (s.air && !back) this.piece('say', GRAINS.none?.[last ? 6 : i], { rate, at, gain: o.gain * s.air * 0.6, send: 0.06, fade: 0.03 });
    }
    if (s.ring && !back) this.bronze(s.rate, s.ring * o.gain, 0.7);
    return true;
  }

  /** What is left in a ringer's voice of the bell: a hum, a strike and the flat third over it. */
  private bronze(rate: number, gain: number, len: number): void {
    const { desk } = this;
    const t = desk.now + 0.005;
    const e = desk.ctx.createGain();
    e.connect(desk.place(0, 0.4));
    desk.env(e, t, gain, 0.02, 0.05, len);
    for (const [m, g] of [[1, 1], [2, 0.7], [2.39, 0.35]]) {
      const p = desk.ctx.createGain();
      p.gain.value = g;
      p.connect(e);
      desk.osc('sine', 82 * rate * m, t, t + len + 0.1, p);
    }
  }
}
