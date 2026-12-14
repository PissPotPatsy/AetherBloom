import { INK, Screen } from './render';
import { Fine, fine } from './fine';

/**
 * Portraits for the cutscenes: head and shoulders at close-up scale in fine print, lit from the left
 * by lantern-light. They blink, they talk while their line is being printed, and they change
 * expression with the scene. Inserts are close-ups of things: a shade being cut, a lamp in two hands.
 */

export type PortraitKey = 'sera' | 'aubel' | 'dace' | 'bryn' | 'linnet' | 'maud' | 'vespera' | 'baker' | 'odalys' | 'pell' | 'ilm' | 'tamsin' | 'hesk' | 'ashgrey' | 'cinder' | 'effie' | 'keeper' | 'isk' | 'amos' | 'wren' | 'sallow' | 'ottilie' | 'tollen';
export type Expr = 'calm' | 'smile' | 'sad' | 'shock' | 'sing' | 'blank';

interface Look {
  skin: number;
  shade: number;
  coat: number;
  coatLit: number;
  coatDark: number;
  hair: number;
  hairDark: number;
  eye: number;
  head: 'hood' | 'cap' | 'bun' | 'curls' | 'shawl' | 'veil';
  age?: number;
  spectacles?: boolean;
  freckles?: boolean;
  collar?: number;
}

const LOOKS: Record<PortraitKey, Look> = {
  sera: { skin: INK.bone, shade: INK.dust, coat: INK.dust, coatLit: INK.lilac, coatDark: INK.slate, hair: INK.slate, hairDark: INK.panel, eye: INK.slate, head: 'hood' },
  aubel: { skin: INK.bone, shade: INK.dust, coat: INK.dust, coatLit: INK.lilac, coatDark: INK.slate, hair: INK.dust, hairDark: INK.slate, eye: INK.teal, head: 'bun', age: 2, collar: INK.brass },
  dace: { skin: INK.bone, shade: INK.dust, coat: INK.dust, coatLit: INK.lilac, coatDark: INK.slate, hair: INK.brass, hairDark: INK.ember, eye: INK.sage, head: 'curls', freckles: true },
  bryn: { skin: INK.bone, shade: INK.dust, coat: INK.brass, coatLit: INK.gold, coatDark: INK.dust, hair: INK.sage, hairDark: INK.teal, eye: INK.frost, head: 'cap', freckles: false, collar: INK.bone },
  linnet: { skin: INK.bone, shade: INK.dust, coat: INK.slate, coatLit: INK.frost, coatDark: INK.panel, hair: INK.dust, hairDark: INK.slate, eye: INK.plum, head: 'bun', spectacles: true, collar: INK.bone },
  maud: { skin: INK.bone, shade: INK.dust, coat: INK.slate, coatLit: INK.lilac, coatDark: INK.panel, hair: INK.lilac, hairDark: INK.slate, eye: INK.slate, head: 'shawl', age: 2 },
  baker: { skin: INK.bone, shade: INK.rose, coat: INK.plum, coatLit: INK.rose, coatDark: INK.slate, hair: INK.paper, hairDark: INK.bone, eye: INK.slate, head: 'cap', age: 1, collar: INK.bone },
  vespera: { skin: INK.bone, shade: INK.dust, coat: INK.plum, coatLit: INK.lilac, coatDark: INK.panel, hair: INK.plum, hairDark: INK.panel, eye: INK.ink, head: 'veil' },
  odalys: { skin: INK.bone, shade: INK.dust, coat: INK.plum, coatLit: INK.rose, coatDark: INK.panel, hair: INK.plum, hairDark: INK.panel, eye: INK.ember, head: 'bun', collar: INK.ember },
  ilm: { skin: INK.bone, shade: INK.dust, coat: INK.slate, coatLit: INK.frost, coatDark: INK.panel, hair: INK.paper, hairDark: INK.bone, eye: INK.frost, head: 'hood', age: 2 },
  tamsin: { skin: INK.bone, shade: INK.dust, coat: INK.plum, coatLit: INK.lilac, coatDark: INK.panel, hair: INK.ember, hairDark: INK.plum, eye: INK.brass, head: 'shawl', age: 1, collar: INK.gold },
  // Odalys's elder sister: the same bun and the family's ember eyes, her hair gone grey with ash.
  hesk: { skin: INK.bone, shade: INK.dust, coat: INK.slate, coatLit: INK.dust, coatDark: INK.panel, hair: INK.dust, hairDark: INK.slate, eye: INK.ember, head: 'bun', age: 1, collar: INK.ember },
  // Cinder: charcoal for skin, the names burned off it; embers in the cracks.
  cinder: { skin: INK.slate, shade: INK.panel, coat: INK.panel, coatLit: INK.slate, coatDark: INK.ink, hair: INK.ink, hairDark: INK.ink, eye: INK.gold, head: 'cap', collar: INK.ember },
  ashgrey: { skin: INK.bone, shade: INK.dust, coat: INK.slate, coatLit: INK.dust, coatDark: INK.panel, hair: INK.dust, hairDark: INK.slate, eye: INK.ember, head: 'bun', age: 1, collar: INK.ember },
  pell: { skin: INK.ink, shade: INK.ink, coat: INK.panel, coatLit: INK.slate, coatDark: INK.ink, hair: INK.panel, hairDark: INK.ink, eye: INK.gold, head: 'hood', age: 2 },
  // Bryn's younger sister: the Harrow cap and sea-green hair, a softer coat; expecting in spring.
  effie: { skin: INK.bone, shade: INK.rose, coat: INK.sage, coatLit: INK.frost, coatDark: INK.teal, hair: INK.sage, hairDark: INK.teal, eye: INK.frost, head: 'cap', freckles: true, collar: INK.bone },
  // Annis Kell, the Keeper of the Still: the one who said no. Old, a grey shawl, a brass pin, tired eyes that still look at things.
  keeper: { skin: INK.bone, shade: INK.dust, coat: INK.dust, coatLit: INK.lilac, coatDark: INK.slate, hair: INK.bone, hairDark: INK.dust, eye: INK.brass, head: 'shawl', age: 2, collar: INK.brass },
  // Isk Marrow, the salt-midwife: old, a salt-white shawl, eyes the grey-green of brine.
  isk: { skin: INK.bone, shade: INK.dust, coat: INK.bone, coatLit: INK.paper, coatDark: INK.dust, hair: INK.paper, hairDark: INK.bone, eye: INK.teal, head: 'shawl', age: 2, collar: INK.frost },
  // Grandfather Salt: kept in brine for decades, his skin and hair gone white with it, crystal on his lashes.
  // Wren Ashgraft: ash-fair hair tied back, teal eyes, the violet smock with a sage collar.
  wren: { skin: INK.bone, shade: INK.dust, coat: INK.plum, coatLit: INK.lilac, coatDark: INK.panel, hair: INK.dust, hairDark: INK.slate, eye: INK.teal, head: 'bun', freckles: true, collar: INK.sage },
  // Hob Sallow, the oldest gardener still walking: glass to both shoulders, a gardener's cap, sap-green eyes.
  sallow: { skin: INK.bone, shade: INK.dust, coat: INK.sage, coatLit: INK.frost, coatDark: INK.teal, hair: INK.bone, hairDark: INK.dust, eye: INK.sage, head: 'cap', age: 2, collar: INK.frost },
  // Ottilie Quaire, the Registrar: grey hair in a clerk's bun, spectacles, slate eyes, plum and gold, ink to the wrist.
  ottilie: { skin: INK.bone, shade: INK.dust, coat: INK.plum, coatLit: INK.lilac, coatDark: INK.panel, hair: INK.dust, hairDark: INK.slate, eye: INK.slate, head: 'bun', age: 1, spectacles: true, collar: INK.gold },
  // Tollen: a bell where the face was, a warm eye in the slit, the ringer's scarf at the neck.
  tollen: { skin: INK.brass, shade: INK.dust, coat: INK.slate, coatLit: INK.dust, coatDark: INK.panel, hair: INK.brass, hairDark: INK.dust, eye: INK.gold, head: 'cap', collar: INK.ember },
  amos: { skin: INK.paper, shade: INK.frost, coat: INK.frost, coatLit: INK.paper, coatDark: INK.teal, hair: INK.paper, hairDark: INK.bone, eye: INK.teal, head: 'curls', age: 2, collar: INK.bone },
};

