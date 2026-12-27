import type { EncounterId, HeroKey } from './data';
import type { Light, StreetId } from './walk';

/** Where a walking scene stood when it was saved. */
export interface WalkSnap {
  street: StreetId;
  x: number;
  facing: 1 | -1;
  flags: string[];
  followers: HeroKey[];
  named: boolean;
  lantern: boolean;
  light: Light;
}

import { freshInventory, gear } from './shop';
import type { Inventory } from './shop';
import { PLACES, WORLD_H, WORLD_W } from './world';
import type { ExploreSnap } from './explore';
import type { JourneySnap } from './journey';
import type { Fate } from './ledger';

export interface SaveData {
  v: 1;
  when: number;
  /** Shown in the slot list. */
  place: string;
  chapter: 'prologue' | 'act1';
  saved: EncounterId[];
  story: string[];
  walk?: WalkSnap;
  /** Marks, the pack and what everyone is wearing. Older saves have none and start fresh. */
  inv?: Inventory;
  /** Every name found and what became of it. */
  ledger?: Record<string, Fate>;
  /** Where an explored place stood when it was saved (Under-Vell). */
  explore?: ExploreSnap;
  /** What has been seen of Under-Vell, by state ('dry', 'drowned'), a character a tile. */
  underSeen?: Record<string, string>;
  /** The road: where the party stood, the day, the errands heard and done, the places seen. */
  journey?: JourneySnap;
  onRoad?: boolean;
}

export const SLOTS = 3;
/** The slot the game keeps for itself: written whenever the company is back on the road or the map, and when the page is put away. */
export const AUTO = SLOTS;
const key = (slot: number): string => `aetherbloom.save.${slot}`;

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const isNumber = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const words = (v: unknown): string[] => (Array.isArray(v) ? v.filter((s): s is string => typeof s === 'string') : []);
const within = (v: unknown, size: number): boolean => Number.isInteger(v) && (v as number) >= 0 && (v as number) < size;
/** The streets a walk can be saved on (all of them the prologue's), and the size of Under-Vell in tiles. */
const WALKED = ['row', 'market', 'steps', 'court'];
const UNDER = { w: 100, h: 34 };

/**
 * A save as it should be, or null if there is no reading it. A page that comes across a wrong thing in a save stops for
 * good, so whatever is damaged is left out here and the rest is kept. A whole save passes through untouched.
 */
function mend(d: unknown): SaveData | null {
  if (!isRecord(d) || d.v !== 1 || (d.chapter !== 'prologue' && d.chapter !== 'act1')) return null;
  if (!isNumber(d.when)) d.when = 0;
  if (typeof d.place !== 'string') d.place = '';
  d.saved = words(d.saved);
  d.story = words(d.story);
  if (isRecord(d.inv)) mendInventory(d.inv);
  else delete d.inv;
  if (isRecord(d.ledger)) {
    for (const [id, f] of Object.entries(d.ledger)) if (!['held', 'kept', 'given', 'let'].includes(f as string)) delete d.ledger[id];
  } else delete d.ledger;
  if (isRecord(d.underSeen)) {
    for (const [k, v] of Object.entries(d.underSeen)) if (typeof v !== 'string') delete d.underSeen[k];
  } else delete d.underSeen;
  if (isRecord(d.journey)) {
    const j = d.journey;
    // (Nowhere on the map: the Ferry Steps, where the road starts.)
    if (!within(j.x, WORLD_W) || !within(j.y, WORLD_H)) Object.assign(j, { x: PLACES.steps.x, y: PLACES.steps.y });
    if (!isNumber(j.steps) || j.steps < 0) j.steps = 0;
    for (const k of ['heard', 'done', 'seen', 'beaten']) if (j[k] !== undefined || k !== 'beaten') j[k] = words(j[k]);
    if (isRecord(j.sea)) {
      const { land, wins } = j.sea;
      if (!isNumber(j.sea.aboard)) j.sea.aboard = 0;
      if (land !== null && !(Array.isArray(land) && within(land[0], WORLD_W) && within(land[1], WORLD_H) && typeof land[2] === 'string')) j.sea.land = null;
      if (!isRecord(wins)) j.sea.wins = {};
      else for (const [k, n] of Object.entries(wins)) if (!isNumber(n)) delete wins[k];
    } else delete j.sea;
  } else delete d.journey;
  if (d.explore !== undefined) {
    const e = d.explore;
    if (isRecord(e) && (e.state === 'dry' || e.state === 'drowned') && within(e.x, UNDER.w) && within(e.y, UNDER.h)) {
      if (!['up', 'down', 'left', 'right'].includes(e.facing as string)) e.facing = 'down';
      if (!isNumber(e.oil)) e.oil = 0;
      if (typeof e.seen !== 'string') e.seen = '';
      e.flags = words(e.flags);
    } else {
      // Not down there, then: up on the map, or aboard the Quiet if the map is under the sea.
      delete d.explore;
      d.onRoad = (d.story as string[]).includes('ch15');
    }
  }
  if (d.chapter === 'prologue') {
    const w = d.walk;
    if (!isRecord(w) || !WALKED.includes(w.street as string) || !isNumber(w.x)) return null;
    if (w.facing !== 1 && w.facing !== -1) w.facing = 1;
    if (!['dusk', 'dawn', 'day', 'night'].includes(w.light as string)) w.light = 'dusk';
    w.flags = words(w.flags);
    const heroes = Object.keys(freshInventory().equip);
    w.followers = words(w.followers).filter((k) => heroes.includes(k));
  }
  return d as unknown as SaveData;
}

