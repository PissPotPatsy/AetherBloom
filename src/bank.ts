// The instruments: real ones, played a note at a time, from public/bank (docs/SOUND.md says who recorded them). Each is
// fetched the first time a piece asks for it, and only the last dozen or so are kept decoded.

import type { Voice } from './desk';

const KEEP = 14;
/** A phone with little memory: sounds are kept at two thirds of the rate there, which costs only what is above 16 kHz. */
export const SMALL = ((navigator as { deviceMemory?: number }).deviceMemory ?? 8) <= 4;

/** Where a file of the game's is. (A page with no address of its own, as an app may be handed one, has only the name: the one-file game knows it by that.) */
export function placeOf(file: string): string {
  try {
    return new URL(file, document.baseURI).href;
  } catch {
    return file;
  }
}

/** A file of the game's (public/...). A line that drops is tried again, `tries` times in all; null if it cannot be had. */
export async function bytesOf(file: string, tries = 4): Promise<ArrayBuffer | null> {
  for (let wait = 1500; ; wait *= 3) {
    try {
      const r = await fetch(placeOf(file));
      if (r.ok) return await r.arrayBuffer();
      if (r.status < 500 && r.status !== 429) return null;
    } catch {
      /* no line, just now */
    }
    if (--tries <= 0) return null;
    await new Promise((on) => setTimeout(on, wait));
  }
}

let read = 0;
let unread = 0;
/** Every recording is an Ogg Vorbis file, and an iPhone reads those only from iOS 18.4. Where none can be read, no more are sent for: everything is drawn, and at once. */
export const deaf = (): boolean => unread > 1 && !read;
/** Bytes made into a sound; null if this browser cannot read them. */
export async function decoded(ctx: BaseAudioContext, bytes: ArrayBuffer): Promise<AudioBuffer | null> {
  try {
    const b = await ctx.decodeAudioData(bytes);
    read++;
    return b;
  } catch {
    unread++;
    return null;
  }
}

/** Fetched before the page has been let sound (Bank.ahead), and waiting to be decoded. */
const early = new Map<string, Promise<ArrayBuffer | null>>();
let asked: Promise<Record<string, Voice>> | null = null;
/** What instruments there are. (If it could not be had, it is asked for again the next time.) */
function index(): Promise<Record<string, Voice>> {
  asked ??= bytesOf('bank/bank.json')
    .then((b) => JSON.parse(new TextDecoder().decode(b!)) as Record<string, Voice>)
    .catch(() => {
      asked = null;
      return {};
    });
  return asked;
}

export class Bank {
  private list: Record<string, Voice> | null = null;
  private readonly got = new Map<string, AudioBuffer>();
  private readonly coming = new Map<string, Promise<void>>();

  constructor(private readonly ctx: BaseAudioContext) {}

  /** Send for these now, before there is anything to play them on: the first piece is then heard at the first touch, and not when its files have come. */
  static async ahead(names: string[]): Promise<void> {
    const list = await index();
    for (const n of names) if (list[n] && !early.has(list[n].file)) early.set(list[n].file, bytesOf(`bank/${list[n].file}`));
  }

  /** Have these ready. Resolves when they are, or could not be had. `inUse`: which are being played, when it comes to letting some go. */
  async need(names: Iterable<string>, inUse: () => Set<string> = () => new Set()): Promise<void> {
    if (deaf()) return;
    const list = (this.list = await index());
    const want = [...new Set(names)].filter((n) => list[n]);
    await Promise.all(want.map((n) => this.fetch(n, list[n])));
    for (const n of want) {
      // The most lately used last.
      const b = this.got.get(n);
      if (!b) continue;
      this.got.delete(n);
      this.got.set(n, b);
    }
    if (this.got.size <= KEEP) return;
    const kept = inUse();
    for (const k of [...this.got.keys()]) {
      if (this.got.size <= KEEP) break;
      if (!kept.has(k) && !want.includes(k)) this.got.delete(k);
    }
  }

  private fetch(name: string, v: Voice): Promise<void> {
    if (this.got.has(name)) return Promise.resolve();
    let p = this.coming.get(name);
    if (!p) {
      p = (async () => {
        const bytes = (await early.get(v.file)) ?? (await bytesOf(`bank/${v.file}`));
        early.delete(v.file);
        const b = bytes && (await decoded(SMALL ? new OfflineAudioContext(1, 1, 32000) : this.ctx, bytes));
        // (Without it, it stays drawn.)
        if (b) this.got.set(name, b);
        this.coming.delete(name);
      })();
      this.coming.set(name, p);
    }
    return p;
  }

  get(name: string): { v: Voice; buf: AudioBuffer } | null {
    const buf = this.got.get(name);
    return buf && this.list?.[name] ? { v: this.list[name], buf } : null;
  }

  loaded(): string[] {
    return [...this.got.keys()];
  }
}
