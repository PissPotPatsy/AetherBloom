import { Battle, hasStatus, Unit, weighing, weightMult } from './game';
import { gaps, inv } from './shop';
import { INK, Screen } from './render';
import { hints, listFrom } from './hands';
import { STATUS_INK, STATUS_LABEL, UNMADE_INK } from './data';

export type MenuKind = 'command' | 'skill' | 'item' | 'target' | 'switch' | 'partner' | 'goal' | 'names' | 'nameHow' | 'lantern';

export interface HudState {
  menu: MenuKind;
  sel: number;
  active: Unit | null;
  target: Unit | null;
  skills: Array<{ name: string; cost: number; ok: boolean }>;
  items: Array<{ name: string; count: number }>;
  hint: string;
  reserves: Array<{ name: string; hp: string }>;
  /** The rows of the newer menus (together, names, the lantern), already worked out. */
  rows?: Array<{ label: string; ok: boolean; note?: string }>;
  /** For the wheel of a mouse, over a list longer than its window. */
  choose?: (i: number) => void;
}

const COMMANDS = ['Attack', 'Skill', 'Item', 'Defend', 'Switch', 'Together', 'Name', 'Lantern'];

const FLAME_WORD = ['OUT', 'LOW', 'TRIMMED', 'FULL'];

export function drawHeader(s: Screen, battle: Battle): void {
  s.fill(0, 0, 160, 3, INK.panel);
  s.text(2, 1, 'AETHERBLOOM', INK.gold);
  const chapter = battle.encounter !== 'court' ? battle.place : battle.phase === 3 ? 'THE CHOIR' : battle.phase === 2 ? 'THE VEIL' : 'THE DROWNED COURT';
  s.text(Math.floor((160 - chapter.length) / 2), 1, chapter, INK.bone);
  const round = `ROUND ${String(battle.round).padStart(2, '0')}`;
  s.text(156 - round.length, 1, round, INK.dust);
  // The lantern, and the ground.
  s.text(15, 1, 'LANTERN', INK.slate);
  for (let i = 0; i < 3; i++) s.set(23 + i, 1, i < battle.flame ? '|' : '.', i < battle.flame ? INK.gold : INK.slate);
  s.text(27, 1, FLAME_WORD[battle.flame], battle.flame ? INK.brass : INK.dust);
  s.text(36, 1, `OIL ${String(Math.round(battle.oil)).padStart(3, ' ')}`, battle.oil < 20 ? INK.ember : INK.slate);
  s.text(45, 1, `LIGHT ${inv.light}${gaps.cap < 100 ? `/${gaps.cap}` : ''}`, inv.light < 25 ? INK.ember : INK.gold);
  const hz = battle.hazardLabel();
  if (hz) s.text(156 - round.length - 3 - hz.length, 1, hz, INK.frost);
  s.hline(0, 2, 160, '-', INK.slate);
}

export function drawQueue(s: Screen, battle: Battle): void {
  s.fill(0, 3, 160, 1, INK.ink);
  s.text(2, 3, 'TURN', INK.gold);
  const upcoming = battle.preview(6);
  const list = battle.active && battle.active.hp > 0 ? [battle.active, ...upcoming.filter((u) => u !== battle.active)].slice(0, 6) : upcoming;
  let x = 9;
  list.forEach((u, i) => {
    const label = u.def.short;
    const ink = i === 0 ? INK.gold : u.side === 'party' ? INK.bone : INK.lilac;
    s.set(x, 3, i === 0 ? '>' : ' ', INK.gold);
    s.text(x + 2, 3, label, ink);
    x += label.length + 10;
    if (i < list.length - 1) {
      s.set(x - 6, 3, '>', INK.dust);
    }
  });
}

