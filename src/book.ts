import { INK, Screen, toScript } from './render';

/**
 * Ilm's book, out of his hands and floating, drawn in three-quarter view: seen from a little above and
 * to the side, so it reads as a real book with thickness. Closed, it is a plum block with a bone edge of
 * pages. Open, two pages lie in a shallow V either side of the spine, lined with writing, and turning
 * pages rise off the right side, stand up over the spine and fall to the left.
 *
 * The book is 17 cells wide and four tall; (x, y) is its top-left.
 */
export interface BookState {
  /** 0 shut, 1 lying open; between, the cover is swinging over. */
  open: number;
  /** Pages in the air, each an angle from 0 (lying on the right) to PI (lying on the left). */
  flips: number[];
  /** When the page is found: the ink its writing lights in. */
  glow?: number;
  /** A letter standing up off the found page, rising (0 to 1). */
  letter?: number;
  /** Which letter. */
  mark?: string;
}

function put(s: Screen, x: number, y: number, ch: string, fg: number, bg?: number): void {
  s.set(Math.round(x), Math.round(y), ch, fg, bg);
}

/**
 * A reading from the book over time `e` (seconds), for a spell that goes at `goAt`: it opens, the pages
 * run (fast, then slower) through `turns` pages, the page is found and lights, and after the spell it shuts.
 */
export function bookAt(e: number, goAt: number, turns: number, ink: number, mark: string): BookState {
  const openAt = 0.3;
  const opened = 0.44;
  const found = goAt - 0.18;
  if (e < openAt) return { open: 0, flips: [] };
  if (e < opened) return { open: (e - openAt) / (opened - openAt), flips: [] };
  if (e < found) {
    const f = (e - opened) / (found - opened);
    const q = (1 - (1 - f) ** 2) * turns;
    const flips: number[] = [];
    for (const lag of [0, 0.45]) {
      const p = q - lag;
      if (p <= 0 || p >= turns) continue;
      flips.push((p - Math.floor(p)) * Math.PI);
    }
    return { open: 1, flips };
  }
  const shutFrom = goAt + 0.95;
  if (e > shutFrom) return { open: Math.max(0, 1 - (e - shutFrom) / 0.2), flips: [] };
  return { open: 1, flips: [], glow: ink, letter: Math.min(1, (e - found) / 0.45), mark };
}

/**
 * Ilm's book as he reads from it: half the size of the open book above, floating in front of him at his
 * chest, opened toward him. From where we stand it is seen from the side and behind, the way you see a
 * book someone else is reading: the spine away from him, the two covers spread in a shallow V, the page
 * block between them, and the pages' faces turned to him. A page turning swings across the V from one
 * cover to the other. `reader` is the side he stands on (1 right, -1 left); (x, y) is the top-left of the
 * book's seven cells by three.
 */
export function drawReadingBook(s: Screen, x: number, y: number, b: BookState, reader: 1 | -1): void {
  const W2 = 7;
  // Columns counted from the spine toward the reader.
  const col = (i: number): number => (reader > 0 ? x + i : x + W2 - 1 - i);
  const lean = (ch: string): string => (reader > 0 ? ch : ch === '/' ? '\\' : ch === '\\' ? '/' : ch === '<' ? '>' : ch);
  const glow = b.glow;
  if (b.open <= 0) {
    // Shut and floating: the boards with the page block between, edge on.
    put(s, col(0), y + 1, lean('<'), INK.bone, INK.plum);
    for (let i = 1; i < W2 - 1; i++) put(s, col(i), y + 1, '=', INK.paper, INK.plum);
    put(s, col(W2 - 1), y + 1, '|', INK.bone, INK.plum);
    return;
  }
  // The covers, spread as it opens: a board above and a board below, meeting at the spine.
  const reach = Math.max(1, Math.round(b.open * (W2 - 2)));
  put(s, col(0), y + 1, lean('<'), INK.bone, INK.plum);
  for (let i = 1; i <= reach; i++) {
    put(s, col(i), y, i === reach ? "'" : '_', INK.bone, i === reach ? undefined : INK.plum);
    put(s, col(i), y + 2, i === reach ? ',' : '-', INK.bone, i === reach ? undefined : INK.plum);
  }
  // The page block between the boards, and the open faces at the reader's end, lit when the page is found.
  for (let i = 1; i < W2 - 1; i++) put(s, col(i), y + 1, i < reach ? '=' : ' ', INK.dust, i < reach ? INK.paper : undefined);
  if (b.open >= 1) put(s, col(W2 - 1), y + 1, ']', glow ?? INK.slate, glow !== undefined ? INK.paper : INK.bone);
  // Pages turning: each swings from the lower board, across the block, to the upper one.
  for (const a of b.flips) {
    const row = a < Math.PI / 3 ? y + 2 : a < (Math.PI * 2) / 3 ? y + 1 : y;
    const ch = row === y + 2 ? lean('\\') : row === y ? lean('/') : '-';
    for (let i = 1; i < W2 - 1; i++) put(s, col(i), row, i === W2 - 2 ? "'" : ch, INK.paper, row === y + 1 ? INK.bone : undefined);
  }
  // The word, standing up off the found page and rising toward him.
  if (b.letter !== undefined && b.letter < 1) {
    const ly = y - Math.round(b.letter * 3);
    put(s, col(W2 - 2), ly, b.mark ?? toScript('i'), INK.paper);
    if (b.letter > 0.3) put(s, col(W2 - 2), ly + 1, '.', glow ?? INK.gold);
  }
}
