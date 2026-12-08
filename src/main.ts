import { MapNode, drawBackdrop, drawFoe, drawHero, drawQuay, drawTitlePlate, drawVellMap, foeArt, heroArt, Sprite } from './art';
import {
  ACT_ONE_END,
  CODEX_FOES,
  CODEX_HEROES,
  DISTRICTS,
  EncounterId,
  ELEMENT_INK,
  FOES,
  HEROES,
  HeroKey,
  PROLOGUE,
  Skill,
  Item,
} from './data';
import { Action, Battle, FxEvent, Unit, lostSkill } from './game';
import { Fx } from './fx';
import { Walk } from './walk';
import { COLS, INK, PALETTE_HEX, ROWS, Screen, bayerAt } from './render';
import {
  HudState,
  MenuKind,
  drawBossLabel,
  drawCommandWindow,
  drawFooter,
  drawHeader,
  drawLogWindow,
  drawPartyWindow,
  drawQueue,
  drawTargetMarker,
} from './ui';

type Scene = 'title' | 'walk' | 'prologue' | 'map' | 'plate' | 'battle' | 'results' | 'defeat' | 'codex';

const canvas = document.getElementById('screen') as HTMLCanvasElement;
const screen = new Screen(canvas);
const fx = new Fx();

const stage = document.getElementById('stage') as HTMLElement;
const viewBar = document.getElementById('view') as HTMLElement;
const sharpBtn = document.getElementById('sharp') as HTMLButtonElement;
const expandBtn = document.getElementById('expand') as HTMLButtonElement;
const newTabBtn = document.getElementById('newtab') as HTMLButtonElement;
const fineBtn = document.getElementById('fine') as HTMLButtonElement;
const toastEl = document.getElementById('toast') as HTMLElement;
let oneToOne = false;
let oneBeforeFull = false;
let toastTimer: number | undefined;

let scene: Scene = 'title';
let codexPrev: Scene = 'title';
let battle = new Battle();
let walk = new Walk();
let storyFlags = new Set<string>();
/** Movement keys held down, for walking. */
const held = { left: false, right: false };
let t = 0;
let still = false;

let menu: MenuKind = 'command';
let sel = 0;
let targetSide: 'foes' | 'party' = 'foes';
let targetIdx = 0;
let pendingSkill: Skill | null = null;
let pendingItem: Item | null = null;
let wasAwaiting = false;
let outcomeT = 0;

let prologueIdx = 0;
let reveal = 0;

let codexTab = 0;
let codexIdx = 0;

let optSel = 0;
let tr: { to: Scene; t: number; swapped: boolean } | null = null;

// Act I: which streets hold their light, where the map cursor is, and which story page is up.
const saved = new Set<EncounterId>();
let mapSel = 0;
let encounter: EncounterId = 'ferry';
type PlateKind = 'district' | 'court' | 'actEnd';
let plate: PlateKind = 'district';
let plateId: EncounterId = 'oil';
let nextPlate: { kind: PlateKind; id: EncounterId } | null = null;
let plateReveal = 0;

const keys: string[] = [];

// ------------------------------------------------------------------ input

function mapKey(k: string): string | null {
  switch (k) {
    case 'ArrowUp':
    case 'w':
    case 'W':
      return 'up';
    case 'ArrowDown':
    case 's':
    case 'S':
      return 'down';
    case 'ArrowLeft':
    case 'a':
    case 'A':
      return 'left';
    case 'ArrowRight':
    case 'd':
    case 'D':
      return 'right';
    case 'Enter':
    case ' ':
    case 'z':
    case 'Z':
      return 'confirm';
    case 'Escape':
    case 'Backspace':
    case 'x':
    case 'X':
      return 'cancel';
    case 'c':
    case 'C':
      return 'codex';
    case 'f':
    case 'F':
      return 'still';
    case 'r':
    case 'R':
      return 'retry';
    default:
      return null;
  }
}

canvas.tabIndex = 0;
canvas.addEventListener('pointerdown', () => {
  canvas.focus();
  if (scene === 'title' && !tr) go('walk');
});

window.addEventListener('keyup', (e) => {
  const a = mapKey(e.key);
  if (a === 'left' || a === 'right') held[a] = false;
});
window.addEventListener('blur', () => {
  held.left = false;
  held.right = false;
});

window.addEventListener('keydown', (e) => {
  // Esc leaves the expanded view first, rather than backing out of a game menu.
  if (document.fullscreenElement && e.key === 'Escape' && !e.repeat) {
    e.preventDefault();
    void toggleExpand();
    return;
  }
  // V toggles fine print, a view setting like E.
  if ((e.key === 'v' || e.key === 'V') && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey) {
    e.preventDefault();
    setFine(!screen.fineOn, true);
    return;
  }
  // E is a view key, not a game key, so it works even while a control has focus.
  if ((e.key === 'e' || e.key === 'E') && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey) {
    e.preventDefault();
    void toggleExpand();
    return;
  }
  // Let Tab/Enter work on the view controls; clicks return focus to the page.
  if (document.activeElement instanceof HTMLButtonElement) return;
  const a = mapKey(e.key);
  if (!a) return;
  if (a === 'left' || a === 'right') held[a] = true;
  if (['up', 'down', 'left', 'right', 'confirm'].includes(a)) e.preventDefault();
  if (e.repeat) return;
  keys.push(a);
});

// ------------------------------------------------------------------ scaling

function fit(): void {
  if (oneToOne) return;
  const pad = 16;
  const chrome = viewBar.offsetHeight || 30;
  const availW = window.innerWidth - pad * 2;
  const availH = window.innerHeight - chrome - pad * 2 - 12;
  const raw = Math.min(availW / 960, availH / 540);
  // Keep the inline page at whole-number scales for crisp print; fullscreen fills the screen.
  const snap = raw >= 1 && !document.fullscreenElement;
  const scale = snap ? Math.floor(raw) : Math.max(0.3, raw);
  const w = Math.round(960 * scale);
  const h = Math.round((w * 540) / 960);
  canvas.style.width = `${w}px`;
  canvas.style.height = `${h}px`;
}

function fitSoon(): void {
  fit();
  requestAnimationFrame(fit);
  window.setTimeout(fit, 150);
}

function clearToast(): void {
  window.clearTimeout(toastTimer);
  toastTimer = undefined;
  toastEl.classList.remove('show');
  toastEl.textContent = '';
}

function toast(message: string): void {
  window.clearTimeout(toastTimer);
  toastEl.textContent = message;
  toastEl.classList.add('show');
  toastTimer = window.setTimeout(() => {
    toastEl.classList.remove('show');
    toastEl.textContent = '';
  }, 5000);
}