export function drawPartyWindow(s: Screen, battle: Battle, t: number): void {
  s.window(40, 38, 57, 20, 'PARTY');
  battle.party.forEach((u, i) => {
    const y = 41 + i * 4;
    const dead = u.hp <= 0;
    const nameInk = dead ? INK.dust : u.unmade >= 3 ? INK.dust : INK.ink;
    // Unmade at 3: the name itself is going; only dots remain where the letters were.
    const name = u.unmade >= 3 ? '·'.repeat(u.def.short.length) : u.def.short;
    s.text(42, y, name.padEnd(7, ' '), nameInk);
    const ratio = u.hp / u.def.stats.hp;
    const hpInk = dead ? INK.dust : ratio < 0.3 ? INK.ember : ratio < 0.6 ? INK.brass : INK.sage;
    s.bar(50, y, 11, ratio, hpInk, INK.dust);
    s.text(62, y, `${String(u.hp).padStart(2, ' ')}/${u.def.stats.hp}`, ratio < 0.3 ? INK.ember : INK.ink);
    const mp = `MP ${u.mp}/${u.def.stats.mp}`;
    s.text(74, y, mp, u.mp < 8 ? INK.ember : INK.slate);
    // (Past a hundred the count is wider, and what is on them starts after it.)
    let sx = Math.max(83, 75 + mp.length);
    if (dead) {
      s.text(sx, y, 'DOWN', INK.dust);
    } else {
      for (const st of u.statuses.slice(0, 5)) {
        s.set(sx, y, STATUS_LABEL[st.kind], STATUS_INK[st.kind]);
        sx += 2;
      }
      for (let k = 0; k < u.unmade && sx < 96; k++) {
        s.set(sx, y, 'U', UNMADE_INK);
        sx += 1;
      }
    }
    if (u === battle.active && battle.awaiting) {
      s.set(41, y, Math.sin(t * 6) > -0.2 ? '>' : ' ', INK.gold);
    }
  });
  // The menus with holes (Act III): where Ilm stood, I—; and a slot she cannot remember filling.
  if (gaps.ilm) {
    for (let i = battle.party.length; i < 3; i++) {
      const y = 41 + i * 4;
      const first = i === battle.party.length;
      s.text(42, y, first ? 'I\u2014' : '\u00b7 \u00b7 \u00b7', INK.dust);
      s.text(50, y, '\u00b7'.repeat(12), INK.dust);
      if (!first) s.text(42, y + 1, 'someone stood here', INK.dust);
    }
  }
  // Whoever is waiting out of the fight, on one line under the three in it.
  const waiting = battle.reserve;
  if (waiting.length) {
    let x = 42;
    s.text(x, 52, 'WAITING', INK.dust);
    x += 9;
    let labels = waiting.map((u) => (u.hp > 0 ? `${u.def.short} ${u.hp}/${u.def.stats.hp}` : `${u.def.short} DOWN`));
    let gap = 3;
    // Four waiting do not fit with what each of them could have: then only what they have.
    if (x + labels.join('   ').length > 96) {
      labels = waiting.map((u) => `${u.def.short} ${u.hp > 0 ? u.hp : 'DOWN'}`);
      gap = 2;
    }
    waiting.forEach((u, i) => {
      s.text(x, 52, labels[i], u.hp > 0 ? INK.slate : INK.dust);
      x += labels[i].length + gap;
    });
  }
  s.hline(42, 53, 53, '-', INK.slate);
  if (weightMult() < 1) s.text(42, 54, `THE WEIGHT: ${weighing()} names held. Everyone moves slower.`, INK.plum);
  else s.text(41, 54, 'B burn S slow H haste !silence W ward R regen U unmade', INK.dust);
}

export function drawLogWindow(s: Screen, battle: Battle): void {
  s.window(99, 38, 60, 20, 'FIELD NOTES');
  const recent = battle.log.slice(-4);
  const lines: Array<{ text: string; ink: number }> = [];
  const toneInk: Record<string, number> = {
    ink: INK.ink,
    gold: INK.brass,
    ember: INK.ember,
    lilac: INK.plum,
    sage: INK.sage,
    dust: INK.dust,
    frost: INK.frost,
  };
  for (const entry of recent) {
    const wrapped = s.wrap(entry.text, 54);
    for (const line of wrapped) lines.push({ text: line, ink: toneInk[entry.tone] ?? INK.ink });
  }
  const tail = lines.slice(-5);
  tail.forEach((line, i) => s.text(101, 41 + i * 3, line.text, line.ink));
}