function mendInventory(inv: Record<string, unknown>): void {
  const base = freshInventory();
  for (const k of ['marks', 'light']) if (!isNumber(inv[k])) delete inv[k];
  for (const k of ['items', 'mana']) {
    const r = inv[k];
    if (!isRecord(r)) delete inv[k];
    else for (const [id, n] of Object.entries(r)) if (!isNumber(n) || n < 0) delete r[id];
  }
  inv.pack = words(inv.pack);
  // What each of them has on, how far they have come and what they have learned: hero by hero, and piece by piece.
  for (const k of ['equip', 'levels', 'spells']) if (!isRecord(inv[k])) delete inv[k];
  const { equip, levels, spells } = inv as Partial<Record<'equip' | 'levels' | 'spells', Record<string, unknown>>>;
  for (const [who, e] of Object.entries(equip ?? {})) {
    if (!isRecord(e) || !(who in base.equip)) delete equip![who];
    else {
      if (typeof e.weapon !== 'string' || !gear(e.weapon)) e.weapon = base.equip[who as HeroKey].weapon;
      if (e.wear !== null && (typeof e.wear !== 'string' || !gear(e.wear))) e.wear = null;
    }
  }
  for (const [who, l] of Object.entries(levels ?? {})) if (!isRecord(l) || !isNumber(l.lv) || !isNumber(l.xp) || l.lv < 1 || !(who in base.levels)) delete levels![who];
  for (const [who, s] of Object.entries(spells ?? {})) if (Array.isArray(s)) spells![who] = words(s); else delete spells![who];
}

export function readSlot(slot: number): SaveData | null {
  try {
    const raw = localStorage.getItem(key(slot));
    return raw ? mend(JSON.parse(raw)) : null;
  } catch {
    return null;
  }
}

/**
 * The same, to be looked at and not changed or played from: the title and the list of slots ask on every frame, and a
 * save is ten kilobytes and more to read through.
 */
export function peekSlot(slot: number): SaveData | null {
  try {
    const raw = localStorage.getItem(key(slot)) ?? '';
    if (peeked[slot]?.raw !== raw) peeked[slot] = { raw, data: readSlot(slot) };
    return peeked[slot].data;
  } catch {
    return null;
  }
}
const peeked: Array<{ raw: string; data: SaveData | null }> = [];

/** Saves live in this browser only; false if the browser refuses storage. */
export function writeSlot(slot: number, data: SaveData): boolean {
  try {
    localStorage.setItem(key(slot), JSON.stringify(data));
    return true;
  } catch {
    return false;
  }
}

export function latestSlot(): number {
  let best = -1;
  let when = -1;
  for (let i = 0; i <= AUTO; i++) {
    const d = peekSlot(i);
    if (d && d.when > when) {
      when = d.when;
      best = i;
    }
  }
  return best;
}

export function slotLabel(d: SaveData | null): string {
  if (!d) return '- empty -';
  const date = new Date(d.when);
  const stamp = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')} ${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
  // How far the story has come: the last chapter finished, or Act I's lit streets before the first chapter.
  let last = 0;
  for (const f of d.story) {
    const m = /^ch(\d+)$/.exec(f);
    if (m) last = Math.max(last, Number(m[1]));
  }
  const chapter = d.chapter === 'prologue' && !last ? 'PROLOGUE' : last > 1 ? `AFTER CHAPTER ${last}` : `ACT I  ${d.saved.length}/5 LIT`;
  return `${chapter.padEnd(19, ' ')}${(d.place.length > 34 ? d.place.slice(0, 33) + '.' : d.place).padEnd(35, ' ')}${stamp}`;
}