function updateViewChrome(): void {
  const full = !!document.fullscreenElement;
  sharpBtn.textContent = oneToOne ? 'FIT' : '1:1';
  sharpBtn.setAttribute('aria-pressed', String(oneToOne));
  sharpBtn.title = oneToOne
    ? 'Fit the game to this panel'
    : 'Show the page at native 960 × 540; scroll to pan';
  expandBtn.textContent = full ? 'EXIT' : 'EXPAND';
  expandBtn.setAttribute('aria-pressed', String(full));
  expandBtn.title = full ? 'Leave fullscreen (E)' : 'Fullscreen the game (E)';
}

function setOne(on: boolean): void {
  oneToOne = on;
  document.documentElement.classList.toggle('one', on);
  document.body.classList.toggle('one', on);
  updateViewChrome();
  if (on) {
    canvas.style.width = '960px';
    canvas.style.height = '540px';
    canvas.focus({ preventScroll: true });
    requestAnimationFrame(() => {
      const viewport = document.documentElement.clientWidth;
      const left = Math.max(0, (document.documentElement.scrollWidth - viewport) / 2);
      window.scrollTo(left, 0);
    });
    toast('960 × 540. Scroll to pan; FIT to return.');
  } else {
    clearToast();
    fit();
    canvas.focus();
  }
}

async function toggleExpand(): Promise<void> {
  if (document.fullscreenElement) {
    try {
      await document.exitFullscreen();
    } catch {
      clearToast();
    }
    return;
  }
  try {
    if (!document.fullscreenEnabled || !stage.requestFullscreen) throw new Error('unavailable');
    oneBeforeFull = oneToOne;
    if (oneToOne) setOne(false);
    await stage.requestFullscreen();
    toast('Fullscreen. Press Esc or E to return.');
  } catch {
    oneBeforeFull = false;
    if (!oneToOne) setOne(true);
    toast('Fullscreen is blocked here. 1:1 is on — or use NEW TAB.');
  }
  canvas.focus();
}

sharpBtn.addEventListener('click', () => {
  if (document.fullscreenElement) oneBeforeFull = false;
  setOne(!oneToOne);
});
expandBtn.addEventListener('click', () => void toggleExpand());

/** Fine print is a look-only switch: same game, same grid, Sera and the moon drawn through dot glyphs. */
function setFine(on: boolean, announce: boolean): void {
  screen.fineOn = on;
  fineBtn.setAttribute('aria-pressed', String(on));
  fineBtn.textContent = on ? 'FINE ON' : 'FINE';
  try {
    const url = new URL(location.href);
    if (on) url.searchParams.set('fine', '1');
    else url.searchParams.delete('fine');
    history.replaceState(null, '', url);
  } catch {
    // Some hosts (sandboxed frames) refuse address changes; the toggle still works.
  }
  if (announce) toast(on ? 'Fine print on: the title, every character and the scenery at 4x detail. V to compare.' : 'Fine print off.');
}
fineBtn.addEventListener('click', () => {
  setFine(!screen.fineOn, true);
  canvas.focus();
});
setFine(new URLSearchParams(location.search).get('fine') === '1', false);
newTabBtn.addEventListener('click', () => {
  const url = new URL(location.href);
  url.search = screen.fineOn ? '?fine=1' : '';
  url.hash = '';
  const a = document.createElement('a');
  a.href = url.toString();
  a.target = '_blank';
  a.rel = 'noopener';
  a.click();
  canvas.focus();
});
document.addEventListener('fullscreenchange', () => {
  const on = !!document.fullscreenElement;
  if (!on) {
    const restore = oneBeforeFull && !oneToOne;
    oneBeforeFull = false;
    if (restore) setOne(true);
    clearToast();
  }
  updateViewChrome();
  fitSoon();
  canvas.focus({ preventScroll: true });
});
window.addEventListener('resize', fit);
updateViewChrome();
fit();

// ------------------------------------------------------------------ scene flow

function go(to: Scene): void {
  if (tr) return;
  tr = { to, t: 0, swapped: false };
}

function newBattle(): void {
  battle = new Battle(0xa17e + saved.size * 7, encounter);
  fx.clear();
  menu = 'command';
  sel = 0;
  pendingSkill = null;
  pendingItem = null;
  outcomeT = 0;
  wasAwaiting = false;
}

function applyScene(to: Scene): void {
  scene = to;
  keys.length = 0;
  if (to === 'walk') {
    walk = new Walk();
    walk.onDone = () => {
      // What the player did in the prologue, kept for the chapters that pay it off (Maud's wick, in Chapter 3).
      storyFlags = new Set(walk.flags);
      go('prologue');
    };
    saved.clear();
    mapSel = 0;
  }
  if (to === 'prologue') {
    prologueIdx = 0;
    reveal = 0;
  }
  if (to === 'plate' && nextPlate) {
    plate = nextPlate.kind;
    plateId = nextPlate.id;
    nextPlate = null;
    plateReveal = 0;
  }
  if (to === 'codex') {
    codexIdx = 0;
  }
  if (to === 'results' || to === 'defeat') {
    optSel = 0;
  }
  if (to === 'battle') {
    menu = 'command';
    sel = 0;
    pendingSkill = null;
    pendingItem = null;
  }
}

function openPlate(kind: PlateKind, id: EncounterId): void {
  if (tr) return;
  nextPlate = { kind, id };
  go('plate');
}

function courtOpen(): boolean {
  return saved.has('oil') && saved.has('ferry');
}

/** Act I runs in order: the Ferry Steps, then the Oil Market, then the Court. */
function districtState(id: EncounterId): MapNode['state'] {
  if (saved.has(id)) return 'lit';
  if (id === 'oil' && !saved.has('ferry')) return 'locked';
  if (id === 'court' && !courtOpen()) return 'locked';
  return 'open';
}

/** The bestiary only lists what Act I can meet; the Choir's second form waits for the Drowned Choir. */
const ACT_ONE_FOES = CODEX_FOES.filter((f) => f.key !== 'vespera2' && f.key !== 'echo');

/** The map's nodes: the three districts that can still be saved, and two already lost to the river. */
function mapNodes(): MapNode[] {
  const nodes: MapNode[] = DISTRICTS.map((d, i) => ({ name: d.name, x: d.x, y: d.y, state: districtState(d.id), selected: i === mapSel }));
  nodes.push({ name: "LAMPWRIGHTS' ROW", x: 16, y: 11, state: 'lost', selected: false });
  nodes.push({ name: 'THE CLOCK TOWER', x: 88, y: 50, state: 'lost', selected: false });
  return nodes;
}