/** Where the command rows were last drawn, so a touch on the page can pick one (idx -1 turns the page). */
export const commandHits: Array<{ x0: number; x1: number; y0: number; y1: number; idx: number; ok: boolean }> = [];
/** On a phone the commands are laid out as big tiles, two columns of four, to be touched. */
export const touchMenu = { on: false, page: 0, rows: 0 };

/** Auto battle: the company plays its own turns (sim.ts plainTurn), until it is turned off. Kept between fights and visits. */
export const autoBattle = {
  on: (() => {
    try {
      return localStorage.getItem('aether.auto') === '1';
    } catch {
      return false;
    }
  })(),
  toggle(): boolean {
    this.on = !this.on;
    try {
      localStorage.setItem('aether.auto', this.on ? '1' : '0');
    } catch {
      /* nothing kept */
    }
    return this.on;
  },
};
/** Where the AUTO switch was drawn, for a click or a touch. */
export const autoHit = { x0: 92, x1: 108, y0: 58, y1: 59 };

export function drawCommandWindow(s: Screen, battle: Battle, hud: HudState, t: number): void {
  commandHits.length = 0;
  const title = battle.active && battle.active.side === 'party' ? `COMMAND · ${battle.active.def.short}` : 'COMMAND';
  s.window(1, 38, 37, 20, autoBattle.on && !battle.outcome ? 'AUTO BATTLE' : title);
  if (autoBattle.on && !battle.outcome) {
    // The company plays itself; the player watches, and can still guard a blow in time.
    s.text(3, 42, battle.active?.side === 'party' ? `${battle.active.def.name} acts.` : 'The dark takes its turn.', INK.ink);
    s.text(3, 45, 'The company is fighting', INK.slate);
    s.text(3, 46, 'on its own.', INK.slate);
    s.text(3, 49, touchMenu.on ? 'Touch as a blow lands: guard.' : 'E or click as a blow lands: guard.', INK.slate);
    s.text(3, 52, touchMenu.on ? 'Tap AUTO to take over.' : 'Q or click AUTO to take over.', Math.sin(t * 3) > -0.3 ? INK.brass : INK.dust);
    commandHits.push({ x0: 1, x1: 37, y0: 38, y1: 57, idx: -2, ok: true });
    return;
  }
  if (!battle.active || battle.active.side === 'foes') {
    s.text(3, 42, 'The dark takes its turn.', INK.slate);
    s.text(3, 44, battle.active && battle.active.hp > 0 ? battle.active.def.name : 'The veil moves.', INK.ink);
    s.text(3, 47, 'Watch for the tell.', INK.dust);
    s.text(3, 49, touchMenu.on ? 'Touch as it lands: guard.' : 'E or a click as it lands: guard.', INK.slate);
    if (!touchMenu.on) hints(s, 3, 55, 'C  codex     F  stillness', INK.dust);
    return;
  }
  const y0 = 42;
  const rows: Array<{ label: string; ok: boolean; note?: string }> = [];

  if (hud.menu === 'skill') {
    for (const sk of hud.skills) rows.push({ label: sk.name, ok: sk.ok, note: `${sk.cost}` });
    rows.push({ label: 'Back', ok: true });
  } else if (hud.menu === 'item') {
    for (const it of hud.items) rows.push({ label: it.name, ok: it.count > 0, note: `${it.count}` });
    rows.push({ label: 'Back', ok: true });
  } else if (hud.menu === 'switch') {
    for (const r of hud.reserves) rows.push({ label: r.name, ok: true, note: r.hp });
    rows.push({ label: 'Back', ok: true });
  } else if (hud.rows && hud.menu !== 'target') {
    rows.push(...hud.rows);
  } else {
    const active = battle.active;
    for (const c of COMMANDS) {
      let ok = true;
      if (c === 'Skill' && active) ok = !hasStatus(active, 'silence') && active.def.skills.some((sk) => active.mp >= sk.cost);
      if (c === 'Switch') ok = battle.waiting().length > 0;
      if (c === 'Item' && active) ok = battle.canUseItems(active);
      if (c === 'Together' && active) ok = battle.party.some((u) => u !== active && u.hp > 0);
      if (c === 'Name') ok = battle.namesToSay().length > 0;
      if (battle.erased.has(c.toLowerCase())) {
        rows.push({ label: '- cut -', ok: false });
        continue;
      }
      rows.push({ label: c, ok, note: c === 'Name' && ok ? String(battle.namesToSay().length) : undefined });
    }
  }

  if (hud.menu !== 'target' && touchMenu.on) {
    // Tiles for fingers: two columns of four. A list longer than eight shows seven at a time and a
    // last tile that turns the page.
    if (touchMenu.rows !== rows.length) touchMenu.page = 0;
    touchMenu.rows = rows.length;
    const per = rows.length > 8 ? 7 : 8;
    const pages = Math.max(1, Math.ceil(rows.length / per));
    if (touchMenu.page >= pages) touchMenu.page = 0;
    const shown = rows.slice(touchMenu.page * per, touchMenu.page * per + per).map((row, i) => ({ row, idx: touchMenu.page * per + i }));
    const tiles: Array<{ row: { label: string; ok: boolean; note?: string }; idx: number }> = [...shown];
    if (pages > 1) tiles.push({ row: { label: `more  ${touchMenu.page + 1}/${pages}`, ok: true }, idx: -1 });
    tiles.forEach(({ row, idx }, i) => {
      const x0 = 3 + (i >= 4 ? 17 : 0);
      const y = 41 + (i % 4) * 4;
      const selected = idx === hud.sel;
      s.fill(x0, y - 1, 16, 3, selected ? INK.ink : INK.bone);
      const ink = !row.ok ? INK.dust : selected ? INK.paper : idx < 0 ? INK.brass : INK.ink;
      // A long name goes over two or three lines of its tile. Its cost is beside the first; a longer note (health, `burnt`) is at the foot.
      const note = row.note ?? '';
      const foot = note.length > 3;
      const lines = tileLines(row.label, note && !foot ? 13 - note.length : 15, foot ? 14 - note.length : 15);
      const top = lines.length > 2 ? y - 1 : y;
      lines.forEach((line, k) => s.text(x0 + 1, top + k, line, ink));
      if (note) s.text(x0 + 15 - note.length, foot ? y + 1 : top, note, row.ok ? (selected ? INK.bone : INK.slate) : INK.dust);
      commandHits.push({ x0: x0 - 1, x1: x0 + 16, y0: y - 2, y1: y + 1, idx, ok: row.ok });
    });
    s.text(3, 56, 'touch to choose', INK.dust);
    return;
  }

  if (hud.menu !== 'target') {
    // A long list (a full pack) is set tighter so it fits the window, and leaves room to say what the choice does.
    const step = rows.length > 4 ? 1 : 2;
    // A long list (a hero with many skills) scrolls: eight rows at a time, following the choice.
    const first = listFrom(`fight:${hud.menu}`, rows.length > 8 ? Math.max(0, Math.min(hud.sel - 6, rows.length - 8)) : 0, hud.sel, 8, rows.length, (i) => hud.choose?.(i), [1, 38, 38, 58]);
    if (first > 0) s.text(33, y0 - 1, '^', INK.gold);
    if (first + 8 < rows.length) s.text(33, y0 + 8 * step - 1, 'v', INK.gold);
    rows.forEach((row, idx) => {
      const i = idx - first;
      if (i < 0 || i > 7) return;
      const y = y0 + i * step;
      const selected = idx === hud.sel;
      commandHits.push({ x0: 1, x1: 37, y0: y - (step - 1), y1: y, idx, ok: row.ok });
      if (selected) {
        s.fill(4, y - (step - 1), 31, step, INK.ink);
        s.set(3, y, Math.sin(t * 7) > -0.4 ? '>' : ' ', INK.gold);
      }
      const ink = !row.ok ? INK.dust : selected ? INK.paper : INK.slate;
      s.text(5, y, row.label, ink);
      if (row.note) s.text(35 - Math.max(3, row.note.length), y, row.note.padStart(3, ' '), row.ok ? (selected ? INK.bone : INK.slate) : INK.dust);
    });
  }

  if (hud.menu === 'target' && hud.target) {
    const u = hud.target;
    s.text(5, 43, `TARGET  ${u.def.short}`, INK.ink);
    s.text(5, 45, `HP ${u.hp}/${u.def.stats.hp}`, u.hp / u.def.stats.hp < 0.3 ? INK.ember : INK.slate);
    s.text(5, 47, affinityNote(u), INK.plum);
    if (u.side === 'foes') s.text(5, 49, battle.lit(u) ? 'IN THE LIGHT' : 'IN THE DARK · may miss', battle.lit(u) ? INK.brass : INK.dust);
    // What is being aimed, so it can be read before it is let go.
    if (hud.hint && hud.hint !== 'Choose a target.') {
      const lines = s.wrap(hud.hint, 33).slice(0, 5);
      lines.forEach((line, i) => s.text(3, (lines.length > 4 ? 50 : 51) + i, line, INK.slate));
    }
  } else if (hud.hint && !touchMenu.on) {
    // Under the list: room for a longer account when the list is short or set tight.
    const step = rows.length > 4 ? 1 : 2;
    const top = Math.max(y0 + Math.min(8, rows.length) * step + 1, rows.length > 4 ? 0 : 51);
    const said = s.wrap(hud.hint, 32);
    // On every other line where it fits so; on every line where it does not.
    const gap = rows.length > 4 || said.length > Math.floor((54 - top) / 2) + 1 ? 1 : 2;
    const room = Math.max(1, Math.floor((54 - top) / gap) + 1);
    const lines = said.slice(0, Math.min(room, 6));
    lines.forEach((line, i) => s.text(3, top + i * gap, line, INK.slate));
  }
  if (touchMenu.on && hud.menu === 'target') s.text(3, 55, 'touch a target · touch here: back', INK.dust);
  else hints(s, 3, 55, 'Z  confirm     X  back', INK.dust);
}

