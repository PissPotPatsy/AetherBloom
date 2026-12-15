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

import type { Inventory } from './shop';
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

export function readSlot(slot: number): SaveData | null {
  try {
    const raw = localStorage.getItem(key(slot));
    if (!raw) return null;
    const data = JSON.parse(raw) as SaveData;
    return data && data.v === 1 && (data.chapter === 'prologue' || data.chapter === 'act1') ? data : null;
  } catch {
    return null;
  }
}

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
    const d = readSlot(i);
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
  const chapter = d.chapter === 'prologue' && !last ? 'PROLOGUE' : last ? `AFTER CHAPTER ${last}` : `ACT I  ${d.saved.filter((s) => s !== 'court').length}/2 LIT`;
  return `${chapter.padEnd(19, ' ')}${(d.place.length > 34 ? d.place.slice(0, 33) + '.' : d.place).padEnd(35, ' ')}${stamp}`;
}