function plateText(): { kicker: string; title: string; body: string } {
  if (plate === 'actEnd') return ACT_ONE_END;
  const d = DISTRICTS.find((x) => x.id === plateId)!;
  return { kicker: d.kicker, title: d.title, body: d.body };
}

function plateLines(): { title: string[]; body: string[]; total: number } {
  const card = plateText();
  const title = screen.wrap(card.title, 80);
  const body = screen.wrap(card.body, 80);
  return { title, body, total: body.reduce((n, l) => n + l.length, 0) };
}

function openCodex(): void {
  if (scene === 'codex' || tr) return;
  codexPrev = scene;
  go('codex');
}

function prologueLines(): { title: string[]; body: string[]; total: number } {
  const card = PROLOGUE[prologueIdx];
  const title = screen.wrap(card.title, 80);
  const body = screen.wrap(card.body, 80);
  return { title, body, total: body.reduce((n, l) => n + l.length, 0) };
}

// ------------------------------------------------------------------ update

function update(dt: number): void {
  if (!still) t += dt;
  if (tr) {
    tr.t += dt;
    if (!tr.swapped && tr.t >= 0.2) {
      applyScene(tr.to);
      tr.swapped = true;
    }
    if (tr.t >= 0.42) tr = null;
    if (scene === 'battle' && !battle.awaiting) battle.update(dt);
    fx.update(still ? 0 : dt);
    keys.length = 0;
    return;
  }

  const input = keys.splice(0);
  let anyKey = false;
  for (const k of input) {
    if (k === 'still') {
      still = !still;
      continue;
    }
    anyKey = true;
    if (k === 'codex') {
      openCodex();
      return;
    }
    handleKey(k);
  }

  if (scene === 'title' && anyKey && !tr) {
    go('walk');
  }
  if (scene === 'walk') walk.update(still ? 0 : dt, held);

  if (scene === 'battle') {
    if (battle.awaiting && !wasAwaiting) {
      menu = 'command';
      sel = 0;
      pendingSkill = null;
      pendingItem = null;
    }
    wasAwaiting = battle.awaiting;
    if (battle.outcome && !battle.runner) {
      outcomeT += dt;
      if (outcomeT > 1.5) go(battle.outcome === 'win' ? 'results' : 'defeat');
    }
  }

  if (scene === 'prologue') {
    const total = prologueLines().total;
    reveal = Math.min(total, reveal + dt * 60);
  }
  if (scene === 'plate') {
    plateReveal = Math.min(plateLines().total, plateReveal + dt * 60);
  }

  if (scene === 'battle' || scene === 'results' || scene === 'defeat') {
    battle.update(still ? 0 : dt);
  }
  fx.update(still ? 0 : dt);

  for (const ev of battle.fx) handleFx(ev);
  battle.fx.length = 0;
}

function handleKey(k: string): void {
  switch (scene) {
    case 'title':
      break;
    case 'walk':
      walk.key(k);
      break;
    case 'prologue':
      if (k === 'confirm') {
        const total = prologueLines().total;
        if (reveal < total) reveal = total;
        else if (prologueIdx < PROLOGUE.length - 1) {
          prologueIdx += 1;
          reveal = 0;
        } else {
          go('map');
        }
      }
      if (k === 'cancel') go('map');
      break;
    case 'map': {
      const open = DISTRICTS.map((d, i) => (districtState(d.id) === 'locked' ? -1 : i)).filter((i) => i >= 0);
      const at = Math.max(0, open.indexOf(mapSel));
      if (k === 'left' || k === 'up') mapSel = open[(at + open.length - 1) % open.length];
      if (k === 'right' || k === 'down') mapSel = open[(at + 1) % open.length];
      if (k === 'confirm') {
        const d = DISTRICTS[mapSel];
        if (districtState(d.id) === 'locked') break;
        openPlate(d.id === 'court' ? 'court' : 'district', d.id);
      }
      if (k === 'cancel') go('title');
      break;
    }
    case 'plate':
      if (k === 'confirm') {
        const total = plateLines().total;
        if (plateReveal < total) {
          plateReveal = total;
          break;
        }
        if (plate === 'district' || plate === 'court') {
          encounter = plateId;
          newBattle();
          go('battle');
        } else {
          go('title');
        }
      }
      if (k === 'cancel' && (plate === 'district' || plate === 'court')) go('map');
      break;
    case 'codex':
      if (k === 'cancel') go(codexPrev);
      if (k === 'left') {
        codexTab = (codexTab + 2) % 3;
        codexIdx = Math.min(codexIdx, tabLength() - 1);
      }
      if (k === 'right') {
        codexTab = (codexTab + 1) % 3;
        codexIdx = Math.min(codexIdx, tabLength() - 1);
      }
      if (k === 'up') codexIdx = Math.max(0, codexIdx - 1);
      if (k === 'down') codexIdx = Math.min(tabLength() - 1, codexIdx + 1);
      break;
    case 'results':
      if (k === 'up' || k === 'down') optSel = (optSel + 1) % 2;
      if (k === 'cancel') {
        saved.add(battle.encounter);
        go('map');
        break;
      }
      if (k === 'confirm') {
        if (optSel === 1) {
          openCodex();
          break;
        }
        saved.add(battle.encounter);
        if (battle.encounter === 'court') openPlate('actEnd', 'court');
        else go('map');
      }
      break;
    case 'defeat':
      if (k === 'up' || k === 'down') optSel = (optSel + 1) % 2;
      if (k === 'cancel') {
        go('map');
        break;
      }
      if (k === 'confirm') {
        if (optSel === 0) {
          newBattle();
          go('battle');
        } else go('map');
      }
      if (k === 'retry') {
        newBattle();
        go('battle');
      }
      break;
    case 'battle':
      handleBattleKey(k);
      break;
  }
}

function tabLength(): number {
  return codexTab === 0 ? CODEX_HEROES.length : codexTab === 1 ? ACT_ONE_FOES.length : 1;
}