/** A tile's label in lines: the first as long as `first`, those after it as long as `rest`. */
function tileLines(label: string, first: number, rest: number): string[] {
  const out: string[] = [];
  let line = '';
  for (const word of label.split(' ')) {
    if (line && line.length + 1 + word.length > (out.length ? rest : first)) {
      out.push(line.trimEnd());
      line = word;
    } else line = line ? `${line} ${word}` : word;
  }
  if (line) out.push(line);
  return out.slice(0, 3);
}

function affinityNote(u: Unit): string {
  const parts: string[] = [];
  const pairs = Object.entries(u.def.affinities) as Array<[string, number]>;
  for (const [el, m] of pairs) {
    if (m > 1) parts.push(`WEAK ${el.toUpperCase()}`);
    else if (m < 0) parts.push(`ABSORB ${el.toUpperCase()}`);
  }
  for (const [el, m] of pairs) {
    if (m > 0 && m < 1) parts.push(`RESIST ${el.toUpperCase()}`);
  }
  return parts.slice(0, 2).join(' · ');
}

export function drawFooter(s: Screen): void {
  s.fill(0, 58, 160, 2, INK.ink);
  // (On a phone there are no keys in a fight, only the page.)
  if (!touchMenu.on) hints(s, 2, 59, 'ARROWS  move     Z  confirm     X  back     C  codex     F  stillness     V  fullscreen', INK.dust, 89);
  // One click: the company fights on its own.
  s.fill(autoHit.x0, 59, autoHit.x1 - autoHit.x0 + 1, 1, autoBattle.on ? INK.gold : INK.ink);
  s.text(autoHit.x0 + 1, 59, autoBattle.on ? 'Q  AUTO  ON' : 'Q  AUTO', autoBattle.on ? INK.ink : INK.brass);
}