const NAMES: Record<PortraitKey, string> = {
  sera: 'SERA',
  aubel: 'MOTHER AUBEL',
  dace: 'DACE ROOK',
  bryn: 'BRYN HARROW',
  linnet: 'LINNET CRANE',
  maud: 'MAUD FERROW',
  vespera: 'VESPERA',
  baker: 'THE BAKER',
  odalys: 'ODALYS FENN',
  pell: 'PELL',
  ilm: 'ILM',
  tamsin: 'TAMSIN QUILL',
  hesk: 'HESK FENN',
  ashgrey: 'A WOMAN IN ASH-GREY',
  cinder: 'CINDER',
  effie: 'EFFIE HARROW',
  keeper: 'ANNIS KELL',
  isk: 'ISK MARROW',
  amos: 'GRANDFATHER SALT',
  wren: 'WREN ASHGRAFT',
  sallow: 'HOB SALLOW',
  ottilie: 'OTTILIE QUAIRE',
  tollen: 'TOLLEN',
};

function hash(x: number, y: number): number {
  let h = Math.imul(x + 5, 374761393) ^ Math.imul(y + 3, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}

export interface PortraitState {
  expr: Expr;
  talking: boolean;
  /** Lantern-light from below the frame, once Sera carries the lamp. */
  glow?: boolean;
  /** A tear on the lit cheek. */
  tear?: boolean;
}

/**
 * Tollen: not a face. A bell where the head was, one slit of an eye that is warm, the clapper that is his voice,
 * and a ringer's scarf still knotted round the neck of the urn.
 */
function paintBellBust(f: Fine, cx: number, top: number, t: number, st: PortraitState): void {
  // He rings a little when he speaks: the bell rocks on its neck and the clapper swings under it.
  const swing = st.talking ? Math.sin(t * 9) * 2.2 : Math.sin(t * 1.3) * 0.6;
  const by = top + 26;
  const sx = (y: number): number => (swing * (62 - (y - by))) / 62;
  // The dome and the flared lip, gold where the light from the left rakes it, dust on the far side.
  for (let y = 0; y <= 58; y++) {
    const half = y < 26 ? Math.sqrt(Math.max(0, 1 - ((26 - y) / 26) ** 2)) * 21 : 21 + ((y - 26) / 32) * 9;
    const mid = cx + sx(by + y);
    for (let x = Math.ceil(mid - half); x <= Math.floor(mid + half); x++) {
      const u = (x - (mid - half)) / (2 * half);
      f.plot(x, by + y, u < 0.2 ? INK.gold : u > 0.8 ? INK.dust : u > 0.62 && (x + y) % 2 === 0 ? INK.dust : INK.brass);
    }
  }
  // The crown it hung by, and two worn bands.
  f.rect(cx - 3 + Math.round(sx(by - 4)), by - 5, 7, 6, INK.dust);
  f.line(cx - 18 + sx(by + 18), by + 18, cx + 18 + sx(by + 18), by + 18, INK.dust);
  f.line(cx - 29 + sx(by + 57), by + 57, cx + 29 + sx(by + 57), by + 57, INK.gold);
  f.line(cx - 30 + sx(by + 58), by + 58, cx + 30 + sx(by + 58), by + 58, INK.gold);
  // The slit: narrower when he is sad, wide open when he is startled, shut on a blank.
  const eh = st.expr === 'blank' ? 0 : st.expr === 'sad' ? 2 : st.expr === 'shock' ? 6 : 4;
  const ex = cx - 12 + Math.round(sx(by + 30));
  f.rect(ex - 1, by + 28, 26, 8, INK.ink);
  if (eh) f.rect(ex + 1, by + 32 - Math.ceil(eh / 2), 22, eh, st.expr === 'shock' ? INK.paper : INK.gold);
  if (eh && st.expr !== 'sad') f.rect(ex + 9, by + 32 - Math.ceil(eh / 2), 5, eh, INK.paper);
  // The clapper, which is his voice.
  const clap = cx + (st.talking ? Math.sin(t * 9 + 1.2) * 7 : Math.sin(t * 1.3 + 1) * 1.5);
  f.line(cx + sx(by + 58), by + 59, clap, by + 66, INK.dust);
  f.ellipse(clap, by + 68, 3.5, 3.5, INK.brass);
  f.ellipse(clap - 1, by + 67, 1.2, 1.2, INK.gold);
  // The neck of the urn, and the scarf knotted on it, its ends hanging.
  f.rect(cx - 5, by + 74, 10, 10, INK.brass);
  f.line(cx - 5, by + 74, cx - 5, by + 83, INK.gold);
  const shell = (x: number): number => (x < cx - 22 ? INK.lilac : x > cx + 18 ? INK.slate : INK.dust);
  f.poly([[cx - 36, top + 128], [cx - 33, top + 104], [cx - 20, top + 94], [cx + 20, top + 94], [cx + 33, top + 104], [cx + 36, top + 128]], shell);
  f.line(cx - 34, top + 112, cx + 34, top + 112, INK.brass);
  f.line(cx - 34, top + 113, cx + 34, top + 113, INK.brass);
  for (let x = cx - 30; x <= cx + 30; x += 6) f.plot(x, top + 112, INK.gold);
  f.rect(cx - 12, by + 78, 24, 6, INK.ember);
  f.line(cx - 12, by + 78, cx + 11, by + 78, INK.rose);
  f.poly([[cx + 4, by + 84], [cx + 10, by + 84], [cx + 13, by + 100], [cx + 7, by + 100]], INK.ember);
  f.poly([[cx + 9, by + 84], [cx + 14, by + 84], [cx + 20, by + 96], [cx + 15, by + 97]], INK.rose);
}

/**
 * One head and shoulders, painted into the dot layer with its centre-top at (cx, top) in dots.
 * The figure faces right of frame (toward the middle of the page) when facing = 1, left when -1.
 */
export function paintBust(f: Fine, cx: number, top: number, t: number, key: PortraitKey, st: PortraitState, facing: 1 | -1 = 1): void {
  if (key === 'tollen') {
    paintBellBust(f, cx, top, t, st);
    return;
  }
  const L = LOOKS[key];
  const hx = cx;
  const hy = top + 52;
  const rx = 14;
  const ry = 21;
  // Light comes from the left of the frame; 'lit' is the side toward it.
  const lit = (x: number): boolean => x < hx - 3;
  const far = (x: number): boolean => x > hx + 8;

  // Neck, under the collar.
  f.rect(hx - 4, hy + 15, 8, 14, L.shade);

  // Shoulders and coat.
  const coat = (x: number): number => (x < cx - 26 ? L.coatLit : x > cx + 22 ? L.coatDark : L.coat);
  f.poly(
    [
      [cx - 33, top + 128],
      [cx - 31, top + 100],
      [cx - 20, top + 88],
      [cx - 7, top + 82],
      [cx + 7, top + 82],
      [cx + 20, top + 88],
      [cx + 31, top + 100],
      [cx + 33, top + 128],
    ],
    coat,
  );
  // A fold or two, and the collar.
  f.line(cx - 12, top + 96, cx - 14, top + 127, L.coatDark);
  f.line(cx + 14, top + 98, cx + 16, top + 127, L.coatDark);
  if (L.collar !== undefined) {
    f.line(cx - 9, top + 82, cx, top + 94, L.collar);
    f.line(cx + 9, top + 82, cx, top + 94, L.collar);
    f.line(cx - 8, top + 82, cx, top + 93, L.collar);
    f.line(cx + 8, top + 82, cx, top + 93, L.collar);
  }
  if (key === 'aubel') {
    // An apron strap of oiled leather, and a lampwright's knife in the bib.
    f.line(cx - 15, top + 86, cx - 10, top + 127, INK.brass);
    f.line(cx - 14, top + 86, cx - 9, top + 127, INK.brass);
    f.line(cx + 4, top + 104, cx + 6, top + 114, INK.bone);
  }
  if (key === 'bryn') {
    for (let i = 0; i < 18; i++) f.plot(cx - 30 + hash(i, 1) * 60, top + 100 + hash(i, 2) * 26, INK.bone);
  }
  if (key === 'linnet') {
    f.rect(cx + 18, top + 108, 4, 4, INK.frost);
    f.plot(cx + 19, top + 109, INK.ink);
  }
  if (key === 'tamsin') {
    // A stoppered jar at her shoulder, something faint breathing in it.
    f.rect(cx + 22, top + 96, 8, 12, INK.frost);
    f.rect(cx + 23, top + 94, 6, 2, INK.brass);
    f.rect(cx + 24, top + 100 + Math.round(Math.sin(t * 2) * 2), 4, 3, INK.lilac);
  }
  if (key === 'cinder') {
    // Cracks in the charcoal, red at the bottom, where the names were burned off.
    for (let i = 0; i < 7; i++) {
      const x0 = cx - 14 + hash(i, 71) * 28;
      const y0 = top + 30 + hash(i, 72) * 50;
      for (let k = 0; k < 5; k++) f.plot(x0 + k * (hash(i, 73) > 0.5 ? 1 : -1), y0 + k, k > 2 && Math.sin(t * 2 + i) > -0.3 ? INK.ember : INK.ink);
    }
  }
  if (key === 'hesk' || key === 'ashgrey') {
    // Ash on her cheek, and name-stones on a cord at her throat, each burned with a name.
    for (let i = 0; i < 9; i++) f.plot(cx - 10 + hash(i, 41) * 10, top + 56 + hash(i, 42) * 12, INK.slate);
    for (let i = 0; i < 4; i++) f.rect(cx - 12 + i * 7, top + 90, 5, 4, i % 2 ? INK.ember : INK.dust);
  }
  if (key === 'amos') {
    // Salt crusted on him: white grains on the brow and cheek, and crystal catching on the lashes.
    for (let i = 0; i < 16; i++) f.plot(cx - 16 + hash(i, 81) * 32, top + 20 + hash(i, 82) * 50, i % 3 ? INK.paper : INK.frost);
    for (let i = 0; i < 5; i++) if (Math.sin(t * 2 + i) > 0.4) f.plot(cx - 10 + i * 5, top + 50, INK.paper);
  }
  if (key === 'wren' || key === 'sallow') {
    // A glass hand raised to the chin, clear, the light going through it in lilac and catching on the edges;
    // Hob's glass runs on up the arm and over the shoulder.
    const hx0 = cx - 20;
    const hy0 = top + 78;
    for (let i = 0; i < 4; i++) f.line(hx0 + i * 3, hy0 + 14, hx0 + 2 + i * 3, hy0 + 2 - (i === 1 || i === 2 ? 3 : 0), (x, y) => ((x + y) % 4 === 0 ? INK.paper : INK.frost));
    f.poly([[hx0 - 1, hy0 + 12], [hx0 + 12, hy0 + 12], [hx0 + 10, hy0 + 30], [hx0 + 1, hy0 + 30]], (x, y) => ((x + y + Math.floor(t * 3)) % 6 === 0 ? INK.paper : (x + y) % 3 === 0 ? INK.lilac : INK.frost));
    if (key === 'sallow') f.poly([[cx - 34, top + 86], [cx - 14, top + 84], [cx - 10, top + 128], [cx - 36, top + 128]], (x, y) => ((x * 2 + y) % 5 === 0 ? INK.paper : (x + y) % 3 === 0 ? INK.lilac : INK.frost));
  }
  if (key === 'ottilie') {
    // Her hands, folded at the collar, black with ink to the wrist; a pen behind her ear.
    f.poly([[cx - 14, top + 96], [cx + 2, top + 96], [cx + 4, top + 110], [cx - 16, top + 110]], (x, y) => ((x + y) % 4 === 0 ? INK.plum : INK.ink));
    f.line(cx + 14, top + 30, cx + 22, top + 18, INK.bone);
    f.plot(cx + 22, top + 18, INK.ink);
  }
  if (key === 'odalys') {
    // Her left arm and shoulder wrapped in linen, a stranger's name coming up through it like a bruise.
    for (let y = top + 92; y < top + 128; y += 4) f.line(cx - 32, y, cx - 14, y - 3, INK.bone);
    for (let i = 0; i < 7; i++) f.plot(cx - 28 + i * 2, top + 108 + (i % 2), INK.plum);
    // The red scarf at her throat.
    f.poly([[cx - 10, top + 82], [cx + 10, top + 82], [cx + 6, top + 92], [cx - 6, top + 92]], INK.ember);
  }


  // Hair or headwear behind the head.
  if (L.head === 'hood' || L.head === 'shawl' || L.head === 'veil') {
    // Only the hood's outer edge catches the light; the rest is cloth in shadow.
    const hood = (x: number): number => (x < hx - rx - 2 ? L.coatLit : x > hx + rx ? L.coatDark : L.coat);
    f.ellipse(hx, hy - 4, rx + 6, ry + 8, hood);
    f.poly(
      [
        [hx - rx - 6, hy],
        [hx + rx + 6, hy],
        [hx + rx + 9, hy + 34],
        [hx - rx - 9, hy + 34],
      ],
      hood,
    );
  } else if (L.head === 'bun') {
    f.ellipse(hx + 7, hy - 22, 8, 9, (x) => (lit(x) ? L.hair : L.hairDark));
    f.ellipse(hx, hy - 4, rx + 2, ry + 1, (x) => (lit(x) ? L.hair : L.hairDark));
  } else if (L.head === 'curls') {
    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * Math.PI * 2;
      f.ellipse(hx + Math.cos(a) * (rx - 1), hy - 6 + Math.sin(a) * (ry - 3) * 0.9, 4, 4, Math.cos(a) < 0 ? L.hair : L.hairDark);
    }
  }

  // The face: skin, a shadow side, a rim of light on the lit edge.
  if (key === 'pell') {
    // A Ferryman has no face anyone remembers: the hood is dark all the way in, and two small lights in it.
    const hood = (x: number): number => (x < hx - rx - 2 ? L.coatLit : L.coat);
    f.poly(
      [
        [hx - rx - 6, hy - 4],
        [hx - rx - 4, hy - 20],
        [hx, hy - ry - 9],
        [hx + rx + 4, hy - 20],
        [hx + rx + 6, hy - 4],
        [hx + rx + 8, hy + 30],
        [hx - rx - 8, hy + 30],
      ],
      hood,
    );
    f.ellipse(hx, hy + 2, rx - 2, ry - 3, INK.ink);
    const blinkP = (t * 0.23) % 1 < 0.03;
    if (!blinkP) {
      f.rect(hx - 6, hy - 1, 2, 1, INK.gold);
      f.rect(hx + 4, hy - 1, 2, 1, INK.gold);
    }
    // The pole across his shoulder.
    f.line(cx + 26, top + 20, cx + 34, top + 128, INK.brass);
    f.outline(INK.ink);
    return;
  }
  if (L.head === 'veil') {
    // Vespera: no face, only a bone mask in the veil's opening, smooth as a lamp shade.
    f.ellipse(hx, hy, rx - 3, ry - 3, INK.ink);
    f.ellipse(hx - 1, hy + 1, rx - 6, ry - 5, (x) => (x > hx + 3 ? INK.dust : INK.bone));
    f.rect(hx - 6, hy - 3, 4, 1, INK.ink);
    f.rect(hx + 2, hy - 3, 4, 1, INK.ink);
    if (st.expr === 'sing') f.ellipse(hx - 1, hy + 9, 2, 2 + Math.abs(Math.sin(t * 3)) * 1.5, INK.ink);
    else f.line(hx - 3, hy + 9, hx + 1, hy + 9, INK.dust);
    // Seams of the veil, the spell list.
    for (let r = -16; r < 34; r += 5) {
      f.plot(hx - rx - 4, hy + r, INK.lilac);
      f.plot(hx + rx + 4, hy + r + 2, INK.plum);
    }
    f.outline(INK.ink);
    return;
  }
  f.ellipse(hx, hy, rx, ry, (x, y) => {
    // A rim of lantern-light on the near cheek; shadow only at the far edge and under the jaw.
    if (x < hx - rx + 1.5 && y > hy - 8 && y < hy + 12) return INK.paper;
    if (far(x) && (x - hx) * (x - hx) / (rx * rx) + ((y - hy) * (y - hy)) / (ry * ry) > 0.45) return L.shade;
    if (y > hy + 15 && x > hx - 4) return L.shade;
    return L.skin;
  });
  // Ears.
  f.ellipse(hx + rx - 1, hy + 2, 2, 4, L.shade);

  // Hair or headwear in front of the face.
  if (L.head === 'hood' || L.head === 'shawl') {
    const hood = (x: number): number => (x < hx - rx - 2 ? L.coatLit : x > hx + rx ? L.coatDark : L.coat);
    // The brim comes down over the brow; the face sits in its shadow.
    f.poly(
      [
        [hx - rx - 6, hy - 4],
        [hx - rx - 4, hy - 20],
        [hx, hy - ry - 8],
        [hx + rx + 4, hy - 20],
        [hx + rx + 6, hy - 4],
        [hx + rx - 2, hy - 12],
        [hx - rx + 2, hy - 12],
      ],
      hood,
    );
    if (L.head === 'hood') {
      // A lock of slate hair escaping the hood.
      f.line(hx - rx + 2, hy - 11, hx - rx + 3, hy - 2, L.hair);
      f.line(hx - rx + 3, hy - 11, hx - rx + 4, hy - 4, L.hair);
    } else {
      f.line(hx - rx + 2, hy - 11, hx + rx - 2, hy - 11, L.hair);
    }
  } else if (L.head === 'cap') {
    f.ellipse(hx, hy - 15, rx + 2, 9, (x) => (lit(x) ? L.hair : L.hairDark));
    f.rect(hx - rx - 1, hy - 12, 2 * rx + 2, 3, L.hairDark);
    if (key === 'bryn') {
      for (let x = hx - rx; x < hx + rx; x += 2) f.plot(x, hy - 18, L.hairDark);
      f.ellipse(hx + 2, hy - 26, 3, 3, INK.bone);
    }
  } else if (L.head === 'bun') {
    f.poly(
      [
        [hx - rx - 1, hy - 2],
        [hx - rx, hy - 16],
        [hx, hy - ry - 2],
        [hx + rx, hy - 16],
        [hx + rx + 1, hy - 2],
        [hx + 4, hy - 13],
        [hx - 6, hy - 11],
      ],
      (x) => (lit(x) ? L.hair : L.hairDark),
    );
    if (key === 'linnet') f.line(hx + 2, hy - 30, hx + 14, hy - 24, INK.brass);
  } else if (L.head === 'curls') {
    for (let i = 0; i < 9; i++) f.ellipse(hx - 12 + i * 3, hy - 15 + (i % 2) * 2, 3, 3, i < 4 ? L.hair : L.hairDark);
  }

  // Features, by expression.
  const blink = (t * 0.31 + hash(key.length, 3)) % 1 < 0.035;
  const ex = st.expr;
  if (ex === 'blank') {
    // Unmade: the features are gone. Dace keeps his mouth.
    if (st.talking || key === 'dace') f.ellipse(hx, hy + 11, 3, st.talking && Math.sin(t * 18) > 0 ? 2 : 0.6, INK.ink);
    f.outline(INK.ink);
    return;
  }
  const browY = ex === 'shock' ? hy - 10 : ex === 'smile' ? hy - 8 : hy - 7;
  for (const side of [-1, 1]) {
    const exx = hx + side * 6 - 1;
    // Brows: angled up toward the middle when sad.
    for (let d = -3; d <= 3; d++) {
      const tilt = ex === 'sad' ? -side * d * 0.35 : ex === 'shock' ? 0 : side * d * 0.1;
      f.plot(exx + d, browY + tilt, side > 0 ? L.hairDark : L.hair === INK.paper ? INK.dust : L.hair);
    }
    if (blink) {
      f.line(exx - 3, hy - 3, exx + 3, hy - 3, INK.ink);
      continue;
    }
    const tall = ex === 'shock' ? 5 : ex === 'smile' ? 3 : 4;
    f.rect(exx - 4, hy - 4, 9, tall, side > 0 ? INK.bone : INK.paper);
    f.rect(exx - 1, hy - 4, 4, tall, L.eye);
    f.rect(exx, hy - 3, 2, Math.max(1, tall - 2), INK.ink);
    f.plot(exx - 1, hy - 4, INK.paper);
    // Upper lid and lashes, a touch heavier at the outer corner.
    f.line(exx - 4, hy - 5, exx + 4, hy - 5, INK.ink);
    f.plot(exx + side * 5, hy - 6, INK.ink);
    if (L.age) {
      f.plot(exx + side * 5, hy - 2, L.shade);
      f.plot(exx + side * 5, hy, L.shade);
    }
    if (L.spectacles) {
      f.line(exx - 4, hy - 6, exx + 4, hy - 6, INK.gold);
      f.line(exx - 4, hy, exx + 4, hy, INK.gold);
      f.line(exx - 4, hy - 6, exx - 4, hy, INK.gold);
      f.line(exx + 4, hy - 6, exx + 4, hy, INK.gold);
    }
  }
  if (L.spectacles) f.line(hx - 3, hy - 4, hx + 1, hy - 4, INK.gold);
  if (key === 'ilm') {
    // A long white beard, and frost in it; frost on the hood's edge where he has been standing still.
    f.poly([[hx - 9, hy + 8], [hx + 9, hy + 8], [hx + 6, hy + 30], [hx, hy + 36], [hx - 6, hy + 30]], (x) => (x < hx - 2 ? INK.paper : INK.bone));
    for (let i = 0; i < 10; i++) f.plot(hx - 7 + hash(i, 21) * 14, hy + 12 + hash(i, 22) * 20, INK.frost);
    for (let i = 0; i < 12; i++) f.plot(hx - rx - 6 + hash(i, 23) * 6, hy - 18 + hash(i, 24) * 40, INK.frost);
  }
  // Nose: a stroke of shadow on the far side, a nostril.
  f.line(hx + 1, hy - 1, hx + 2, hy + 5, L.shade);
  f.plot(hx, hy + 6, L.shade);
  // Cheeks and freckles.
  if (ex === 'smile' || L.freckles) for (let i = 0; i < (L.freckles ? 6 : 3); i++) f.plot(hx - 9 + hash(i, 4) * 5, hy + 4 + hash(i, 6) * 3, INK.rose);
  if (L.age && L.age > 1) {
    f.line(hx - 7, hy + 7, hx - 5, hy + 12, L.shade);
    f.line(hx + 7, hy + 7, hx + 5, hy + 12, L.shade);
  }
  // Mouth: talking flaps open and shut while the line prints.
  const open = st.talking && Math.sin(t * 19) > -0.1;
  if (ex === 'shock') f.ellipse(hx, hy + 11, 2.5, 2.5, INK.ink);
  else if (open) {
    f.ellipse(hx, hy + 11, 3.5, 1.6, INK.ink);
    f.line(hx - 2, hy + 13, hx + 2, hy + 13, INK.rose);
  } else if (ex === 'smile') {
    f.line(hx - 4, hy + 10, hx - 2, hy + 11, INK.rose);
    f.line(hx - 2, hy + 11, hx + 2, hy + 11, INK.rose);
    f.line(hx + 2, hy + 11, hx + 4, hy + 10, INK.rose);
  } else if (ex === 'sad') {
    f.line(hx - 4, hy + 12, hx - 2, hy + 11, INK.rose);
    f.line(hx - 2, hy + 11, hx + 2, hy + 11, INK.rose);
    f.line(hx + 2, hy + 11, hx + 4, hy + 12, INK.rose);
  } else f.line(hx - 3, hy + 11, hx + 3, hy + 11, INK.rose);
  if (st.tear) {
    const ty = hy - 1 + ((t * 6) % 12);
    f.plot(hx - 8, ty, INK.frost);
    f.plot(hx - 8, ty + 1, INK.paper);
  }
  if (st.glow) {
    // The lantern below the frame, lighting the chin and the underside of the hood.
    for (let i = 0; i < 16; i++) {
      const x = hx - rx + hash(i, 9) * rx * 1.6;
      const y = hy + 12 + hash(i, 11) * 8;
      if (f.get(Math.round(x), Math.round(y)) === L.skin || f.get(Math.round(x), Math.round(y)) === L.shade) f.plot(x, y, i % 3 ? INK.gold : INK.ember);
    }
  }
  f.outline(INK.ink);
  void facing;
}