function handleBattleKey(k: string): void {
  if (!battle.awaiting || battle.runner || !battle.active) return;
  const actor = battle.active;

  if (menu === 'target') {
    if (k === 'cancel') {
      menu = pendingSkill ? 'skill' : pendingItem ? 'item' : 'command';
      sel = 0;
      return;
    }
    const list = targetList();
    if (!list.length) return;
    if (k === 'left' || k === 'up') targetIdx = (targetIdx + list.length - 1) % list.length;
    if (k === 'right' || k === 'down') targetIdx = (targetIdx + 1) % list.length;
    if (k === 'confirm') {
      const target = list[Math.min(targetIdx, list.length - 1)];
      if (pendingSkill) submit({ kind: 'skill', skill: pendingSkill, targets: [target] });
      else if (pendingItem) submit({ kind: 'item', item: pendingItem, targets: [target] });
      else submit({ kind: 'attack', target });
    }
    return;
  }

  if (menu === 'skill') {
    const skills = actor.def.skills;
    const n = skills.length + 1;
    if (k === 'up') sel = (sel + n - 1) % n;
    if (k === 'down') sel = (sel + 1) % n;
    if (k === 'cancel') {
      menu = 'command';
      sel = 0;
    }
    if (k === 'confirm') {
      if (sel >= skills.length) {
        menu = 'command';
        sel = 0;
        return;
      }
      const sk = skills[sel];
      if (!battle.canUseSkill(actor, sk)) return;
      pendingSkill = sk;
      pendingItem = null;
      if (sk.target === 'foe' || sk.target === 'ally') {
        targetSide = sk.target === 'foe' ? 'foes' : 'party';
        targetIdx = 0;
        menu = 'target';
      } else if (sk.target === 'foes') {
        submit({ kind: 'skill', skill: sk, targets: battle.living('foes') });
      } else if (sk.target === 'allies') {
        submit({ kind: 'skill', skill: sk, targets: battle.living('party') });
      } else {
        submit({ kind: 'skill', skill: sk, targets: [actor] });
      }
    }
    return;
  }

  if (menu === 'switch') {
    const waiting = battle.waiting();
    const n = waiting.length + 1;
    if (k === 'up') sel = (sel + n - 1) % n;
    if (k === 'down') sel = (sel + 1) % n;
    if (k === 'cancel') {
      menu = 'command';
      sel = 4;
    }
    if (k === 'confirm') {
      if (sel >= waiting.length) {
        menu = 'command';
        sel = 4;
        return;
      }
      if (battle.switchIn(waiting[sel])) {
        menu = 'command';
        sel = 0;
      }
    }
    return;
  }

  if (menu === 'item') {
    const n = battle.items.length + 1;
    if (k === 'up') sel = (sel + n - 1) % n;
    if (k === 'down') sel = (sel + 1) % n;
    if (k === 'cancel') {
      menu = 'command';
      sel = 0;
    }
    if (k === 'confirm') {
      if (sel >= battle.items.length) {
        menu = 'command';
        sel = 0;
        return;
      }
      const stack = battle.items[sel];
      if (stack.count <= 0) return;
      pendingItem = stack.item;
      pendingSkill = null;
      targetSide = 'party';
      targetIdx = 0;
      menu = 'target';
    }
    return;
  }

  const commands = ['attack', 'skill', 'item', 'defend', 'switch'];
  if (k === 'up') sel = (sel + commands.length - 1) % commands.length;
  if (k === 'down') sel = (sel + 1) % commands.length;
  if (k === 'confirm') {
    const cmd = commands[sel];
    if (cmd === 'attack') {
      pendingSkill = null;
      pendingItem = null;
      targetSide = 'foes';
      targetIdx = 0;
      menu = 'target';
    }
    if (cmd === 'skill') {
      const actor = battle.active;
      if (!actor || !actor.def.skills.some((sk) => battle.canUseSkill(actor, sk))) return;
      menu = 'skill';
      sel = 0;
    }
    if (cmd === 'item') {
      if (!battle.canUseItems(actor)) return;
      menu = 'item';
      sel = 0;
    }
    if (cmd === 'defend') submit({ kind: 'defend' });
    if (cmd === 'switch') {
      if (!battle.waiting().length) return;
      menu = 'switch';
      sel = 0;
    }
  }
}

function submit(action: Action): void {
  if (!battle.submit(action)) return;
  pendingSkill = null;
  pendingItem = null;
  menu = 'command';
  sel = 0;
}

// ------------------------------------------------------------------ fx

function spriteFor(u: Unit): Sprite {
  return u.side === 'party' ? heroArt(u.def.sprite as HeroKey) : foeArt(u.def.sprite as 'sentry' | 'warden' | 'vespera1' | 'vespera2' | 'echo' | 'wickman');
}

function bounds(u: Unit): { x: number; y: number; w: number; h: number } {
  const a = spriteFor(u);
  return { x: u.x, y: u.y, w: a.w, h: a.h };
}

function handleFx(ev: FxEvent): void {
  const target = ev.target ?? ev.unit;
  if (!target) return;
  const b = bounds(target);
  const cx = b.x + b.w / 2;
  const cy = b.y + b.h / 2;
  const ink = ELEMENT_INK[ev.element ?? 'none'];
  switch (ev.kind) {
    case 'cast':
      fx.ring(cx, cy - 2, INK.lilac, 2, 8, '.');
      break;
    case 'impact':
      if (ev.spell) fx.cast(ev.spell, cx, cy, ink);
      break;
    case 'hit':
      fx.hit(cx, cy, ev.amount ?? 0, ink, !!ev.crit);
      fx.flash = Math.max(fx.flash, 0.06);
      fx.flashInk = ink;
      break;
    case 'heal':
      fx.heal(cx, cy, ev.amount ?? 0);
      break;
    case 'buff':
      fx.buff(cx, cy, ink);
      break;
    case 'death':
      fx.death(b.x, b.y, b.w, b.h);
      break;
    case 'spawn':
      fx.summon(cx, cy);
      fx.flash = Math.max(fx.flash, 0.12);
      fx.flashInk = INK.lilac;
      break;
    case 'telegraph':
      fx.telegraph(cx, cy);
      break;
    case 'resist':
      fx.float(cx, cy - 4, 'null', INK.dust);
      break;
    case 'dissolve':
      fx.death(b.x, b.y, b.w, b.h);
      break;
  }
}

// ------------------------------------------------------------------ render

function render(): void {
  screen.clear();
  if (scene === 'title') drawTitle();
  else if (scene === 'walk') walk.draw(screen, t);
  else if (scene === 'prologue') drawPrologue();
  else if (scene === 'map') drawMap();
  else if (scene === 'plate') drawPlate();
  else if (scene === 'battle') drawBattle();
  else if (scene === 'results') drawResults(true);
  else if (scene === 'defeat') drawResults(false);
  else if (scene === 'codex') drawCodex();
  if (tr) drawWipe();
  screen.present();
}

function drawTitle(): void {
  drawTitlePlate(screen, t);
}

