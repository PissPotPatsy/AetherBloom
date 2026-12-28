// Who is talking to whom, and how they look while they do it. walk.ts writes it, bustpass.ts draws it: the two heads
// beside every conversation. (No drawing here, so the walk can say who is there without knowing how they are made.)

export type PortraitKey = 'sera' | 'aubel' | 'dace' | 'bryn' | 'linnet' | 'maud' | 'vespera' | 'baker' | 'odalys' | 'pell' | 'ilm' | 'tamsin' | 'hesk' | 'ashgrey' | 'cinder' | 'effie' | 'keeper' | 'isk' | 'amos' | 'wren' | 'sallow' | 'ottilie' | 'tollen';
export type Expr = 'calm' | 'smile' | 'sad' | 'shock' | 'sing' | 'blank';

export const BUST_NAMES: Record<PortraitKey, string> = {
  sera: 'SERA', aubel: 'MOTHER AUBEL', dace: 'DACE ROOK', bryn: 'BRYN HARROW', linnet: 'LINNET CRANE', maud: 'MAUD FERROW',
  vespera: 'VESPERA', baker: 'THE BAKER', odalys: 'ODALYS FENN', pell: 'PELL', ilm: 'ILM', tamsin: 'TAMSIN QUILL', hesk: 'HESK FENN',
  ashgrey: 'A WOMAN IN ASH-GREY', cinder: 'CINDER', effie: 'EFFIE HARROW', keeper: 'ANNIS KELL', isk: 'ISK MARROW',
  amos: 'GRANDFATHER SALT', wren: 'WREN ASHGRAFT', sallow: 'HOB SALLOW', ottilie: 'OTTILIE QUAIRE', tollen: 'TOLLEN',
};
/** A name plate changed by the story: Cinder is AMA once the name holds. */
export function namePlate(key: PortraitKey, name: string): void {
  BUST_NAMES[key] = name;
}

export interface Sitter {
  key: PortraitKey;
  expr: Expr;
  /** Their words are being printed now. */
  talking: boolean;
  /** This line is theirs. */
  speaking: boolean;
  tear: boolean;
  /** Lantern-light from under the page. */
  glow: boolean;
}

/** The two seats, left and right of the page. An empty one lets whoever sat there go back into the dark. */
export const busts = {
  seat: [null, null] as [Sitter | null, Sitter | null],
  /** How far each has come out of the dark (0 to 1), and who it is: for whoever prints the name under them. */
  shown: [0, 0] as [number, number],
  who: [null, null] as [PortraitKey | null, PortraitKey | null],
  /** Who is likely to speak soon: their heads are made ahead, so nobody's first line waits for their face. */
  soon: [] as Array<{ key: PortraitKey; expr: Expr }>,
  /** Everyone at once, for looking at: set by the picture tools, never by the game. */
  sheet: null as null | Array<Sitter & { x: number; y: number; k: number; side: number }>,
};