/** A framed portrait plate: name below, the bust in fine print (or a plain cell sketch without it). */
export function drawPortrait(s: Screen, x: number, y: number, w: number, h: number, t: number, key: PortraitKey, st: PortraitState, speaking: boolean, facing: 1 | -1): void {
  s.fill(x, y, w, h, INK.ink);
  for (let c = x; c < x + w; c++) {
    s.set(c, y, '-', speaking ? INK.brass : INK.slate);
    s.set(c, y + h - 1, '-', speaking ? INK.brass : INK.slate);
  }
  for (let r = y; r < y + h; r++) {
    s.set(x, r, '|', speaking ? INK.brass : INK.slate);
    s.set(x + w - 1, r, '|', speaking ? INK.brass : INK.slate);
  }
  const cx = (x + w / 2) * 2;
  const top = (y + 1) * 4 - 6;
  if (s.fineOn) {
    paintBust(fine, cx, top, t, key, st, facing);
    if (facing < 0) fine.mirror();
    if (!speaking) fine.dim();
    fine.resolve(s);
  } else {
    // In cells: a hood or hair block, a face, two eyes and a mouth.
    const L = LOOKS[key];
    const mx = Math.floor(x + w / 2);
    const my = y + Math.floor(h / 2) - 2;
    if (key === 'tollen') {
      // A bell, one slit, a clapper, a scarf.
      s.fill(mx - 9, my + 9, 18, h - (my + 9 - y) - 1, INK.dust);
      s.fill(mx - 5, my - 8, 10, 3, INK.brass);
      s.fill(mx - 7, my - 5, 14, 8, INK.brass);
      s.fill(mx - 9, my + 3, 18, 2, INK.gold);
      if (st.expr !== 'blank') s.fill(mx - 4, my - 1, 8, 1, st.expr === 'shock' ? INK.paper : INK.gold);
      s.set(mx + (st.talking && Math.sin(t * 9) > 0 ? 1 : 0), my + 5, 'o', INK.slate, INK.ink);
      s.fill(mx - 4, my + 7, 8, 2, INK.ember);
    } else {
    s.fill(mx - 9, my + 8, 18, h - (my + 8 - y) - 1, L.coat);
    s.fill(mx - 7, my - 9, 14, 6, L.head === 'veil' || L.head === 'hood' || L.head === 'shawl' ? L.coat : L.hair);
    s.fill(mx - 5, my - 4, 10, 11, L.head === 'veil' ? INK.dust : INK.bone);
    if (st.expr !== 'blank') {
      s.set(mx - 2, my, 'o', INK.ink, INK.bone);
      s.set(mx + 2, my, 'o', INK.ink, INK.bone);
    }
    s.set(mx, my + 4, st.talking && Math.sin(t * 19) > 0 ? 'o' : '-', INK.rose, INK.bone);
    }
  }
  const name = NAMES[key];
  s.fill(x + 1, y + h - 2, w - 2, 1, INK.ink);
  s.text(x + Math.floor((w - name.length) / 2), y + h - 2, name, speaking ? INK.gold : INK.dust);
}