function drawWipe(): void {
  if (!tr) return;
  const ratio = tr.t < 0.2 ? tr.t / 0.2 : Math.max(0, 1 - (tr.t - 0.2) / 0.22);
  if (ratio >= 0.999) {
    screen.fill(0, 0, COLS, ROWS, INK.ink);
    return;
  }
  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      if (bayerAt(x, y) < ratio) {
        const i = y * COLS + x;
        screen.g[i] = 0;
        screen.bg[i] = INK.ink;
      }
    }
  }
}

function drawPrologue(): void {
  drawBackdrop(screen, t, true);
  const card = PROLOGUE[prologueIdx];
  screen.window(12, 10, 136, 36);
  screen.text(18, 12, `PLATE ${['I', 'II', 'III', 'IV'][prologueIdx]}`, INK.brass);

  screen.tracked(18, 14, card.kicker, INK.brass, 1);

  const { title, body, total } = prologueLines();
  title.forEach((line, i) => screen.text(18, 17 + i, line, INK.ink));
  const bodyTop = 17 + title.length + 2;
  let left = Math.min(total, Math.floor(reveal));
  body.forEach((line, i) => {
    if (left <= 0) return;
    const part = line.slice(0, left);
    screen.text(18, bodyTop + i * 2, part, INK.slate);
    left -= part.length;
  });

  // The printed vignette, on its own block of ink.
  screen.fill(103, 13, 40, 29, INK.ink);
  screen.set(103, 13, ',', INK.dust);
  screen.set(142, 13, '.', INK.dust);
  screen.set(103, 41, '`', INK.dust);
  screen.set(142, 41, "'", INK.dust);
  if (prologueIdx === 0) {
    for (let c = 106; c < 141; c++) screen.set(c, 34, '-', INK.slate);
    const skyline: Array<[number, number, number]> = [
      [106, 6, 12],
      [114, 4, 8],
      [121, 8, 17],
      [132, 4, 10],
    ];
    for (const [tx, tw, th] of skyline) {
      const top = 34 - th;
      screen.fill(tx, top, tw, th, INK.slate);
      screen.set(tx + Math.floor(tw / 2), top - 1, '|', INK.brass);
      screen.set(tx + Math.floor(tw / 2), top - 2, '*', INK.gold);
      for (let r = top + 2; r < 33; r += 3) {
        for (let c = tx + 1; c < tx + tw - 1; c += 2) {
          if ((c + r) % 3 === 0) screen.set(c, r, '.', INK.brass);
        }
      }
    }
    for (let r = 35; r < 41; r += 2) {
      for (let c = 106; c < 140; c += 3) {
        if ((c + r) % 4 === 0) screen.set(c, r, '~', INK.teal);
      }
    }
    // A lantern left hanging over the water.
    for (let r = 16; r < 29; r++) screen.set(137, r, '|', INK.brass);
    screen.set(137, 29, 'o', INK.gold);
    screen.set(137, 30, '*', INK.ember);
    screen.set(136, 31, '.', INK.ember);
  } else if (prologueIdx === 1) {
    drawFoe(screen, 'vespera1', 112, 15, t * 0.6, 'cast');
  } else if (prologueIdx === 2) {
    const art = heroArt('sera');
    drawHero(screen, 'sera', 103 + Math.floor((40 - art.w) / 2), 14 + Math.floor((28 - art.h) / 2), t * 0.7, 'idle');
  } else {
    // The two visitors the song never reached.
    drawHero(screen, 'bryn', 108, 21, t * 0.7, 'idle');
    drawHero(screen, 'linnet', 127, 19, t * 0.7, 'idle');
  }
  const captions = ['VELL, AT DUSK', 'THE READING, BACKWARDS', 'SERA VELL', 'BRYN AND LINNET'];
  const cap = captions[prologueIdx];
  screen.text(103 + Math.floor((40 - cap.length) / 2), 43, cap, INK.dust);

  const done = reveal >= total;
  if (!done) {
    screen.text(18, 42, 'PRESS Z TO FINISH THE LINE', INK.dust);
  } else if (prologueIdx < PROLOGUE.length - 1) {
    screen.text(18, 42, 'Z  TURN THE PAGE', Math.sin(t * 2.5) > -0.3 ? INK.ink : INK.dust);
  } else {
    screen.text(18, 42, 'Z  BEGIN', Math.sin(t * 2.5) > -0.3 ? INK.ink : INK.dust);
  }
  for (let i = 0; i < PROLOGUE.length; i++) {
    screen.set(132 + i * 2, 42, i === prologueIdx ? '*' : 'o', i === prologueIdx ? INK.gold : INK.dust);
  }
}

function drawBattle(): void {
  drawBackdrop(screen, t);
  drawQuay(screen, t);

  const ox = fx.shake > 0 ? Math.round((Math.random() - 0.5) * 2) : 0;
  const oy = fx.shake > 0 ? Math.round((Math.random() - 0.5) * 1) : 0;

  for (const f of battle.foes) {
    if (f.hp <= 0) {
      const a = spriteFor(f);
      for (let r = 0; r < a.h; r++) {
        for (let c = 0; c < a.w; c++) {
          if (a.rows[r]?.[c] && a.rows[r][c] !== ' ' && (c + r) % 2 === 0) {
            screen.set(f.x + c, f.y + a.h - 2 + Math.floor(r / 4), '.', INK.dust);
          }
        }
      }
      continue;
    }
    if (battle.glimpse > 0 && f.def.id === 'vespera1' && (battle.glimpse < 2.25 || Math.sin(t * 40) > 0)) {
      // The Court's last beat: for a breath the veil parts on the masks beneath.
      drawFoe(screen, 'vespera2', f.x - 4 + ox, f.y + oy, t, 'idle', false);
    } else {
      drawFoe(screen, f.def.sprite as 'sentry' | 'warden' | 'vespera1' | 'vespera2' | 'echo', f.x + ox, f.y + oy, t, f.pose, f.hurt > 0);
    }
    const a = spriteFor(f);
    const ratio = f.hp / f.def.stats.hp;
    if (f.def.id !== 'vespera1' && f.def.id !== 'vespera2') {
      screen.bar(f.x + Math.max(0, Math.floor((a.w - 7) / 2)), f.y + a.h, 7, ratio, ratio < 0.3 ? INK.ember : INK.rose, INK.dust);
    }
  }

  for (const p of battle.party) {
    drawHero(screen, p.def.sprite as HeroKey, p.x + ox, p.y + oy, t, p.pose, p.unmade);
  }

  if (battle.active && battle.active.hp > 0) {
    const a = spriteFor(battle.active);
    const bob = Math.round(Math.sin(t * 4) * 1);
    screen.set(battle.active.x + Math.floor(a.w / 2), battle.active.y - 2 + bob, 'v', battle.active.side === 'party' ? INK.gold : INK.ember);
  }

  if (menu === 'target' && battle.awaiting) {
    const target = targetList()[Math.min(targetIdx, Math.max(0, targetList().length - 1))];
    if (target) {
      const a = spriteFor(target);
      drawTargetMarker(screen, target, t, a.w, a.h);
    }
  }

  drawBossLabel(screen, battle);
  fx.draw(screen, ox, oy);

  if (fx.flash > 0) {
    // A printed flash: bands at the field's edge, not a dot screen over the art.
    for (let y = 3; y < 5; y++) {
      for (let x = 0; x < COLS; x++) screen.bg[y * COLS + x] = fx.flashInk;
    }
    for (let y = 36; y < 38; y++) {
      for (let x = 0; x < COLS; x++) screen.bg[y * COLS + x] = fx.flashInk;
    }
    for (let y = 5; y < 36; y++) {
      screen.bg[y * COLS] = fx.flashInk;
      screen.bg[y * COLS + COLS - 1] = fx.flashInk;
    }
  }

  drawHeader(screen, battle);
  drawQueue(screen, battle);
  drawPartyWindow(screen, battle, t);
  drawLogWindow(screen, battle);
  drawCommandWindow(screen, battle, hudState(), t);
  drawFooter(screen);
}

function targetList(): Unit[] {
  if (targetSide === 'foes') return battle.living('foes');
  if (pendingItem?.id === 'tonic') return battle.party;
  return battle.living('party');
}

function hudState(): HudState {
  const active = battle.active;
  const skills = (active?.def.skills ?? []).map((sk) => ({
    name: active && lostSkill(active) === sk ? '- forgotten -' : sk.name,
    cost: sk.cost,
    ok: active ? battle.canUseSkill(active, sk) : false,
  }));
  const items = battle.items.map((s) => ({ name: s.item.name, count: s.count }));
  let hint = 'Choose an action.';
  if (menu === 'skill' && active) {
    const sk = active.def.skills[sel];
    if (sk) hint = sk.desc;
  } else if (menu === 'item') {
    const it = battle.items[sel];
    if (it) hint = it.item.desc;
  } else if (menu === 'target') {
    hint = 'Choose a target.';
  } else if (menu === 'switch') {
    const w = battle.waiting()[sel];
    hint = w ? `${w.def.name}, ${w.def.role.toLowerCase()}. Steps in and acts now.` : 'Back to the commands.';
  } else if (menu === 'command' && sel === 4) {
    hint = battle.waiting().length ? 'Trade places with someone waiting.' : 'No one is waiting.';
  }
  const list = targetList();
  const target = menu === 'target' ? list[Math.min(targetIdx, Math.max(0, list.length - 1))] ?? null : null;
  const reserves = battle.waiting().map((u) => ({ name: u.def.short, hp: `${u.hp}/${u.def.stats.hp}` }));
  return { menu, sel, active, target, skills, items, hint, reserves };
}

function drawResults(win: boolean): void {
  drawBackdrop(screen, t * 0.4);
  screen.fill(0, 0, 160, 60, INK.ink);
  screen.window(24, 8, 112, 44);
  screen.text(30, 10, win ? 'THE PAGE TURNS' : 'THE PAGE CLOSES', INK.brass);
  screen.hline(30, 12, 100, '-', INK.dust);
  const court = battle.encounter === 'court';
  const district = DISTRICTS.find((d) => d.id === battle.encounter);

  if (win) {
    screen.tracked(30, 16, court ? 'THE LANTERN STILL LIT' : 'THE STREET STAYS LIT', INK.gold, 1);
    screen.text(30, 19, court ? 'Vespera is quiet. The water lets go of Vell.' : `${district?.name ?? 'The street'} holds its light.`, INK.ink);
    screen.hline(30, 22, 100, '-', INK.slate);
    const rows: Array<[string, string]> = [
      ['TURNS', String(battle.turnsTaken)],
      ['DAMAGE', String(battle.damageDealt)],
      ['ITEMS', String(battle.itemsUsed)],
      ['STANDING', [...battle.party, ...battle.reserve].filter((p) => p.hp > 0).map((p) => p.def.short).join('  ') || 'none'],
    ];
    rows.forEach(([k, v], i) => {
      screen.text(30, 25 + i * 2, k, INK.slate);
      screen.text(45, 25 + i * 2, v, INK.ink);
    });
    screen.hline(30, 34, 100, '-', INK.slate);
    const line = court ? 'Vespera is gone downriver, unbeaten, only finished for tonight. The drowned court folds back into its page.' : district?.saved ?? '';
    screen.paragraph(30, 36, 100, line, INK.slate, 2);
  } else {
    screen.tracked(30, 16, 'THE LANTERN GUTTERS', INK.ember, 1);
    screen.text(30, 19, 'The Choir keeps the page.', INK.ink);
    screen.hline(30, 22, 100, '-', INK.slate);
    const advice =
      battle.encounter === 'oil'
        ? 'Light hurts them and fire does nothing. Ward Salt gives back what Gutter unwrites.'
        : battle.encounter === 'ferry'
          ? 'Bring Odalys in with Switch. Brine Hook slows the bells; Salt Line gives back what the wick unwrites.'
          : battle.phase === 1
            ? 'The Warden hastes its bells: Errata strikes the haste out. Ward before the Lament.'
            : 'Ward before Refrain. Veil Rend follows the drop of her veil. Salt Line answers Unmake.';
    screen.paragraph(30, 25, 100, advice, INK.slate, 4);
  }

  const options = win ? ['CONTINUE', 'CODEX'] : ['RETRY', 'MAP'];
  options.forEach((label, i) => {
    const y = 41 + i * 2;
    const active = i === optSel;
    if (active) {
      screen.fill(29, y - 1, 22, 2, INK.ink);
      screen.set(29, y, Math.sin(t * 7) > -0.4 ? '>' : ' ', INK.gold);
    }
    screen.text(31, y, label, active ? INK.paper : INK.slate);
  });
  screen.text(30, 47, win ? 'Z  choose     X  map' : 'Z  choose     X  map     R  retry', INK.dust);
  screen.text(105, 47, 'fifteen inks · one page', INK.dust);
}

// ------------------------------------------------------------------ Act I: the map and the story pages