/** Close-ups of things: Aubel's knife on the shade, and the lamp in two pairs of hands. */
export function drawInsert(s: Screen, x: number, y: number, w: number, h: number, t: number, kind: 'shade' | 'lamp'): void {
  s.fill(x, y, w, h, INK.ink);
  for (let c = x; c < x + w; c++) {
    s.set(c, y, '-', INK.dust);
    s.set(c, y + h - 1, '-', INK.dust);
  }
  const cx = (x + w / 2) * 2;
  const cy = (y + h / 2) * 4;
  if (!s.fineOn) {
    s.text(x + 3, y + 2, kind === 'shade' ? 'the shade, half cut' : 'the lamp, in her hands', INK.dust);
    s.fill(Math.floor(x + w / 2) - 4, Math.floor(y + h / 2) - 3, 8, 7, INK.brass);
    return;
  }
  const f = fine;
  if (kind === 'shade') {
    // A brass shade filling the frame, letters cut into it in a light it is not yet lit with.
    f.poly(
      [
        [cx - 30, cy - 34],
        [cx + 30, cy - 34],
        [cx + 38, cy + 34],
        [cx - 38, cy + 34],
      ],
      (px) => (px < cx - 18 ? INK.gold : px > cx + 22 ? INK.dust : INK.brass),
    );
    for (let r = -26; r < 30; r += 11) for (let px = -30; px < 30; px += 2) if (hash(px + 40, r + 40) > 0.55) f.plot(cx + px, cy + r, INK.dust);
    // The cut letters: shapes, not a name. You are not to read it yet.
    for (let i = 0; i < 4; i++) {
      const lx = cx - 22 + i * 13;
      f.rect(lx, cy - 8, 2, 16, INK.ink);
      f.rect(lx + 2, cy - 8 + (i % 2) * 7, 6, 2, INK.ink);
      if (i < 3) f.rect(lx + 6, cy - 8, 2, 8 + (i % 3) * 4, INK.ink);
    }
    // The knife, and brass curls coming off it.
    const kx = cx + 24 + Math.sin(t * 6) * 2;
    f.line(kx, cy - 2, kx + 26, cy - 30, INK.bone);
    f.line(kx + 1, cy - 2, kx + 27, cy - 30, INK.frost);
    f.rect(kx + 24, cy - 40, 5, 12, INK.slate);
    for (let i = 0; i < 6; i++) {
      const life = (t * 1.5 + i / 6) % 1;
      f.plot(kx - 2 + life * 6, cy - 2 - life * 10 + Math.sin(i) * 2, life > 0.5 ? INK.brass : INK.gold);
    }
    f.outline(INK.ink);
  } else {
    // The lamp, lit, between two pairs of hands: Aubel's old ones closing Sera's round it.
    const k = 1.6;
    const flick = 0.5 + 0.5 * Math.sin(t * 5);
    for (let i = 0; i < 56; i++) {
      const a = (i / 56) * Math.PI * 2 + t * 0.4;
      const r = (22 + (i % 3) * 6) * k;
      f.plot(cx + Math.cos(a) * r, cy + Math.sin(a) * r * 0.55, i % 4 ? INK.ember : INK.gold);
    }
    f.rect(cx - 10 * k, cy - 22 * k, 20 * k, 4 * k, INK.brass);
    f.rect(cx - 12 * k, cy - 18 * k, 24 * k, 34 * k, INK.brass);
    f.rect(cx - 9 * k, cy - 15 * k, 18 * k, 28 * k, flick > 0.5 ? INK.gold : INK.ember);
    f.ellipse(cx, cy, 4 * k, 8 * k, INK.paper);
    f.rect(cx - 12 * k, cy + 16 * k, 24 * k, 4 * k, INK.brass);
    // Sera's hands, younger, beneath; Aubel's over them, lined and knuckled.
    for (const side of [-1, 1]) {
      f.ellipse(cx + side * 19 * k, cy + 8 * k, 8 * k, 13 * k, (px) => ((px - cx) * side > 24 * k ? INK.dust : INK.bone));
      f.ellipse(cx + side * 24 * k, cy - 3 * k, 9 * k, 12 * k, (px) => ((px - cx) * side > 29 * k ? INK.dust : INK.bone));
      for (let j = 0; j < 4; j++) {
        const fx = cx + side * (17 + j * 3.2) * k;
        f.line(fx, cy - 13 * k, fx - side * 1.5, cy - 2 * k, INK.dust);
        f.plot(fx, cy - 9 * k, INK.dust);
      }
      // A sleeve at each wrist.
      f.rect(cx + side * 30 * k - (side > 0 ? 0 : 8 * k), cy - 8 * k, 8 * k, 20 * k, side < 0 ? INK.dust : INK.slate);
    }
    f.outline(INK.ink);
  }
  f.resolve(s);
}

/** A name plate changed by the story: Cinder is AMA once the name holds. */
export function namePlate(key: PortraitKey, name: string): void {
  NAMES[key] = name;
}