function drawMap(): void {
  screen.fill(0, 0, COLS, ROWS, INK.ink);
  screen.text(2, 1, 'ACT I', INK.gold);
  screen.text(9, 1, 'THE LANTERN CITY', INK.bone);
  const lit = (['oil', 'ferry'] as EncounterId[]).filter((id) => saved.has(id)).length;
  const count = `STREETS LIT ${lit}/2`;
  screen.text(157 - count.length, 1, count, lit === 2 ? INK.gold : INK.dust);
  screen.hline(0, 2, COLS, '-', INK.slate);

  drawVellMap(screen, t, mapNodes(), [
    [3, 1],
    [1, 0],
    [0, 2],
    [2, 4],
  ]);

  const d = DISTRICTS[mapSel];
  const state = districtState(d.id);
  screen.window(103, 4, 55, 52, 'VELL');
  screen.text(106, 8, d.name, INK.ink);
  screen.tracked(106, 10, d.kicker, INK.brass, 0);
  screen.hline(105, 12, 50, '-', INK.slate);
  const status =
    state === 'lit' ? 'LIT' : state === 'locked' ? (d.id === 'oil' ? 'DARK - the Ferry Steps first' : 'DARK - light the Ferry Steps and the Oil Market first') : 'DARK';
  screen.paragraph(106, 14, 49, status, state === 'lit' ? INK.brass : INK.plum, 2);
  screen.text(106, 17, 'IN THE DARK', INK.gold);
  screen.paragraph(106, 19, 49, d.foes, INK.slate, 2);
  screen.text(106, 23, 'THE STREET', INK.gold);
  screen.paragraph(106, 25, 49, d.id === 'court' ? 'The cathedral where the Choir sang the reading backwards. Vespera waits inside.' : d.body, INK.slate, 9);
  screen.hline(105, 48, 50, '-', INK.slate);
  screen.text(106, 50, 'ARROWS  district', INK.dust);
  screen.text(106, 52, state === 'locked' ? 'Z  (dark)     X  title' : 'Z  enter     X  title', INK.dust);
}

function drawPlate(): void {
  drawBackdrop(screen, t, true);
  const card = plateText();
  screen.window(12, 10, 136, 36);
  const label = 'ACT I';
  screen.text(18, 12, label, INK.brass);
  screen.tracked(18, 14, card.kicker, INK.brass, 1);
  const { title, body, total } = plateLines();
  title.forEach((line, i) => screen.text(18, 17 + i, line, INK.ink));
  const bodyTop = 17 + title.length + 2;
  let left = Math.min(total, Math.floor(plateReveal));
  body.forEach((line, i) => {
    if (left <= 0) return;
    const part = line.slice(0, left);
    screen.text(18, bodyTop + i * 2, part, INK.slate);
    left -= part.length;
  });

  // The vignette: who this page is about.
  screen.fill(103, 13, 40, 29, INK.ink);
  screen.set(103, 13, ',', INK.dust);
  screen.set(142, 13, '.', INK.dust);
  screen.set(103, 41, '`', INK.dust);
  screen.set(142, 41, "'", INK.dust);
  let caption = '';
  if (plate === 'district' && plateId === 'ferry') {
    const art = heroArt('odalys');
    drawHero(screen, 'odalys', 103 + Math.floor((40 - art.w) / 2) - 2, 14 + Math.floor((28 - art.h) / 2), t * 0.7, 'cast');
    caption = 'ODALYS FENN';
  } else if (plate === 'district') {
    const art = foeArt('wickman');
    drawFoe(screen, 'wickman', 103 + Math.floor((40 - art.w) / 2), 14 + Math.floor((28 - art.h) / 2), t * 0.7, 'idle');
    caption = 'A WICK-MAN';
  } else if (plate === 'court') {
    drawFoe(screen, 'vespera1', 112, 15, t * 0.6, 'idle');
    caption = 'VESPERA';
  } else {
    // The end of the act: Sera, her hand already gone clear, and Ilm, who joins at the water.
    drawHero(screen, 'sera', 106, 19, t * 0.7, 'idle', 1);
    drawHero(screen, 'ilm', 124, 20, t * 0.7, 'idle');
    caption = 'SERA AND ILM';
  }
  screen.text(103 + Math.floor((40 - caption.length) / 2), 43, caption, INK.dust);

  const done = plateReveal >= total;
  if (!done) {
    screen.text(18, 42, 'PRESS Z TO FINISH THE LINE', INK.dust);
    return;
  }
  if (plate === 'court') {
    screen.text(18, 42, 'Z  FACE THE BELLS     X  MAP', Math.sin(t * 2.5) > -0.3 ? INK.ink : INK.dust);
  } else if (plate === 'district') {
    screen.text(18, 42, 'Z  ENTER THE STREET     X  MAP', Math.sin(t * 2.5) > -0.3 ? INK.ink : INK.dust);
  } else {
    screen.text(18, 42, 'TO BE CONTINUED DOWNRIVER', INK.brass);
    screen.text(52, 42, 'Z  TITLE', INK.dust);
  }
}

function drawCodex(): void {
  drawBackdrop(screen, t * 0.3);
  screen.window(5, 3, 150, 53);
  screen.text(8, 5, 'APPENDIX · AETHERBLOOM', INK.brass);
  screen.hline(8, 7, 144, '-', INK.dust);
  const tabs = ['PARTY', 'BESTIARY', 'PLATES'];
  let tx = 10;
  tabs.forEach((tab, i) => {
    const active = i === codexTab;
    screen.text(tx, 9, tab, active ? INK.ink : INK.dust);
    if (active) screen.hline(tx, 10, tab.length, '-', INK.gold);
    tx += tab.length + 6;
  });
  screen.text(136, 9, 'X  CLOSE', INK.dust);
  screen.hline(8, 11, 144, '-', INK.slate);

  if (codexTab === 0) drawCodexParty();
  else if (codexTab === 1) drawCodexBestiary();
  else drawCodexPlates();

  if (codexTab !== 2) screen.text(8, 52, 'ARROWS  select      LEFT / RIGHT  plates      X  close', INK.dust);
}

function drawList(labels: string[]): void {
  labels.forEach((label, i) => {
    const y = 13 + i * 3;
    const active = i === codexIdx;
    if (active) {
      screen.fill(8, y - 1, 27, 2, INK.ink);
      screen.set(8, y, '>', INK.gold);
    }
    screen.text(10, y, label, active ? INK.paper : INK.slate);
  });
}

function drawCodexParty(): void {
  drawList(CODEX_HEROES.map((h) => h.title.split(' · ')[0]));
  const entry = CODEX_HEROES[Math.min(codexIdx, CODEX_HEROES.length - 1)];
  const def = HEROES.find((h) => h.id === entry.key)!;
  screen.fill(39, 13, 30, 28, INK.ink);
  screen.set(39, 13, ',', INK.dust);
  screen.set(68, 13, '.', INK.dust);
  screen.set(39, 40, '`', INK.dust);
  screen.set(68, 40, "'", INK.dust);
  const art = heroArt(entry.key);
  drawHero(screen, entry.key, 39 + Math.floor((30 - art.w) / 2), 14 + Math.floor((26 - art.h) / 2), t, 'idle');

  const x = 74;
  screen.text(x, 13, entry.title.split(' · ')[0], INK.ink);
  screen.text(x, 15, def.role.toUpperCase(), INK.brass);
  screen.hline(x, 17, 76, '-', INK.slate);
  screen.text(x, 19, `HP ${def.stats.hp}    MP ${def.stats.mp}    SPD ${def.stats.spd}`, INK.ink);
  screen.text(x, 21, `ATK ${def.stats.atk}   DEF ${def.stats.def}   MAG ${def.stats.mag}   RES ${def.stats.res}   LCK ${def.stats.lck}`, INK.ink);
  screen.text(x, 24, 'SKILLS', INK.gold);
  def.skills.forEach((sk, i) => {
    screen.text(x, 26 + i * 3, sk.name, INK.ink);
    screen.text(x + 55, 26 + i * 3, `${sk.cost} MP`, INK.slate);
    const desc = screen.wrap(sk.desc, 74)[0] ?? '';
    screen.text(x, 27 + i * 3, desc, INK.dust);
  });
  screen.paragraph(x, 37, 74, entry.text, INK.slate, 5);
  screen.paragraph(x, 44, 74, entry.quote, INK.plum, 3);
}

function drawCodexBestiary(): void {
  drawList(
    ACT_ONE_FOES.map((f) =>
      f.key === 'vespera1' ? 'VESPERA · VEIL' : f.key === 'vespera2' ? 'VESPERA · CHOIR' : f.title.split(',')[0],
    ),
  );
  const entry = ACT_ONE_FOES[Math.min(codexIdx, ACT_ONE_FOES.length - 1)];
  const def = FOES[entry.key];
  screen.fill(39, 13, 34, 30, INK.ink);
  screen.set(39, 13, ',', INK.dust);
  screen.set(72, 13, '.', INK.dust);
  screen.set(39, 42, '`', INK.dust);
  screen.set(72, 42, "'", INK.dust);
  const art = foeArt(entry.key);
  drawFoe(screen, entry.key, 39 + Math.floor((34 - art.w) / 2), 14 + Math.floor((28 - art.h) / 2), t, 'idle');

  const x = 78;
  screen.text(x, 13, entry.title, INK.ink);
  screen.text(x, 15, def.role.toUpperCase(), INK.brass);
  screen.hline(x, 17, 72, '-', INK.slate);
  screen.text(x, 19, entry.stats, INK.ink);
  screen.text(x, 22, 'TELL', INK.gold);
  screen.paragraph(x, 24, 72, entry.tell, INK.slate, 3);
  screen.text(x, 29, 'NOTE', INK.gold);
  screen.paragraph(x, 31, 72, entry.note, INK.slate, 5);
  screen.text(x, 39, 'AFFINITY', INK.gold);
  const aff = Object.entries(def.affinities);
  aff.forEach(([el, mult], i) => {
    const label = mult === -1 ? `${el.toUpperCase()} ABSORB` : mult === 0 ? `${el.toUpperCase()} NULL` : `${el.toUpperCase()} ${mult > 1 ? 'WEAK' : mult < 0 ? 'ABSORB' : 'RESIST'}`;
    const ink = mult > 1 ? INK.brass : INK.plum;
    if (mult !== 1) screen.text(x, 41 + i, label, ink);
  });
}

function drawCodexPlates(): void {
  screen.text(10, 13, 'THE FIFTEEN INKS', INK.ink);
  screen.text(10, 14, 'sampled from the drowned court at dusk', INK.dust);
  const names = ['ink', 'panel', 'slate', 'dust', 'lilac', 'frost', 'teal', 'sage', 'plum', 'rose', 'ember', 'brass', 'gold', 'bone', 'paper'];
  for (let i = 0; i < 15; i++) {
    const col = i % 5;
    const row = Math.floor(i / 5);
    const x = 10 + col * 28;
    const y = 16 + row * 5;
    screen.fill(x, y, 9, 3, i);
    screen.set(x, y, '·', INK.dust);
    screen.set(x + 8, y, '·', INK.dust);
    screen.set(x, y + 2, '·', INK.dust);
    screen.set(x + 8, y + 2, '·', INK.dust);
    screen.text(x, y + 3, names[i], INK.ink);
    screen.text(x, y + 4, PALETTE_HEX[i].replace('#', ''), INK.dust);
  }

  screen.text(10, 32, 'DITHER RAMP  0 — 1', INK.ink);
  for (let i = 0; i < 16; i++) {
    screen.ditherFill(10 + i * 4, 33, 4, 2, INK.slate, INK.paper, i / 15);
  }

  screen.text(10, 35, 'MOTION STUDY · IDLE · THE PARTY ON PAPER', INK.dust);
  screen.fill(8, 36, 144, 18, INK.ink);
  const study: HeroKey[] = ['sera', 'bryn', 'linnet', 'odalys', 'ilm'];
  study.forEach((key, i) => {
    const art = heroArt(key);
    drawHero(screen, key, 14 + i * 28 + Math.floor((16 - art.w) / 2), 54 - art.h, t, 'idle');
  });
}

// ------------------------------------------------------------------ loop

let last = performance.now();
function frame(now: number): void {
  const raw = (now - last) / 1000;
  const dt = Number.isFinite(raw) ? Math.max(0, Math.min(0.05, raw)) : 0;
  last = now;
  update(dt);
  render();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// A small hook for the print room, only on a local build or with ?debug.
const debugHook =
  location.hostname === 'localhost' ||
  location.hostname === '127.0.0.1' ||
  new URLSearchParams(location.search).has('debug');
if (debugHook) {
  (window as unknown as { __aether: unknown }).__aether = {
    startBattle: () => {
      newBattle();
      applyScene('battle');
    },
    go: (to: Scene) => {
      applyScene(to);
    },
    battle: () => battle,
    walk: () => walk,
    storyFlags: () => storyFlags,
    screen,
    state: () => ({ scene, phase: battle.phase, outcome: battle.outcome, awaiting: battle.awaiting }),
  };
}
