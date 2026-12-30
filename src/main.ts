import { lookOf } from './looks';
import { Marks, bareVoice, voiceOf } from './magic';
import { MapNode, deathOf, FOLK_H, FOLK_W, drawTitleWords, drawVellMap, foeArt, heroArt, Sprite } from './art';
import { OUTER_PAY, UNDER_LEVEL, WATERS, WaterId, waterAt } from './waters';
import { KIN, KIN_TUNE, KIN_TUNE_ID, registerKin } from './kin';
import { BOSSES, BOSS_ORDER, BOSS_TUNE, BOSS_TUNE_ID, bossState, registerBosses } from './bosses';
import { Journey, JourneySnap, companyLevel, setRoadCompany, setRoadMorning } from './journey';
import { OLD_PLACES, OldPlace, oldPlaceAt } from './oldplaces';
import { BOSS_IDS, CREATURE_IDS, Entry, bestiaryEntry } from './lore';
import { arena, bench, benchBosses, benchCountries, benchCreatures, benchStory, fights, plainTurn } from './sim';
import { PLAYERS, TRACE, USES } from './players';
import { ADD_FIT, DRAWN_FIT, LEVEL_FIT, PACK, PACK_ID, SEA_BY, STORY_FIT, WATER_BY, WATER_CO, WATER_FIT, WATER_PACK } from './fitted';
import { ACT_LEVEL, Growth, LEARN, LEVEL_CAP, TOMES, award, seaLevel, xpToNext, BOSS_AT } from './levels';
import { GLYPHS } from './font';
import { LESSONS, lesson, tips } from './lessons';
import {
  ACT_ONE_END,
  CODEX_HEROES,
  DISTRICTS,
  EncounterId,
  ELEMENT_INK,
  FOES,
  HeroKey,
  PROLOGUE,
  Skill,
  Item,
} from './data';
import { ACT_ONE_ROSTER, Action, Battle, COMPANY_ROSTER, FxEvent, ILM_BOOK, Pose, BOSS_FIT, DOWN_FIT, ROW_HOUSES, SEA_FEW, SEA_FIT, TURN_TIME, Unit, seaCompany, belowSetup, bossSetup, hasStatus, lostSkill, roadSetup, partyLevel, oldRun, applyRun, keepRun } from './game';
import { Fx, SwingKind, TravelStyle } from './fx';
import { Walk } from './walk';
import { Gallery } from './gallery';
import { busts, namePlate } from './lit/cue';
import { aubelGoesOut, tollhouseHall, tollhouseBenedek, tollhouseLedger, tollhouseSeedling, shoalSeedling, courtOffers, maudAtHerWindow, nightArm, nightGlass, nightKnot, nightStew, nightTallies, nightWithLinnet, nightBell, lastHourClimb, lastHourVision, lastHourChime } from './scenes';
import type { SceneSpec } from './walk';
import { Explore, UnderState, restoreUnderSeen, underSeen, zoneOf } from './explore';
import { cellRoom, underRoom } from './acoustics';
import { cellFloor, roofed } from './cues';
import { AirOf, cellAir, letGo, seaAir, streetAir, underAir } from './ambience';
import { SIGHTS_HEARD } from './moments/between';
import { TRACKS } from './score';
import { Dive, DiveKind, Relight, THE_ROW } from './dive';
import { BOOK_PAGES, NAMES, fateOf, learn, ledgerSnapshot, restoreLedger, returnedCount, setFate, setTraced } from './ledger';
import { BOOK_ORDER, TRACES, countryOf, diveable, pageName, traceCells } from './returned';
import { GOALS, GOAL_COST, GOAL_LABEL, Goal, Hazard, LANTERN_X, hazardFor, pairName, teamDesc } from './tactics';
import { PRESETS, weather } from './weather';
import { ENCOUNTER_PLACE, PLACES, WORLD_H, WORLD_W, cellAt, climateOf, world } from './world';
import { Vista, drawVista } from './backdrops';
import { indoorsAt } from './world';
import { LitFrame, Stand, lit } from './lit';
import { Mesh } from './lit/gl';
import { overhead, wild } from './wild';
import type { WildKind } from './wild/kinds';
import type { Way } from './wild/lives';
import { cityModel } from './lit/city';
import { countryModel } from './lit/country';
import { litPage, litStage, openSky } from './lit/stage';
import type { Mark } from './lit/marks';
import { stallModel } from './lit/stall';
import type { Thing } from './lit/things';
import { Home, homeOf } from './pictures';
import { atlas, atlasKey, drawAtlas } from './atlas';
import { BarkKind, MAP_TALK, NARRATOR, PERSONAS, bark } from './personality';
import { ACT_ONE_STOCK, TAMSIN_STOCK, REWARD, canWear, diff, equipPiece, equippedDef, gaps, gear, inv, lightBy, owns, setInventory, traitText, unwear } from './shop';
import type { HeroKey as Hero } from './data';
import { ITEMS as ALL_ITEMS } from './data';
import { Material, Reel, Room, Surface, TrackId, Weapon, audio, trackShapes } from './audio';
import { Moment, voiceFaults } from './creatures';
import { AUTO, SLOTS, SaveData, WalkSnap, latestSlot, peekSlot, readSlot, slotLabel, writeSlot } from './save';
import type { FolkStyle, PoseBlend } from './fine';
import { env, wrenGlass } from './fine';
import { COLS, INK, NO_BG, PALETTE_HEX, ROWS, Screen, toScript } from './render';
import { BEAT, readFresh, reader, readings } from './reading';
import {
  HudState, MenuKind, drawCommandWindow, commandHits, touchMenu, drawFooter, drawHeader, drawLogWindow, drawPartyWindow, drawQueue, autoBattle, autoHit,
} from './ui';
import { anywhere, clearHits, drawControls, halt, handsFrame, hints, hit, keyed, listFrom, mapKey, row as rowHit, said, touched, wire } from './hands';

type Scene = 'title' | 'walk' | 'prologue' | 'map' | 'plate' | 'battle' | 'results' | 'defeat' | 'codex' | 'shop' | 'atlas' | 'explore' | 'journey' | 'gallery' | 'dive';

const canvas = document.getElementById('screen') as HTMLCanvasElement;
const screen = new Screen(canvas);
const fx = new Fx();

const stage = document.getElementById('stage') as HTMLElement;
const viewBar = document.getElementById('view') as HTMLElement;
const sharpBtn = document.getElementById('sharp') as HTMLButtonElement;
const expandBtn = document.getElementById('expand') as HTMLButtonElement;
const newTabBtn = document.getElementById('newtab') as HTMLButtonElement;
const toastEl = document.getElementById('toast') as HTMLElement;
let oneToOne = false;
let oneBeforeFull = false;
let toastTimer: number | undefined;

let scene: Scene = 'title';
let codexPrev: Scene = 'title';
let battle = new Battle();
let walk = new Walk();
/** Under-Vell opened from the address is a visit: the player's own road is not written over until a game is begun or loaded. */
let visiting = ['dry', 'drowned'].includes(new URLSearchParams(location.search).get('under') ?? '');
let storyFlags = new Set<string>();
/** The party on the road, wherever they last stopped. */
let journey = new Journey();
/** A rehearsal of one of Vespera's forms, staged once the fight is on screen. */
let pendingStage: string | null = null;
/** The form of Vespera being rehearsed, to stage again on a retry. */
let rehearsedStage: string | null = null;
/** The page the codex was open over when a rehearsal began, to go back to after it. */
let rehearsedFrom: Scene = 'title';
/** A fight started from the codex, which goes back there when it ends. */
let rehearsing = false;
/** The fight the field was last set out for, so coming back to it from the codex does not set it out again. */
let placedFor: Battle | null = null;
/** What the company had before a rehearsal, put back after it: a rehearsal changes nothing. */
let beforeRehearsal: { inv: string; ledger: ReturnType<typeof ledgerSnapshot> } | null = null;
/** The place being explored on foot, below the streets. */
let explore: Explore | null = null;
/** A carved gallery under the world, walked side-on; Under-Vell waits above it. */
let gallery: Gallery | null = null;
/** A hall waiting to replace the current one when the fade is at its darkest. */
let nextHall: (() => void) | null = null;
/** A fight in a gallery: which of the Kept, and where in the hall (the background is that place). */
let battleHall: { id: string; x: number } | null = null;

/** Back to the gallery after a fight there. */
function backToHall(won: boolean): boolean {
  if (!battleHall || !gallery) return false;
  gallery.afterBattle(won, battleHall.id);
  battleHall = null;
  go('gallery');
  return true;
}
const below = (): boolean => battle.encounter === 'under' || battle.encounter === 'guild';
/** A fight started from a chapter's street, which goes back to the street when it ends. */
const fromWalk = (): boolean => !rehearsing && (battle.encounter === 'wake' || battle.encounter === 'clock' || battle.encounter === 'downs' || battle.encounter === 'salt' || battle.encounter === 'glass' || battle.encounter === 'quire' || battle.encounter === 'bell' || battle.encounter === 'old' || (battle.encounter === 'boss' && bossSetup.back === 'walk'));

/** Who is with Sera now, as the dialogue has their names: nobody else speaks or is seen under Vell. */
const companyNames = (): string[] => rosterNow().map((k) => k.toUpperCase());

/** Go down into Under-Vell: dry in Act I, drowned in Act III. */
function startUnder(state: UnderState): void {
  // After the Flood Sera goes down alone, or with whoever she has found: nobody else speaks down there.
  explore = new Explore(state, storyFlags, true, companyNames());
  if (state === 'drowned') audio.scene('goUnder');
  go('explore');
}

/** The dive in hand (Act III), and where on the sea it was made. */
let dive: Dive | null = null;

/** Z over the shallows, aboard the Quiet: down the rope. Over the Oil Market it is the stair into Under-Vell. */
function startDive(): void {
  const c = journey.cell;
  if (journey.x === PLACES.market.x && journey.y === PLACES.market.y) {
    startUnder('drowned');
    return;
  }
  // The Last Hour: the Clock Tower stands out of the sea; it is climbed, not dived.
  if (c.landmark === 'clock' && storyFlags.has('ch15') && !storyFlags.has('lasthour')) {
    startLastHour();
    return;
  }
  // Chapter 17 is a dive: down the rope into the air the Registry's glass roof still holds.
  if (c.name === 'The Drowned Registry' && !storyFlags.has('ch17')) {
    startRegistry();
    return;
  }
  const kind: DiveKind = c.terrain !== 'shallows' ? 'deep' : c.name === 'The Drowned Registry' ? 'registry' : c.region === 'bellwold' ? 'shards' : c.region === 'vell' ? 'vell' : c.name.startsWith('Drowned ') ? 'hamlet' : 'road';
  const key = `dive:${journey.x},${journey.y}`;
  // What is down there to bring up, once: more at a named place than under an empty road.
  const marks = storyFlags.has(key) ? 0 : (kind === 'road' || kind === 'deep' ? 12 : 30) + ((journey.x * 7 + journey.y * 13) % 5) * 6;
  // Tamsin's Ledger: the jar she sold on is on a shelf under Ashby Rood.
  diveQuest = storyFlags.has('tamsin:ledger') && !storyFlags.has('tamsin:jar') && journey.x === ASHBY_ROOD[0] && journey.y === ASHBY_ROOD[1] ? 'jar' : null;
  // Relighting Vell, all forty-one lit: Aubel's workshop, and what she left on the bench.
  if (journey.x === PLACES.row.x && journey.y === PLACES.row.y && storyFlags.has('relit:all') && !storyFlags.has('shade')) diveQuest = 'shade';
  const quest = diveQuest === 'jar'
    ? ['On a shelf that is still a shelf: one of Tamsin’s jars, with the stopper out. Nothing in it but the sea.', 'Under it, a ferry ticket. The fare is a name. The widow had one to spare that wasn’t hers.', 'Sera takes the jar and the ticket up with her, if she gets up.']
    : diveQuest === 'shade'
      ? ['Lampwrights’ Row, and at the end of it a lamp over a door, lit. Nobody cut a name into this one. It came on by itself the night the forty-first street was lit.', 'Aubel’s workshop. The water has not touched the bench. On it, where she left it, a blade with a lamp-shade for a guard, the shade cut with every name on the Row.', 'Aubel’s Shade. Sera takes it up with her, if she gets up.']
      : [];
  const lost = traceAt(journey.x, journey.y);
  const told = lost && !storyFlags.has(`trace:${lost}`) ? [`On the bottom, something someone lost: ${TRACES[lost].thing}`, `Sera reads it by the lantern. ${pageName(lost)} goes into the ledger; met in a fight, they will know their name sooner.`] : [];
  // The Row stands by itself (Chapter 7): it is the one street of Drowned Vell with its lamps still lit.
  const onRow = journey.x === PLACES.row.x && journey.y === PLACES.row.y;
  dive = new Dive(kind, onRow ? THE_ROW : c.name, marks, 0.7 + inv.light / 100, quest, relightAt(journey.x, journey.y), told);
  go('dive');
}

/** What a dive lit on a street of Vell, kept; and a line for the note if it was anything. */
function relightDone(d: Dive): string {
  if (!d.relight) return '';
  const x = journey.x;
  const y = journey.y;
  const before = streetLit(x, y);
  if (d.cut <= before) return '';
  for (let n = 1; n <= d.cut; n++) storyFlags.add(`relit:${x},${y}:${n}`);
  if (d.cut < 3) return `${d.relight.street} has ${d.cut} of its three lamps lit, under the water.`;
  // A street lit again: the Lantern remembers it.
  lightBy(4);
  const n = streetsLit();
  if (n >= 41) {
    storyFlags.add('relit:all');
    return `${d.relight.street} is lit. That is all forty-one, the way the city was from the top of the Clock Tower. Over Lampwrights’ Row, something else has come on.`;
  }
  return `${d.relight.street} is lit. ${n} of forty-one streets.`;
}

/** The Last Hour (side story): wind the drowned clock all the way round; the hour Vell fell; the Hour-Keeper's chime. */
function startLastHour(): void {
  const party = rosterNow().filter((k) => k !== 'sera') as HeroKey[];
  playScene(lastHourClimb(party), () =>
    playScene(lastHourVision(), () =>
      playScene(lastHourChime(party), () => {
        storyFlags.add('lasthour');
        if (!(inv.spells.sera ?? []).includes('t_hour')) inv.spells.sera = [...(inv.spells.sera ?? []), 't_hour'];
        journey.mode = 'map';
        journey.note = 'Back aboard. Behind the Quiet the Clock Tower strikes the hour, the right one. (Sera has learned The Hour.)';
        go('journey');
      }),
    ),
  );
}

/**
 * The Book of Returned Names: what each named foe lost, lying in its country (returned.ts). Open from the Oil
 * Market on, when Sera has the knife and the Name. Found by looking around on the road, or by diving after the Flood.
 */
const bookOpen = (): boolean => storyFlags.has('knife');
const traceMap = (): Record<string, [number, number]> => traceCells(new Set(vellStreets().map(([x, y]) => `${x},${y}`)));
function traceAt(x: number, y: number): string | null {
  if (!bookOpen() || (storyFlags.has('ch15') && !diveable(x, y))) return null;
  const at = Object.entries(traceMap()).find(([, [tx, ty]]) => tx === x && ty === y);
  return at ? at[0] : null;
}
function foundTrace(id: string): void {
  if (storyFlags.has(`trace:${id}`)) return;
  storyFlags.add(`trace:${id}`);
  learn(id);
  setTraced(BOOK_ORDER.filter((k) => storyFlags.has(`trace:${k}`)));
}
/** Z on the road: what looking around here turns up (journey.onLook). */
function lookForTrace(x: number, y: number): string {
  const id = traceAt(x, y);
  if (!id || TRACES[id].region === 'sea') return '';
  if (storyFlags.has(`trace:${id}`)) return `Where it was found: ${TRACES[id].thing}`;
  foundTrace(id);
  audio.sfx('trace');
  return `Something someone lost: ${TRACES[id].thing} Sera reads it. ${pageName(id)} goes into the ledger; met in a fight, they will know their name sooner.`;
}

/** An outer water has shown what it was keeping (waters.ts): somebody's side of it is in the codex now, and the thing itself aboard. */
function foundInWater(id: WaterId): void {
  const find = WATERS[id].find;
  if (!find || storyFlags.has(`find:${id}`)) return;
  storyFlags.add(`find:${id}`);
  if (find.loot.startsWith('tome:')) {
    // Learned on the spot, by the first aboard who can.
    const tome = TOMES.find((x) => x.id === find.loot.slice(5));
    const who = tome?.who.find((h) => rosterNow().includes(h));
    if (tome && who) {
      inv.spells[who] = [...(inv.spells[who] ?? []), tome.id];
      journey.note = `${who.charAt(0).toUpperCase()}${who.slice(1)} has learned ${tome.skill.name}.`;
    }
  } else {
    inv.pack.push(find.loot);
    journey.note = `In the pack: ${gear(find.loot)?.name ?? 'something of somebody’s'}.`;
  }
  if (find.loot === 'tome:t_cradle') audio.scene('fiveNotes', 1);
  else audio.sfx(find.loot.startsWith('tome:') ? 'tome' : 'trace');
  syncWorld();
  autosave();
}

/** Which side story's thing is down there this dive, if any. */
let diveQuest: 'jar' | 'shade' | null = null;

/**
 * Relighting Vell (side story): the forty-one streets that were still lit the night Vell fell (the Clock Tower,
 * Chapter 5: "Forty-one streets lit"), as cells of Drowned Vell, and the names Linnet copied for their lamps.
 * It opens once Linnet is found again with her ledger (Chapter 17); Aubel's knife has been Sera's since the Oil Market.
 */
let streetsCache: Array<[number, number]> | null = null;
function vellStreets(): Array<[number, number]> {
  if (streetsCache) return streetsCache;
  const cells: Array<[number, number, number]> = [];
  for (let y = 0; y < WORLD_H; y++) {
    for (let x = 0; x < WORLD_W; x++) {
      const c = cellAt(x, y, 3);
      if (c.region !== 'vell' || c.name !== 'Drowned Vell' || c.landmark) continue;
      cells.push([x, y, c.seed]);
    }
  }
  cells.sort((a, b) => a[2] - b[2]);
  streetsCache = cells.slice(0, 41).map(([x, y]) => [x, y]);
  return streetsCache;
}
const relightOpen = (): boolean => storyFlags.has('ch15') && storyFlags.has('found:linnet') && storyFlags.has('knife');
/** How much of the lantern's own flame is heard, 0 to 1: hers, wherever she has it, by the oil in it; a small lamp by a page; nothing where there is none. */
function flameFor(to: Scene): number {
  if (roomFor(to) === 'void' || to === 'defeat') return 0;
  const held = 0.15 + (inv.light / 100) * 0.75;
  if (to === 'walk') return walk.lantern ? held : 0;
  // (Out is out. Under twenty of oil it starts to fail, as the page says it does.)
  if (to === 'battle' || to === 'results') return battle.flame <= 0 || battle.oil <= 0 ? 0 : battle.oil < 20 ? 0.06 + battle.oil / 100 : 0.3 + battle.flame * 0.2;
  if (to === 'explore' && explore) return 0.05 + (explore.oil / 100) * 0.85;
  if (to === 'dive' && dive) return dive.light;
  if (to === 'gallery' || to === 'journey') return held;
  // After the Bloom there is no lantern.
  const page = nextPlate?.kind ?? plate;
  return to === 'plate' && (page === 'bloom' || page === 'credits') ? 0 : 0.3;
}
const streetLit = (x: number, y: number): number => [3, 2, 1].find((n) => storyFlags.has(`relit:${x},${y}:${n}`)) ?? 0;
const streetsLit = (): number => vellStreets().filter(([x, y]) => streetLit(x, y) >= 3).length;
const LAMP_FIRST = ['Ada', 'Bel', 'Cass', 'Edda', 'Fen', 'Garret', 'Hal', 'Isolde', 'Jory', 'Kit', 'Lark', 'Maren', 'Nell', 'Orrin', 'Perrin', 'Quin', 'Rosa', 'Saul', 'Tilda', 'Ulf', 'Vida', 'Wat', 'Yara', 'Zell'];
const LAMP_LAST = ['Ashby', 'Brack', 'Coe', 'Dunmore', 'Ellery', 'Fisk', 'Greaves', 'Hollin', 'Ives', 'Lacey', 'Marsh', 'Nettle', 'Oddie', 'Penn', 'Rooke', 'Sallow', 'Thorne', 'Vane', 'Wick', 'Yeo'];
function relightAt(x: number, y: number): Relight | null {
  if (!relightOpen() || !vellStreets().some(([sx, sy]) => sx === x && sy === y)) return null;
  const name = (k: number): string => `${LAMP_FIRST[(x * 7 + y * 13 + k * 5) % LAMP_FIRST.length]} ${LAMP_LAST[(x * 11 + y * 3 + k * 7) % LAMP_LAST.length]}`;
  const was = cellAt(x, y, 1).name;
  return { street: was.charAt(0).toUpperCase() + was.slice(1), names: [name(0), name(1), name(2)], lit: streetLit(x, y) };
}

/** The walk a dive was made from (Chapter 19), to go back to. */
let diveBack: Walk | null = null;

/** What of a dive has been heard: whether she is under, when she last went through the surface, and how long until her next hand on the rope, and her next heartbeat. */
let divedAs: Dive | null = null;
let under = false;
let brokeAt = -9;
let ropeIn = 0;
let heartIn = 0;
/** Every frame of one: the surface, going down through it and coming up; the rope, while she is on it; and her heart, once there is under a quarter of the light left. */
function hearDive(d: Dive, from: number, dt: number): void {
  if (divedAs !== d) {
    divedAs = d;
    under = false;
    brokeAt = -9;
    ropeIn = 0.7;
    heartIn = 0;
  }
  const wet = d.depth >= 0.03 && d.out !== 'hauled';
  if (wet !== under && d.out !== 'hauled') {
    under = wet;
    if (t - brokeAt > 1) audio.scene(wet ? 'goUnder' : 'surface');
    brokeAt = t;
  }
  if (d.depth !== from) {
    ropeIn -= dt;
    if (ropeIn <= 0 && under && !d.out) {
      ropeIn = 1.2;
      audio.scene('ropeHand');
    }
  }
  if (d.light < 0.25 && !d.reading && !d.out) {
    heartIn -= dt;
    if (heartIn <= 0) {
      heartIn = 0.85 + 2.6 * d.light;
      audio.sfx('heart');
    }
  }
}

function finishDive(): void {
  if (!dive) return;
  if (dive.out === 'hauled') audio.scene('hauled');
  // (What she has in her hand is looked at when she has her breath.)
  const aboard = (what: 'trace' | 'coins'): number => window.setTimeout(() => audio.sfx(what), 1900);
  if (diveBack) {
    const back = diveBack;
    const found = dive.questUp;
    if (dive.out === 'hauled') lightBy(-8);
    diveBack = null;
    dive = null;
    back.diveDone(found);
    nextWalk = back;
    go('walk');
    return;
  }
  // The Book of Returned Names: what was read on the bottom is read, whether or not she got up.
  const lostId = traceAt(journey.x, journey.y);
  if (lostId && dive.seen) foundTrace(lostId);
  // Relighting Vell: what was lit on the bottom stays lit, whether or not she got up.
  const whole = storyFlags.has('relit:all');
  const relit = relightDone(dive);
  if (!whole && storyFlags.has('relit:all')) audio.scene('cityLit');
  if (dive.out === 'hauled') {
    lightBy(-8);
    journey.note = 'The light goes. Pell hauls her up by the rope, hand over hand, and says nothing about it.';
    if (relit) journey.note += ` Below the Quiet, ${relit}`;
  } else if (relit) {
    if (dive.found && dive.marks) {
      inv.marks += dive.marks;
      storyFlags.add(`dive:${journey.x},${journey.y}`);
    }
    journey.note = `Back aboard. ${relit}`;
  } else if (dive.questUp && diveQuest === 'shade') {
    storyFlags.add('shade');
    inv.pack.push('sera_shade');
    if (dive.marks) {
      inv.marks += dive.marks;
      storyFlags.add(`dive:${journey.x},${journey.y}`);
    }
    aboard('trace');
    journey.note = 'Back aboard, with Aubel’s Shade across her knees. Linnet reads every name on the guard aloud, the whole Row. (In the pack: Aubel’s Shade.)';
  } else if (dive.questUp && diveQuest === 'jar') {
    storyFlags.add('tamsin:jar');
    if (dive.marks) {
      inv.marks += dive.marks;
      storyFlags.add(`dive:${journey.x},${journey.y}`);
    }
    aboard('trace');
    journey.note = 'Back aboard, with an empty jar and a ferry ticket. A fare goes where every fare goes: the Tollhouse.';
  } else if (dive.found) {
    inv.marks += dive.marks;
    storyFlags.add(`dive:${journey.x},${journey.y}`);
    journey.note = `Back aboard, with ${dive.marks} marks out of ${dive.name}.`;
    aboard('coins');
  } else journey.note = 'Back aboard. Pell coils the rope.';
  dive = null;
  journey.mode = 'map';
  go('journey');
}
/** A saved walk to put back on the next walking scene, instead of a new game. */
let restoreWalk: WalkSnap | null = null;
/** A walk to start next instead of a new prologue (Chapter 1), or the same walk to go back to after a fight in it. */
let nextWalk: Walk | null = null;
let keepWalk = false;
let walkFightOn = false;
/** How long auto battle has waited on this turn. */
let autoT = 0;
let titleSel = 0;
/** The pause menu and the save slots, drawn over whatever scene is up. */
type Overlay = { kind: 'pause'; sel: number } | { kind: 'slots'; mode: 'save' | 'load'; sel: number; back: 'pause' | 'title' } | { kind: 'lesson'; id: string; extra?: string; at: number } | { kind: 'begin'; sel: number } | null;
let overlay: Overlay = null;
/** Movement keys held down, for walking. */
const held = { left: false, right: false, up: false, down: false };
let t = 0;
/** Everything held where it is (F), to be looked at. Only ever while there is something going on, never unsaid, and any other key ends it. */
let still = false;
const HELD = (): string => (isTouch() ? 'Held still. Touch anywhere to go on.' : 'Held still. Any key goes on.');
function goOn(): void {
  if (!still) return;
  still = false;
  toastEl.classList.remove('show');
}

let menu: MenuKind = 'command';
let sel = 0;
let targetSide: 'foes' | 'party' = 'foes';
let targetIdx = 0;
let pendingSkill: Skill | null = null;
let pendingItem: Item | null = null;
/** Together: who with, and toward what. A name to say, and to whom. */
let pendingPartner: Unit | null = null;
let pendingGoal: Goal | null = null;
let pendingName: string | null = null;
/** A pair's name across the field while they act, and how the last guard went. */
let teamBanner: { text: string; at: number } | null = null;
let parryNote: { text: string; at: number; ink: number } | null = null;
/**
 * Weight. On contact the fight holds for a few hundredths of a second (longer for a critical, a great
 * spell or a death), the one struck is knocked back a cell or two and flashes white, and the field shakes.
 */
let hitStop = 0;
const kicks = new Map<string, { dx: number; at: number; flashUntil: number }>();
/** How heavy the spell being cast is, while its blows land (2 on many or costly, 3 for Ilm's great ones). */
let castPower = { power: 1, until: 0 };
function strike(u: Unit, dir: number, power: number): void {
  // Big bosses barely move; everyone else is driven back with the blow.
  const big = (BOSSES[u.def.id]?.w ?? 0) >= 26;
  const dx = dir * (big ? 1 : power >= 2 ? 2 : 1);
  kicks.set(u.uid, { dx, at: t, flashUntil: performance.now() + 60 + power * 25 });
  hitStop = Math.max(hitStop, power === 1 ? 0.075 : power === 2 ? 0.1 : 0.14);
}
/** How far a struck unit is pushed this frame: all the way at once, then easing home. */
function kickOf(u: Unit): number {
  const k = kicks.get(u.uid);
  if (!k) return 0;
  const e = t - k.at;
  if (e > 0.3) {
    kicks.delete(u.uid);
    return 0;
  }
  return Math.round(k.dx * (e < 0.05 ? 1 : 1 - (e - 0.05) / 0.25));
}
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
type PlateKind = 'district' | 'court' | 'actEnd' | 'act2End' | 'act3End' | 'release' | 'hold' | 'bloom' | 'credits' | 'rowEnd' | 'oilEnd';
let plate: PlateKind = 'district';
let plateId: EncounterId = 'oil';
let nextPlate: { kind: PlateKind; id: EncounterId } | null = null;
let plateReveal = 0;

const keys: string[] = [];

// ------------------------------------------------------------------ input

// (Which key is which: hands.ts, mapKey.)

// A finger's pointerdown is not a gesture a phone's browser will start sound on; lifting it is.
for (const ev of ['pointerup', 'touchend', 'click'] as const) window.addEventListener(ev, () => audio.unlock(), { passive: true });

canvas.tabIndex = 0;
canvas.addEventListener('pointerdown', (e) => {
  audio.unlock();
  // (At 1:1 the page may be bigger than the window: it must not jump to its own top.)
  canvas.focus({ preventScroll: true });
  // A mouse is hands.ts's: what it can click is laid down as each screen is drawn.
  if (!isTouch() && e.pointerType !== 'touch') return;
  if (scene !== 'title' || tr || overlay) return;
  // (A name in the list is chosen by a finger, and taken by the next; with nothing to choose between, anywhere begins.)
  const r = canvas.getBoundingClientRect();
  if (titleOptions().length < 2) titleConfirm();
  else touched({ x: ((e.clientX - r.left) / r.width) * 160, y: ((e.clientY - r.top) / r.height) * 60 });
});

// ------------------------------------------------------------------ touch: a phone or a tablet

/** Touch controls: the same keys as the keyboard, on a pad drawn around the page. */
const padEl = document.getElementById('pad');
function isTouch(): boolean {
  return document.body.classList.contains('touch');
}
function setTouch(on: boolean): void {
  // (The way back from 1:1 is on the bar, which a phone does not show.)
  if (on && oneToOne) setOne(false);
  document.body.classList.toggle('touch', on);
  touchMenu.on = on;
  setOrientation();
  fitSoon();
}
/** Upright, the page is small: a quiet line under it says sideways is better (shown by CSS when upright). */
const turnHint = document.createElement('div');
turnHint.id = 'turnhint';
turnHint.textContent = 'Turn your phone sideways for a bigger page.';
document.body.appendChild(turnHint);
/** Room kept for the controls: either side of the page, or below it. (Where the wide ones at its sides would cost the page some width, they are the narrow ones: style.css, `slim`.) */
const LANDSCAPE_GUTTER = 124;
const SLIM_GUTTER = 92;
const PORTRAIT_PAD = 250;

/** The controls go at the sides of the page or below it, whichever leaves the page wider (a folding phone opened out is square). */
function setOrientation(): void {
  // What the phone keeps at its edges (a notch, a home bar) is the stage's padding (style.css): the page and its controls fit inside it.
  const edge = getComputedStyle(stage);
  const wide = window.innerWidth - (parseFloat(edge.paddingLeft) || 0) - (parseFloat(edge.paddingRight) || 0);
  const tall = window.innerHeight - (parseFloat(edge.paddingTop) || 0) - (parseFloat(edge.paddingBottom) || 0);
  const beside = (w: number, h: number): number => Math.min(w - SLIM_GUTTER * 2, (h * 960) / 540);
  const over = (w: number, h: number): number => Math.min(w, ((h - PORTRAIT_PAD - 12) * 960) / 540);
  const portrait = over(wide, tall) > beside(wide, tall);
  const { classList } = document.body;
  classList.toggle('portrait', portrait);
  classList.toggle('landscape', !portrait);
  classList.toggle('slim', !portrait && wide - LANDSCAPE_GUTTER * 2 < (tall * 960) / 540);
  // (Turning it is only worth saying where it is.)
  classList.toggle('upright', window.innerHeight > window.innerWidth && Math.max(over(tall, wide), beside(tall, wide)) > over(wide, tall) + 1);
}
if (window.matchMedia('(pointer: coarse)').matches || new URLSearchParams(location.search).has('touch')) setTouch(true);
window.addEventListener('touchstart', () => !isTouch() && setTouch(true), { passive: true });
// A laptop with both: the mouse moved again, or a key of its own, takes the page back from the finger. (Never on a phone.)
if (window.matchMedia('(pointer: fine)').matches && !new URLSearchParams(location.search).has('touch')) {
  window.addEventListener('pointermove', (e) => isTouch() && e.pointerType === 'mouse' && (e.movementX || e.movementY) && setTouch(false));
  window.addEventListener('keydown', (e) => isTouch() && e.isTrusted && mapKey(e) && setTouch(false));
}
window.addEventListener('orientationchange', () => {
  setOrientation();
  fitSoon();
});
padEl?.querySelectorAll<HTMLButtonElement>('button[data-key]').forEach((btn) => {
  const key = btn.dataset.key!;
  const arrow = key === 'left' || key === 'right' || key === 'up' || key === 'down';
  const down = (e: PointerEvent): void => {
    e.preventDefault();
    audio.unlock();
    try {
      btn.setPointerCapture(e.pointerId);
    } catch {
      // Some browsers refuse capture for a pointer they did not see begin; the press still counts.
    }
    btn.classList.add('on');
    navigator.vibrate?.(6);
    if (key === 'mute') {
      toast(audio.toggleMute() ? 'Sound off. M to turn it back on.' : 'Sound on.');
      return;
    }
    if (key === 'full') {
      // (If the page was not full, this same touch has already asked for it: goFull.)
      if (document.fullscreenElement || !document.fullscreenEnabled) void toggleExpand();
      return;
    }
    if (arrow) {
      // (Her own feet come first: wherever a touch had sent her, she is not going there now.)
      halt();
      held[key as 'left'] = true;
    }
    keys.push(key);
  };
  const up = (): void => {
    btn.classList.remove('on');
    if (arrow) held[key as 'left'] = false;
  };
  btn.addEventListener('pointerdown', down);
  btn.addEventListener('pointerup', up);
  btn.addEventListener('pointercancel', up);
  btn.addEventListener('lostpointercapture', up);
  btn.addEventListener('contextmenu', (e) => e.preventDefault());
});

/** Full screen, always: every touch asks for it again if it was lost (the browser only allows it on a
 *  touch), and turns the page sideways where the phone allows that. */
function goFull(): void {
  if (!isTouch() || document.fullscreenElement || !document.fullscreenEnabled) return;
  document.documentElement
    .requestFullscreen({ navigationUI: 'hide' })
    .then(() => (window.screen.orientation as unknown as { lock?: (o: string) => Promise<void> }).lock?.('landscape'))
    .catch(() => undefined)
    .finally(fitSoon);
}
window.addEventListener('pointerdown', goFull, { capture: true });

/** A touch on the page, as a cell of the 160 by 60 grid. */
function pageCell(e: PointerEvent): { x: number; y: number } {
  const r = canvas.getBoundingClientRect();
  return { x: Math.floor(((e.clientX - r.left) / r.width) * 160), y: Math.floor(((e.clientY - r.top) / r.height) * 60) };
}

/** Which of those who can be aimed at is at a place on the page (-1: nobody). */
function aimedAt(c: { x: number; y: number }): number {
  // Where two of them overlap, the one whose middle is nearer the finger.
  let at = -1;
  let near = Infinity;
  targetList().forEach((u, i) => {
    const a = spriteFor(u);
    if (c.x < u.x - 2 || c.x > u.x + a.w + 2 || c.y < u.y - 3 || c.y > u.y + a.h + 1) return;
    const d = Math.hypot((c.x - u.x - a.w / 2) / a.w, (c.y - u.y - a.h / 2) / a.h);
    if (d >= near) return;
    near = d;
    at = i;
  });
  return at;
}

/** In battle the page is the control: touch an action to take it, a foe or a friend to aim at them,
 *  anywhere else to guard or go on. The header opens the codex. */
function battleTap(c: { x: number; y: number }): void {
  // Held still, a touch lets everything go on again.
  if (still) {
    keys.push('still');
    return;
  }
  if (overlay || tr) {
    keys.push(overlay?.kind === 'lesson' && c.x >= autoHit.x0 && c.x <= autoHit.x1 && c.y >= autoHit.y0 ? 'auto' : 'confirm');
    return;
  }
  if (c.y <= 2) {
    keys.push('codex');
    return;
  }
  // The AUTO switch in the footer, or anywhere on the command box while it is on.
  if ((c.x >= autoHit.x0 && c.x <= autoHit.x1 && c.y >= autoHit.y0) || (autoBattle.on && !battle.outcome && c.x <= 37 && c.y >= 38 && c.y <= 57)) {
    keys.push('auto');
    return;
  }
  if (battle.outcome) {
    // The choices on the closing page.
    if (c.x >= 28 && c.x <= 52 && c.y >= 45 && c.y <= 48) optSel = c.y >= 47 ? 1 : 0;
    keys.push('confirm');
    return;
  }
  if (!battle.awaiting) {
    keys.push('confirm');
    return;
  }
  if (menu === 'target') {
    const at = aimedAt(c);
    if (at >= 0) {
      targetIdx = at;
      keys.push('confirm');
    } else if (c.x <= 38 && c.y >= 38) keys.push('cancel');
    return;
  }
  if (c.x >= 1 && c.x <= 37 && c.y >= 38) {
    const row = commandHits.find((h) => c.x >= h.x0 && c.x <= h.x1 && c.y >= h.y0 && c.y <= h.y1);
    if (!row) return;
    if (row.idx < 0) {
      touchMenu.page += 1;
      audio.sfx('move');
      return;
    }
    if (!row.ok) {
      audio.sfx('back');
      return;
    }
    sel = row.idx;
    keys.push('confirm');
  }
}

canvas.addEventListener('pointerdown', (e) => {
  if (!isTouch() && e.pointerType !== 'touch') return;
  // A card over the page: a click anywhere goes on (on AUTO it also switches Auto), with a mouse as with a finger.
  if (overlay?.kind === 'lesson') {
    if (isTouch()) e.preventDefault();
    const c = pageCell(e);
    keys.push(scene === 'battle' && c.x >= autoHit.x0 && c.x <= autoHit.x1 && c.y >= autoHit.y0 ? 'auto' : 'confirm');
    return;
  }
  if (!isTouch()) return;
  if (scene === 'battle') {
    e.preventDefault();
    battleTap(pageCell(e));
    return;
  }
  // (The title answers a finger anywhere, above.)
  if (scene === 'title' && !overlay) return;
  const r = canvas.getBoundingClientRect();
  if (touched({ x: ((e.clientX - r.left) / r.width) * 160, y: ((e.clientY - r.top) / r.height) * 60 })) e.preventDefault();
});

// Held still, a touch anywhere at all (the margins too, but for the pad's own keys) lets everything go on again.
window.addEventListener('pointerdown', (e) => {
  if (still && isTouch() && !(e.target as HTMLElement).closest?.('button')) goOn();
}, true);

// Installed on a phone, the game opens with no signal: a small keeper caches it (not in the dev server).
if ('serviceWorker' in navigator && location.protocol === 'https:' && location.hostname !== '127.0.0.1' && location.hostname !== 'localhost') {
  navigator.serviceWorker.register('./sw.js').catch(() => undefined);
}

/** At a computer: the mouse, and what it may do just now (hands.ts). */
wire({
  canvas,
  stage,
  shut: () => !!tr,
  // (In the atlas F is the Flood, and in a page of lists nothing is waiting to go on.)
  still: () => still && scene !== 'atlas' && !(overlay && overlay.kind !== 'lesson'),
  wheel: () => (overlay ? overlay.kind !== 'lesson' : scene === 'title' || scene === 'map' || scene === 'shop' || scene === 'codex' || scene === 'results' || scene === 'defeat' || (scene === 'battle' && battle.awaiting) || (scene === 'atlas' && atlas.preview) || (scene === 'explore' && !!explore?.ledgerOpen)),
  strolling: () => !overlay && ((scene === 'walk' && !walk.busy) || (scene === 'explore' && !!explore && !explore.busy && !explore.ledgerOpen) || (scene === 'gallery' && !!gallery && !gallery.busy)),
  // (X there turns past the whole of it.)
  noBack: () => scene === 'prologue' || (scene === 'title' && !overlay),
  pans: () => oneToOne && (document.documentElement.scrollHeight > window.innerHeight || document.documentElement.scrollWidth > window.innerWidth),
  press: pressed,
});

/** Something asked for, by a key or by a click on what names it. */
function pressed(k: string): void {
  // M mutes and unmutes the sound and the music.
  if (k === 'mute') toast(audio.toggleMute() ? 'Sound off. M to turn it back on.' : 'Sound on.');
  else if (k === 'full') void toggleExpand();
  else keys.push(k);
}

const isHeld = (a: string): a is keyof typeof held => a in held;
window.addEventListener('keyup', (e) => {
  const a = mapKey(e);
  if (a && isHeld(a)) held[a] = false;
});
// A key let go of where the game cannot hear it was let go of all the same.
function dropKeys(): void {
  held.left = false;
  held.right = false;
  held.up = false;
  held.down = false;
}
window.addEventListener('blur', dropKeys);
document.addEventListener('visibilitychange', dropKeys);
// The game has the keyboard whenever its window has: never a button on the bar somebody clicked.
window.addEventListener('focus', () => canvas.focus({ preventScroll: true }));
viewBar.addEventListener('click', () => canvas.focus({ preventScroll: true }));

window.addEventListener('keydown', (e) => {
  audio.unlock();
  // Full screen, in and out. (Esc leaves it by itself: the browser sees to that, or this does.)
  if ((e.key === 'Enter' && e.altKey) || (document.fullscreenElement && e.key === 'Escape')) {
    e.preventDefault();
    if (!e.repeat) void toggleExpand();
    return;
  }
  // Ctrl+C, Ctrl+D and the rest belong to the browser.
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  // A button come to with Tab is pressed with Enter or Space; any other key is the game's.
  if (document.activeElement instanceof HTMLButtonElement && (e.key === 'Enter' || e.key === ' ')) return;
  const a = mapKey(e);
  if (!a) return;
  // The page never scrolls under it, nor goes back a page, nor starts looking for the letter.
  e.preventDefault();
  if (isHeld(a)) held[a] = true;
  if (e.repeat) return;
  keyed(a);
  pressed(a);
});

// ------------------------------------------------------------------ scaling

function fit(): void {
  if (oneToOne) return;
  if (isTouch()) {
    // A phone. Sideways, the page sits between the controls (the pad lives in the margins either side,
    // never over the words) and fills the whole screen in battle, where the page itself is touched.
    // Upright, the page is centred in the room above the controls, with a word underneath about turning.
    setOrientation();
    const { classList } = document.body;
    const portrait = classList.contains('portrait');
    const fighting = classList.contains('inbattle');
    const gutter = portrait || fighting ? 0 : classList.contains('slim') ? SLIM_GUTTER : LANDSCAPE_GUTTER;
    const edge = getComputedStyle(stage);
    const above = parseFloat(edge.paddingTop) || 0;
    const wide = window.innerWidth - (parseFloat(edge.paddingLeft) || 0) - (parseFloat(edge.paddingRight) || 0);
    const tall = window.innerHeight - above - (parseFloat(edge.paddingBottom) || 0);
    const room = tall - (portrait && !fighting ? PORTRAIT_PAD : 0);
    const w = Math.min(wide - gutter * 2, ((room - (portrait ? 12 : 0)) * 960) / 540);
    const h = (w * 540) / 960;
    const top = Math.max(portrait ? 12 : 0, Math.round((room - h) / 2));
    canvas.style.width = `${Math.round(w)}px`;
    canvas.style.height = `${Math.round(h)}px`;
    canvas.style.marginTop = `${top}px`;
    turnHint.style.top = `${Math.round(above + top + h + 14)}px`;
    return;
  }
  const pad = 16;
  const chrome = viewBar.offsetHeight || 30;
  const availW = window.innerWidth - pad * 2;
  const availH = window.innerHeight - chrome - pad * 2 - 12;
  const raw = Math.min(availW / 960, availH / 540);
  // The page fills the window it is given, as it does the whole screen: on a big one it was a small thing in the middle.
  // (Where a whole number of times is nearly as big, it is that, and the print is crisp.)
  const snap = raw >= 1 && raw - Math.floor(raw) < 0.06;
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
  expandBtn.title = full ? 'Leave fullscreen (V)' : 'Fullscreen the game (V)';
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
    canvas.focus({ preventScroll: true });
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
    await stage.requestFullscreen();
    // (Only once it is given: refused, nothing about the page has changed.)
    oneBeforeFull = oneToOne;
    if (oneToOne) setOne(false);
    toast('Fullscreen. Press Esc or V to return.');
  } catch {
    // On a phone the page fills the window already, and there is no bar with NEW TAB on it.
    toast(isTouch() ? 'Fullscreen is blocked here.' : 'Fullscreen is blocked here. NEW TAB opens the game by itself, where it is not.');
    if (isTouch()) return;
  }
  canvas.focus({ preventScroll: true });
}

sharpBtn.addEventListener('click', () => {
  if (document.fullscreenElement) oneBeforeFull = false;
  setOne(!oneToOne);
});
expandBtn.addEventListener('click', () => void toggleExpand());

// Building the lit page's machinery takes a fifth of a second on a phone: done while the title is up and nobody is
// waiting for anything, not at the first step into the street.
window.setTimeout(() => {
  const warm = (): void => void lit.ready(canvas);
  if ('requestIdleCallback' in window) window.requestIdleCallback(warm, { timeout: 2500 });
  else warm();
}, 900);
lit.gaveUp = () => toast('This browser cannot draw the pictures (they need WebGL 2). The words are all still here. A newer browser will show them.');
newTabBtn.addEventListener('click', () => {
  const url = new URL(location.href);
  url.search = '';
  url.hash = '';
  const a = document.createElement('a');
  a.href = url.toString();
  a.target = '_blank';
  a.rel = 'noopener';
  a.click();
  canvas.focus({ preventScroll: true });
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

/** The level a codex rehearsal is fought at: what the company should be by that act. */
let rehearseLevel = 0;
/** Whether the fight being rehearsed is one the whole company knew (Act II on), or only the four of Act I. */
let rehearseAll = false;

/** Who fights: the four of Act I, and Ilm once he has joined them at the water (or in a rehearsal of a later act). */
/** Odalys is met at the Ferry Steps: until that street is lit she isn't with them, and they don't leave the city. */
const metOdalys = (): boolean => saved.has('ferry') || storyFlags.has('ch8') || storyFlags.has('ch15');
const roadOpen = metOdalys;
/** When J was last pressed too early (map talk time), or -1. */
let roadNo = -1;

function rosterNow(fight?: EncounterId): Hero[] {
  // A rehearsal is the fight as its chapter had it, whoever has been lost or found since.
  if (rehearsing) return rehearseAll ? COMPANY_ROSTER : ACT_ONE_ROSTER;
  // After the Flood the company is whoever Sera has found again.
  // (Tollen, found and then let listen to the third offer, is gone again.)
  if (storyFlags.has('ch15')) return COMPANY.filter((k) => k === 'sera' || (storyFlags.has(`found:${k}`) && !(k === 'tollen' && storyFlags.has('offer_tollen')) && !(k === 'ilm' && storyFlags.has('ilm:last'))));
  const roster: Hero[] = (storyFlags.has('ilm') ? [...COMPANY_ROSTER] : [...ACT_ONE_ROSTER]).filter((k) => k !== 'odalys' || metOdalys() || fight === 'ferry');
  // Wren, from the Glass Orchard on (Chapter 11).
  if (storyFlags.has('wren')) roster.push('wren');
  // Tollen, from the Bellwold on (Chapter 13).
  if (storyFlags.has('tollen') && !storyFlags.has('tollen:cracked')) roster.push('tollen');
  // In Quire, while the clerks have Sera, the others fight without her (Chapter 12).
  if (storyFlags.has('taken') && !storyFlags.has('freed')) return roster.filter((k) => k !== 'sera' && !(k === 'odalys' && storyFlags.has('offer_odalys')));
  // In the Bellwold, Tollen goes in front: it is his road, and he says so.
  if (!storyFlags.has('ch14') && roster.includes('tollen')) {
    roster.splice(roster.indexOf('tollen'), 1);
    roster.splice(1, 0, 'tollen');
  }
  // Whoever took Vespera's offer is gone from the company.
  // So is Ilm, if he listened in the water under the Ever-Bell (Chapter 14).
  return roster.filter((k) => !(k === 'odalys' && storyFlags.has('offer_odalys')) && !(k === 'ilm' && storyFlags.has('offer_ilm')) && !(k === 'tollen' && storyFlags.has('offer_tollen')));
}

function standAgain(): void {
  newBattle();
  if (battle.encounter === 'old') applyRun(battle);
  if (walk.mode === 'quire' && walk.worn > 0) wornFromTheCase(walk.worn);
  go('battle');
}

/** The same fight from its start: a street's, the road's, or a rehearsal (with Vespera staged as she was). */
function tryAgain(): void {
  newBattle();
  if (rehearsing) pendingStage = rehearsedStage;
  go('battle');
}

/** The Lantern as each fight began: a lost fight gives back the light it spent (and keeps none it earned). */
let lightBefore = 0;
/** Fights begun this session. Each one rolls its own dice: a fight lost and tried again is not the same fight again. */
let fightsBegun = 0;
/** A real player's session starts from its own dice too; a test's browser keeps the fixed ones, so tests stay repeatable. */
const SESSION_DICE = navigator.webdriver ? 0 : Math.floor(Math.random() * 0x7fffff);

function newBattle(): void {
  lightBefore = inv.light;
  partyLevel.at = rehearsing ? rehearseLevel : 0;
  // In a test's browser the first fight keeps the old seed (the tests' fights are played as they were); after it,
  // and always in real play, every fight is new, so a retry, or Auto's same choices, does not meet the same rolls
  // and lose the same way for ever.
  battle = new Battle(0xa17e + saved.size * 7 + fightsBegun++ * 7919 + SESSION_DICE, encounter, encounter === 'row' ? rosterNow().filter((k) => k !== 'ilm') : rosterNow(encounter));
  // (On the Row Ilm is the one reading, not one of the three.)
  if (battleHall && gallery) battle.place = `OLD LETHE · ${gallery.hall.name}`;
  fx.clear();
  deathAt.clear();
  bubbles.clear();
  lowSaid.clear();
  pendingBarks.length = 0;
  startSaid = false;
  menu = 'command';
  sel = 0;
  pendingSkill = null;
  pendingItem = null;
  pendingPartner = null;
  pendingGoal = null;
  pendingName = null;
  teamBanner = null;
  parryNote = null;
  outcomeT = 0;
  wasAwaiting = false;
}

/** The music for each scene; the walking scenes and the Court choose their own as they play. */
/** Each country's own music on the road: the hymn in that country's voice, with the same dread under it. */
const REGION_TRACK: Partial<Record<string, TrackId>> = { reedways: 'reedways', wilds: 'wilds', downs: 'downs', saltmere: 'saltmere', orchard: 'orchard', quire: 'quire', bellwold: 'bellwold', mouth: 'mouth', sea: 'sea', inksea: 'inksea', edge: 'inksea' };
/** Aboard the Quiet: the sea, and far down in it whatever country it took. Off the Drowned Choir, and out by the Ink Sea and the edge, their own. */
const SEA_OVER: Partial<Record<string, TrackId>> = { vell: 'sea_vell', reedways: 'sea_reedways', downs: 'sea_downs', saltmere: 'sea_saltmere', quire: 'sea_quire', bellwold: 'sea_bellwold' };
/** The outer waters have something of their own down there, by the water the panel names and not by the column. (Off the Choir, its own bells and not the steeples’.) */
const WATER_OVER: Partial<Record<WaterId, TrackId>> = { low: 'sea_low', still: 'sea_still', steeples: 'sea_steeples', unsung: 'sea_unsung', unmade: 'sea_unmade', ink: 'inksea' };
const waterHere = (): WaterId | undefined => waterAt(journey.x, journey.y)?.id;
const seaMusic = (): TrackId => Math.hypot(journey.x - PLACES.choir.x, journey.y - PLACES.choir.y) <= 3 ? 'mouth' : WATER_OVER[waterHere() ?? 'lee'] ?? (journey.x >= 59 ? 'inksea' : SEA_OVER[journey.cell.region] ?? 'sea');
// (What the cradle’s water kept is told to nothing at all: there is a song in it.)
const roadMusic = (): TrackId | null => journey.mode === 'memory' ? (waterHere() === 'unsung' ? null : 'kept_below') : journey.quiet ? seaMusic() : REGION_TRACK[journey.cell.region] ?? 'map';

/** A boss's own piece: those a name can end, those that count, and the ones that are more like weather. The rest are 'boss'. */
const BOSS_TRACK: Partial<Record<string, TrackId>> = {
  wickmother: 'mourned', register: 'mourned_ink', voices: 'mourned_voices', hesk: 'hesk', hesk2: 'hesk',
  hourkeeper: 'engine', censor: 'engine', concordance: 'engine', sentrychoir: 'canon',
  leviathan: 'deep', firstname: 'deep', everkept: 'everkept', overfedkiln: 'kilnfed', overgraft: 'graft',
};
/** Foes who are sorry, or are asking for something: a fight with a company that is mostly them is slower, and has no edge on it. */
const SORRY = new Set(['brined', 'grafted', 'thedeaf', 'drowned', 'smoothface', 'hearthsitter', 'sitter', 'lowing']);
/** Vespera at the rose window, and not in the Court. */
const vesperaAlone = (): boolean => encounter !== 'court' && battle.foes.some((f) => f.def.id === 'vespera2');
/** Which piece a fight is fought to: by the boss, then by who is there, then by whether the world is under water. */
function fightMusic(): TrackId {
  if (encounter === 'court') return battle.phase === 1 ? 'office' : 'court';
  if (encounter === 'row') return 'row_fight';
  if (encounter === 'oil') return 'mourned';
  if (encounter === 'guild') return 'watchkept';
  if (encounter === 'boss') return BOSS_TRACK[bossSetup.id] ?? 'boss';
  if (vesperaAlone()) return 'choir';
  if (battle.foes.filter((f) => SORRY.has(f.def.id)).length * 2 >= battle.foes.length) return 'battle_low';
  return storyFlags.has('ch15') || (encounter === 'under' && explore?.state === 'drowned') ? 'battle2' : 'battle';
}

/** How the fight stands, for the music: 0 going well, 1 nearly lost. It is only read off the fight, and changes nothing in it. */
let strain = 0;
/** How long since a fight was on the screen: its music is let finish leaving before it is told to be calm. */
let sinceFight = 0;
/** The Court changes its music as Vespera steps out, and stops it as she stops singing: how far that has got, and for which fight. */
let courtAt = 0;
let courtOf: Battle | null = null;

function fightStrain(): number {
  let worst = 1;
  let sum = 0;
  let n = 0;
  let up = 0;
  const count = (u: Unit): void => {
    const k = Math.max(0, Math.min(1, u.hp / u.def.stats.hp));
    n += 1;
    sum += k;
    if (k <= 0) return;
    up += 1;
    if (k < worst) worst = k;
  };
  for (const u of battle.party) count(u);
  if (battle.ward) count(battle.ward);
  if (!n) return 0;
  const down = (n - up) / n;
  const party = up ? Math.min(1, 0.55 * (1 - worst) + 0.35 * (1 - sum / n) + 0.9 * down + (down > 0 ? 0.1 : 0)) : 1;
  // How much of the boss is gone, all its parts together.
  let hp = 0;
  let whole = 0;
  for (const f of battle.foes) if (BOSSES[f.def.id] || f.def.id === 'warden' || f.def.id.startsWith('vespera')) {
    hp += Math.max(0, f.hp);
    whole += f.def.stats.hp;
    // The First Name draws breath: everything goes still for a round.
    if (f.def.id === 'firstname' && f.hp > 0 && bossState(f).breath) return Math.max(party, 0.9);
  }
  if (!whole) return party;
  const lost = 1 - hp / whole;
  const piece = fightMusic();
  // The Everkept's music is its layers; and a fight that a name can end empties as the end comes near.
  if (piece === 'everkept') return party > 0.8 ? party : lost * 0.98;
  // The Sentries ring by the bell: a line for each that is standing, whatever state it is in.
  if (piece === 'canon') return party > 0.8 ? party : [1, 0.75, 0.45, 0.1][battle.foes.filter((f) => f.def.id === 'sentrychoir' && f.hp > 0).length] ?? 0.1;
  if (piece === 'deep' || piece === 'choir' || piece === 'graft' || piece.startsWith('mourned')) return Math.max(party, lost * 0.98);
  // Any other boss leans in as it goes down, but only the company can bring it to the quiet.
  return Math.max(party, Math.min(0.78, party + 0.4 * lost * (1 - party)));
}

/** Once a frame: tell the music how the fight stands, quicker to worry than to be comforted. */
function hearFight(dt: number): void {
  if (scene !== 'battle') {
    if (scene === 'codex' || !strain) return;
    sinceFight += dt;
    if (sinceFight > 3.4) audio.tension((strain = 0));
    return;
  }
  sinceFight = 0;
  hearFoes();
  const want = fightStrain();
  strain += (want - strain) * (1 - Math.exp(-dt / (want > strain ? 1.1 : 2.6)));
  audio.tension(strain);
  if (encounter !== 'court') return;
  if (courtOf !== battle) {
    courtOf = battle;
    courtAt = battle.phase;
  }
  const at = battle.glimpse > 0 ? 4 : battle.phase;
  if (at <= courtAt) return;
  courtAt = at;
  audio.music(at === 4 ? null : fightMusic());
}

/** Vell from above: with its lamps out, a glass and black water, and one held note for every street that has its light back; once the Court has, its own piece. */
const vellMusic = (): TrackId => (saved.has('court') ? 'map' : 'vell_dark');
/** How many of its streets are lit. */
const lampsLit = (): number => DISTRICTS.filter((d) => districtState(d.id) === 'lit').length;

/** Each kind of page has its own music, or its own silence. Undefined: what is playing is let finish. */
function pageMusic(kind: PlateKind): TrackId | null | undefined {
  switch (kind) {
    case 'actEnd':
      return 'act1_end';
    case 'act2End':
      return 'act2_end';
    case 'act3End':
      return 'act3_end';
    case 'release':
      return null;
    case 'hold':
      return 'hold_loop';
    case 'bloom':
      return undefined;
    case 'credits':
      // (Release's lullaby comes by itself, after seven seconds of nothing: plateThing.)
      return creditsOf === 'hold' ? 'hold_loop' : creditsOf === 'release' ? (creditsT < 0 ? 'lullaby' : null) : undefined;
    default:
      return vellMusic();
  }
}

/** How far the piece a place is playing leans, where no fight is saying (see `under`, `lethe` and `vell_dark` in score/story.ts). */
function placeLean(): number {
  if (scene === 'walk') return walk.lean;
  // Hesper's choice: nothing chosen, the lines cut, the lines kept.
  if (scene === 'explore') return storyFlags.has('under:let') || storyFlags.has('under:latelet') ? 0.35 : storyFlags.has('under:held') ? 1 : 0;
  // At the overlook, once, the wall is not there.
  if (scene === 'gallery') return gallery?.scene ? 1 : 0;
  if (scene === 'map' || scene === 'shop' || scene === 'plate') return lampsLit() / 5;
  return 0;
}

function sceneMusic(to: Scene): TrackId | null | undefined {
  if (to === 'title') return 'title';
  // A city has just died. Nothing is played over the telling of it.
  if (to === 'prologue') return null;
  if (to === 'map') return vellMusic();
  if (to === 'shop') return shopBack === 'walk' ? undefined : vellMusic();
  if (to === 'atlas') return 'map';
  if (to === 'plate') return pageMusic(nextPlate?.kind ?? plate);
  if (to === 'battle') return fightMusic();
  if (to === 'explore') return 'under';
  if (to === 'gallery') return 'lethe';
  if (to === 'journey') return roadMusic();
  // Two fights nobody won. Hesk's runs down to the two of them; Vespera has stopped, and everybody is waiting to find out why.
  if (to === 'results' && !battle.endedByName && vesperaAlone()) return null;
  if (to === 'results' && !battle.endedByName && encounter === 'boss' && bossSetup.id === 'hesk') return 'hesk_after';
  if (to === 'results') return battle.endedByName ? 'given' : 'victory';
  if (to === 'defeat') return 'defeat';
  return undefined;
}

/** The fight's place: the exact cell of the world it happens in, in the story's light and weather. */
let battleVista: Vista | null = null;

/** ?cell=x,y (and &act=3, &light=day) fights every battle on that cell, to look at it. */
const debugCell = (() => {
  try {
    const q = new URLSearchParams(location.search);
    const c = q.get('cell');
    if (['dusk', 'dawn', 'day', 'night'].includes(q.get('light') ?? '')) world.light = q.get('light') as typeof world.light;
    if (q.get('act')) world.act = Number(q.get('act')) || 1;
    if (q.get('story') && q.get('story')! in PRESETS) world.story = q.get('story') as typeof world.story;
    if (!c) return null;
    const [x, y] = c.split(',').map(Number);
    return { x, y };
  } catch {
    return null;
  }
})();

/** The glimpse, 2.4 s: the veil parts most of the way, holds a breath on the throats, and closes. */
function glimpseK(left: number): number {
  const e = 2.4 - left;
  const open = 0.78;
  if (e < 1.1) return open * (e / 1.1) ** 0.8;
  if (e < 1.6) return open;
  return open * Math.max(0, 1 - (e - 1.6) / 0.8);
}

function placeBattle(): void {
  if (battleHall && gallery && explore) {
    // A fight in a hall of Old Lethe: no weather, no water underfoot, the lantern you came down with; and
    // where Radiance has filled the hall, nothing in it is in the dark.
    const cell = cellAt(PLACES.market.x, PLACES.market.y, 1);
    battleVista = { cell, light: 'night', outside: { wind: 0, rain: 0, fog: 0 }, act: 1, under: 'dry' };
    weather.climate({ wind: 0, rain: 0, fog: 0.04 }, true);
    battle.oil = Math.max(40, Math.round(explore.oil));
    battle.flame = 2;
    if (gallery.isRadiant) battle.revealed = 999;
    return;
  }
  if ((encounter === 'under' || encounter === 'guild') && explore) {
    // Below the streets: no sky, no weather, only the tunnel and the lantern.
    const cell = cellAt(PLACES.market.x, PLACES.market.y, explore.state === 'drowned' ? 3 : 1);
    battleVista = { cell, light: 'night', outside: { wind: 0, rain: 0, fog: 0.12 }, act: explore.state === 'drowned' ? 3 : 1, under: explore.state };
    weather.climate({ wind: 0, rain: 0, fog: 0.08 }, true);
    // Below, the lantern in the fight is the lantern you walked in with.
    battle.oil = Math.round(explore.oil);
    battle.flame = battle.oil <= 0 ? 0 : battle.oil < 30 ? 1 : 2;
    battle.setGround(hazardFor('canal', undefined, { rain: 0, fog: 0 }, 1, explore.state));
    return;
  }
  if (encounter === 'boss') {
    const d = BOSSES[bossSetup.id];
    const place = PLACES[d.place] ?? PLACES.steps;
    const act = d.actNo >= 3 ? 3 : 1;
    const cell = cellAt(place.x, place.y, act);
    // A chapter's boss met indoors is fought in that room's air, not the country's weather.
    const wx = (bossSetup.back === 'walk' && walkFightOn && walk.indoorAir) || climateOf(cell, world.story);
    // Met on a walk, it is fought at the hour it was met.
    battleVista = { cell, light: bossSetup.back === 'walk' && walkFightOn ? walk.light : d.actNo >= 3 ? 'dusk' : 'night', outside: wx, act };
    weather.climate(wx, true);
    // Hesk's asking is after the Kiln is out: there is no heat off it.
    battle.setGround(bossSetup.asking ? null : hazardFor(cell.terrain, cell.landmark, wx, act));
    return;
  }
  if (encounter === 'old' && oldHere) {
    // An Old Place fights in its own air and on its own ground, never the country's around it.
    const place = PLACES[oldHere.place];
    const cell = cellAt(place.x, place.y, world.act);
    const wx = oldHere.field.weather;
    battleVista = { cell, light: oldHere.field.light, outside: wx, act: world.act };
    weather.climate(wx, true);
    battle.setGround(oldHere.field.ground);
    return;
  }
  if (encounter === 'road') {
    const cell = journey.cell;
    const wx = journey.air(cell);
    battleVista = { cell, light: journey.light, outside: wx, act: world.act };
    weather.climate(wx, true);
    // A storm going over is for the eyes and ears: the ground is the country's own.
    battle.setGround(hazardFor(cell.terrain, cell.landmark, climateOf(cell, world.story), world.act));
    return;
  }
  const place = PLACES[ENCOUNTER_PLACE[encounter] ?? 'steps'];
  // The Kiln Island's own fights are fought on the island, not where Chapter 13's were.
  const isle = islePlace();
  const at = debugCell ?? (isle ? { x: isle.at.x, y: isle.at.y } : { x: place.x, y: place.y });
  world.at = at;
  const cell = cellAt(at.x, at.y, world.act);
  battleVista = { cell, light: walkFightOn ? walk.light : world.light, outside: PRESETS[world.story], act: world.act };
  // The fight is in the world's weather, as it is in this place: not a roll of its own.
  const wx = (walkFightOn && walk.indoorAir) || climateOf(cell, world.story);
  weather.climate(wx, true);
  // On the Kiln Island after the Kiln is out there is no heat off it.
  battle.setGround(walkFightOn && walk.kilnCold ? null : hazardFor(cell.terrain, cell.landmark, wx, world.act));
}

/** A hall of Old Lethe: the cavern with the city hanging in it, but for the sealed room behind its last door. */
const hallRoom = (): Room => (gallery?.hall.grand && gallery.x <= 1380 ? 'vast' : 'hall');
/** The tunnels, part by part; and with the sea in them, all one. */
const exploreRoom = (x: number, y: number): Room => (explore?.state === 'drowned' ? 'underwater' : underRoom(zoneOf(x, y)));
/** How the place the company is in sounds. (The rooms, and which place is which: acoustics.ts.) */
function roomFor(to: Scene): Room {
  if (to === 'walk') return walk.room;
  if (to === 'battle') {
    if (battleHall) return hallRoom();
    if ((battle.encounter === 'under' || battle.encounter === 'guild') && explore) return exploreRoom(explore.x, explore.y);
    // Hesk, and the Kiln itself, are met in the Kiln's mouth.
    if (walkFightOn) return battle.encounter === 'boss' && (bossSetup.id === 'hesk' || bossSetup.id === 'overfedkiln') ? 'kiln' : walk.room;
    return battleVista ? cellRoom(battleVista.cell, battleVista.act, true) : 'street';
  }
  if (to === 'gallery') return hallRoom();
  if (to === 'explore') return explore ? exploreRoom(explore.x, explore.y) : 'tunnel';
  if (to === 'dive') return dive && dive.depth >= 0.03 ? 'underwater' : 'sea';
  if (to === 'journey') return journey.mode === 'memory' || journey.cell.terrain === 'edge' ? 'void' : journey.quiet ? 'sea' : cellRoom(journey.cell, world.act);
  if (to === 'title') return 'drowned';
  if (to === 'shop') return shopKeeper === 'nan' ? 'hall' : 'cabin';
  // The two endings nothing comes after.
  if (to === 'plate' && ((k) => k === 'release' || k === 'hold' || (k === 'credits' && creditsOf !== 'bloom'))(nextPlate?.kind ?? plate)) return 'void';
  // A page, under a small lamp.
  return 'parlour';
}
/** What is underfoot there. */
function floorFor(to: Scene): Surface {
  if (to === 'walk' || (to === 'battle' && walkFightOn)) return walk.floor;
  if (explore && (to === 'explore' || (to === 'battle' && !battleHall && (battle.encounter === 'under' || battle.encounter === 'guild')))) return explore.floor;
  if (to === 'battle' && !battleHall && battleVista) return cellFloor(battleVista.cell.terrain);
  if (to === 'journey') return journey.quiet ? 'wood' : cellFloor(journey.cell.terrain);
  return 'stone';
}
/** Every frame: a walk goes from street to street, and from the pans down into the Brine-House, without changing scene. */
function listen(to: Scene): void {
  // (The codex has the sound test in it, which chooses rooms and floors of its own.)
  if (to === 'codex') return;
  const room = roomFor(to);
  audio.setRoom(room);
  audio.indoors(to === 'walk' || (to === 'battle' && walkFightOn) ? walk.indoors : to !== 'map' && to !== 'atlas' && roofed(room));
  audio.surface = floorFor(to);
}

/** Whatever is through the next door, or over the next edge: asked a few times a second, so that its echo is there before they are. */
let nearAt = 0;
function listenAhead(): void {
  if (tr || t - nearAt < 0.25) return;
  nearAt = t;
  for (const room of roomsNear()) if (!audio.near(room)) return;
}
function roomsNear(): Room[] {
  if (scene === 'walk') return walk.roomsNear();
  // A fight is always followed by the page that says how it went, and then by where it was.
  if (scene === 'battle') return ['parlour'];
  if (scene === 'explore' && explore) return [[6, 0], [-6, 0], [0, 5], [0, -5]].map(([dx, dy]) => exploreRoom(explore!.x + dx, explore!.y + dy));
  if (scene === 'gallery') return gallery?.hall.grand && Math.abs(gallery.x - 1380) < 90 ? ['vast', 'hall'] : [];
  if (scene === 'dive') return ['underwater', 'sea'];
  if (scene === 'journey' && !journey.quiet && journey.mode !== 'memory') {
    return [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]) => [journey.x + dx, journey.y + dy]).filter(([x, y]) => x >= 0 && y >= 0 && x < WORLD_W && y < WORLD_H).map(([x, y]) => cellRoom(cellAt(x, y, world.act), world.act));
  }
  return [];
}

/** The air of where the company is (ambience.ts), told every frame. One record, filled in again each time. */
/** What it was doing outside when the company came in out of it: in there the same weather goes on, through the wall. */
const sky = { wind: 0, rain: 0, known: false };
const airNow: AirOf = { place: 'title', wind: 0, rain: 0, fog: 0, indoors: false, hour: 'night', fight: false, paused: false, hush: false, stir: 0 };
/** Aboard the Quiet, over whatever water she is over. */
const seaHere = (): string => seaAir(waterAt(journey.x, journey.y)?.id);
function airFor(to: Scene): string | null {
  if (to === 'title') return 'title';
  if (to === 'map' || to === 'atlas') return 'height';
  if (to === 'shop') return shopKeeper === 'nan' ? 'stall' : 'jars';
  if (to === 'walk') {
    const at = streetAir(walk.street, walk.room, walk.x, walk.floor === 'shallow', walk.kilnCold);
    return walk.groveEmpty ? letGo(at) : at;
  }
  if (to === 'gallery') return hallRoom() === 'vast' ? 'lethevast' : 'lethe';
  if (to === 'explore' && explore) return underAir(zoneOf(explore.x, explore.y), explore.state === 'drowned', explore.quiet);
  if (to === 'dive') return !dive || dive.depth < 0.03 ? seaHere() : dive.kind === 'deep' ? 'deep' : 'under';
  if (to === 'journey') return journey.mode === 'memory' ? 'under' : journey.quiet && journey.cell.terrain !== 'inksea' && journey.cell.terrain !== 'edge' ? seaHere() : storyFlags.has('grove:let') ? letGo(cellAir(journey.cell, world.act)) : cellAir(journey.cell, world.act);
  if (to === 'battle' || to === 'results' || to === 'defeat') {
    if (battleHall) return hallRoom() === 'vast' ? 'lethevast' : 'lethe';
    if ((battle.encounter === 'under' || battle.encounter === 'guild') && explore) return underAir(zoneOf(explore.x, explore.y), explore.state === 'drowned', explore.quiet);
    if (walkFightOn) return roomFor('battle') === 'kiln' ? 'kiln' : airFor('walk');
    const over = battleVista ? cellAir(battleVista.cell, battleVista.act, true) : 'row';
    return over === 'sea' && journey.quiet && battle.encounter === 'road' ? seaHere() : over;
  }
  // The two endings nothing comes after have no air in them either.
  return roomFor(to) === 'void' ? null : 'page';
}
function breatheAir(to: Scene): void {
  const a = airNow;
  const walking = to === 'walk' || (to === 'battle' && walkFightOn);
  const room = roomFor(to);
  a.place = airFor(to);
  // (A canal under glass is a street to its music, and a roof to the rain.)
  a.indoors = room === 'arcade' || (walking ? walk.indoors : to !== 'title' && to !== 'map' && to !== 'atlas' && roofed(room));
  // Under a roof the page draws no weather; it is still going on outside.
  if (!walking) sky.known = false;
  else if (!a.indoors) {
    sky.wind = weather.wind;
    sky.rain = weather.rain;
    sky.known = true;
  }
  const out = !a.indoors ? null : sky.known ? sky : PRESETS[world.story];
  a.wind = out ? out.wind : weather.gusting;
  a.rain = out ? out.rain : weather.rain;
  a.fog = a.indoors ? 0 : weather.fog;
  a.hour = walking ? walk.light : to === 'journey' ? journey.light : world.light;
  a.fight = to === 'battle';
  a.paused = overlay !== null && overlay.kind !== 'lesson' && to !== 'title';
  a.hush = walking && walk.hushed;
  a.stir = walking ? walk.stirring : 0;
  a.hearth = walking ? walk.hearth : null;
  audio.air(a);
}

/** What a walk was playing when it was left (silence is a thing to be playing), and the last piece a scene put on by itself. */
let carried: { walk: Walk; id: TrackId | null } | null = null;
let sceneAsked: TrackId | null = null;
const leaveTune = (): void => {
  const id = audio.tune();
  carried = { walk, id: id && TRACKS[id].loop ? id : null };
};
/**
 * Back on that walk: its piece again, after a while and under everything, the way the country would come back to somebody
 * sitting on a kerb. Unless the walk has asked for something else on the way in.
 */
function giveBack(): void {
  if (carried?.walk !== walk) return;
  if (audio.asked === sceneAsked) audio.music(carried.id, { late: 4.5, over: 6 });
  carried = null;
}

/** The pages that close an act. */
const ACT_ENDS = new Set<PlateKind>(['actEnd', 'act2End', 'act3End']);

/** What was playing as the codex was opened, for a scene that has no piece of its own to come back to (its sound test plays others). */
let tuneUnder: { id: TrackId | null; asked: TrackId | null } = { id: null, asked: null };

function applyScene(to: Scene): void {
  halt();
  const from = scene;
  // The map is cloth, and has to be opened out; the atlas is folded up again after.
  if (to === 'atlas' || ((to === 'map' || to === 'journey') && ['title', 'walk', 'plate', 'explore', 'prologue'].includes(scene))) audio.sfx('mapOpen');
  else if (scene === 'atlas') audio.sfx('mapShut');
  if (scene === 'codex' && to !== 'codex') audio.sfx('bookClose');
  if (scene === 'walk' && to !== 'walk') leaveTune();
  scene = to;
  syncWorld();
  // Back on the road or the map: the game keeps a save of its own, so a closed tab loses nothing past the last chapter.
  // And at the end of an act, whose next chapter starts from its page.
  if (to === 'journey' || to === 'map' || (to === 'plate' && nextPlate && ACT_ENDS.has(nextPlate.kind))) autosave();

  // The company draws as the fight opens (a beat in, once the screen has turned).
  const fresh = to === 'battle' && placedFor !== battle;
  // (Hesk, asking, has put the brand down. Nobody draws on that.)
  if (fresh && !(encounter === 'boss' && bossSetup.asking)) window.setTimeout(() => audio.sfx('draw'), 260);
  document.body.classList.toggle('inbattle', to === 'battle');
  // Nobody goes anywhere stopped, with no way to go on.
  goOn();
  if (isTouch()) fitSoon();
  if (fresh) {
    placedFor = battle;
    placeBattle();
    if (pendingStage) {
      battle.rehearseVeil(pendingStage === 'vespera2');
      pendingStage = null;
    }
  }
  else if (to === 'plate' && (nextPlate?.kind === 'actEnd' || nextPlate?.kind === 'act2End' || nextPlate?.kind === 'act3End' || nextPlate?.kind === 'release' || nextPlate?.kind === 'hold' || nextPlate?.kind === 'bloom' || nextPlate?.kind === 'credits')) weather.climate(PRESETS.mist, true);
  else if (to === 'plate' && nextPlate) {
    const place = PLACES[ENCOUNTER_PLACE[nextPlate.id] ?? 'steps'];
    weather.climate(climateOf(cellAt(place.x, place.y, world.act), world.story), true);
  } else if (to === 'map' || to === 'plate' || to === 'shop' || to === 'results' || to === 'defeat') weather.climate(PRESETS[world.story]);
  else if (to === 'title' || to === 'atlas' || to === 'prologue') weather.climate(PRESETS.clear, true);
  keys.length = 0;
  const m = sceneMusic(to);
  // (Its players have to know how things stand before they come in.)
  if (to !== 'battle' && to !== 'walk' && !strain) audio.tension(placeLean());
  if (to === 'codex' && sceneMusic(from) === undefined) tuneUnder = { id: audio.tune(), asked: audio.asked };
  if (from === 'codex' && m === undefined) {
    if (to !== 'walk' && audio.asked !== tuneUnder.asked) audio.music((sceneAsked = tuneUnder.id));
  } else if (from === 'codex' && m && !TRACKS[m].loop) {
    // A win, a loss, the end of an act: it has been played, and is not played again for shutting a book.
    if (audio.asked !== m) audio.music((sceneAsked = null));
  } else if (m !== undefined) {
    audio.music(m);
    sceneAsked = m;
  }
  if (to === 'journey') {
    setRoadCompany(rosterNow());
    setRoadMorning(storyFlags.has('ch8'));
  }
  if (to === 'walk' && (keepWalk || nextWalk)) {
    // Chapter 1, or coming back to it after its fight: the same walk goes on.
    if (nextWalk) walk = nextWalk;
    nextWalk = null;
    keepWalk = false;
    giveBack();
  } else if (to === 'walk') {
    walk = restoreWalk ? Walk.restore(restoreWalk) : new Walk();
    restoreWalk = null;
    walk.onDone = () => {
      // What the player did in the prologue, kept for the chapters that pay it off (Maud's wick, in Chapter 3).
      storyFlags = new Set(walk.flags);
      go('prologue');
    };
    if (!walk.flags.size) {
      saved.clear();
      storyFlags = new Set();
      setInventory(undefined);
      restoreLedger(undefined);
      journey = new Journey();
      explore = null;
      gallery = null;
      restoreUnderSeen(undefined);
    }
    mapSel = 0;
  }
  // (Back from the codex, it is open where it was.)
  if (to === 'prologue' && from !== 'codex') {
    prologueIdx = 0;
    reveal = 0;
  }
  if (to === 'plate' && nextPlate) {
    plate = nextPlate.kind;
    plateId = nextPlate.id;
    nextPlate = null;
    plateReveal = 0;
    // A street is lit again: somebody's wick, taking.
    if (plate === 'rowEnd' || plate === 'oilEnd') audio.sfx('lampLit');
  }
  if (to === 'codex') {
    codexIdx = 0;
  }
  // The first page opens on its first line, whatever was chosen there last.
  if (to === 'title' && from !== 'codex' && from !== 'atlas') titleSel = 0;
  if (to === 'results' || to === 'defeat') {
    optSel = 0;
  }
  if (to === 'battle') {
    menu = 'command';
    sel = 0;
    pendingSkill = null;
    pendingItem = null;
  }
  listen(to);
}

function openPlate(kind: PlateKind, id: EncounterId): void {
  if (tr) return;
  nextPlate = { kind, id };
  go('plate');
}

/** After the prologue's pages: Chapter 1, waking in the Lamplighters' hall (once); then the map of Vell. */
function startChapterOne(): void {
  if (storyFlags.has('ch1')) {
    go('map');
    return;
  }
  const w = new Walk('wake');
  w.onDone = () => {
    storyFlags.add('ch1');
    go('map');
  };
  nextWalk = w;
  go('walk');
}

function courtOpen(): boolean {
  return saved.has('oil') && saved.has('ferry') && saved.has('row') && saved.has('clock');
}

/** What follows a street's fight, by either key: the story's next beat, or the map. A street fought again has had its beat. */
function afterStreetWin(): void {
  const again = saved.has(battle.encounter);
  saved.add(battle.encounter);
  if (again) {
    go('map');
    return;
  }
  if (battle.encounter === 'court') {
    // Chapter 7: down the Steps at dawn, Ilm at the water, and the first offer on the river.
    startLeaving();
  } else if (battle.encounter === 'ferry') {
    // Chapter 2's end: Pell's ferry, the fare, and Odalys paying it off her arm.
    startFare();
  } else if (battle.encounter === 'row') {
    if (storyFlags.has('wick')) {
      // Maud at her window, if her wick was trimmed: a scene, then the Row's page.
      storyFlags.add('maud:read');
      playScene(maudAtHerWindow(), () => openPlate('rowEnd', 'row'));
    } else openPlate('rowEnd', 'row');
  } else if (battle.encounter === 'oil') {
    // Aubel's knife, left in the ash: the way streets are saved from here on.
    storyFlags.add('knife');
    if (battle.givenBack.includes('Aubel')) playScene(aubelGoesOut(), () => openPlate('oilEnd', 'oil'));
    else openPlate('oilEnd', 'oil');
  } else go('map');
}

/** Play a cutscene, then whatever comes after it. */
function playScene(spec: SceneSpec, then: () => void): void {
  const w = Walk.scene(spec);
  w.onDone = then;
  nextWalk = w;
  go('walk');
}

/** Chapter 2's end, after the Steps are lit: Pell's ferry and the fare. */
function startFare(): void {
  const w = new Walk('fare');
  w.onDone = () => go('map');
  nextWalk = w;
  go('walk');
}

/** Chapter 7, Leaving Vell: the first dawn, Ilm joins, the Lamplighters, Pell's boat, and Vespera's first offer. */
function startLeaving(): void {
  const w = new Walk('leave');
  w.onDone = () => {
    storyFlags.add('ilm');
    if (w.flags.has('oldest')) storyFlags.add('oldest');
    if (w.flags.has('night:ilm')) storyFlags.add('night:ilm');
    // Let her sleep, and she answers the voice: she leaves the company, to be found again in the Still.
    if (w.flags.has('offerGone')) storyFlags.add('offer_odalys');
    openPlate('actEnd', 'court');
  };
  nextWalk = w;
  go('walk');
}

/** Chapter 8, the Reedways: the first kind place after Vell. Tamsin Quill, the Tollhouse, Linnet's letter, and Hesk. */
function startReedways(): void {
  const w = Walk.reedways(!storyFlags.has('offer_odalys'));
  w.onDone = () => {
    storyFlags.add('ch8');
    for (const f of ['letter', 'tamsin', 'hesk', 'eel', 'rumour:veils', 'rumour:downs', 'rumour:quire']) if (w.flags.has(f)) storyFlags.add(f);
    // An Old Place heard of in town is marked on the road's map.
    for (const f of w.flags) if (f.startsWith('old:')) journey.heard.add(f);
    // The river map opens here: the road starts at the Reedways landing.
    journey.x = PLACES.reedways.x;
    journey.y = PLACES.reedways.y;
    journey.seen.add('reedways');
    // The chapter's Waystone night (docs/CRAFT.md rule 6), then the road.
    journey.note = 'North, up the Cinder Path: the Kilnhold, to hear Hesk out. She will be there first.';
    restAtWaystone('knot', nightKnot(waking()));
  };
  nextWalk = w;
  go('walk');
}

/** Chapter 9, the Ember Downs: the Kilnhold, Hesk's case, the raid, Cinder's fire, the theft, Hesk at the Great Kiln. */
function startDowns(): void {
  const w = Walk.downs(!storyFlags.has('offer_odalys'));
  w.onDone = () => {
    storyFlags.add('ch9');
    storyFlags.add('boss:hesk');
    journey.beaten.add('hesk');
    for (const f of ['namestone', 'case']) if (w.flags.has(f)) storyFlags.add(f);
    for (const f of w.flags) if (f.startsWith('old:')) journey.heard.add(f);
    // Down off the Downs, at the river below the Kilnhold.
    journey.x = PLACES.kilnhold.x;
    journey.y = PLACES.kilnhold.y;
    journey.seen.add('kilnhold');
    journey.seen.add('greatkiln');
    journey.mode = 'map';
    // The chapter's Waystone night (docs/CRAFT.md rule 6), then the road.
    journey.note = 'South, down the Salt Road: Saltmere. Bryn wants to see the pans for herself.';
    restAtWaystone((waking().includes('odalys') ? 'arm' : 'hands'), nightArm(waking()));
  };
  nextWalk = w;
  go('walk');
}

/** Chapter 10: Saltmere, Bryn's home, where the pans won't dry and Grandfather Salt asks to go. */
function startSaltmere(): void {
  const w = Walk.saltmere(!storyFlags.has('offer_odalys'));
  w.onDone = () => {
    storyFlags.add('ch10');
    for (const f of ['amos:let', 'amos:kept']) if (w.flags.has(f)) storyFlags.add(f);
    if (w.flags.has('amos:let')) {
      // Let go, with the fresh water: in the ledger as the first who ever asked.
      learn('amos');
      setFate('amos', 'let');
    }
    journey.x = PLACES.saltmere.x;
    journey.y = PLACES.saltmere.y;
    journey.seen.add('saltmere');
    journey.seen.add('brinehouses');
    journey.mode = 'map';
    // The chapter's Waystone night (docs/CRAFT.md rule 6), then the road.
    journey.note = 'North, up the Orchard Lane: the Glass Orchard. Someone has seen veils on the slope.';
    restAtWaystone('stew', nightStew(waking()));
  };
  nextWalk = w;
  go('walk');
}

/** Chapter 11: the Glass Orchard, where the dead are grafted into glass and the gardeners turn to it; Wren joins. */
function startGlassOrchard(): void {
  const w = Walk.glassOrchard(!storyFlags.has('offer_odalys'), storyFlags.has('amos:kept'));
  w.onDone = () => {
    storyFlags.add('ch11');
    for (const f of ['grove:let', 'grove:kept']) if (w.flags.has(f)) storyFlags.add(f);
    if (w.flags.has('grove:let')) {
      // Unmade with the rest of the grove: in the ledger, the way Ysolde is remembered now.
      learn('ysolde');
      setFate('ysolde', 'let');
    }
    journey.x = PLACES.orchard.x;
    journey.y = PLACES.orchard.y;
    journey.seen.add('orchard');
    journey.seen.add('motherpane');
    journey.mode = 'map';
    // The chapter's Waystone night (docs/CRAFT.md rule 6), then the road.
    journey.note = 'East, along the river: Quire. Linnet says the Registrar will know what to do.';
    restAtWaystone('glass', nightGlass(waking(), storyFlags.has('grove:kept')));
  };
  nextWalk = w;
  go('walk');
}

/** Chapter 13: the Bellwold, where every name is rung; Tollen joins; Ilm tells it all under the Ever-Bell. */
/** What the story's flags mean for the world outside the story: the Flood on the map, the Quiet, and what Sera has lost. */
/** The Book of Returned Names: Sera learns from it at ten pages, at eighteen, and when it is full. */
const BOOK_GIFTS: Array<[number, string, string]> = [
  [10, 't_givenback', 'Ten pages in the Book of Returned Names. Sera has learned Given Back.'],
  [18, 't_remembered', 'Eighteen pages in the Book of Returned Names. Sera has learned Remembered.'],
  [BOOK_PAGES, 't_firstlight', 'The Book of Returned Names is full. Sera has learned First Light.'],
];
function bookSync(): void {
  setTraced(BOOK_ORDER.filter((k) => storyFlags.has(`trace:${k}`)));
  journey.onLook = lookForTrace;
  // Marked on the map once the book is open: on the road, what lies on land; at sea, everything (it is all under water now).
  const sea = storyFlags.has('ch15');
  journey.traces = bookOpen() ? Object.entries(traceMap()).filter(([id, [x, y]]) => (sea ? diveable(x, y) : TRACES[id].region !== 'sea')).map(([id, [x, y]]) => [x, y, storyFlags.has(`trace:${id}`)] as [number, number, boolean]) : [];
  const n = returnedCount();
  for (const [at, id, line] of BOOK_GIFTS) {
    if (n < at || (inv.spells.sera ?? []).includes(id)) continue;
    inv.spells.sera = [...(inv.spells.sera ?? []), id];
    toast(line);
  }
}

/** Act II's road: after each chapter, where the story goes next (the latest chapter done comes first). */
const NEXT_PLACE: Array<[string, string]> = [['ch13', 'everbell'], ['ch12', 'bellwold'], ['ch11', 'quire'], ['ch10', 'orchard'], ['ch9', 'saltmere'], ['ch8', 'kilnhold']];

let seaOn = false;
function syncWorld(): void {
  bookSync();
  const sea = storyFlags.has('ch15');
  if (sea) world.act = 3;
  else if (seaOn) world.act = 1;
  seaOn = sea;
  journey.quiet = sea;
  journey.isAboard = (k: string) => rosterNow().includes(k as Hero);
  journey.leftVell = storyFlags.has('ch8');
  // What Sera lost comes back by the islands she has been to, whether or not anyone was there to be found:
  // a company that answered the voice must still be able to finish.
  const been = islesDone();
  gaps.skills = sea && !rehearsing && !storyFlags.has('ch20') ? (been >= 3 ? 0 : been >= 1 ? 1 : 2) : 0;
  // The Lantern's cap comes back by the islands too, and all of it the night it flares over a salt-box (Chapter 20).
  gaps.cap = sea && !rehearsing && !storyFlags.has('ch20') ? Math.min(100, 50 + been * 10 + streetsLit()) : 100;
  gaps.ilm = sea && !rehearsing && !storyFlags.has('found:ilm');
  if (inv.light > gaps.cap) inv.light = gaps.cap;
  // The Kiln Island can always be landed on; the Tollhouse only while Tamsin's jar has led there.
  const jar = storyFlags.has('tamsin:jar') && !storyFlags.has('tamsin:name');
  // And while Chapter 17 needs what its back wall keeps.
  const page = storyFlags.has('reg:linnet') && !storyFlags.has('reg:benedek');
  // Glass Seedlings: three places with nothing growing.
  const tin = sea && storyFlags.has('seed:have') && !storyFlags.has('seed:done');
  const seedAt = (f: string): boolean => tin && !storyFlags.has(f);
  journey.isles = sea ? { kiln: 'open', tollhouse: jar || page || seedAt('seed:toll') ? 'open' : 'done', reef: 'open', shoal: seedAt('seed:shoal') ? 'open' : 'done', shards: storyFlags.has('ch19') ? 'done' : 'open', saltmere: storyFlags.has('ch20') ? 'done' : been >= 3 ? 'open' : undefined, still: storyFlags.has('ch21') ? 'done' : storyFlags.has('ch20') && been >= ISLES.length ? 'open' : undefined, choir: storyFlags.has('ch22') ? 'done' : storyFlags.has('ch21') ? 'open' : undefined, inksea: storyFlags.has('ch23') ? 'done' : storyFlags.has('ch22') ? 'open' : undefined, first: storyFlags.has('first:open') && !storyFlags.has('first:done') ? 'open' : undefined, edge: storyFlags.has('ch23') ? 'open' : undefined } : {};
  // What the outer waters have already shown; and no trouble while Chapter 17 is between its two dives.
  journey.finds = new Set(Object.keys(WATERS).filter((id) => storyFlags.has(`find:${id}`)));
  journey.calm = sea && storyFlags.has('reg:linnet') && !storyFlags.has('ch17');
  // The First Name let the sea open: the Quiet can go down anywhere.
  journey.deep = storyFlags.has('first:done');
  // Where a side story is pointing, marked on the sea.
  const wants: Array<[number, number]> = [];
  if (sea && storyFlags.has('tamsin:ledger') && !storyFlags.has('tamsin:done')) {
    if (!storyFlags.has('tamsin:jar')) wants.push(ASHBY_ROOD);
    else if (!storyFlags.has('tamsin:name')) wants.push([PLACES.tollhouse.x, PLACES.tollhouse.y]);
    else wants.push([PLACES.kilnhold.x, PLACES.kilnhold.y]);
  }
  if (sea && storyFlags.has('cinder:round') && !storyFlags.has('cinder:held')) wants.push([PLACES.kilnhold.x, PLACES.kilnhold.y]);
  // Three found: Saltmere, where Bryn is.
  if (sea && been >= 3 && !storyFlags.has('ch20')) wants.push([PLACES.saltmere.x, PLACES.saltmere.y]);
  // Act IV: once the Choir has stood up and everyone is found, the Still is where the story goes.
  if (sea && storyFlags.has('ch20') && been >= ISLES.length && !storyFlags.has('ch21')) wants.push([PLACES.still.x, PLACES.still.y]);
  if (sea && storyFlags.has('ch21') && !storyFlags.has('ch22')) wants.push([PLACES.choir.x, PLACES.choir.y]);
  if (sea && storyFlags.has('ch22') && !storyFlags.has('ch23')) wants.push([PLACES.inksea.x, PLACES.inksea.y]);
  if (sea && storyFlags.has('first:open') && !storyFlags.has('first:done')) wants.push([PLACES.inksea.x, PLACES.inksea.y]);
  if (sea && storyFlags.has('ch23')) wants.push([PLACES.edge.x, PLACES.edge.y]);
  if (page) wants.push([PLACES.tollhouse.x, PLACES.tollhouse.y]);
  else if (sea && storyFlags.has('reg:benedek') && !storyFlags.has('ch17')) wants.push([PLACES.quire.x, PLACES.quire.y]);
  if (storyFlags.has('relit:all') && !storyFlags.has('shade')) wants.push([PLACES.row.x, PLACES.row.y]);
  if (sea && !storyFlags.has('lasthour')) wants.push([PLACES.clock.x, PLACES.clock.y]);
  journey.streets = relightOpen() ? vellStreets().map(([x, y]) => [x, y, streetLit(x, y)] as [number, number, number]) : [];
  if (seedAt('seed:kiln')) wants.push([PLACES.kilnhold.x, PLACES.kilnhold.y]);
  if (seedAt('seed:toll')) wants.push([PLACES.tollhouse.x, PLACES.tollhouse.y]);
  if (seedAt('seed:shoal')) wants.push([PLACES.everbell.x, PLACES.everbell.y]);
  // Act II: the next chapter's country, marked until the company has been there.
  const next = sea || storyFlags.has('ch14') ? undefined : NEXT_PLACE.find(([after]) => storyFlags.has(after));
  if (next) wants.push([PLACES[next[1]].x, PLACES[next[1]].y]);
  journey.wants = wants;
  namePlate('cinder', storyFlags.has('cinder:held') ? 'AMA' : 'CINDER');
}

/** The drowned hamlet where Tamsin's jar is (the side story Tamsin's Ledger): a shallows cell the Quiet can reach. */
const ASHBY_ROOD: [number, number] = [9, 6];
/** The sea-steps the Quiet had made when Cinder's round was set, to know when a night has gone (not saved: after a load, one has). */
let cinderRoundAt = -Infinity;

/** Chapter 17: the Drowned Registry. Ilm given back; Linnet copying; the page from the Tollhouse; the Register. */
function startRegistry(): void {
  const begun = [...storyFlags].filter((f) => f.startsWith('reg:'));
  const w = Walk.drowned(rosterNow().filter((k) => k !== 'sera'), seaLevel(islesDone()), storyFlags.has('offer_ilm'), { water: storyFlags.has('night:ilm'), bell: storyFlags.has('confession') }, begun);
  w.onDone = () => {
    isleSync();
    journey.mode = 'map';
    if (w.flags.has('reg:done')) {
      storyFlags.add('ch17');
      storyFlags.add('boss:register');
      journey.beaten.add('register');
      journey.note = 'Linnet counts the company twice on the way up the rope, and writes it down.';
    } else if (storyFlags.has('reg:linnet') && !storyFlags.has('reg:benedek')) journey.note = 'The Tollhouse keeps what the water takes. It is west of here, on its stilts.';
    else journey.note = 'Back aboard. Pell coils the rope. The Registry is still down there.';
    go('journey');
  };
  nextWalk = w;
  go('walk');
}

/** Glass Seedlings: one planted at the Shoal or the Tollhouse (the Kiln Island's is planted on foot). */
function plantSeedling(flag: 'seed:shoal' | 'seed:toll'): void {
  const party = rosterNow().filter((k) => k !== 'sera');
  const last = ['seed:kiln', 'seed:shoal', 'seed:toll'].filter((f) => f !== flag).every((f) => storyFlags.has(f));
  playScene(flag === 'seed:shoal' ? shoalSeedling(party, last) : tollhouseSeedling(party, last), () => {
    storyFlags.add(flag);
    if (last) storyFlags.add('seed:done');
    journey.mode = 'map';
    journey.note = last ? 'The bailing-tin is empty. Wren rinses it over the side and hangs it back on its nail.' : 'One in. Wren tops the tin up with sea-water.';
    go('journey');
  });
}

/** Chapter 19: the Bell Shards. Tollen drifting; three pieces of his town; the Sentry Choir; a turn each at the rope. */
function startShards(): void {
  // If the Choir has already stood up (Chapter 20), the third offer has been waiting for Tollen to be found.
  const w = Walk.shards(rosterNow().filter((k) => k !== 'sera'), seaLevel(islesDone()), storyFlags.has('ch20') && !storyFlags.has('offer3'));
  w.onDone = () => {
    isleSync();
    journey.mode = 'map';
    if (w.flags.has('night:tollen')) for (const f of ['night:tollen', 'offer3']) storyFlags.add(f);
    if (w.flags.has('offer_tollen')) storyFlags.add('offer_tollen');
    if (w.flags.has('shards:done')) {
      storyFlags.add('ch19');
      storyFlags.add('boss:sentrychoir');
      journey.beaten.add('sentrychoir');
      journey.note = w.flags.has('offer_tollen') ? 'The bow is empty. Nobody rings the half-hours.' : 'Tollen hangs in the bow and rings the half-hours, to be sure of them.';
    } else journey.note = 'Back aboard. The shards hum behind them, and a small bell among them, out of time.';
    go('journey');
  };
  nextWalk = w;
  go('walk');
}

/** Chapter 20: Saltmere's island, once any three have been found. Bryn; the clear children; the Choir rising; the third offer. */
function startClear(): void {
  const w = Walk.clear(rosterNow().filter((k) => k !== 'sera'), seaLevel(islesDone()), storyFlags.has('amos:kept'));
  w.onDone = () => {
    isleSync();
    journey.mode = 'map';
    for (const f of ['night:bryn', 'night:tollen', 'offer_tollen']) if (w.flags.has(f)) storyFlags.add(f);
    if (!w.flags.has('clear:done')) {
      journey.note = w.flags.has('found:bryn') ? 'Back aboard. Bryn has gone back to the doors.' : 'Back aboard. The Brine-House stands on its rise with the sea on three sides.';
      return go('journey');
    }
    storyFlags.add('ch20');
    // Whether or not he was there to hear it: if he was not, it waits for him.
    if (w.flags.has('night:tollen')) storyFlags.add('offer3');
    syncWorld();
    inv.light = 100;
    journey.note = 'The Drowned Choir stands at the river\u2019s mouth, with its window lit. Bryn is in the bow with her coat on.';
    openPlate('act3End', 'court');
  };
  nextWalk = w;
  go('walk');
}

/**
 * Chapter 21: the Still. Nothing is fought. What was done with the letters and the ledger is kept if the company
 * goes back to the boat and lands again. Refusing the last offer ends the chapter; not answering it is the Release
 * ending, which plays its plates and goes back to the title with the story as it stood before the island.
 */
function startStill(): void {
  const kept = [...storyFlags].filter((f) => /^(letter:|ledger:|st:)/.test(f));
  const w = Walk.still(rosterNow().filter((k) => k !== 'sera'), { odalys: storyFlags.has('offer_odalys'), ilm: storyFlags.has('offer_ilm'), tollen: storyFlags.has('offer_tollen') }, storyFlags.has('ch20'), kept);
  w.onDone = () => {
    isleSync();
    journey.mode = 'map';
    if (w.flags.has('release')) {
      // An ending, not a chapter: nothing of it is written into the story, so Continue finds the sea as it was.
      storyFlags.add('seen:release');
      return openPlate('release', 'court');
    }
    for (const f of w.flags) if (/^(letter:|ledger:|st:)/.test(f)) storyFlags.add(f);
    if (!w.flags.has('still:done')) {
      journey.note = 'Back aboard. Pell has not sat down. The street behind them is being swept.';
      return go('journey');
    }
    storyFlags.add('ch21');
    syncWorld();
    journey.note = 'The Still is behind them, with one candle lit. Out at the river\u2019s mouth the Choir\u2019s doors are standing open.';
    go('journey');
  };
  nextWalk = w;
  go('walk');
}

/**
 * Chapter 22: the Drowned Choir. Ilm, if he is aboard, does not come out of it; Vespera does, as a guest who fights
 * on her own. Leaving by the doors before the end keeps nothing but what was learned.
 */
function startChoir(): void {
  const w = Walk.choir(rosterNow().filter((k) => k !== 'sera'), seaLevel(islesDone()), storyFlags.has('cinder:held'), [...storyFlags].filter((f) => f === 'ch2:score' || f === 'tamsin:done' || f.startsWith('reg:gave:')));
  w.onDone = () => {
    isleSync();
    journey.mode = 'map';
    for (const f of ['ch2:score', 'ch2:releasing']) if (w.flags.has(f)) storyFlags.add(f);
    if (!w.flags.has('choir:done')) {
      journey.note = 'Back aboard. The Choir sings on behind them.';
      return go('journey');
    }
    for (const f of ['ilm:last', 'unmade:all', 'vespera:guest']) if (w.flags.has(f)) storyFlags.add(f);
    storyFlags.add('ch22');
    syncWorld();
    journey.note = 'Vespera sits in the bow of the Quiet with her veil up, looking east. Nobody is singing anywhere.';
    go('journey');
  };
  nextWalk = w;
  go('walk');
}

/**
 * Chapter 23: the Ink Sea, with Vespera beside the company. What was read off the Leviathan is kept: Ilm's whole
 * name in the lantern, and Vespera's grief, if her family was read.
 */
function startInkSea(): void {
  const w = Walk.inkSea(rosterNow().filter((k) => k !== 'sera'), seaLevel(islesDone()) + 2, storyFlags.has('ilm:last'), storyFlags.has('unmade:all'));
  if (storyFlags.has('ch2:score')) w.flags.add('first:score');
  w.onDone = () => {
    isleSync();
    journey.mode = 'map';
    if (w.flags.has('first:open')) storyFlags.add('first:open');
    if (!w.flags.has('ink:done')) {
      journey.note = 'Back from the islands of letters. The ink has closed behind the Quiet.';
      return go('journey');
    }
    for (const f of ['ilm_name', 'vesp:grief', 'ink:kept', 'odalys:said']) if (w.flags.has(f)) storyFlags.add(f);
    for (const f of w.flags) if (f.startsWith('read:')) storyFlags.add(f);
    storyFlags.add('ch23');
    syncWorld();
    journey.note = storyFlags.has('vesp:grief') ? 'Vespera is saying three names under her breath, over and over, to see if they still hurt.' : 'The Ink Sea is behind them. East, the Sea\u2019s Edge.';
    go('journey');
  };
  nextWalk = w;
  go('walk');
}

/**
 * Chapter 24: the Sea's Edge, the Everkept, and the lantern. Every ending is an ending, not a chapter: nothing of it
 * is written into the story but that it was seen, so Continue finds the sea before the Edge, and the choice can be
 * made again.
 */
function startEdge(): void {
  const colours = [...storyFlags].filter((f) => /^(ilm_name|vesp:grief|wick|amos:|grove:|first:|found:odalys|offer_|odalys:said|lamps:|kiln:wrappings|letter:garden:read|ink:kept|seed:done)/.test(f));
  const w = Walk.edge(rosterNow().filter((k) => k !== 'sera'), seaLevel(islesDone()) + 4, colours);
  w.onDone = () => {
    isleSync();
    journey.mode = 'map';
    for (const end of ['release', 'hold', 'bloom'] as const) {
      if (!w.flags.has(end)) continue;
      storyFlags.add(`seen:${end}`);
      return openPlate(end, 'court');
    }
    journey.note = 'Back aboard. Behind them, the aether goes on rising at the edge of the world.';
    go('journey');
  };
  nextWalk = w;
  go('walk');
}

/**
 * The First Name (side story, after Chapter 23): down through the clear water with Pell. Waking it is a fight met at
 * level 90; leaving it is always allowed, and the side story stays open. Held or let go, the sea opens after.
 */
function startFirstName(): void {
  const w = Walk.firstName(rosterNow().filter((k) => k !== 'sera'), storyFlags.has('vespera:guest'));
  w.onDone = () => {
    isleSync();
    journey.mode = 'map';
    if (!w.flags.has('first:done')) {
      journey.note = 'Back up through the clear water. Under it, the light goes on breathing.';
      return go('journey');
    }
    for (const f of ['first:done', 'first:held', 'first:let']) if (w.flags.has(f)) storyFlags.add(f);
    syncWorld();
    journey.note = 'The sea is lighter. Over any water at all, Z: the Quiet goes down.';
    go('journey');
  };
  nextWalk = w;
  go('walk');
}

/** Where an island's own fights are fought: its cell on the sea (for the ground and the weather), and its name in the header. */
function islePlace(): { at: { x: number; y: number }; name: string } | null {
  if (!walkFightOn || !walk.island) return null;
  const s = walk.street;
  if (s === 'kilnisle') return { at: PLACES.greatkiln, name: 'THE KILN ISLAND' };
  if (s === 'orchard' || s === 'motherpane') return { at: PLACES.motherpane, name: 'THE GLASS REEF' };
  if (s === 'registry' || s === 'stacks') return { at: PLACES.quire, name: 'THE DROWNED REGISTRY' };
  if (s === 'shards') return { at: PLACES.everbell, name: 'THE BELL SHARDS' };
  if (s === 'pans' || s === 'cellars') return { at: PLACES.saltmere, name: 'SALTMERE ISLAND' };
  if (s === 'nave' || s === 'undercroft' || s === 'loft') return { at: PLACES.choir, name: 'THE DROWNED CHOIR' };
  if (s === 'inksea') return { at: PLACES.inksea, name: 'THE INK SEA' };
  if (s === 'deep') return { at: PLACES.inksea, name: 'UNDER THE INK SEA' };
  if (s === 'edge' || s === 'delta') return { at: PLACES.edge, name: 'THE SEA\u2019S EDGE' };
  return null;
}

/** Chapter 18: the Glass Reef. Waded at low water; the Overgraft; the last graft; Wren. */
function startReef(): void {
  const begun = [...storyFlags].filter((f) => f.startsWith('seed:'));
  const w = Walk.reef(rosterNow().filter((k) => k !== 'sera'), seaLevel(islesDone()), storyFlags.has('grove:let'), storyFlags.has('ch18'), begun);
  w.onDone = () => {
    isleSync();
    journey.mode = 'map';
    if (storyFlags.has('ch18')) journey.note = storyFlags.has('seed:have') && !storyFlags.has('seed:done') ? 'Three seedlings in the bailing-tin, in sea-water, with no lid. Somewhere with nothing growing.' : 'The reef, astern, going under with the tide.';
    else if (w.flags.has('reef:done')) {
      storyFlags.add('ch18');
      storyFlags.add('boss:overgraft');
      journey.beaten.add('overgraft');
      for (const f of ['wren:hands', 'side:seedlings']) if (w.flags.has(f)) storyFlags.add(f);
      journey.note = 'Wren sits with her hands in her lap, turned up, so as not to mark the boat.';
    } else journey.note = 'Back aboard. The reef rings behind them, going under with the tide.';
    go('journey');
  };
  nextWalk = w;
  go('walk');
}

/** The Kiln Island once its chapter is done: Hesk asking, Cinder's people at their fire, Tamsin and her ledger. */
function startKilnAfter(): void {
  const has = (f: string): boolean => storyFlags.has(f);
  const cinder = has('cinder:held') ? 3 : has('cinder:round') ? (journey.steps - cinderRoundAt >= 8 ? 2 : 1) : 0;
  const tamsin = has('tamsin:done') ? 4 : has('tamsin:name') ? 3 : has('tamsin:jar') ? 2 : has('tamsin:ledger') ? 1 : 0;
  const begun = [...storyFlags].filter((f) => f.startsWith('cinder:') || f.startsWith('tamsin:') || f.startsWith('side:') || f.startsWith('seed:'));
  const w = Walk.kilnAfter(has('found:odalys'), rosterNow().filter((k) => k !== 'sera'), seaLevel(islesDone()), cinder, tamsin, begun);
  w.onDone = () => {
    isleSync();
    journey.launchNear(PLACES.kilnhold.x, PLACES.kilnhold.y);
    journey.mode = 'map';
    journey.note = has('cinder:round') && !has('cinder:held') ? 'The Kiln Island, astern. There is no knowing until the lamp has been away a night.' : 'The Kiln Island, astern.';
    go('journey');
  };
  nextWalk = w;
  go('walk');
}

/** Act III's islands, in any order: the Kiln Island, the Drowned Registry, the Glass Reef, the Bell Shards. */
const ISLES = ['ch16', 'ch17', 'ch18', 'ch19'];
const islesDone = (): number => ISLES.filter((f) => storyFlags.has(f)).length;

/** Chapter 16: the Kiln Island. Odalys at the Great Kiln's mouth; the Overfed Kiln; Hesk asks. */
function startKilnIsland(): void {
  const w = Walk.kilnIsle(!storyFlags.has('offer_odalys'), seaLevel(islesDone()), rosterNow().filter((k) => k !== 'sera'), islesDone());
  w.onDone = () => {
    isleSync();
    storyFlags.add('ch16');
    storyFlags.add('boss:overfedkiln');
    journey.beaten.add('overfedkiln');
    journey.beaten.add('hesk2');
    if (storyFlags.has('found:odalys') && !(inv.spells.odalys ?? []).includes('t_lastrite')) inv.spells.odalys = [...(inv.spells.odalys ?? []), 't_lastrite'];
    journey.launchNear(PLACES.kilnhold.x, PLACES.kilnhold.y);
    journey.mode = 'map';
    journey.note = storyFlags.has('found:odalys') ? 'Odalys is aboard. She sits in the bow, downwind.' : 'The Kiln Island, astern. No smoke over it.';
    go('journey');
  };
  nextWalk = w;
  go('walk');
}

/** On the Kiln Island: what is opened along the way is the story's at once, and Odalys is in the company from the moment she turns round. */
function isleSync(): void {
  if (scene !== 'walk' || !walk.island) return;
  for (const f of walk.flags) {
    if (storyFlags.has(f)) continue;
    const who = /^found:(odalys|ilm|linnet|wren|tollen|bryn)$/.exec(f)?.[1] as Hero | undefined;
    if (who) {
      // In the company from the moment they turn round, at its level.
      storyFlags.add(f);
      inv.levels[who] = { lv: Math.max(inv.levels[who]?.lv ?? 1, joiningLevel(who)), xp: 0 };
      continue;
    }
    if (!/^(side|kiln|cinder|tamsin|reg|seed):/.test(f)) continue;
    storyFlags.add(f);
    if (f === 'cinder:round') cinderRoundAt = journey.steps;
    if (f === 'cinder:held') namePlate('cinder', 'AMA');
  }
}

/** Chapter 15: the Shoal. Sera alone; Vespera; Pell and the Quiet. The sea opens. */
function startShoal(): void {
  const w = Walk.shoal();
  w.onDone = () => {
    storyFlags.add('ch15');
    for (const f of w.flags) if (f.startsWith('lamps:')) storyFlags.add(f);
    journey.launchNear(PLACES.everbell.x, PLACES.everbell.y);
    journey.mode = 'map';
    journey.note = 'Aboard the Quiet, to look for the others on the islands. Nothing at sea can see a boat that was never named.';
    go('journey');
  };
  nextWalk = w;
  go('walk');
}

/** Chapter 14: the Breaking of the Bell, and the end of Act II. */
function startBreaking(): void {
  const w = Walk.breaking(!storyFlags.has('offer_odalys'), storyFlags.has('wren'));
  w.onDone = () => {
    storyFlags.add('ch14');
    storyFlags.add('boss:concordance');
    storyFlags.add('tollen:cracked');
    if (w.flags.has('offer_ilm')) storyFlags.add('offer_ilm');
    journey.beaten.add('concordance');
    journey.x = PLACES.bellwold.x;
    journey.y = PLACES.bellwold.y;
    setRoadCompany(rosterNow());
    openPlate('act2End', 'court');
  };
  nextWalk = w;
  go('walk');
}

function startBellwold(): void {
  const w = Walk.bellwold(!storyFlags.has('offer_odalys'), storyFlags.has('wren'));
  w.onDone = () => {
    storyFlags.add('ch13');
    for (const f of ['tollen', 'confession']) if (w.flags.has(f)) storyFlags.add(f);
    journey.x = PLACES.bellwold.x;
    journey.y = PLACES.bellwold.y;
    for (const p of ['bellwold', 'everbell']) journey.seen.add(p);
    journey.mode = 'map';
    // The chapter's Waystone night (docs/CRAFT.md rule 6), then the road.
    journey.note = 'The Ever-Bell again, on the highest hill. Something has started hammering up there.';
    restAtWaystone('bell', nightBell(waking()));
  };
  nextWalk = w;
  go('walk');
}

/** The level someone new joins at: the mean of the three most seasoned of the company they are joining. */
function joiningLevel(who: Hero): number {
  const top = rosterNow().filter((k) => k !== who).map((k) => inv.levels[k]?.lv ?? 1).sort((a, b) => b - a).slice(0, 3);
  return Math.max(1, Math.round(top.reduce((n, v) => n + v, 0) / Math.max(1, top.length)));
}

/** Tollen walks with Sera from the moment he joins at dawn, at the company's level. */
function tollenJoining(): void {
  if (storyFlags.has('tollen') || scene !== 'walk' || walk.mode !== 'bell' || !walk.flags.has('tollen')) return;
  storyFlags.add('tollen');
  inv.levels.tollen = { lv: Math.max(inv.levels.tollen?.lv ?? 1, joiningLevel('tollen')), xp: 0 };
}

/** Chapter 12: Quire, the Registry City. Linnet comes home; the Stacks; the Perpetual Register; Sera taken and the company split. */
function startQuire(): void {
  const w = Walk.quire(!storyFlags.has('offer_odalys'), storyFlags.has('wren'));
  w.onDone = () => {
    storyFlags.add('ch12');
    for (const f of ['taken', 'freed', 'ilm_cantor']) if (w.flags.has(f)) storyFlags.add(f);
    journey.x = PLACES.quire.x;
    journey.y = PLACES.quire.y;
    for (const p of ['quire', 'stacks', 'lanternroom']) journey.seen.add(p);
    journey.mode = 'map';
    // The chapter's Waystone night (docs/CRAFT.md rule 6), then the road.
    journey.note = 'North, up the Ringers’ Road: the Bellwold. The barges are still behind them.';
    restAtWaystone('tallies', nightTallies(waking()));
  };
  nextWalk = w;
  go('walk');
}

/** Sera starts the fight thinned: health taken by the case, a lantern lower, and the battle drawing her see-through. */
function wornFromTheCase(worn: number): void {
  battle.seraWorn = worn;
  const sera = [...battle.party, ...battle.reserve].find((u) => u.def.id === 'sera');
  if (!sera) return;
  sera.hp = Math.max(1, Math.round(sera.def.stats.hp * (1 - worn * 0.6)));
  sera.mp = Math.round(sera.mp * (1 - worn * 0.5));
  battle.pushLog('Sera is thin from the case. The lantern shows through her hand.', 'lilac');
}

/** Everyone walking with Sera now, for a night scene: awake or asleep by the fire. */
function waking(): Hero[] {
  return rosterNow().filter((k) => k !== 'sera');
}

/** A Waystone night after a chapter: kept as `night:<id>`, in the order seen, then the road. */
function restAtWaystone(id: string, spec: SceneSpec): void {
  storyFlags.add(`night:${id}`);
  playScene(spec, () => go('journey'));
}

/** The Waystone nights seen, in the order the company had them (Chapter 17 offers them back). */
export function nightsSeen(): string[] {
  return [...storyFlags].filter((f) => f.startsWith('night:')).map((f) => f.slice(6));
}

/** While the clerks have Sera, the company fights without her; it ends the moment she is out. */
function quireSplit(): void {
  if (scene !== 'walk' || walk.mode !== 'quire') return;
  for (const f of ['taken', 'freed']) if (walk.flags.has(f)) storyFlags.add(f);
}

/** Wren walks with Sera from the moment she joins in the Violet Rows, at the company's level. */
function wrenJoining(): void {
  if (storyFlags.has('wren') || scene !== 'walk' || walk.mode !== 'glass' || !walk.flags.has('wren')) return;
  storyFlags.add('wren');
  const lv = Math.max(inv.levels.wren?.lv ?? 1, joiningLevel('wren'));
  inv.levels.wren = { lv, xp: 0 };
}

/** The Old Place the company is in, for its fights' weather and ground. */
let oldHere: OldPlace | null = null;

/** An Old Place: its fights every visit; its testimony and what it holds the first time through. */
function startOldPlace(op: OldPlace): void {
  const company = rosterNow().filter((k) => k !== 'sera');
  const w = Walk.oldPlace(op, { first: !storyFlags.has(`testimony:${op.id}`), partyLevel: companyLevel(), company });
  // Found: it stays on the map from now on. Its fights are fought on its own ground.
  journey.seen.add(op.place);
  ENCOUNTER_PLACE.old = op.place;
  oldHere = op;
  // A run through it begins fresh; leaving ends it, and the company rests.
  oldRun.carry = new Map();
  w.onDone = () => {
    oldRun.carry = null;
    if (w.flags.has(`testimony:${op.id}`)) storyFlags.add(`testimony:${op.id}`);
    if (w.flags.has(`loot:${op.id}`) && !storyFlags.has(`loot:${op.id}`)) {
      storyFlags.add(`loot:${op.id}`);
      if (op.loot.startsWith('tome:')) {
        // A found tome is learned on the spot, by the first in the company who can.
        const tome = TOMES.find((t) => t.id === op.loot.slice(5));
        const who = tome?.who.find((h) => h === 'sera' || company.includes(h));
        if (tome && who) inv.spells[who] = [...(inv.spells[who] ?? []), tome.id];
      } else inv.pack.push(op.loot);
    }
    journey.mode = 'map';
    go('journey');
  };
  nextWalk = w;
  go('walk');
}

/** Chapter 5: the climb up the stopped Clock Tower, the Hour-Keeper at the top, and the view. */
function startTower(): void {
  const w = new Walk('tower');
  w.onDone = () => {
    saved.add('clock');
    storyFlags.add('boss:hourkeeper');
    journey.beaten.add('hourkeeper');
    // The first night at a Waystone (docs/CRAFT.md): nothing happens, and it is kept.
    storyFlags.add('night:linnet');
    playScene(nightWithLinnet(), () => go('map'));
  };
  nextWalk = w;
  go('walk');
}

/** Act I runs in order: the Ferry Steps, Lampwrights' Row, the Oil Market, the Clock Tower, then the Court. */
function districtState(id: EncounterId): MapNode['state'] {
  if (saved.has(id)) return 'lit';
  if (id === 'row' && !saved.has('ferry')) return 'locked';
  if (id === 'oil' && !saved.has('row')) return 'locked';
  if (id === 'clock' && !saved.has('oil')) return 'locked';
  if (id === 'court' && !courtOpen()) return 'locked';
  return 'open';
}

/** The map's nodes: the districts of Vell that can still be saved, the Clock Tower among them. */
function mapNodes(): MapNode[] {
  return DISTRICTS.map((d, i) => ({ name: d.name, x: d.x, y: d.y, state: districtState(d.id), selected: i === mapSel }));
}

/** When the Release's credits began: the lullaby comes in after a silence (-1: not waiting for it). */
let creditsT = -1;
/** Which ending the credits follow: what their picture is (the lamp out, the lamp lit, a new lamp among flowers). */
let creditsOf: 'release' | 'hold' | 'bloom' = 'release';

function plateText(): { kicker: string; title: string; body: string } {
  if (plate === 'release') {
    return {
      kicker: 'RELEASE',
      title: 'Nothing hurts.',
      body: 'Sera did not answer, and that was an answer. The song went through the world gently, beginning with the people she loved, who stopped knowing one another in the middle of a sentence and went on being kind. The sea is calm and there is nobody on it to say so. Nothing hurts. Nothing is loved. On the Still there is a lamp on the sea wall that came in one morning with the tide, and a woman called Annis Kell, who is the last person alive who could tell you whose it was.',
    };
  }
  if (plate === 'hold') {
    return {
      kicker: 'HOLD',
      title: 'Nothing is lost.',
      body: 'Sera lifted the lantern, and every name came back at once. The aether fell. Vell stands on its delta exactly as it was on the evening of the Reading, lit at every window, and it will stand there like that for as long as somebody holds it. Nothing is lost, and nothing closes. Safe, and heavy; and she is home.',
    };
  }
  if (plate === 'bloom') {
    return {
      kicker: 'BLOOM',
      title: 'Say the name and it stays lit.',
      body: 'Sera let the lantern go out, and trimmed her own wick to do it. Vell\u2019s names went back to the aether as seeds, and she went with them. A year later there are flowers on the delta with letters on their petals, a child called Sera who keeps her name, and one new lamp, cut with a name nobody is shown. A page of light, laid open, with room on it.',
    };
  }
  if (plate === 'credits') {
    // The page is the same after every ending but for its last words, which are that ending's.
    const last = creditsOf === 'bloom' ? 'She did the arithmetic. Say the name and it stays lit.' : creditsOf === 'hold' ? 'Nothing was lost, and nothing was let finish. Somewhere there is an evening when she does not lift the lantern.' : 'The lamp was hers to put down, and she was very tired. Somewhere there is a night when she says no.';
    return {
      kicker: 'AETHERBLOOM',
      title: 'A chronicle in small print.',
      body: 'Made by sleeves, with Claude. The music is played live by the page. The recorded sounds are by Kenney, Voltiment555 and TinyWorlds, given to everyone, and used with thanks. This was one ending of three. ' + last,
    };
  }
  if (plate === 'act3End') {
    return {
      kicker: 'END OF ACT III',
      title: 'The Choir stands up.',
      body: `The Drowned Choir is standing at the river's mouth with the sea running off its roofs, and its rose window lit. Bryn is in the bow with her coat on. ${storyFlags.has('offer_tollen') ? 'Nobody rings the half-hours. There is a hook in a beam on Saltmere, and nothing on it.' : storyFlags.has('found:tollen') ? 'Tollen rings the half-hours, a little louder than he did.' : 'Out on the Bell Shards a small bell is still drifting, out of time.'} In the Brine-House eleven children are asleep, and one of them was called by her name for the length of a word.`,
    };
  }
  if (plate === 'act2End') {
    return {
      kicker: 'END OF ACT II',
      title: 'One lamp, going down.',
      body: `The Ever-Bell is in pieces under a sea that was not there this morning. Somewhere in that water are ${['two', 'three', 'four'][2 - (storyFlags.has('offer_odalys') ? 1 : 0) - (storyFlags.has('wren') ? 0 : 1)]} people, an old cantor and a cracked bell. ${storyFlags.has('offer_ilm') ? 'Ilm listened.' : 'Ilm’s hand was on her sleeve, and then it was not.'} Sera’s lamp is still lit. Nobody is there to see it.`,
    };
  }
  if (plate === 'actEnd') {
    if (!storyFlags.has('offer_odalys')) return ACT_ONE_END;
    return { ...ACT_ONE_END, title: 'Four go down the river.', body: 'Pell\'s ferry goes on down the river with four of them in it. Odalys\'s wrappings are folded on the bench where she slept. Sera keeps them. "She paid her own fare," Pell says, and poles on.' };
  }
  if (plate === 'oilEnd') {
    const d = DISTRICTS.find((x) => x.id === 'oil')!;
    return { kicker: 'THE OIL MARKET', title: 'Her knife, in the ash.', body: d.saved };
  }
  if (plate === 'rowEnd') {
    const d = DISTRICTS.find((x) => x.id === 'row')!;
    // Maud's wick, from the prologue: trimmed, her lamp still holds a glow, and he reads her husband's name from it.
    const maud = storyFlags.has('maud:read')
      ? ''
      : storyFlags.has('wick')
      ? ' At the widow\'s house the lamp in the window still holds a glow: someone trimmed its wick. Ilm reads the name off it, ELLIS FERROW, and in the window Maud\'s smooth face fills back in for one breath. "Thank you. I\'d forgotten what he looked like. I\'d forgotten that I\'d forgotten." Ilm knows the lamp. "I was there," he says. "I heard her take the breath." He won\'t say more.'
      : ' At the widow\'s house the lamp in the window is cold. Ilm passes it without reading.';
    return { kicker: "LAMPWRIGHTS' ROW", title: 'The Row stands while he reads it.', body: d.saved.replace(' Aubel', maud + ' Aubel') };
  }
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
  audio.sfx('bookOpen');
  go('codex');
}

/** A leaf of the prologue or a story page laid over, the last of the prologue's more slowly; or the codex, thumbed back or on. */
function turnPage(k: string): void {
  if (scene === 'codex') audio.scene('thumbed', k === 'left' ? -1 : 1);
  // (Where the page gives onto a map, the map is what is heard: applyScene.)
  else if (scene === 'prologue' || !['rowEnd', 'oilEnd', 'act3End'].includes(plate)) audio.scene('leafOver', scene === 'prologue' && prologueIdx === PROLOGUE.length - 1 ? 1 : 0);
}

function prologueLines(): { title: string[]; body: string[]; total: number } {
  const card = PROLOGUE[prologueIdx];
  const title = screen.wrap(card.title, 80);
  const body = screen.wrap(card.body, 80);
  return { title, body, total: body.reduce((n, l) => n + l.length, 0) };
}

// ------------------------------------------------------------------ update

function update(dt: number): void {
  hearFight(dt);
  // A blow landing holds the fight still for a moment (input still counts: a guard can be pressed).
  if (hitStop > 0) {
    hitStop = Math.max(0, hitStop - dt);
    if (scene === 'battle') dt = 0;
  }
  if (!still) t += dt;
  if (tr) {
    tr.t += dt;
    if (!tr.swapped && tr.t >= 0.2) {
      tr.swapped = true;
      applyScene(tr.to);
      if (nextHall) {
        nextHall();
        nextHall = null;
      }
    }
    if (tr.t >= 0.42) tr = null;
    if (scene === 'battle' && !battle.awaiting) battle.update(dt);
    fx.update(still ? 0 : dt);
    keys.length = 0;
    return;
  }

  const input = keys.splice(0);
  for (const k of input) {
    if (tr) break;
    if (k === 'still' && scene !== 'atlas') {
      const going = !overlay && ['walk', 'explore', 'gallery', 'dive', 'journey', 'battle'].includes(scene);
      if (still || !going) goOn();
      else if (!held.left && !held.right && !held.up && !held.down) still = true;
      continue;
    }
    // Whoever presses anything else wants to go on: it does, and what they pressed is done.
    goOn();
    if (overlay) {
      overlayKey(k);
      continue;
    }
    // (On the way down the rope, the rope is what is heard.)
    if (scene !== 'walk' && !(scene === 'dive' && (k === 'up' || k === 'down'))) {
      // (A page that is turned has a sound of its own, below: a leaf laid over, or a thumb down the edge of the book.)
      const turns = scene === 'codex' ? k === 'left' || k === 'right' : k === 'confirm' && (scene === 'prologue' ? reveal >= prologueLines().total : scene === 'plate' && plateReveal >= plateLines().total);
      if (turns) turnPage(k);
      else if (k === 'up' || k === 'down' || k === 'left' || k === 'right') audio.sfx('move');
      else if (k === 'confirm') audio.sfx('confirm');
      else if (k === 'cancel') audio.sfx('back');
    }
    if (k === 'codex') {
      openCodex();
      return;
    }
    if (k === 'shop') {
      if (scene === 'map') openShop();
      continue;
    }
    if (k === 'journey') {
      if (scene === 'map' && !tr) {
        if (roadOpen()) go('journey');
        else {
          roadNo = mapTalkT;
          audio.sfx('back');
        }
      }
      continue;
    }
    if (k === 'atlas') {
      if ((scene === 'map' || scene === 'title') && !tr) {
        atlas.back = scene;
        atlas.preview = false;
        go('atlas');
      }
      continue;
    }
    handleKey(k);
  }

  if (scene === 'walk' && !tr) walk.update(still || overlay ? 0 : dt, overlay ? { left: false, right: false } : held);
  if (scene === 'walk' && walk.request && !tr) {
    // Chapter 8 asks for things the walk can't draw itself: Tamsin's stall, and the inside of the Tollhouse.
    const req = walk.request;
    walk.request = null;
    if (req === 'shop') {
      keepWalk = true;
      openShop('tamsin', 'walk');
    } else if (req === 'rest') {
      // A Waystone in the Choir: mana back, and the lamp as full as it can be.
      inv.mana = {};
      inv.light = Math.max(inv.light, gaps.cap);
      audio.sfx('rest');
    } else if (req === 'dive') {
      // Chapter 19: down the deep side of the rock for the crown of the bell, and back to the rock.
      diveBack = walk;
      dive = new Dive('shards', 'The Bell Shards', 0, 0.7 + inv.light / 100, ['Under the rest, upside down, the crown of the Ever-Bell, where the ringers’ loft was. A piece of it has cracked off clean along the old line.', 'It is saying a stair, a row of pegs, six ropes. Sera takes it up with her, if she gets up.']);
      go('dive');
    } else {
      const back = walk;
      leaveTune();
      playScene(tollhouseHall(!storyFlags.has('offer_odalys')), () => {
        back.afterTollhouse();
        sceneAsked = audio.asked;
        nextWalk = back;
        go('walk');
      });
    }
  }
  if (scene === 'walk' && walk.fight && !tr && !walkFightOn) {
    // A chapter's fight, started from the street: the Smoothfaces past the lantern, the Sentries in the tower, the Hour-Keeper.
    walkFightOn = true;
    isleSync();
    belowSetup.foes = walk.fight.foes;
    belowSetup.lead = walk.fight.lead;
    belowSetup.level = walk.fight.level;
    belowSetup.ally = walk.fight.ally;
    belowSetup.names = walk.fight.names;
    // Who is aboard, each for what they count (and less whatever the walk says someone only half brings).
    const aboard = seaCompany(rosterNow()) - (walk.fight.company !== undefined ? rosterNow().length - walk.fight.company : 0);
    belowSetup.company = walk.fight.sea ? aboard : undefined;
    belowSetup.who = walk.fight.sea ? rosterNow().join('+') : undefined;
    belowSetup.place = walk.old?.name ?? islePlace()?.name;
    if (walk.fight.boss) {
      bossSetup.id = walk.fight.boss;
      bossSetup.back = 'walk';
      // An island of the sea stands at the sea's level, against whoever Sera has with her.
      bossSetup.level = walk.fight.sea ? walk.fight.level : undefined;
      bossSetup.company = walk.fight.sea ? aboard : undefined;
      bossSetup.who = walk.fight.sea ? rosterNow().join('+') : undefined;
      bossSetup.asking = !!walk.fight.asking;
      bossSetup.told = [...storyFlags].filter((f) => f === 'ilm:last');
      // An asking pays nothing. A boss of the sea pays by the level it stood at.
      if (walk.fight.asking) REWARD.boss = 0;
      else if (walk.fight.sea && walk.fight.level) REWARD.boss = Math.round(8 * (10 + 1.5 * walk.fight.level));
      // A chapter's boss on land pays nothing: not what the last one at sea paid, if another save has been loaded since.
      else REWARD.boss = 0;
      encounter = 'boss';
    } else encounter = walk.mode === 'tower' ? 'clock' : walk.mode === 'downs' ? 'downs' : walk.mode === 'salt' ? 'salt' : walk.mode === 'glass' ? 'glass' : walk.mode === 'quire' ? 'quire' : walk.mode === 'bell' ? 'bell' : walk.mode === 'old' ? 'old' : 'wake';
    // Marks by the level fought at, like the road's; an Old Place pays half again, for the grind it asks.
    if ((encounter === 'downs' || encounter === 'salt' || encounter === 'glass' || encounter === 'quire' || encounter === 'bell' || encounter === 'old') && walk.fight.level) {
      REWARD[encounter] = Math.round(walk.fight.foes.length * (10 + 1.5 * walk.fight.level) * (encounter === 'old' ? 1.5 : 1));
    }
    newBattle();
    // An Old Place keeps you: each of its fights begins where the last one left the company.
    if (encounter === 'old') applyRun(battle);
    // Out of the glass case in Quire, Sera fights the Censor as thin as it left her.
    if (walk.mode === 'quire' && walk.worn > 0) wornFromTheCase(walk.worn);
    go('battle');
  }
  if (scene === 'explore' && explore && !tr) {
    explore.update(still || overlay ? 0 : dt, overlay ? { left: false, right: false, up: false, down: false } : held);
    if (explore.battle) {
      belowSetup.foes = explore.battle.foes;
      belowSetup.ally = undefined;
      belowSetup.names = undefined;
      belowSetup.company = undefined;
      belowSetup.level = undefined;
      belowSetup.who = undefined;
      // Drowned, what is down there is the sea's, and is sized to who came down the rope.
      if (explore.state === 'drowned') {
        belowSetup.level = UNDER_LEVEL;
        belowSetup.company = rosterNow().length;
        belowSetup.who = rosterNow().join('+');
      }
      belowSetup.place = undefined;
      belowSetup.lead = explore.battle.lead;
      encounter = explore.battle.kind;
      explore.battle = null;
      newBattle();
      go('battle');
    } else if (explore.leaving) {
      explore.leaving = false;
      explore = null;
      // After the Flood the way out of Under-Vell is up the rope to the Quiet.
      go(storyFlags.has('ch15') ? 'journey' : 'map');
    } else if (explore.descend) {
      explore.descend = false;
      gallery = new Gallery('letting', explore.flags, false, storyFlags.has('ilm'), rosterNow());
      go('gallery');
    }
  }
  if (scene === 'journey' && !tr) journey.update(overlay ? 0 : dt, still);
  if (scene === 'journey' && !tr && !overlay && !still) {
    // On the way to where a click sent them: each step is a key, and does all that one does.
    const way = journey.onward(t);
    if (way) keys.push(way);
  }
  if (scene === 'dive' && dive && !tr) {
    const from = dive.depth;
    dive.update(still || overlay ? 0 : dt, held);
    hearDive(dive, from, still || overlay ? 0 : dt);
    if (dive.out) finishDive();
  }
  if (scene === 'gallery' && gallery && !tr) {
    gallery.update(still || overlay ? 0 : dt, overlay ? { left: false, right: false } : held);
    if (gallery.leaving) {
      gallery = null;
      go('explore');
    } else if (gallery.fight) {
      // One of the Kept, met where it stands: the fight is fought right here, against this part of the hall.
      const f = gallery.fight;
      gallery.fight = null;
      belowSetup.foes = f.foes;
      belowSetup.ally = undefined;
      belowSetup.names = undefined;
      belowSetup.company = undefined;
      belowSetup.level = undefined;
      belowSetup.place = undefined;
      belowSetup.lead = f.lead;
      battleHall = { id: f.id, x: gallery.x + 40 };
      encounter = 'under';
      newBattle();
      battle.place = `OLD LETHE · ${gallery.hall.name}`;
      go('battle');
    } else if (gallery.next && explore) {
      // A stair to another hall: the scene stays a gallery, so cross-fade by hand.
      const n = gallery.next;
      gallery.next = null;
      const flags = explore.flags;
      tr = { to: 'gallery', t: 0, swapped: false };
      nextHall = () => (gallery = new Gallery(n.id, flags, n.atEnd, storyFlags.has('ilm'), rosterNow()));
    }
  }

  if (scene === 'battle') {
    // Auto battle: a breath on each turn so the fight can be watched, then the plain player's choice.
    if (autoBattle.on && battle.awaiting && battle.active?.side === 'party' && !battle.outcome && !battle.runner && !overlay && !tr) {
      autoT += dt;
      if (autoT > 0.5) {
        autoT = 0;
        // If the plain choice cannot be made (a word cut from the menus), a blow always can.
        if (!battle.submit(plainTurn(battle, battle.active)) && !battle.submit({ kind: 'defend' })) battle.submit({ kind: 'attack', target: battle.living('foes')[0] });
        // Whatever menu was open under its hand is shut, as a turn chosen by the player shuts it.
        shutMenu();
      }
    } else autoT = 0;
    freshTurn();
    if (battle.outcome && !battle.runner) {
      if (!outcomeT && battle.outcome !== 'win') audio.sfx('lost');
      outcomeT += dt;
      // (Hesk's name takes as long to burn as it takes.)
      if (outcomeT > (burnt === battle ? 4.4 : 1.5)) {
        if (battle.outcome === 'win') commitWin();
        else {
          inv.light = lightBefore;
          battle.takeBack();
        }
        go(battle.outcome === 'win' ? 'results' : 'defeat');
      }
    }
  }

  if (scene === 'prologue') {
    const total = prologueLines().total;
    const before = Math.floor(reveal);
    reveal = Math.min(total, reveal + dt * 60);
    if (Math.floor(reveal) > before) audio.sfx('text');
  }
  if (scene === 'plate') {
    const before = Math.floor(plateReveal);
    plateReveal = Math.min(plateLines().total, plateReveal + dt * 60);
    if (Math.floor(plateReveal) > before) audio.sfx('text');
  }

  if (scene === 'battle' || scene === 'results' || scene === 'defeat') {
    battle.update(still || overlay ? 0 : dt);
  }
  lessonsDue();
  fx.update(still ? 0 : dt);
  weather.update(still ? 0 : dt);
  if (scene === 'map') mapTalkT += still ? 0 : dt;

  for (const ev of battle.fx) handleFx(ev);
  // (After a wave, what it laid on them waits until it has gone back down.)
  if (scene === 'battle' && !(t >= lately.surge && t - lately.surge < 1.3)) markSounds();
  battle.fx.length = 0;
}

/** What a press on the road or the water made happen: a step or the pole, a landing, a night's rest, the lantern covered while something goes by. */
function roadSound(was: number[], tired: boolean, said: string, landed: boolean, seen?: string): void {
  if (journey.x !== was[0] || journey.y !== was[1]) {
    if (journey.quiet) audio.sfx('pole');
    else audio.step(1);
  }
  if (landed) audio.sfx('landing');
  else if (tired && !Object.keys(inv.mana).length) audio.sfx('rest');
  if (journey.note !== said && journey.note.startsWith('Sera puts her coat')) {
    audio.sfx('cloth');
    audio.sfx('lampDown');
    if (seen) audio.sign(seen, true);
  }
}

function handleKey(k: string): void {
  switch (scene) {
    case 'shop':
      shopKey(k);
      break;
    case 'atlas':
      if (atlasKey(k) === 'leave') go(atlas.back as Scene);
      break;
    case 'dive':
      {
        const cut = dive?.cut ?? 0;
        const seen = !!dive?.seen;
        const read = !!dive?.reads;
        dive?.key(k);
        if (dive && dive.cut > cut) {
          audio.sfx('nameKept');
          if (dive.cut === 3) audio.scene('streetLit');
        }
        if (dive?.seen && !seen) audio.scene('bottom', dive.bottom);
        if (dive?.reads && !read) audio.scene('traceBelow');
      }
      break;
    case 'journey': {
      const was = [journey.x, journey.y];
      const tired = Object.keys(inv.mana).length > 0;
      const said = journey.note;
      // What is coming up toward the lantern, and the place being looked at, before this key and after it.
      const coming = journey.trouble?.foes[0];
      const shown = journey.showing;
      const line = journey.mode === 'memory' ? journey.lineAt : -1;
      const out = journey.key(k);
      // The cradle: as it says so, it is heard.
      if (line >= 0 && journey.lineAt > line && waterHere() === 'unsung' && journey.lineAt === (WATERS.unsung.find?.lines.length ?? 0) - 1) audio.scene('fiveNotes');
      roadSound(was, tired, said, out?.kind === 'land', coming);
      if (!coming && journey.trouble) audio.sign(journey.trouble.foes[0]);
      // Every step is kept: whatever comes next (a fight, a chapter, the codex), a closed tab loses none of the road.
      if (journey.x !== was[0] || journey.y !== was[1]) autosave();
      // Crossing into another country changes the music.
      audio.music(roadMusic());
      // Stepping onto an Old Place goes in (it asks first, if the company is far below it).
      // (Before the Flood: under the sea there is no walking into one.)
      const op = !storyFlags.has('ch15') && !out && (journey.x !== was[0] || journey.y !== was[1]) ? oldPlaceAt(journey.x, journey.y, PLACES) : undefined;
      if (op) {
        startOldPlace(op);
        break;
      }
      // Chapter 9 begins when the company first comes up onto the Downs, at the Kilnhold.
      if (!out && storyFlags.has('ch8') && !storyFlags.has('ch9') && journey.x === PLACES.kilnhold.x && journey.y === PLACES.kilnhold.y) {
        startDowns();
        break;
      }
      // Chapter 13 begins when the company first comes up into the Bellwold.
      // A save from between the acts: the next step is the shoal.
      if (!out && storyFlags.has('ch14') && !storyFlags.has('ch15')) {
        startShoal();
        break;
      }
      if (!out && storyFlags.has('ch13') && !storyFlags.has('ch14') && journey.x === PLACES.everbell.x && journey.y === PLACES.everbell.y) {
        startBreaking();
        break;
      }
      if (!out && storyFlags.has('ch12') && !storyFlags.has('ch13') && journey.x === PLACES.bellwold.x && journey.y === PLACES.bellwold.y) {
        startBellwold();
        break;
      }
      // Chapter 12 begins when the company first comes into Quire.
      if (!out && storyFlags.has('ch11') && !storyFlags.has('ch12') && journey.x === PLACES.quire.x && journey.y === PLACES.quire.y) {
        startQuire();
        break;
      }
      // Chapter 11 begins when the company first comes up into the Glass Orchard.
      if (!out && storyFlags.has('ch10') && !storyFlags.has('ch11') && journey.x === PLACES.orchard.x && journey.y === PLACES.orchard.y) {
        startGlassOrchard();
        break;
      }
      // Chapter 10 begins when the company first comes down to Saltmere.
      if (!out && storyFlags.has('ch9') && !storyFlags.has('ch10') && journey.x === PLACES.saltmere.x && journey.y === PLACES.saltmere.y) {
        startSaltmere();
        break;
      }
      if (journey.showing && !shown) audio.scene('sight', SIGHTS_HEARD.indexOf(journey.showing));
      if (out?.kind === 'leave') {
        overlay = { kind: 'pause', sel: 0 };
        audio.sfx('packDown');
      }
      else if (out?.kind === 'shop') openShop(out.keeper, 'journey');
      else if (out?.kind === 'dive') startDive();
      else if (out?.kind === 'land' && out.isle === 'reef') startReef();
      else if (out?.kind === 'land' && out.isle === 'shards') startShards();
      else if (out?.kind === 'land' && out.isle === 'saltmere') startClear();
      else if (out?.kind === 'land' && out.isle === 'still') startStill();
      else if (out?.kind === 'land' && out.isle === 'choir') startChoir();
      else if (out?.kind === 'land' && out.isle === 'inksea') startInkSea();
      else if (out?.kind === 'land' && out.isle === 'first') startFirstName();
      else if (out?.kind === 'land' && out.isle === 'edge') startEdge();
      else if (out?.kind === 'land' && out.isle === 'shoal') plantSeedling('seed:shoal');
      else if (out?.kind === 'land' && out.isle === 'tollhouse' && !(storyFlags.has('tamsin:jar') && !storyFlags.has('tamsin:name')) && !(storyFlags.has('reg:linnet') && !storyFlags.has('reg:benedek'))) plantSeedling('seed:toll');
      else if (out?.kind === 'land' && out.isle === 'tollhouse' && !(storyFlags.has('tamsin:jar') && !storyFlags.has('tamsin:name'))) {
        // Chapter 17: the back wall.
        playScene(tollhouseBenedek(rosterNow().filter((k) => k !== 'sera')), () => {
          storyFlags.add('reg:benedek');
          journey.mode = 'map';
          journey.note = 'A page of salt, in the water’s own hand. The Registry is east of here, under its glass.';
          go('journey');
        });
      } else if (out?.kind === 'land' && out.isle === 'tollhouse') {
        playScene(tollhouseLedger(rosterNow().filter((k) => k !== 'sera')), () => {
          storyFlags.add('tamsin:name');
          journey.mode = 'map';
          journey.note = 'Posy. Sera says it over to herself, going out through the stilts, so as to have it ready for Tamsin.';
          go('journey');
        });
      } else if (out?.kind === 'land') (storyFlags.has('ch16') ? startKilnAfter : startKilnIsland)();
      else if (out?.kind === 'boss') {
        bossSetup.id = out.id; bossSetup.level = undefined; bossSetup.company = undefined; bossSetup.asking = false; bossSetup.who = undefined; bossSetup.told = undefined;
        bossSetup.back = 'road';
        REWARD.boss = 0;
        encounter = 'boss';
        newBattle();
        go('battle');
      }
      else if (out?.kind === 'find') foundInWater(out.water);
      else if (out?.kind === 'fight') {
        roadSetup.foes = out.foes;
        roadSetup.lead = out.lead;
        roadSetup.place = out.place;
        roadSetup.names = out.names;
        roadSetup.level = out.level;
        // At sea, what comes up is sized to who is aboard, and the outer waters teach twice as much.
        const water = out.water ? WATERS[out.water] : undefined;
        roadSetup.company = water ? rosterNow().length : undefined;
        roadSetup.who = water ? rosterNow().join('+') : undefined;
        roadSetup.pay = water?.outer ? OUTER_PAY : undefined;
        // What a fight on the road is worth: more, further from home; and at sea, the deeper the more.
        REWARD.road = out.foes.reduce((a, id) => a + (water ? 12 + Math.round(water.level * 0.7) : 14 * (KIN[id]?.tier ?? 1)), 0);
        encounter = 'road';
        newBattle();
        go('battle');
      }
      break;
    }
    case 'title': {
      const opts = titleOptions();
      if (k === 'up' || k === 'left') titleSel = (titleSel + opts.length - 1) % opts.length;
      if (k === 'down' || k === 'right') titleSel = (titleSel + 1) % opts.length;
      if (k === 'confirm') titleConfirm();
      break;
    }
    case 'gallery':
      if (!gallery) break;
      if (k === 'cancel' && !gallery.busy) {
        overlay = { kind: 'pause', sel: 0 };
        audio.sfx('packDown');
        break;
      }
      gallery.key(k);
      break;
    case 'explore':
      if (!explore) break;
      if (k === 'cancel' && !explore.busy && !explore.ledgerOpen) {
        overlay = { kind: 'pause', sel: 0 };
        audio.sfx('packDown');
        break;
      }
      explore.key(k);
      break;
    case 'walk':
      if (k === 'cancel' && !walk.busy) {
        overlay = { kind: 'pause', sel: 0 };
        audio.sfx('packDown');
        break;
      }
      walk.key(k);
      break;
    case 'prologue':
      if (k === 'confirm') {
        const total = prologueLines().total;
        if (reveal < total) reveal = total;
        else if (prologueIdx < PROLOGUE.length - 1) {
          prologueIdx += 1;
          reveal = 0;
        } else startChapterOne();
      }
      if (k === 'cancel') startChapterOne();
      break;
    case 'map': {
      const open = DISTRICTS.map((d, i) => (districtState(d.id) === 'locked' ? -1 : i)).filter((i) => i >= 0);
      const at = Math.max(0, open.indexOf(mapSel));
      if (k === 'left' || k === 'up') mapSel = open[(at + open.length - 1) % open.length];
      if (k === 'right' || k === 'down') mapSel = open[(at + 1) % open.length];
      if (k === 'confirm') {
        const d = DISTRICTS[mapSel];
        if (districtState(d.id) === 'locked') break;
        if (districtState(d.id) === 'lit' && (d.id === 'court' || d.id === 'clock')) {
          audio.sfx('deny');
          toast(d.id === 'court' ? 'The Court is lit. There is nothing left to read there tonight.' : 'The tower keeps the hour again.');
          break;
        }
        if (d.id === 'oil' && districtState('oil') === 'lit') {
          startUnder('dry');
          break;
        }
        openPlate(d.id === 'court' ? 'court' : 'district', d.id);
      }
      if (k === 'cancel') {
        overlay = { kind: 'pause', sel: 0 };
        audio.sfx('packDown');
      }
      break;
    }
    case 'plate':
      if (k === 'confirm') {
        const total = plateLines().total;
        if (plateReveal < total) {
          plateReveal = total;
          break;
        }
        if (plate === 'district' && plateId === 'clock') {
          startTower();
        } else if (plate === 'court') {
          // Chapter 6: Vespera speaks to each of them first, and asks for nothing yet. Then the bells.
          playScene(courtOffers(!storyFlags.has('offer_odalys')), () => {
            encounter = 'court';
            newBattle();
            go('battle');
          });
        } else if (plate === 'district') {
          encounter = plateId;
          newBattle();
          go('battle');
        } else if (plate === 'rowEnd' || plate === 'oilEnd') {
          go('map');
        } else if (plate === 'act3End') {
          go('journey');
        } else if (plate === 'release' || plate === 'hold' || plate === 'bloom') {
          // Credits: after Release, silence and then a lullaby; after Hold, the same loop, until the player leaves it;
          // after Bloom, nothing. The hymn has been sung, and nothing goes after it.
          creditsOf = plate;
          creditsT = plate === 'release' ? t : -1;
          openPlate('credits', 'court');
        } else if (plate === 'credits') {
          go('title');
        } else if (plate === 'act2End') {
          startShoal();
        } else {
          // Act I ends on the river; Act II begins where Pell ties up.
          startReedways();
        }
      }
      if (k === 'cancel' && (plate === 'district' || plate === 'court' || plate === 'rowEnd' || plate === 'oilEnd')) go('map');
      break;
    case 'codex':
      if (k === 'cancel') {
        if (codexPrev === 'walk') keepWalk = true;
        go(codexPrev);
      }
      if (k === 'left') {
        codexTab = (codexTab + CODEX_TABS.length - 1) % CODEX_TABS.length;
        codexIdx = Math.min(codexIdx, tabLength() - 1);
      }
      if (k === 'right') {
        codexTab = (codexTab + 1) % CODEX_TABS.length;
        codexIdx = Math.min(codexIdx, tabLength() - 1);
      }
      if (k === 'up') codexIdx = Math.max(0, codexIdx - 1);
      if (k === 'down') codexIdx = Math.min(tabLength() - 1, codexIdx + 1);
      if (k === 'confirm' && codexTab === 3) rehearse(BOSS_ORDER[codexIdx].id);
      if (k === 'confirm' && codexTab === 4) playSoundTest(codexIdx);
      break;
    case 'results':
      if (k === 'up' || k === 'down') optSel = (optSel + 1) % 2;
      if (rehearsing && (k === 'cancel' || k === 'confirm')) {
        endRehearsal();
        go('codex');
        break;
      }
      if (fromWalk() && (k === 'cancel' || (k === 'confirm' && optSel === 0))) {
        walkFightOn = false;
        if (battle.encounter === 'old') keepRun(battle);
        // What was read off a foe that wears names, for the walk to answer.
        for (const id of battle.readOff) walk.flags.add(`read:${id}`);
        walk.afterFight();
        keepWalk = true;
        go('walk');
        break;
      }
      if (battle.encounter === 'boss' && !fromWalk() && (k === 'cancel' || (k === 'confirm' && optSel === 0))) {
        storyFlags.add(`boss:${bossSetup.id}`);
        journey.afterBoss(bossSetup.id, true);
        go('journey');
        break;
      }
      if (battle.encounter === 'road' && (k === 'cancel' || (k === 'confirm' && optSel === 0))) {
        journey.afterFight(true);
        go('journey');
        break;
      }
      if (k === 'cancel') {
        if (backToHall(true)) break;
        if (below()) {
          if (explore) explore.oil = battle.oil;
          explore?.afterBattle(battle.encounter as 'under' | 'guild');
          go('explore');
          break;
        }
        afterStreetWin();
        break;
      }
      if (k === 'confirm') {
        if (optSel === 1) {
          openCodex();
          break;
        }
        if (backToHall(true)) break;
        if (below()) {
          if (explore) explore.oil = battle.oil;
          explore?.afterBattle(battle.encounter as 'under' | 'guild');
          go('explore');
          break;
        }
        afterStreetWin();
      }
      break;
    case 'defeat':
      if (k === 'up' || k === 'down') optSel = (optSel + 1) % 2;
      if (rehearsing && (k === 'cancel' || (k === 'confirm' && optSel === 1))) {
        endRehearsal();
        go('codex');
        break;
      }
      if (battle.encounter === 'boss' && !rehearsing && bossSetup.back === 'road' && (k === 'cancel' || (k === 'confirm' && optSel === 1))) {
        journey.afterBoss(bossSetup.id, false);
        go('journey');
        break;
      }
      if (battle.encounter === 'old' && fromWalk() && (k === 'cancel' || (k === 'confirm' && optSel === 1))) {
        // Out of an Old Place, beaten: they come to on the road outside, rested, and it waits for them.
        inv.mana = {};
        walkFightOn = false;
        walk.leaveOld();
        break;
      }
      if (fromWalk() && k === 'confirm' && optSel === 1) {
        // Nobody is ever shut in with a fight they cannot win. The First Name was asleep, and can be left so; from
        // any other, the way out is the title, and the chapter from its beginning.
        walkFightOn = false;
        if (bossSetup.id === 'firstname' && battle.encounter === 'boss') {
          inv.mana = {};
          walk.leaveOld();
        } else go('title');
        break;
      }
      if (fromWalk() && (k === 'cancel' || k === 'confirm')) {
        // A chapter's fight has nowhere to retreat to: the lantern steadies, and they stand again. In an Old
        // Place, trying again is the same fight as they came to it, not a rested one.
        standAgain();
        break;
      }
      if (battle.encounter === 'road' && (k === 'cancel' || (k === 'confirm' && optSel === 1))) {
        // They come to at the last place they knew, rested.
        inv.mana = {};
        journey.afterFight(false);
        go('journey');
        break;
      }
      if (k === 'cancel') {
        if (backToHall(false)) break;
        if (below() && explore) {
          explore.retreat();
          go('explore');
          break;
        }
        go('map');
        break;
      }
      if (k === 'confirm') {
        if (optSel === 0) tryAgain();
        else if (backToHall(false)) {
          // Back up the hall, rested.
        } else if (below() && explore) {
          explore.retreat();
          go('explore');
        } else go('map');
      }
      if (k === 'retry') {
        if (fromWalk()) standAgain();
        else tryAgain();
      }
      break;
    case 'battle':
      handleBattleKey(k);
      break;
  }
}

// ------------------------------------------------------------------ title menu, pause, save and load

function titleOptions(): string[] {
  return latestSlot() >= 0 ? ['CONTINUE', 'NEW GAME', 'LOAD'] : ['NEW GAME'];
}

function titleConfirm(): void {
  const opts = titleOptions();
  const pick = opts[Math.min(titleSel, opts.length - 1)];
  audio.sfx('confirm');
  if (pick === 'CONTINUE') loadSlot(latestSlot());
  else if (pick === 'LOAD') overlay = { kind: 'slots', mode: 'load', sel: Math.max(0, latestSlot()), back: 'title' };
  else if (lastRoadKept()) beginAnew();
  else overlay = { kind: 'begin', sel: 0 };
}

function beginAnew(): void {
  visiting = false;
  restoreWalk = null;
  go('walk');
}

/**
 * A new game writes over the game's own save. Whoever has only that one keeps it: it is copied into an empty slot.
 * False if there is none, and beginning would lose it.
 */
function lastRoadKept(): boolean {
  const auto = readSlot(AUTO);
  if (!auto) return true;
  const slots = Array.from({ length: SLOTS }, (_, i) => readSlot(i));
  if (slots.some((d) => d && d.when >= auto.when && auto.story.every((f) => d.story.includes(f)))) return true;
  const empty = slots.findIndex((d) => !d);
  if (empty < 0 || !writeSlot(empty, auto)) return false;
  toast(`Your last game is kept in slot ${empty + 1}.`);
  return true;
}

/** The menu in which TITLE has been asked for once already. */
let leaving: unknown = null;
function pauseOptions(): Array<{ label: string; ok: boolean }> {
  return [
    { label: 'RESUME', ok: true },
    ...(scene === 'map' ? [{ label: "NAN TOLLY'S STALL", ok: true }] : []),
    // Vell is under the sea after the Flood: there is no map of it to go back to.
    ...(scene === 'journey' && !storyFlags.has('ch15') ? [{ label: 'MAP OF VELL', ok: true }] : []),
    { label: 'SAVE', ok: canSaveHere() },
    { label: 'LOAD', ok: true },
    { label: audio.muted ? 'SOUND: OFF' : 'SOUND: ON', ok: true },
    { label: 'HOW TO PLAY', ok: true },
    { label: tips.on ? 'TIPS: ON' : 'TIPS: OFF', ok: true },
    { label: 'TITLE', ok: true },
  ];
}

function overlayKey(k: string): void {
  if (!overlay) return;
  if (overlay.kind === 'lesson') {
    // A moment's grace, so a key already on its way (a guard, a confirm) does not close it unread.
    // (Held still, the clock it is counted by is not going.)
    if ((k === 'confirm' || k === 'cancel' || k === 'auto') && (still || t - overlay.at > 0.35)) {
      tips.done(overlay.id);
      overlay = null;
      cardClosedAt = t;
      // Auto asked for over a card: the card goes, and Auto does what was asked.
      if (k === 'auto' && scene === 'battle') {
        const on = autoBattle.toggle();
        audio.sfx(on ? 'confirm' : 'back');
        autoT = 0;
      }
    }
    return;
  }
  if (overlay.kind === 'pause') {
    const opts = pauseOptions();
    if (k === 'up') overlay.sel = (overlay.sel + opts.length - 1) % opts.length;
    if (k === 'down') overlay.sel = (overlay.sel + 1) % opts.length;
    if (k === 'up' || k === 'down') audio.sfx('move');
    if (k === 'cancel') {
      overlay = null;
      audio.sfx('packUp');
      return;
    }
    if (k !== 'confirm') return;
    const pick = opts[overlay.sel];
    if (!pick.ok) {
      audio.sfx('deny');
      toast(scene === 'explore' ? 'Beside a lit lamp you can save.' : 'Not in the middle of a chapter. You can save on the road and on the map.');
      return;
    }
    audio.sfx(pick.label === 'RESUME' ? 'packUp' : 'confirm');
    if (pick.label === 'RESUME') overlay = null;
    else if (pick.label.startsWith('NAN')) {
      overlay = null;
      openShop();
    }
    else if (pick.label === 'MAP OF VELL') {
      overlay = null;
      go('map');
    }
    else if (pick.label === 'SAVE') overlay = { kind: 'slots', mode: 'save', sel: latestSlot() >= 0 && latestSlot() < SLOTS ? latestSlot() : 0, back: 'pause' };
    else if (pick.label === 'LOAD') overlay = { kind: 'slots', mode: 'load', sel: Math.max(0, latestSlot()), back: 'pause' };
    else if (pick.label.startsWith('SOUND')) audio.toggleMute();
    else if (pick.label === 'HOW TO PLAY') {
      overlay = null;
      openCodex();
      codexTab = GUIDE_TAB;
      codexIdx = 0;
    } else if (pick.label.startsWith('TIPS')) toast(tips.toggle() ? 'Tips will show the first time each thing comes up.' : 'No more tips. The guide is in the codex (C).');
    else {
      // Leaving the middle of a chapter loses it: said first, and done if they ask again.
      if (!canSaveHere() && !visiting && leaving !== overlay) {
        leaving = overlay;
        toast(scene === 'explore' ? 'What was done down here since the last save will be lost. TITLE again to leave.' : 'This chapter will start again from its beginning. TITLE again to leave.');
        return;
      }
      overlay = null;
      // Put away mid-road, as when the page is: CONTINUE goes back to where the company stood.
      if (canSaveHere()) autosave();
      go('title');
    }
    return;
  }
  if (overlay.kind === 'begin') {
    if (k === 'up' || k === 'down') {
      overlay.sel = 1 - overlay.sel;
      audio.sfx('move');
    }
    if (k !== 'confirm' && k !== 'cancel') return;
    const anew = k === 'confirm' && overlay.sel === 1;
    overlay = null;
    audio.sfx(anew ? 'confirm' : 'back');
    if (anew) beginAnew();
    return;
  }
  // Loading can also take the game's own save; saving can't write over it.
  const rows = overlay.mode === 'load' ? SLOTS + 1 : SLOTS;
  if (k === 'up') overlay.sel = (overlay.sel + rows - 1) % rows;
  if (k === 'down') overlay.sel = (overlay.sel + 1) % rows;
  if (k === 'up' || k === 'down') audio.sfx('move');
  if (k === 'cancel') {
    overlay = overlay.back === 'pause' ? { kind: 'pause', sel: 0 } : null;
    audio.sfx('back');
    return;
  }
  if (k !== 'confirm') return;
  if (overlay.mode === 'save') {
    const ok = writeSlot(overlay.sel, currentSave());
    audio.sfx(ok ? 'save' : 'deny');
    toast(ok ? `Saved to slot ${overlay.sel + 1}.` : 'This browser would not keep the save.');
    if (ok) overlay = null;
  } else {
    if (!readSlot(overlay.sel)) {
      audio.sfx('deny');
      return;
    }
    loadSlot(overlay.sel);
  }
}

/** The game's own save as this page last read or wrote it: another tab may have played on since. */
let autoKnown = peekSlot(AUTO)?.when ?? 0;
let toldUnkept = false;
/** Whether the company stands where it could be saved by hand. */
const canSaveHere = (): boolean => scene === 'map' || scene === 'journey' || (scene === 'walk' && walk.canSave) || (scene === 'explore' && !!explore?.canSave);
/** The game's own save, written quietly; never over a player's slot, nor (put away) over what a newer tab has kept. */
function autosave(putAway = false): void {
  if (visiting) return;
  if (!storyFlags.size && !saved.size && scene !== 'walk' && scene !== 'explore') return;
  if (putAway && (peekSlot(AUTO)?.when ?? 0) > autoKnown) return;
  const d = currentSave();
  if (writeSlot(AUTO, d)) autoKnown = d.when;
  else if (!toldUnkept) {
    // Said once: they would otherwise play on believing the road is kept.
    toldUnkept = true;
    toast('This browser would not keep the save.');
  }
}

// Put away mid-road (a phone locked, a tab closed): keep where the company stood.
document.addEventListener('visibilitychange', () => {
  if (document.hidden && canSaveHere()) autosave(true);
});

function currentSave(): SaveData {
  const base = { v: 1 as const, when: Date.now(), saved: [...saved], story: [...storyFlags], inv: JSON.parse(JSON.stringify(inv)), ledger: ledgerSnapshot(), journey: journey.snapshot(), underSeen: underSeen() };
  // Between the acts: Act I's end is loaded back onto its page (loadSlot), the others onto the road.
  const end = scene === 'plate' ? nextPlate?.kind ?? plate : null;
  if (end === 'actEnd') return { ...base, chapter: 'act1', place: 'ON THE RIVER, LEAVING VELL' };
  if (scene === 'journey' || end === 'act2End' || end === 'act3End') return { ...base, chapter: 'act1', place: `ON THE ROAD · ${journey.cell.name.toUpperCase()}`, onRoad: true };
  if (scene === 'explore' && explore) return { ...base, chapter: 'act1', place: explore.placeName, explore: explore.snapshot() };
  if (scene === 'walk') return { ...base, chapter: 'prologue', place: walk.placeName, walk: walk.snapshot() };
  return { ...base, chapter: 'act1', place: 'THE MAP OF VELL' };
}

function loadSlot(slot: number): void {
  const d = readSlot(slot);
  if (!d) return;
  visiting = false;
  overlay = null;
  saved.clear();
  for (const id of d.saved) saved.add(id);
  storyFlags = new Set(d.story);
  setInventory(d.inv);
  restoreLedger(d.ledger);
  journey = d.journey ? Journey.restore(d.journey as JourneySnap) : new Journey();
  restoreUnderSeen(d.underSeen);
  explore = null;
  gallery = null;
  mapSel = 0;
  cinderRoundAt = -Infinity;
  audio.sfx('load');
  if (d.chapter === 'prologue' && d.walk) {
    restoreWalk = d.walk;
    go('walk');
  } else if (d.explore) {
    explore = Explore.restore(d.explore, storyFlags);
    explore.company = companyNames();
    go('explore');
  } else if (d.onRoad) go('journey');
  // Act I is over and Act II not begun: its last page, which leads on.
  else if (saved.has('court') && storyFlags.has('ilm') && !storyFlags.has('ch8')) openPlate('actEnd', 'court');
  else go('map');
}

function drawOverlay(): void {
  if (!overlay) return;
  // What is under it cannot be clicked.
  clearHits();
  const over = overlay;
  if (overlay.kind === 'lesson') {
    drawLesson(overlay);
    return;
  }
  // Dim the page beneath to a dark print of itself.
  const from = litField === ROWS ? 0 : 3;
  for (let i = 0; i < COLS * ROWS; i++) {
    // (A lit scene under the page is turned down instead: its cells stay clear.)
    const row = Math.floor(i / COLS);
    if (row >= from && row < litField && screen.bg[i] === NO_BG) {
      screen.g[i] = 0;
      continue;
    }
    screen.bg[i] = INK.ink;
    screen.fg[i] = INK.panel;
  }
  if (overlay.kind === 'pause') {
    screen.window(58, 11, 44, 32, 'PAUSED');
    const pauseSel = overlay.sel;
    pauseOptions().forEach((o, i) => {
      const y = 15 + i * 3;
      const on = i === pauseSel;
      rowHit(59, y - 1.4, 101, y + 1.6, on, () => ((over as { sel: number }).sel = i));
      if (on) {
        screen.fill(61, y - 1, 38, 2, INK.ink);
        screen.set(60, y, Math.sin(t * 7) > -0.4 ? '>' : ' ', INK.gold);
      }
      screen.text(63, y, o.label, !o.ok ? INK.dust : on ? INK.paper : INK.slate);
    });
    hints(screen, 61, 40, 'Z  choose     X  back', INK.dust);
    return;
  }
  if (overlay.kind === 'begin') {
    screen.window(38, 16, 84, 21, 'THE LAST ROAD');
    screen.paragraph(42, 19, 76, 'Your last game is only in the AUTO save, and every slot is full. Begin again, and the next AUTO save writes over it.', INK.slate, 3);
    const auto = peekSlot(AUTO);
    if (auto) screen.paragraph(42, 23, 76, slotLabel(auto).replace(/ {2,}/g, '   '), INK.brass, 2);
    const beginSel = overlay.sel;
    ['Not yet', 'Begin again, and let it go'].forEach((label, i) => {
      const y = 27 + i * 3;
      rowHit(40, y - 1.4, 82, y + 1.6, i === beginSel, () => ((over as { sel: number }).sel = i));
      if (i === beginSel) {
        screen.fill(41, y - 1, 40, 2, INK.ink);
        screen.set(40, y, Math.sin(t * 7) > -0.4 ? '>' : ' ', INK.gold);
      }
      screen.text(43, y, label, i === beginSel ? INK.paper : INK.slate);
    });
    hints(screen, 42, 34, 'Z  choose     X  back', INK.dust);
    return;
  }
  const title = overlay.mode === 'save' ? 'SAVE' : 'LOAD';
  screen.window(18, 14, 124, 26, title);
  screen.text(22, 17, overlay.mode === 'save' ? 'Choose a slot to save into. Saves are kept in this browser.' : 'Choose a save to load.', INK.slate);
  const rows = overlay.mode === 'load' ? SLOTS + 1 : SLOTS;
  for (let i = 0; i < rows; i++) {
    const y = 21 + i * 4;
    const on = i === overlay.sel;
    rowHit(20, y - 1.5, 140, y + 2.5, on, () => ((over as { sel: number }).sel = i));
    const d = peekSlot(i);
    if (on) {
      screen.fill(21, y - 1, 118, 3, INK.ink);
      screen.set(20, y, Math.sin(t * 7) > -0.4 ? '>' : ' ', INK.gold);
    }
    screen.text(23, y, i === AUTO ? 'AUTO' : `SLOT ${i + 1}`, on ? INK.gold : INK.brass);
    screen.text(33, y, slotLabel(d), d ? (on ? INK.paper : INK.ink) : on ? INK.lilac : INK.dust);
  }
  hints(screen, 22, 37, 'Z  choose     X  back', INK.dust);
}

function tabLength(): number {
  return codexTab === 0 ? CODEX_HEROES.length : codexTab === 1 ? CREATURE_IDS.length : codexTab === 3 ? BOSS_ORDER.length : codexTab === 4 ? SOUND_TEST.length : codexTab === GUIDE_TAB ? guide().length : codexTab === TESTIMONY_TAB ? TELLINGS.length : codexTab === BOOK_TAB ? BOOK_ORDER.length : 1;
}

/** Someone's turn has just come: the menu starts from the top. (Asked by the keys too, so one pressed in the very frame counts.) */
function freshTurn(): void {
  if (battle.awaiting && !wasAwaiting) {
    menu = 'command';
    sel = 0;
    pendingSkill = null;
    pendingItem = null;
  }
  wasAwaiting = battle.awaiting;
}
let askedOut = -9;
function handleBattleKey(k: string): void {
  freshTurn();
  if (k === 'auto') {
    // One click: the company fights on its own, or the player takes it back.
    const on = autoBattle.toggle();
    audio.sfx(on ? 'confirm' : 'back');
    autoT = 0;
    if (on) {
      menu = 'command';
      sel = 0;
    }
    return;
  }
  // A foe is coming: Z (or space) in the last moment before it lands is a guard that turns it.
  if (k === 'confirm' && battle.tell && battle.runner && battle.active?.side === 'foes') {
    const how = battle.parry();
    if (how === 'good') {
      parryNote = { text: 'GUARD!', at: t, ink: INK.gold };
      if (!audio.state('guard', true, 112)) audio.sfx('guard');
    } else if (how === 'early') {
      parryNote = { text: 'too soon', at: t, ink: INK.dust };
      audio.sfx('early');
    }
    return;
  }
  if (!battle.awaiting || battle.runner || !battle.active) return;
  const actor = battle.active;

  // A rehearsal is only a rehearsal, and can be put down.
  if (rehearsing && menu === 'command' && k === 'cancel') {
    if (t - askedOut < 4) {
      endRehearsal();
      go('codex');
    } else {
      askedOut = t;
      toast(isTouch() ? 'X again to put the rehearsal down.' : 'Esc again to put the rehearsal down.');
    }
    return;
  }

  if (menu === 'partner') {
    const mates = partners();
    const n = mates.length + 1;
    if (k === 'up') sel = (sel + n - 1) % n;
    if (k === 'down') sel = (sel + 1) % n;
    if (k === 'cancel' || (k === 'confirm' && sel >= mates.length)) {
      menu = 'command';
      sel = 5;
      return;
    }
    if (k === 'confirm') {
      pendingPartner = mates[sel];
      menu = 'goal';
      sel = 0;
    }
    return;
  }

  if (menu === 'goal') {
    const n = GOALS.length + 1;
    if (k === 'up') sel = (sel + n - 1) % n;
    if (k === 'down') sel = (sel + 1) % n;
    if (k === 'cancel' || (k === 'confirm' && sel >= GOALS.length)) {
      menu = 'partner';
      sel = 0;
      return;
    }
    if (k === 'confirm' && pendingPartner) {
      const goal = GOALS[sel];
      if (!battle.canTeam(actor, pendingPartner, goal)) return;
      const gifts = [actor.def.id, pendingPartner.def.id];
      const spreads = gifts.includes('odalys') || gifts.includes('ilm');
      if (goal === 'break' && !spreads) {
        pendingGoal = goal;
        pendingSkill = null;
        pendingItem = null;
        pendingName = null;
        targetSide = 'foes';
        targetIdx = 0;
        menu = 'target';
        return;
      }
      submit({ kind: 'team', partner: pendingPartner, goal, target: null });
    }
    return;
  }

  if (menu === 'names') {
    const names = battle.namesToSay();
    const n = names.length + 1;
    if (k === 'up') sel = (sel + n - 1) % n;
    if (k === 'down') sel = (sel + 1) % n;
    if (k === 'cancel' || (k === 'confirm' && sel >= names.length)) {
      menu = 'command';
      sel = 6;
      return;
    }
    if (k === 'confirm') {
      pendingName = names[sel];
      menu = 'nameHow';
      sel = 0;
    }
    return;
  }

  if (menu === 'nameHow') {
    if (k === 'up' || k === 'down') sel = (sel + 1) % 3;
    if (k === 'cancel' || (k === 'confirm' && sel === 2)) {
      menu = 'names';
      sel = 0;
      return;
    }
    if (k === 'confirm' && pendingName) {
      if (sel === 0) {
        pendingSkill = null;
        pendingItem = null;
        pendingGoal = null;
        targetSide = 'foes';
        targetIdx = 0;
        menu = 'target';
      } else if (battle.canBurn(pendingName)) submit({ kind: 'name', id: pendingName, target: null });
    }
    return;
  }

  if (menu === 'lantern') {
    if (k === 'up') sel = (sel + 3) % 4;
    if (k === 'down') sel = (sel + 1) % 4;
    if (k === 'cancel' || (k === 'confirm' && sel === 3)) {
      menu = 'command';
      sel = 7;
      return;
    }
    if (k === 'confirm') {
      // Her own hand on it is heard as she does it, and not a second time when it takes (markSounds).
      audio.sfx((['lampUp', 'lampDown', 'lampFeed'] as const)[sel]);
      lampAsked = t;
      submit({ kind: 'lantern', op: (['up', 'down', 'feed'] as const)[sel] });
    }
    return;
  }

  if (menu === 'target') {
    if (k === 'cancel') {
      menu = pendingSkill ? 'skill' : pendingItem ? 'item' : pendingGoal ? 'goal' : pendingName ? 'nameHow' : 'command';
      if (menu !== 'goal') pendingGoal = null;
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
      else if (pendingGoal && pendingPartner) submit({ kind: 'team', partner: pendingPartner, goal: pendingGoal, target });
      else if (pendingName) submit({ kind: 'name', id: pendingName, target });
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

  const commands = ['attack', 'skill', 'item', 'defend', 'switch', 'together', 'name', 'lantern'];
  if (k === 'up') sel = (sel + commands.length - 1) % commands.length;
  if (k === 'down') sel = (sel + 1) % commands.length;
  if (k === 'confirm') {
    const cmd = commands[sel];
    if (battle.erased.has(cmd)) {
      audio.sfx('deny');
      return;
    }
    if (cmd === 'attack') {
      pendingSkill = null;
      pendingItem = null;
      pendingPartner = null;
      pendingGoal = null;
      pendingName = null;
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
    if (cmd === 'together') {
      if (!partners().length) return;
      menu = 'partner';
      sel = 0;
    }
    if (cmd === 'name') {
      if (!battle.namesToSay().length) return;
      menu = 'names';
      sel = 0;
    }
    if (cmd === 'lantern') {
      menu = 'lantern';
      sel = 0;
    }
  }
}

/** Who the acting fighter could act together with: the others in the fight, standing. */
function partners(): Unit[] {
  const a = battle.active;
  return a ? battle.party.filter((u) => u !== a && u.hp > 0) : [];
}

function submit(action: Action): void {
  if (battle.submit(action)) shutMenu();
}

/** Back to the first list of commands, with nothing half chosen. */
function shutMenu(): void {
  pendingSkill = null;
  pendingItem = null;
  pendingPartner = null;
  pendingGoal = null;
  pendingName = null;
  menu = 'command';
  sel = 0;
}

// ------------------------------------------------------------------ fx

/** A foe's cell mask is built string by string: built once per foe, not several times a frame. */
const foeSprites = new Map<string, Sprite>();
function spriteFor(u: Unit): Sprite {
  if (u.side === 'party') return heroArt(u.def.sprite as HeroKey);
  const key = u.def.sprite as string;
  let a = foeSprites.get(key);
  if (!a) foeSprites.set(key, (a = foeArt(key as 'sentry' | 'warden' | 'vespera1' | 'vespera2' | 'echo' | 'wickman')));
  return a;
}

function bounds(u: Unit): { x: number; y: number; w: number; h: number } {
  const a = spriteFor(u);
  return { x: u.x, y: u.y, w: a.w, h: a.h };
}

/**
 * What each foe is made of, for the sound of a blow landing on it. Anything not listed is flesh. Golems
 * and the Kept are stone; glass things ring as glass; the bell-folk ring; ink, water, smoke and ghosts
 * take a blow softly.
 */
const MATERIAL: Record<string, Material> = {
  kept: 'stone', everkept: 'stone', kilngolem: 'stone', overfedkiln: 'stone', saltcrab: 'stone', reefgrafted: 'stone',
  grafted: 'glass', overgraft: 'glass', prismmoth: 'glass', shardling: 'glass', glassfox: 'glass', weightgolem: 'glass',
  hourkeeper: 'metal', concordance: 'metal', valvewight: 'metal', sentry: 'metal', warden: 'metal',
  bellhound: 'bell', clapperhound: 'bell', bellshard: 'bell', belfrybat: 'bell', sentrychoir: 'bell',
  shelfgolem: 'wood', indexcrawler: 'wood',
  tagswarm: 'tin',
  casement: 'glass', mooringwife: 'wood', pageray: 'soft', sitter: 'wood', lowing: 'flesh', steepleback: 'stone', lull: 'soft', notyet: 'soft',
  inkscribe: 'soft', censorling: 'soft', censor: 'soft', register: 'soft', unwritten: 'soft', letterkin: 'soft', marginghost: 'soft',
  lineleech: 'soft', reedwraith: 'soft', mudmourner: 'soft', drowned: 'soft', brined: 'soft', saltwight: 'soft', weireel: 'soft',
  brineeel: 'soft', hedgeecho: 'soft', ferryghost: 'soft', heronthing: 'soft', nameburnt: 'soft', gutterlost: 'soft',
  shadecutter: 'soft', smoothface: 'soft', smokewife: 'soft', lampmoth: 'soft', voices: 'soft', wickmother: 'soft',
  // Walls and stones that walk; ash, smoke and veils; and those who are still people under it, wax in their ears or not.
  footing: 'stone', ringstone: 'stone', faretaker: 'wood',
  ashwind: 'soft', hearthsitter: 'soft', scatterer: 'soft', ashhound: 'soft', embercrow: 'soft', duskvoice: 'soft', pruner: 'soft',
  hesk: 'flesh', hesk2: 'flesh', thedeaf: 'flesh', tollbandit: 'flesh',
  leviathan: 'soft', firstname: 'soft', brood: 'soft', echo: 'soft', wickman: 'soft', vespera1: 'soft', vespera2: 'soft',
};
/** The heroes whose weapons make a sound of their own as they land. */
const WEAPON_SOUND: Partial<Record<string, Weapon>> = { sera: 'blade', bryn: 'hook', linnet: 'pen', odalys: 'brand', ilm: 'book', wren: 'shears', tollen: 'bell' };

/** A move heard (magic.ts): it goes out from whoever makes it, and lands on whoever it is for. False: it has no voice of its own. */
let spokeAt = -9;
function moveSound(ev: FxEvent, phase: 'go' | 'land'): boolean {
  const who = ev.unit ?? battle.active;
  const at = phase === 'go' ? ev.unit : ev.target;
  if (!at) return false;
  const b = bounds(at);
  const key = ev.spell && lookOf(ev.spell) ? ev.spell : ev.fx ?? '';
  const lk = lookOf(key);
  if (!lk && phase === 'go') return false;
  const power = lk?.big ? 3 : !lk || (who && (BOSSES[who.def.id] || (ev.spell && bigSpell(who, ev.spell)))) ? 2 : 1;
  const voice = lk ? voiceOf(key, lk, ev.element ?? 'none', who?.def.id ?? '', who?.side !== 'foes', phase === 'go' ? ev.lead : 0) : bareVoice(ev.element ?? 'none', who?.side === 'party' ? who.def.id : '');
  if (!audio.spell(voice, phase, power, b.x + b.w / 2)) return false;
  if (phase === 'land') spokeAt = t;
  return true;
}

/** What has been laid on people, and lifted, since this was last asked: each thing heard once, wherever it came from. */
let marks = new Marks();
let marksOf: Battle | null = null;
/** When Sera last put a hand to the lantern in a fight. */
let lampAsked = -9;
/** The fight in which Hesk's name was burned into a stone. */
let burnt: Battle | null = null;
function markSounds(only?: Unit): boolean {
  if (marksOf !== battle) {
    marks = new Marks();
    marksOf = battle;
  }
  let any = false;
  for (const c of marks.changes(only ? [only] : [...battle.party, ...battle.foes])) any = audio.state(c.what, c.on, c.u.x + spriteFor(c.u).w / 2) || any;
  if (!only)
    for (const c of marks.fieldChanges(battle.flame, battle.oil, battle.erased.size, battle.houses)) {
      // It has gone out by itself, in the middle of it.
      if (c.what === 'lamp' && !battle.flame && battle.oil <= 0) audio.sfx('lampGutter');
      else if ((c.what === 'lamp' || c.what === 'oil') && t - lampAsked < 2.5) lampAsked = -9;
      else if (!audio.state(c.what, c.on, c.what === 'house' ? 6 + ((battle.houses - 1) % 6) * 10 : 112) && c.what === 'word' && c.on) audio.sfx('cutOut');
    }
  return any;
}

/** What foes are heard to say. */
let criesOf: Battle | null = null;
let criesAt = 0;
let criedAt = -9;
let struckSince = 0;
let arrivals: Unit[] = [];
/** The last thing somebody said out loud in this fight (a line in the log with quotation marks in it), and until when it is being read. */
let lineHeard: object | null = null;
let lineUntil = -9;

/** Once a frame in a fight: whoever leads the foes is heard to be there, and one more who is not the same as them. */
function hearFoes(): void {
  if (criesOf !== battle) {
    criesOf = battle;
    criesAt = t;
    struckSince = 0;
    lineHeard = null;
    lineUntil = -9;
    const lead = battle.foes.filter((f) => f.hp > 0).sort((a, b) => Number(!!BOSSES[b.def.id]) - Number(!!BOSSES[a.def.id]) || b.def.stats.hp - a.def.stats.hp);
    const other = lead.find((f) => f.def.id !== lead[0]?.def.id);
    arrivals = lead.length ? [lead[0], ...(other ? [other] : [])] : [];
  }
  for (let i = battle.log.length - 1; i >= 0; i--) {
    const l = battle.log[i];
    if (l === lineHeard) break;
    if (l.noise || !/["\u201c]/.test(l.text)) continue;
    lineHeard = l;
    lineUntil = t + Math.min(4, 1.2 + l.text.length * 0.03);
    break;
  }
  if (arrivals.length && t - criesAt > 0.75) {
    const u = arrivals.shift()!;
    criesAt = t + 0.5;
    if (u.hp > 0) foeCry(u, 'appear');
  }
}

/** A foe is heard, if this is a moment for it: never over a line somebody is saying, nor in the hush of the Court's glimpse. */
function foeCry(u: Unit | undefined, moment: Moment): boolean {
  if (!u || u.side !== 'foes' || battle.glimpse > 0) return false;
  hearFoes();
  if (t < lineUntil) return false;
  const b = bounds(u);
  if (!audio.cry(u.def.id, moment, b.x + b.w / 2)) return false;
  criedAt = t;
  return true;
}

/** A blow has landed: one foe in three cries out at it, one boss in two, and any of them at a hard one; not on top of each other. */
function foeHurt(u: Unit, hard: boolean): void {
  struckSince += 1;
  if (u.hp <= 0 || t - criedAt < 0.7) return;
  if (!hard && struckSince < (BOSSES[u.def.id] ? 2 : 3)) return;
  struckSince = 0;
  foeCry(u, 'hurt');
}

/** Who gets up with what in their hands (moments/fights.ts, risen). */
const RISEN = ['sera', 'bryn', 'linnet', 'odalys', 'ilm', 'wren', 'tollen'];
/** Whose name it is that comes to somebody (moments/fights.ts, recalls). */
const RECALLED: Record<string, number> = { wickmother: 0, voices: 1, hesk2: 2 };
/** Vespera's own people, on the Leviathan. */
const VEYS = ['vesp_mother', 'vesp_father', 'vesp_brother'];
/** When somebody last went unnamed, everybody was last weighed on, the dark was last struck at, the machine last rang everything, and the tide last came up. */
const lately = { went: -9, weighed: -9, dark: -9, rang: -9, surge: -9 };

/** About how many syllables there are in a name, for the saying of it. */
function syllables(id: string): number {
  const words = (NAMES[id]?.name ?? id).toLowerCase().split(/[^a-z]+/).filter(Boolean);
  return words.reduce((n, w) => n + Math.max(1, (w.replace(/e$/, '').match(/[aeiouy]+/g) ?? []).length), 0);
}

/** The moments of a fight that have a sound made for them alone (moments/fights.ts). True: it has been heard, and there is no more to say. */
function fightMoment(ev: FxEvent, ox: number): boolean {
  const who = ev.unit?.def.id ?? '';
  switch (ev.kind) {
    case 'count':
      // The hour, struck or wound; the Concordance's tones, one more, or one stifled, or one shaken loose.
      if (who === 'hourkeeper') audio.scene('chimeCount', ev.amount);
      else audio.scene(ev.element === 'frost' ? 'toneHeld' : ev.element === 'storm' ? 'toneLoose' : 'toneUp', ev.amount);
      return true;
    case 'peal':
      audio.scene('threeBells');
      return true;
    case 'layer':
      audio.scene('layer', ev.amount);
      return true;
    case 'peel':
      audio.scene('peel', ev.spell === 'forty_one' ? 2 : VEYS.includes(ev.spell ?? '') ? 1 : 0);
      return true;
    case 'recalls':
      audio.sfx('nameRead');
      audio.scene('recalls', RECALLED[who] ?? 0);
      return true;
    case 'shout':
      audio.scene('kilnShout');
      return true;
    case 'crumble':
      audio.scene('crumbles', ev.amount);
      // (It is quicker for it. That has been said.)
      if (marksOf === battle && ev.unit) marks.changes([ev.unit]);
      return true;
    case 'stands':
      audio.scene('risen', RISEN.indexOf(who));
      return true;
    case 'ground':
      if (ev.fx === 'tide') {
        audio.scene('surge');
        lately.surge = t;
      } else {
        // The light and the sound of it together: it is here.
        weather.bolt(0.1, false);
        audio.scene('skySplits', audio.where().indoors ? 1 : 0);
      }
      return true;
    case 'release':
      if (ev.named !== false) return false;
      // Nobody said their names. They go, and that is all (and several of them go as one).
      if (t !== lately.went) audio.scene(who === 'hesk' ? 'brandDown' : 'goes', who === 'wickman' ? 1 : 0);
      lately.went = t;
      return true;
    case 'telegraph':
      // The Court's last beat: the veil parts, and they look.
      if (battle.glimpse <= 0) return false;
      audio.scene('glimpse');
      return true;
    case 'resist':
      if (ev.why === 'name' && ev.by && ev.name) return audio.called(ev.by.def.id, syllables(ev.name), true, ox);
      if (ev.why !== 'dark') return false;
      if (t !== lately.dark) {
        audio.sfx('early');
        audio.scene('elsewhere', ox < 40 ? 1 : -1);
      }
      lately.dark = t;
      return true;
    case 'cast':
      // Said aloud, by whoever is saying it.
      if (!ev.name || !ev.unit) return false;
      return audio.called(ev.unit.def.id, syllables(ev.name));
    case 'impact':
      if (ev.fx !== 'b:Every Name at Once') return false;
      // One stroke, however many of them are under it.
      if (t !== lately.rang) audio.scene('everyTone');
      lately.rang = spokeAt = t;
      return true;
    case 'hit':
      if (ev.fx === 'weight') {
        // On all of them at once, and it is one weight.
        if (t !== lately.weighed) audio.scene('weighs');
        lately.weighed = t;
        return true;
      }
      // A length of itself, coming away: that was heard (peel), and nobody struck it.
      return !!ev.by && ev.by === ev.target && who === '' && ev.by.def.id === 'leviathan';
    case 'buff':
      // The wave first; what it has hung on them, when it has gone down again (update).
      return t === lately.surge && ev.element === 'frost';
    default:
      return false;
  }
}

function battleSound(ev: FxEvent): void {
  {
    const u = ev.target ?? ev.unit;
    if (fightMoment(ev, u ? u.x + spriteFor(u).w / 2 : 80)) return;
  }
  // The wind-up is always heard (it is what a guard answers), a blow of theirs one time in three, and each one's going.
  if (ev.kind === 'tell' && foeCry(ev.unit, 'windup')) return;
  if (ev.kind === 'cast' && ev.swing && ev.unit?.side === 'foes' && Math.random() < 0.34) foeCry(ev.unit, 'strike');
  if (ev.kind === 'hit' && ev.target?.side === 'foes') foeHurt(ev.target, !!ev.crit || (ev.amount ?? 0) > ev.target.def.stats.hp * 0.2);
  if (ev.kind === 'spawn' && foeCry(ev.unit, 'appear')) return;
  // Hesk asked for hers: six strokes of a brand on stone, and her breath. Nobody else is told theirs that way.
  if (ev.kind === 'release' && ev.unit?.def.id === 'hesk2') {
    burnt = battle;
    audio.scene('branded', 6);
    return;
  }
  if (ev.kind === 'release') foeCry(ev.unit, 'named');
  // (Two going at once are heard as one.)
  if (ev.kind === 'death' && t - criedAt > 0.2) foeCry(ev.unit, 'gone');
  const el = ev.element ?? 'none';
  const on = ev.target ?? ev.unit;
  const ox = on ? on.x + spriteFor(on).w / 2 : 80;
  if (ev.kind === 'cast' && !ev.swing) {
    moveSound(ev, 'go');
    return;
  }
  // Something goes out of the pack. (A bandit's hand has its own.)
  if (ev.kind === 'impact' && ev.spell?.split('_')[1] === 'steal' && lookOf(ev.spell)?.m !== 'steal') audio.sfx('stolen');
  if (ev.kind === 'impact' && moveSound(ev, 'land')) return;
  // The burn's bite at the start of a turn; the mend's.
  if (ev.kind === 'hit' && !ev.target && el === 'ember' && audio.state('spit', true, ox)) return;
  if (ev.kind === 'heal' && audio.state(ev.target ? 'heal' : 'drop', true, ox)) return;
  if ((ev.kind === 'buff' || ev.kind === 'dissolve') && on) {
    if (markSounds(on)) return;
    // Laid on again where it already was, or the lantern (which is heard when the field is).
    if (ev.kind === 'dissolve' ? audio.state('dissolve', true, ox) : audio.state('again', el !== 'umbral', ox)) return;
  }
  if (ev.kind === 'telegraph' && el === 'radiant' && audio.state('read', true, ox)) return;
  if (ev.kind === 'together' && audio.state('together', true, ox)) return;
  if (ev.kind === 'impact' && (el === 'ember' || el === 'frost' || el === 'storm' || el === 'radiant' || el === 'umbral')) audio.sfx(el);
  else if (ev.kind === 'hit') {
    const target = ev.target ?? ev.unit;
    const mat = target && target.side !== 'party' ? MATERIAL[target.def.id] ?? MATERIAL[target.def.sprite] ?? 'flesh' : 'flesh';
    const by = ev.by && ev.by.side === 'party' && el === 'none' ? WEAPON_SOUND[ev.by.def.id] ?? null : null;
    audio.blow(mat, !!ev.crit, by, el !== 'none' || t - spokeAt < 0.05);
  }
  else if (ev.kind === 'heal') audio.sfx('heal');
  else if (ev.kind === 'buff') audio.sfx(el === 'umbral' ? 'ill' : 'buff');
  else if (ev.kind === 'death' && ev.unit?.side === 'party') audio.fallen(ev.unit.def.id);
  else if (ev.kind === 'death') audio.fall(ev.unit ? MATERIAL[ev.unit.def.id] ?? MATERIAL[ev.unit.def.sprite] ?? 'flesh' : 'flesh');
  else if (ev.kind === 'spawn') {
    // (A foe not heard to come, because somebody is speaking, comes without a sound.)
    if (ev.unit?.side === 'party') audio.sfx('switch');
  }
  else if (ev.kind === 'dissolve' || ev.kind === 'telegraph') audio.sfx('umbral');
  else if (ev.kind === 'resist') audio.sfx('ward');
  else if (ev.kind === 'tell') audio.sfx('tell');
  else if (ev.kind === 'parry') audio.sfx('parry');
  else if (ev.kind === 'release') audio.sfx('nameGiven');
  else if (ev.kind === 'together') audio.sfx('radiant');
}

/** How each skill crosses the field, by its animation key. Self and ally skills have no travel. */
const TRAVEL: Record<string, TravelStyle> = {
  lumen: 'bolt',
  cinderLance: 'bolt',
  emberNova: 'lob',
  stormfall: 'sky',
  hush: 'wave',
  saltLine: 'scatter',
  brineHook: 'chain',
  ledgerLine: 'script',
  blot: 'orb',
  errata: 'strikeout',
  toll: 'ring',
  lament: 'wave',
  keen: 'orb',
  refrain: 'wave',
  veilRend: 'wave',
  unmake: 'orb',
  chorus: 'wave',
  hollowWord: 'orb',
};

const SWING: Record<string, SwingKind> = {
  sera: 'blade',
  bryn: 'hook',
  linnet: 'pen',
  odalys: 'brand',
  ilm: 'book',
  wren: 'shears',
  tollen: 'bell',
  sentry: 'bell',
  warden: 'censer',
  pruner: 'censer',
  wickman: 'wick',
  vespera1: 'veil',
  vespera2: 'veil',
  echo: 'echo',
};

const CHANNEL_MARK: Record<string, string> = { ember: '^', frost: '*', storm: '+', radiant: "'", umbral: ':', verdant: ',', none: '.' };

/**
 * What is left in the air when someone dies: a bell's shards and its last toll, wax and smoke,
 * cloth and incense, a voice's last letters; for the party, the light going out of Sera's lantern,
 * Bryn's salt pouring, Linnet's pages, Odalys's ash, Ilm's frost.
 */
function deathMarks(u: Unit, b: { x: number; y: number; w: number; h: number }): void {
  const cx = b.x + b.w / 2;
  const cy = b.y + b.h / 2;
  const R = Math.random;
  const many = (n: number, f: (i: number) => void): void => {
    for (let i = 0; i < n; i++) f(i);
  };
  switch (u.def.id) {
    case 'sentry':
      many(18, () => fx.mote(cx + (R() - 0.5) * 6, cy, (R() - 0.5) * 24, -8 - R() * 10, 1.1, R() > 0.5 ? '/' : '\\', INK.brass, 22));
      fx.ring(cx, cy - 4, INK.brass, 4, 18, 'o');
      fx.ring(cx, cy - 4, INK.dust, 8, 24, '.');
      break;
    case 'wickman':
      many(12, () => fx.mote(cx + (R() - 0.5) * b.w, cy, 0, 2 + R() * 4, 1.3, '.', INK.bone, 10));
      many(10, (i) => fx.mote(cx, b.y + 2, Math.sin(i) * 2, -3 - i * 0.6, 1.6, '~', INK.dust, -0.5));
      break;
    case 'warden':
    case 'pruner':
      many(16, () => fx.mote(cx + (R() - 0.5) * b.w, b.y + R() * b.h, (R() - 0.5) * 4, 4 + R() * 4, 1.2, '~', R() > 0.5 ? INK.lilac : INK.plum, 6));
      many(8, () => fx.mote(cx, b.y + 4, (R() - 0.5) * 6, -4, 1.4, ':', INK.lilac, -1));
      break;
    case 'echo':
    case 'vespera1':
    case 'vespera2':
      many(16, () => fx.mote(cx, cy, (R() - 0.5) * 30, (R() - 0.5) * 10, 1.0, u.def.id === 'echo' ? '?' : toScriptChar(), INK.lilac, 0));
      break;
    case 'sera':
      // The lantern gutters: its light lifts off her and goes out as it rises.
      many(14, (i) => fx.mote(cx + (R() - 0.5) * 6, cy, (R() - 0.5) * 4, -6 - R() * 6, 0.6 + i * 0.05, "'", i % 3 ? INK.gold : INK.dust, -1));
      break;
    case 'bryn':
      many(20, () => fx.mote(cx + (R() - 0.5) * 6, cy, (R() - 0.5) * 6, 2 + R() * 4, 1.2, '.', INK.bone, 16));
      break;
    case 'linnet':
      many(14, () => fx.mote(cx, cy - 2, (R() - 0.5) * 22, -4 - R() * 6, 1.4, R() > 0.5 ? '=' : toScriptChar(), R() > 0.5 ? INK.bone : INK.lilac, 6));
      break;
    case 'odalys':
      many(18, () => fx.mote(cx + (R() - 0.5) * b.w, b.y + R() * b.h, (R() - 0.5) * 4, -5 - R() * 5, 1.2, R() > 0.5 ? '`' : '.', R() > 0.6 ? INK.ember : INK.dust, -1));
      break;
    case 'tollen':
      // Not a death: the bell rings once, and stops, and the shimmer of the note goes out over everyone.
      fx.ring(cx, cy - 2, INK.gold, 3, 16, 'o');
      fx.ring(cx, cy - 2, INK.dust, 7, 22, '.');
      many(6, () => fx.mote(cx + (R() - 0.5) * 8, cy, (R() - 0.5) * 6, 3 + R() * 2, 1.4, "'", INK.brass, 10));
      break;
    case 'wren':
      // Glass: a fall of bright splinters and a few petals turning down after them.
      many(16, () => fx.mote(cx + (R() - 0.5) * 6, cy, (R() - 0.5) * 18, -2 - R() * 6, 1.1, R() > 0.5 ? '/' : "'", R() > 0.5 ? INK.frost : INK.paper, 14));
      many(8, (i) => fx.mote(cx + (R() - 0.5) * b.w, b.y, Math.sin(i) * 3, 2 + R() * 2, 1.8, ',', i % 2 ? INK.lilac : INK.rose, 0));
      break;
    case 'ilm':
      many(18, () => fx.mote(cx, cy, (R() - 0.5) * 20, (R() - 0.5) * 10, 1.0, '*', INK.frost, 3));
      many(10, () => fx.mote(cx + (R() - 0.5) * 16, b.y, 0, 3 + R() * 2, 1.8, '.', INK.paper, 0));
      break;
    default:
      fx.death(b.x, b.y, b.w, b.h);
  }
}

/** The ink a hero's weapon radiates, if it is a special one. */
function weaponAura(u: Unit): number | undefined {
  const tr = u.traits;
  if (!tr) return undefined;
  if (tr.strike === 'radiant' || tr.power?.radiant) return INK.gold;
  if (tr.onHit?.status === 'burn' || tr.power?.ember) return INK.ember;
  if (tr.onHit?.status === 'slow') return INK.bone;
  if (tr.onHit?.status === 'silence') return INK.lilac;
  if (tr.power?.storm) return INK.frost;
  return undefined;
}

/** Ilm's book, out of his hands and open, while he finds the page a spell is on. */
let bookCast: { uid: string; t0: number; spell: string; page: number; big: boolean; ink: number } | null = null;
/** The fight Ilm was last heard to look something up in. */
let bookHeard: Battle | null = null;

/** Where each of Ilm's spells comes from: his hand, the sky, or the ground under the foe. */
const ILM_ORIGIN: Record<string, 'hand' | 'sky' | 'below'> = {
  stormfall: 'sky',
  thunderhead: 'sky',
  readAloud: 'sky',
  lastThunder: 'sky',
  oldRain: 'sky',
  glassRain: 'sky',
  gale: 'hand',
  becalm: 'hand',
  hush: 'hand',
  lullaby: 'hand',
  bellHush: 'hand',
  lampblack: 'hand',
  radiance: 'hand',
  glintward: 'below',
  eyeOfIt: 'below',
  weirSong: 'below',
  borrowed: 'below',
};

/** A great spell: he puts both hands out for it. */
function bigSpell(u: Unit, id: string): boolean {
  const sk = u.def.skills.find((k) => k.id === id);
  return !!sk && (sk.cost >= 18 || sk.target === 'foes' || sk.target === 'allies');
}

/** How Ilm's hands are, this moment: -1 the book is out and he is reading, 1 or 2 palms forward, 0 holding it. */
function ilmPalms(u: Unit): number {
  if (!bookCast || bookCast.uid !== u.uid) return 0;
  const e = t - bookCast.t0;
  if (e < ILM_BOOK - 0.05) return -1;
  if (e < ILM_BOOK + 0.85) return bookCast.big ? 2 : 1;
  if (e < ILM_BOOK + 1.25) return -1;
  return 0;
}

/**
 * The book in the air: it rises out of his hands, opens, and the pages turn (fast, then slower) to the
 * one the spell is on, which lights in the spell's colour and gives up a letter; while the spell goes it
 * hangs open, and after, it closes and settles back into his hands.
 */
/** When each of the Row's houses began to rise (so it comes up over a second, not all at once). */
const houseRose: number[] = [];

/**
 * Lampwrights' Row: Ilm in the middle of the street, reading. His book floats open toward him and its pages
 * keep turning; over his head, how many houses he has read up; under him, how much of him is left.
 */
function drawWard(u: Unit, ox: number, oy: number): void {
  const a = spriteFor(u);
  const died = deathAt.get(u.uid);
  const falling = u.hp <= 0 && died !== undefined && t - died < 0.8;
  if (u.hp <= 0 && !falling) return;
  const kx = kickOf(u);
  litStand(u, 'party', u.x, u.y, { palms: -1, dying: falling ? (t - died!) / 0.8 : 0 });
  if (u.hp <= 0) return;
  // The book, open toward him, its pages going over steadily as he reads down the street.
  const bx = u.x + ox + kx - 7;
  const by = u.y + oy + 3 + (Math.sin(t * 3) > 0.6 ? 1 : 0);
  if (Math.random() < 0.15) fx.mote(bx + 4, by - 1, (Math.random() - 0.5) * 6, -5 - Math.random() * 4, 0.7, toScript('aeilnorstuvhm'[Math.floor(Math.random() * 13)]), INK.gold, 0);
  const label = `READING ${battle.houses}/${ROW_HOUSES}`;
  const ratio = u.hp / u.def.stats.hp;
  const bx0 = u.x + Math.max(0, Math.floor((a.w - 16) / 2));
  const hurt = ratio < 0.3;
  litMarks.push({ k: 'word', x: u.x + a.w / 2 - 0.5, y: u.y - 4.6, text: label, ink: INK.gold, mid: true });
  litMarks.push({ k: 'life', id: u.uid, x: bx0, y: u.y + a.h, w: 9, ratio, ink: hurt ? INK.ember : INK.sage });
  litMarks.push({ k: 'word', x: bx0 + 10, y: u.y + a.h, text: `${u.hp}/${u.def.stats.hp}`, ink: hurt ? INK.ember : INK.bone, size: 10.5 });
}

function handleFx(ev: FxEvent): void {
  if (ev.kind === 'book' && ev.unit) {
    const sk = ev.unit.def.skills.find((k) => k.id === ev.spell);
    let page = 0;
    for (const ch of ev.spell ?? '') page += ch.charCodeAt(0);
    bookCast = { uid: ev.unit.uid, t0: t, spell: ev.spell ?? '', page, big: bigSpell(ev.unit, ev.spell ?? ''), ink: ELEMENT_INK[sk?.element ?? 'none'] === INK.dust ? INK.lilac : ELEMENT_INK[sk?.element ?? 'none'] };
    // The book's own sounds, in time with it: it opens, the pages go (fast, then slower), and after the
    // spell it shuts.
    const turns = 3 + (page % 4);
    const at = (sec: number, sfx: Parameters<typeof audio.sfx>[0]): number => window.setTimeout(() => audio.sfx(sfx), sec * 1000);
    // (All of them the first time in a fight; after that he knows where it is.)
    const heard = bookHeard === battle ? 2 : turns;
    bookHeard = battle;
    at(0.12, 'cloth');
    at(0.32, 'bookOpen');
    for (let k = 0; k < heard; k++) {
      const f = 1 - Math.sqrt(1 - (k + 0.5) / heard);
      at(0.44 + f * (ILM_BOOK - 0.18 - 0.44), 'pageTurn');
    }
    // And his voice under them, reading, up to the word.
    audio.state('reads', true, ev.unit.x);
    at(ILM_BOOK + 0.95, 'bookClose');
    return;
  }
  if (ev.kind === 'cast' && ev.unit && ev.unit.def.id === 'ilm' && ev.unit.side === 'party' && ev.spell && !ev.swing) {
    // Ilm's spells go from his hand, or come down out of the sky, or up out of the ground.
    const ub = bounds(ev.unit);
    const ink0 = ELEMENT_INK[ev.element ?? 'none'];
    const ink = ink0 === INK.dust ? INK.lilac : ink0;
    battleSound(ev);
    sayBark(ev.unit, 'skill', 0.45);
    const big = bigSpell(ev.unit, ev.spell);
    castPower = { power: big ? 3 : 2, until: t + 2.2 };
    const origin = ILM_ORIGIN[ev.spell] ?? ILM_ORIGIN[ev.fx ?? ''] ?? 'hand';
    const handX = ub.x - 1;
    const handY = ub.y + (big ? 8 : 7);
    // Whatever lands knows it came from his hand.
    fx.from = { x: handX, y: handY };
    lookWord = ev.unit.def.skills.find((k) => k.id === ev.spell)?.name ?? '';
    fx.burst(handX, handY, ink, big ? 22 : 10, big ? 16 : 10, 0);
    if (big) {
      fx.flash = Math.max(fx.flash, 0.1);
      fx.flashInk = ink;
    }
    const name = ev.unit.def.skills.find((k) => k.id === ev.spell)?.name ?? '';
    const targets = ev.target ? [ev.target] : [];
    const sk = ev.unit.def.skills.find((k) => k.id === ev.spell);
    if (sk && (sk.target === 'foes' || sk.target === 'allies')) {
      const pool = sk.target === 'foes' ? battle.foes : battle.party;
      for (const u of pool) if (u.hp > 0 && !targets.includes(u)) targets.push(u);
    }
    // The blow lands 0.52 s after his hand moves (game.ts), so what carries it gets there then and not before: a bolt
    // as it arrives, lightning as it touches down, a column as it comes up through them.
    const LANDS = 0.52;
    targets.forEach((tu) => {
      const tb = bounds(tu);
      const tx = tb.x + tb.w / 2;
      const ty = tb.y + tb.h / 2;
      if (origin === 'sky') fx.travel('sky', tx, 0, tx, ty, ink, name, LANDS - 0.18, 0.4);
      else if (origin === 'below') fx.travel('rise', tx, 47, tx, ty, ink, name, LANDS - 0.2, 0.42);
      else fx.travel(big ? 'wave' : TRAVEL[ev.fx ?? ''] === 'sky' ? 'bolt' : TRAVEL[ev.fx ?? ''] ?? 'bolt', handX, handY, tx, ty, ink, name, LANDS - 0.42, 0.42);
    });
    return;
  }
  if (ev.kind === 'cast' && ev.unit) {
    // A swing or a spell starts with whoever is doing it.
    const ub = bounds(ev.unit);
    const ux = ub.x + ub.w / 2;
    const uy = ub.y + ub.h / 2;
    const ink = ELEMENT_INK[ev.element ?? 'none'];
    const dir = ev.unit.side === 'party' ? -1 : 1;
    battleSound(ev);
    sayBark(ev.unit, ev.swing ? 'attack' : 'skill', ev.swing ? 0.3 : 0.45);
    if (ev.swing) {
      castPower = { power: 1, until: 0 };
      const kind = SWING[ev.unit.def.id] ?? 'blade';
      fx.swing(kind, dir < 0 ? ub.x - 1 : ub.x + ub.w + 1, uy, dir, weaponAura(ev.unit));
      return;
    }
    const lk = lookOf(ev.spell ?? '') ?? lookOf(ev.fx ?? '');
    if (lk) {
      // Every move has a look of its own (looks.ts): it goes out from them here, and lands at the impact.
      castPower = { power: ev.spell && bigSpell(ev.unit, ev.spell) ? 2 : 1, until: t + 1.6 };
      lookWord = ev.unit.def.skills.find((k) => k.id === ev.spell)?.name ?? (ev.fx?.slice(2) || '');
      const tb = ev.target ? bounds(ev.target) : { x: ux + dir * 40, y: uy, w: 0, h: 0 };
      fx.go(lk, ux + dir * 3, uy, tb.x + tb.w / 2, tb.y + tb.h / 2, lookWord, ev.lead ?? 0);
      return;
    }
    if (ev.fx) {
      castPower = { power: ev.spell && bigSpell(ev.unit, ev.spell) ? 2 : 1, until: t + 1.6 };
      fx.channel(ux, uy - 2, ink === INK.dust ? INK.lilac : ink, CHANNEL_MARK[ev.element ?? 'none'] ?? '.');
      const style = TRAVEL[ev.fx];
      if (style && ev.target) {
        const tb = bounds(ev.target);
        const name = ev.unit.def.skills.find((k) => k.id === ev.spell)?.name ?? '';
        fx.travel(style, ux + dir * 4, uy - 2, tb.x + tb.w / 2, tb.y + tb.h / 2, ink === INK.dust ? INK.lilac : ink, name, 0.14, 0.42);
      }
      return;
    }
    fx.ring(ux, uy - 2, INK.lilac, 2, 8, '.');
    return;
  }
  const target = ev.target ?? ev.unit;
  if (!target) return;
  const b = bounds(target);
  const cx = b.x + b.w / 2;
  const cy = b.y + b.h / 2;
  const ink = ELEMENT_INK[ev.element ?? 'none'];
  battleSound(ev);
  switch (ev.kind) {
    case 'cast':
      fx.ring(cx, cy - 2, INK.lilac, 2, 8, '.');
      break;
    case 'impact': {
      const lk = lookOf(ev.spell ?? '') ?? lookOf(ev.fx ?? '');
      if (lk) {
        fx.land(lk, cx, cy, b.y + b.h, lookWord);
        if (t < castPower.until && castPower.power >= 2) fx.ring(cx, cy, lk.ink, 3, 14 + castPower.power * 4, '*');
        break;
      }
      if (ev.fx || ev.spell) fx.cast(ev.fx ?? ev.spell ?? '', cx, cy, ink);
      // A spell arriving blooms where it lands before its blow is counted.
      fx.burst(cx, cy, ink === INK.dust ? INK.lilac : ink, 10 + castPower.power * 6, 10 + castPower.power * 5, 2);
      if (t < castPower.until && castPower.power >= 2) fx.ring(cx, cy, ink === INK.dust ? INK.lilac : ink, 3, 14 + castPower.power * 4, '*');
      break;
    }
    case 'hit':
      if (target.side === 'party' && target.hp > 0) {
        if (target.hp / target.def.stats.hp < 0.3 && !lowSaid.has(target.uid)) {
          lowSaid.add(target.uid);
          audio.sfx('heart');
          sayBark(target, 'low', 1, true);
        } else if (ev.crit || (ev.amount ?? 0) > target.def.stats.hp * 0.2) sayBark(target, 'hurt', 0.6);
      }
      {
        // The blow's weight: what cast it, whether it was a critical, and how much of them it took.
        const share = (ev.amount ?? 0) / Math.max(1, target.def.stats.hp);
        let power = t < castPower.until ? castPower.power : 1;
        if (ev.crit || share > 0.25) power = Math.max(2, power);
        if (ev.by && BOSSES[ev.by.def.id] && share > 0.2) power = Math.max(3, power);
        const dir = target.side === 'party' ? 1 : -1;
        fx.hit(cx, cy, ev.amount ?? 0, ink, !!ev.crit, power, dir, b.y + b.h - 1, sayAt(target));
        strike(target, dir, power);
        fx.flash = Math.max(fx.flash, power >= 2 ? 0.09 : 0.05);
        fx.flashInk = ink === INK.dust ? INK.bone : ink;
      }
      break;
    case 'heal':
      if (target.side === 'party') sayBark(target, 'healed', 0.25);
      fx.heal(cx, cy, ev.amount ?? 0, sayAt(target));
      break;
    case 'buff':
      fx.buff(cx, cy, ink);
      break;
    case 'death':
      deathAt.set(target.uid, t);
      deathMarks(target, b);
      // A death lands hardest of all: the longest hold, and the ground shakes with it.
      hitStop = Math.max(hitStop, target.side === 'party' ? 0.14 : 0.11);
      fx.quake(BOSSES[target.def.id] ? 3 : 2, 0.28, target.side === 'party' ? 1 : -1);
      if (target.side === 'party') {
        sayBark(target, 'fall', 1, true);
        // Someone else answers it a moment later.
        const friend = battle.party.find((p) => p.hp > 0 && p.uid !== target.uid);
        if (friend) pendingBarks.push({ at: t + 1.3, uid: friend.uid, kind: 'friendFell' });
      } else if (battle.active && battle.active.side === 'party') sayBark(battle.active, 'kill', 0.55);
      break;
    case 'spawn':
      if (target.side === 'party') sayBark(target, 'switch', 1, true);
      fx.summon(cx, cy);
      fx.flash = Math.max(fx.flash, 0.12);
      fx.flashInk = INK.lilac;
      break;
    case 'telegraph':
      fx.telegraph(cx, cy);
      break;
    case 'resist':
      // (A boss that will not hear a name says so itself: there is no blow come to nothing.)
      if (ev.target) fx.float(sayAt(target).x, sayAt(target).y, 'null', INK.dust);
      break;
    case 'dissolve':
      fx.death(b.x, b.y, b.w, b.h);
      break;
    case 'parry':
      fx.ring(cx, cy, INK.frost, 3, 14, '+');
      fx.float(cx, b.y - 1, 'PARRIED', INK.gold);
      fx.flash = Math.max(fx.flash, 0.1);
      fx.flashInk = INK.frost;
      break;
    case 'release':
      // Let go by name: no death, only the shape loosening and going up as light. (Unnamed, only the shape loosening.)
      if (ev.named !== false) {
        fx.ring(cx, cy, INK.gold, 4, 18, "'");
        fx.float(cx, b.y - 1, 'LET GO', INK.gold);
      }
      fx.death(b.x, b.y, b.w, b.h);
      break;
    case 'together':
      if (ev.spell) teamBanner = { text: ev.spell.toUpperCase(), at: t };
      if (ev.unit && ev.target) {
        const ob = bounds(ev.target);
        fx.ring(cx, cy - 2, INK.gold, 3, 12, '*');
        fx.ring(ob.x + ob.w / 2, ob.y + ob.h / 2 - 2, INK.gold, 3, 12, '*');
      }
      break;
  }
}

// ------------------------------------------------------------------ render

/** The lit look drew the field this frame, under the page. */
let litField = 0;
let aheadAt = -1;
function render(): void {
  screen.clear();
  litField = 0;
  litPage.want = scene !== 'walk' && scene !== 'battle' && lit.ready(canvas);
  litPage.rows = 0;
  reader.t = t;
  if (scene === 'title') drawTitle();
  else if (scene === 'walk') {
    litStage.used = false;
    litStage.wanted = lit.ready(canvas);
    lit.start();
    litStage.scenery = (s) => lit.takeScenery(s);
    openSky.want = true;
    walk.draw(screen, t);
    litStage.end();
    if (litStage.used) {
      lit.walk({ t, wind: weather.gusting, rain: weather.rain, storm: weather.storm, quiet: walk.hushed || walk.running, talk: walk.busy });
      litField = 47;
    }
  }
  else if (scene === 'explore' && explore) explore.draw(screen, t);
  else if (scene === 'gallery' && gallery) gallery.draw(screen, t);
  else if (scene === 'prologue') drawPrologue();
  else if (scene === 'map') drawMap();
  else if (scene === 'atlas') drawAtlas(screen, t);
  else if (scene === 'dive' && dive) dive.draw(screen, t);
  else if (scene === 'journey') journey.draw(screen, t);
  else if (scene === 'plate') drawPlate();
  else if (scene === 'battle') drawBattle();
  else if (scene === 'shop') drawShop();
  else if (scene === 'results') drawResults(true);
  else if (scene === 'defeat') drawResults(false);
  else if (scene === 'codex') drawCodex();
  if (litPage.rows) litField = litPage.rows;
  // The road is a step away from both: its country is made while there is nothing else to do.
  if (litField && (scene === 'map' || scene === 'walk') && Math.floor(t) !== aheadAt) {
    aheadAt = Math.floor(t);
    lit.ahead(countryModel({ t, act: world.act, wind: 0, who: 'foot' }));
  }
  drawOverlay();
  screen.glass = litField;
  screen.glassTop = litField === ROWS ? 0 : 3;
  // (What the veil was laid over has to be printed again.)
  if (veiled) screen.reprint();
  veiled = false;
  screen.present();
  if (tr) drawWipe();
  lit.show(litField > 0, canvas);
  document.body.classList.toggle('litdim', litField > 0 && !!overlay && overlay.kind !== 'lesson');
}

let titleAt = 0;
function drawTitle(): void {
  const options = titleOptions();
  titleSel = Math.min(titleSel, options.length - 1);
  lit.ready(canvas);
  // It comes up out of the dark, once: after that the page is simply there.
  if (!titleAt) titleAt = t || 0.001;
  lit.start();
  lit.title({ t, wind: 0.22 + 0.16 * Math.sin(t * 0.31) + 0.1 * Math.sin(t * 0.83 + 1), up: Math.min(1, (t - titleAt) / 1.6) });
  litField = ROWS;
  // A click anywhere on it takes whatever is chosen, as it always has.
  anywhere(true);
  if (t - titleAt > 0.35) drawTitleWords(screen, t, { options, sel: titleSel, touch: isTouch(), choose: (i) => (titleSel = i) });
}

/** Between two pages: a veil of ink laid over everything there is, words and scene, smoothly down and up again. */
let veiled = false;
const pen = canvas.getContext('2d')!;
function drawWipe(): void {
  if (!tr) return;
  const ratio = tr.t < 0.2 ? tr.t / 0.2 : Math.max(0, 1 - (tr.t - 0.2) / 0.22);
  veiled = true;
  pen.fillStyle = PALETTE_HEX[INK.ink];
  pen.globalAlpha = Math.min(1, ratio);
  pen.fillRect(0, 0, canvas.width, canvas.height);
  pen.globalAlpha = 1;
}

/** The prologue's four pictures: Vell at dusk with nobody in it, the reading, Sera, and the two the song never reached. */
const PROLOGUE_HOMES: Home[] = [
  { v: { cell: cellAt(PLACES.steps.x, PLACES.steps.y, 1), light: 'dusk', outside: PRESETS.clear, act: 1 }, indoor: false, sunk: 0 },
  { v: { cell: cellAt(PLACES.court.x, PLACES.court.y, 1), light: 'night', outside: PRESETS.mist, act: 1 }, indoor: false, sunk: 0 },
  { v: { cell: cellAt(PLACES.steps.x, PLACES.steps.y, 1), light: 'night', outside: PRESETS.mist, act: 1 }, indoor: false, sunk: 0 },
  { v: { cell: cellAt(PLACES.saltmere.x, PLACES.saltmere.y, 1), light: 'dusk', outside: PRESETS.mist, act: 1 }, indoor: false, sunk: 0 },
];
/** A page's title, a line or two, read as the page comes up. */
function cardTitle(lines: string[], title: string): void {
  let left = readFresh('card', title, t, 0, 0.35);
  lines.forEach((line, i) => {
    screen.sweep(18, 17 + i, line, left, INK.ink, INK.brass);
    left -= line.length + 1;
  });
}
function drawPrologue(): void {
  if (prologueIdx === 0) {
    // The whole city lit at once, from above, on the last evening that it was.
    lit.start();
    lit.model({ ...cityModel({ t, wind: weather.gusting, rain: 0, nodes: mapNodes().map((n) => ({ ...n, state: 'lit' as const, selected: false })), paths: [] }), x: 918 });
    litPage.rows = ROWS;
    screen.hole(0, 0, COLS, ROWS);
  } else {
    litPicture(PROLOGUE_HOMES[prologueIdx], 123, 41, prologueIdx === 1 ? [{ key: 'vespera1', x: 123, foot: 40, tall: 25, wide: 34, pose: 'cast' }] : prologueIdx === 2 ? [{ key: 'sera', x: 123, foot: 40, tall: 23 }] : [{ key: 'bryn', x: 115, foot: 40, tall: 19 }, { key: 'linnet', x: 132, foot: 39.4, tall: 22.5, flip: true }]);
    screen.hole(0, 0, COLS, ROWS);
  }
  const card = PROLOGUE[prologueIdx];
  screen.window(12, 10, 136, 36);
  screen.text(18, 12, `PLATE ${['I', 'II', 'III', 'IV'][prologueIdx]}`, INK.brass);

  screen.sweep(18, 14, card.kicker, readFresh('kicker', card.kicker, t), INK.brass, INK.brass, INK.ember, 1);

  const { title, body, total } = prologueLines();
  cardTitle(title, card.title);
  const bodyTop = 17 + title.length + 2;
  let left = Math.min(total, Math.floor(reveal));
  body.forEach((line, i) => {
    // Pages are written in the world's own script; reading them sweeps English through.
    screen.sweep(18, bodyTop + i * 2, line, Math.max(0, left), INK.slate, INK.brass);
    left -= line.length;
  });

  // The printed vignette, on its own block of ink.
  pictureAt(103, 13, 40, 29);
  screen.set(103, 13, ',', INK.dust);
  screen.set(142, 13, '.', INK.dust);
  screen.set(103, 41, '`', INK.dust);
  screen.set(142, 41, "'", INK.dust);
  const captions = ['VELL, AT DUSK', 'THE READING, BACKWARDS', 'SERA VELL', 'BRYN AND LINNET'];
  const cap = captions[prologueIdx];
  screen.sweep(103 + Math.floor((40 - cap.length) / 2), 43, cap, readFresh('caption', cap, t, 0, 0.6), INK.dust, INK.brass);

  const done = reveal >= total;
  anywhere();
  if (!done) {
    screen.text(18, 42, said('PRESS Z TO FINISH THE LINE'), INK.dust);
  } else if (prologueIdx < PROLOGUE.length - 1) {
    hints(screen, 18, 42, 'Z  TURN THE PAGE', Math.sin(t * 2.5) > -0.3 ? INK.ink : INK.dust);
  } else {
    hints(screen, 18, 42, 'Z  BEGIN', Math.sin(t * 2.5) > -0.3 ? INK.ink : INK.dust);
  }
  for (let i = 0; i < PROLOGUE.length; i++) {
    screen.set(120 + i * 2, 44, i === prologueIdx ? '*' : 'o', i === prologueIdx ? INK.gold : INK.dust);
  }
}

/** Each unit's last pose and when it changed, so poses ease into one another: the in-between frames. */
const poseTrack = new Map<string, { prev: Unit['pose']; cur: Unit['pose']; since: number }>();

function blendFor(u: Unit): PoseBlend {
  let tr = poseTrack.get(u.uid);
  if (!tr) {
    tr = { prev: u.pose, cur: u.pose, since: -9 };
    poseTrack.set(u.uid, tr);
  }
  if (tr.cur !== u.pose) {
    tr.prev = tr.cur;
    tr.cur = u.pose;
    tr.since = t;
  }
  // The swing itself is quick; winding up, guarding and casting take a beat; settling back is slowest.
  const dur = u.pose === 'strike' ? 0.09 : u.pose === 'idle' ? 0.24 : 0.15;
  return { from: tr.prev, k: Math.min(1, (t - tr.since) / dur) };
}
/** What fighters are saying, over their heads. */
const bubbles = new Map<string, { text: string; age: number; life: number }>();
let lastBarkT = -9;
let lastBubbleT = 0;
const lowSaid = new Set<string>();
let startSaid = false;
let victoryLine: { who: string; text: string } | null = null;
/** What each of the company gained from the last fight won, and what they became. */
let growth: Growth[] = [];
/** Everyone who walks with Sera; of them, only those who took the field learn from a fight. */
const COMPANY: Hero[] = ['sera', 'bryn', 'linnet', 'odalys', 'ilm', 'wren', 'tollen'];
const pendingBarks: Array<{ at: number; uid: string; kind: BarkKind }> = [];

/** Someone in the party says something in their own way, if the moment calls for it. */
function sayBark(u: Unit | undefined, kind: BarkKind, chance = 1, force = false): void {
  if (!u || u.side !== 'party') return;
  if (!force && (t - lastBarkT < 1.1 || Math.random() > chance)) return;
  const text = bark(u.def.id, kind);
  if (!text) return;
  lastBarkT = t;
  bubbles.set(u.uid, { text, age: 0, life: 1.6 + text.length * 0.05 });
}

/** Where a number about somebody goes: beside the company, over a foe, on the body of something huge. Never on a face. */
function sayAt(u: Unit): { x: number; y: number } {
  const b = bounds(u);
  if (u.side === 'party') return { x: b.x - 1.5, y: b.y + 4 };
  return b.w >= 26 ? { x: b.x + b.w / 2, y: b.y + b.h / 2 - 2 } : { x: b.x + b.w / 2, y: Math.max(8, b.y - 1) };
}

function drawBubbles(dt: number): void {
  for (const due of pendingBarks.splice(0)) {
    if (due.at > t) {
      pendingBarks.push(due);
      continue;
    }
    sayBark([...battle.party, ...battle.reserve].find((u) => u.uid === due.uid), due.kind, 1, true);
  }
  // What each slip said now covers, so that two people speaking at once are not written over each other.
  const taken: Array<{ x0: number; x1: number; y: number; h: number }> = [];
  for (const [uid, bb] of bubbles) {
    bb.age += dt;
    if (bb.age > bb.life) {
      bubbles.delete(uid);
      continue;
    }
    const u = battle.party.find((p) => p.uid === uid);
    if (!u) continue;
    const b = bounds(u);
    const lines = screen.wrap(bb.text, 28);
    const w = Math.max(...lines.map((l) => l.length));
    const bx = Math.max(1, Math.min(COLS - w - 3, Math.round(b.x + b.w / 2 - w / 2)));
    let by = b.y - 2 - lines.length;
    // Clear of the head of anyone it reaches over, and of anything being said beside it.
    for (const p of battle.party) if (p !== u && p.hp > 0 && p.x + 8 > bx && p.x + 2 < bx + w + 2) by = Math.min(by, p.y - 1 - lines.length);
    for (const o of taken) if (o.x1 > bx - 1 && o.x0 < bx + w + 3 && o.y + o.h >= by && o.y <= by + lines.length) by = o.y - lines.length - 1;
    by = Math.max(4, by);
    taken.push({ x0: bx, x1: bx + w + 2, y: by, h: lines.length });
    litMarks.push({ k: 'slip', x: bx, y: by, w: w + 2, h: lines.length, tail: b.x + b.w / 2, age: bb.age });
    let left = bb.age * 45;
    lines.forEach((ln, i) => {
      screen.sweep(bx + 1, by + i, ln, Math.max(0, left), INK.ink, INK.brass);
      left -= ln.length;
    });
  }
}

/** When each fighter fell, for their death animation. */
const deathAt = new Map<string, number>();
const DEATH_TIME = 1.5;
let lastAuraT = 0;
let auraClock = 0;

/**
 * What each fighter radiates: a special weapon's own light (radiant motes off a wick-steel blade, embers
 * off a kiln brand, salt off the hook, ink off the nib, frost off the book), and every status shows on
 * the body: a ward turning round them, haste streaming off behind, regen rising, burning, slowed,
 * silenced.
 */
function drawAuras(): void {
  const dt = Math.min(0.1, Math.max(0, t - lastAuraT));
  lastAuraT = t;
  auraClock += dt;
  const tick = auraClock > 0.07;
  if (tick) auraClock = 0;
  for (const u of [...battle.party, ...battle.foes]) {
    if (u.hp <= 0) continue;
    const b = bounds(u);
    const cx = b.x + b.w / 2;
    const party = u.side === 'party';
    const back = party ? 1 : -1;
    if (tick) {
      const aura = party ? weaponAura(u) : undefined;
      if (aura !== undefined) {
        // The weapon is carried low on the side facing the foes.
        const wx = party ? b.x + 1 : b.x + b.w - 1;
        const wy = b.y + b.h * 0.5 + (Math.random() - 0.5) * 4;
        if (aura === INK.gold) fx.mote(wx, wy, (Math.random() - 0.5) * 2, -5 - Math.random() * 3, 0.6, Math.random() > 0.8 ? '*' : "'", Math.random() > 0.6 ? INK.paper : INK.gold);
        else if (aura === INK.ember) fx.mote(wx, wy - 2, (Math.random() - 0.5) * 3, -6 - Math.random() * 4, 0.55, Math.random() > 0.5 ? '`' : '^', Math.random() > 0.5 ? INK.ember : INK.gold, -1);
        else if (aura === INK.bone) fx.mote(wx, wy, (Math.random() - 0.5) * 2, 1, 0.7, '.', INK.bone, 10);
        else if (aura === INK.lilac) fx.mote(wx, wy, 0, 2, 0.8, Math.random() > 0.7 ? toScriptChar() : ',', INK.lilac, 7);
        else fx.mote(wx + Math.cos(t * 4) * 2, wy + Math.sin(t * 4) * 2, 0, -1, 0.4, '+', Math.random() > 0.5 ? INK.frost : INK.lilac);
      }
      if (hasStatus(u, 'regen')) fx.mote(cx + (Math.random() - 0.5) * b.w * 0.7, b.y + b.h - 2, 0, -5, 0.8, '+', INK.sage);
      if (hasStatus(u, 'burn')) fx.mote(cx + (Math.random() - 0.5) * b.w * 0.8, b.y + b.h * (0.3 + Math.random() * 0.6), (Math.random() - 0.5) * 2, -7, 0.45, Math.random() > 0.5 ? '^' : '`', Math.random() > 0.5 ? INK.ember : INK.gold, -2);
      if (hasStatus(u, 'slow')) fx.mote(cx + (Math.random() - 0.5) * b.w * 0.7, b.y + b.h * 0.4, 0, 3, 0.7, ':', INK.teal, 12);
      if (hasStatus(u, 'haste')) fx.mote(cx + back * (b.w / 2), b.y + 2 + Math.random() * (b.h - 4), back * 16, 0, 0.25, '-', INK.dust);
    }
    // The lit look turns these round them itself, between the cells.
    continue;
  }
}

/** One random letter of the world's script, for ink dripping off a pen. */
function toScriptChar(): string {
  return toScript('aeilnorstu'[Math.floor(Math.random() * 10)]);
}
/**
 * One step toward night for each ink, keeping its hue as long as it has one. By day the lantern's dark is
 * shade, not black: a bright sky goes down these steps where the light does not reach, the way dusk does.
 */
const SHADE: number[] = [];
SHADE[INK.ink] = INK.ink;
SHADE[INK.panel] = INK.ink;
SHADE[INK.slate] = INK.panel;
SHADE[INK.dust] = INK.slate;
SHADE[INK.lilac] = INK.dust;
SHADE[INK.frost] = INK.lilac;
SHADE[INK.teal] = INK.dust;
SHADE[INK.sage] = INK.teal;
SHADE[INK.plum] = INK.slate;
SHADE[INK.rose] = INK.plum;
SHADE[INK.ember] = INK.plum;
SHADE[INK.brass] = INK.plum;
SHADE[INK.gold] = INK.brass;
SHADE[INK.bone] = INK.lilac;
SHADE[INK.paper] = INK.bone;
/** The field as the dark left it, before anyone was drawn on it: what shows through a shape in the dark. */
const darkBg = new Uint8Array(COLS * ROWS);
/** The name of the move now on its way, for looks that write it (letters raining). */
let lookWord = '';

/** The place this fight stands in, for the lit look. */
function litPlace(): { key: string; place: LitFrame['place'] } | null {
  const v = battleVista;
  if (!v) return null;
  // The First Name, and whatever else is met on the floor of the Ink Sea.
  const deep = (encounter === 'boss' && bossSetup.id === 'firstname') || (walkFightOn && walk.street === 'deep');
  const cold = walkFightOn && walk.kilnCold;
  const gone = encounter === 'wake';
  const room = walkFightOn && walk.indoorAir ? walk.street : undefined;
  const indoor = !!battleHall || !!v.under || deep || indoorsAt(v.cell) || (walkFightOn && !!walk.indoorAir);
  // The Blank Parish and the ring are open stones whatever stands round them; a chapter's street is its country's.
  return {
    key: battleHall && gallery ? `hall:${gallery.hall.id}:${battleHall.id}:${gallery.isRadiant}` : `${v.cell.x},${v.cell.y},${v.act},${v.light},${indoor},${deep},${cold},${room},${gone}`,
    place: { deep, cold, room, gone, terrain: v.cell.terrain, region: v.cell.region, landmark: v.cell.landmark, seed: v.cell.seed, light: v.light as LitFrame['place']['light'], rain: v.outside.rain, fog: v.outside.fog, act: v.act, indoor, hall: battleHall && gallery ? { plan: gallery.plan, cell: Math.round(battleHall.x), radiant: gallery.isRadiant, script: toScript } : undefined },
  };
}
/** Who is on the field, gathered as the page is drawn, for the lit look to stand up. */
const litStands: Stand[] = [];
/** And what is said over them: lives, turns, aims, the few words (lit/marks.ts). */
const litMarks: Mark[] = [];
function litStand(u: Unit, side: 'party' | 'foes', x: number, y: number, over: Partial<Stand> = {}): void {
  const a = spriteFor(u);
  const k = kicks.get(u.uid);
  const b = blendFor(u);
  litStands.push({
    uid: u.uid, key: u.def.sprite as string, side, x, y, w: a.w, h: a.h, pose: u.pose as Stand['pose'], from: b.from === u.pose ? null : (b.from as Stand['pose']), k: b.k,
    // Struck: white at once, and cooling over a fifth of a second. Thrown back whole, then they shake it off.
    hurt: k ? 0.36 * Math.exp(-Math.max(0, t - k.at) * 13) : 0,
    kick: k && t - k.at < 0.004 ? k.dx * 0.15 : 0, trembling: k ? Math.max(0, 1 - (t - k.at) / 0.34) : 0,
    // What flies is over the same ground as the rest of them, not far off behind the boats and the barrels.
    lift: side === 'foes' && KIN[u.def.id]?.hover && a.h < 15 ? Math.max(0, 35.5 - y - a.h) : 0,
    ward: hasStatus(u, 'ward'), hushed: hasStatus(u, 'silence'), state: side === 'foes' ? bossState(u) : undefined, hp: Math.max(0, u.hp) / u.def.stats.hp, dying: 0, dark: false, unmade: u.unmade, palms: 0, weapon: inv.equip[u.def.id as HeroKey]?.weapon ?? '',
    ...over,
  });
}

function drawBattle(): void {
  lit.ready(canvas);
  const lp = litPlace();
  litField = 38;
  lit.start();
  litStands.length = 0;
  litMarks.length = 0;
  darkBg.set(screen.bg);

  // Lampwrights' Row: the houses he has read stand up out of the water at the back of the street, lit.
  if (battle.ward) {
    while (houseRose.length < battle.houses) houseRose.push(t);
    houseRose.length = battle.houses;
  }

  // The shake moves the people on the field, as the blows land on them.
  const [ox, oy] = fx.shakeOffset();

  for (const f of battle.foes) {
    const died = deathAt.get(f.uid);
    if (f.hp <= 0 && died !== undefined && t - died < DEATH_TIME) {
      // Dying: the body comes apart its own way before only its dust is left.
      litStand(f, 'foes', f.x, f.y, { death: deathOf(f.def.sprite as string), dying: Math.min(1, (t - died) / DEATH_TIME) });
      continue;
    }
    if (f.hp <= 0) {
      continue;
    }
    if (f.def.id === 'vespera1' && (battle.glimpse > 0 || battle.turning > 0)) {
      // The veil parting, or coming down for good.
      const turnK = battle.glimpse > 0 ? glimpseK(battle.glimpse) : 1 - battle.turning / TURN_TIME;
      litStand(f, 'foes', f.x, f.y, { key: 'vesperaturn', state: { turn: turnK } });
    } else litStand(f, 'foes', f.x, f.y, { dark: battle.revealed <= 0 && !battle.lit(f) && !BOSSES[f.def.id] && f.def.id !== 'vespera2' });
    const a = spriteFor(f);
    // A foe past the lantern's reach is a shape in the dark; a boss always stands in its own light.
    if (battle.revealed <= 0 && !battle.lit(f) && !BOSSES[f.def.id] && f.def.id !== 'vespera2') {
    }
    const ratio = f.hp / f.def.stats.hp;
    if (f.def.id !== 'vespera1' && f.def.id !== 'vespera2' && !((BOSSES[f.def.id]?.w ?? 0) >= 26)) {
      // (Those who stand nearest have their feet at the very foot of the picture: it goes over them, not under the page.)
      litMarks.push({ k: 'life', id: f.uid, x: f.x + (a.w - 7) / 2, y: Math.min(36.4, f.y + a.h), w: 7, ratio, ink: ratio < 0.3 ? INK.ember : INK.rose });
    }
  }

  for (const p of battle.party) {
    const died = deathAt.get(p.uid);
    const falling = p.hp <= 0 && died !== undefined && t - died < 0.8;
    litStand(p, 'party', p.x, p.y, { dying: falling ? (t - died) / 0.8 : 0, down: p.hp <= 0 && !falling, palms: p.def.id === 'ilm' ? ilmPalms(p) : 0, ...(p.def.id === 'sera' && battle.seraWorn > 0 ? { unmade: Math.max(p.unmade, battle.seraWorn * 3) } : {}) });
    continue;
  }
  if (battle.ward) drawWard(battle.ward, ox, oy);
  const litG = screen.g.slice();
  const litFg = screen.fg.slice();
  drawAuras();
  if (litG && litFg) lit.takeLetters(screen, { g: litG, fg: litFg }, [3, 38]);
  if (battle.awaiting && battle.active?.side === 'party' && !startSaid) {
    startSaid = true;
    sayBark(battle.party[Math.floor(Math.random() * battle.party.length)], 'start', 0.85, true);
  }
  drawBubbles(Math.min(0.1, Math.max(0, t - lastBubbleT)));
  lastBubbleT = t;

  if (battle.active && battle.active.hp > 0) {
    const a = spriteFor(battle.active);
    const ink = battle.active.side === 'party' ? INK.gold : INK.ember;
    litMarks.push({ k: 'turn', x: battle.active.x + a.w / 2 - 0.5, y: Math.max(4.5, battle.active.y - 1.6), ink });
  }

  // A foe's tell: it gathers itself, and in the last moment before it lands a guard turns it.
  if (battle.tell && battle.runner && battle.tell.unit.hp > 0) {
    const u = battle.tell.unit;
    const a = spriteFor(u);
    const now = battle.runner.t;
    const cx = u.x + Math.floor(a.w / 2);
    if (now >= battle.tell.open - 0.3 && now <= battle.tell.close) {
      const open = now >= battle.tell.open;
      const call = isTouch() ? 'TOUCH  GUARD' : said('Z  GUARD');
      litMarks.push({ k: 'tell', x: cx, y: Math.max(7, u.y - 2.4), open, call });
    }
  }

  if (menu === 'target' && battle.awaiting) {
    const target = targetList()[Math.min(targetIdx, Math.max(0, targetList().length - 1))];
    if (target) {
      const a = spriteFor(target);
      const ink = hasStatus(target, 'ward') ? INK.gold : INK.ember;
      litMarks.push({ k: 'aim', x: target.x, y: target.y, w: a.w, h: a.h, ink });
      // (A boss already has its name and its health over its head.)
      if (!bossSaid(target)) {
        const text = `${target.def.short}  ${target.hp}/${target.def.stats.hp}${target.nameRead && target.nameId ? '  · NAME READ' : ''}`;
        litMarks.push({ k: 'word', x: Math.max(text.length * 0.55, Math.min(COLS - text.length * 0.55, target.x + a.w / 2 - 0.5)), y: Math.max(4.4, target.y - 3), text, ink, mid: true });
      }
    }
  }

  for (const f of battle.foes) {
    if (f.hp <= 0 || !bossSaid(f)) continue;
    const d = BOSSES[f.def.id];
    const name = f.def.id === 'vespera2' ? 'VESPERA · THE CHOIR' : f.def.id === 'vespera1' ? 'VESPERA · THE VEIL' : d!.name.toUpperCase();
    const hp = `${f.hp}/${f.def.stats.hp}`;
    const w = Math.max(28, name.length + 2 + hp.length);
    const x = Math.max(2, Math.min(150 - w, f.x + spriteFor(f).w / 2 - w / 2));
    const y = Math.max(5, f.y - 3);
    litMarks.push({ k: 'word', x, y, text: `${name}  ${hp}`, ink: INK.paper, size: 11.5, power: 1.1 });
    litMarks.push({ k: 'life', id: f.uid, x, y: y + 1.2, w, ratio: f.hp / f.def.stats.hp, ink: INK.rose });
    const meter = d?.meter?.(f);
    if (meter) litMarks.push({ k: 'word', x, y: y + 2.5, text: meter, ink: INK.gold, size: 10.5 });
  }
  if (teamBanner && t - teamBanner.at < 1.6) {
    const k = t - teamBanner.at;
    litMarks.push({ k: 'banner', y: 7, text: teamBanner.text, shown: Math.min(teamBanner.text.length, Math.floor(k * 40)), up: Math.min(1, k / 0.15, (1.6 - k) / 0.3) });
  }
  if (parryNote && t - parryNote.at < 0.9) {
    const u = battle.tell?.unit ?? battle.active;
    litMarks.push({ k: 'word', x: u ? u.x + spriteFor(u).w / 2 : 40, y: 5, text: parryNote.text, ink: parryNote.ink, mid: true, size: 14, power: 1.4 * Math.min(1, (0.9 - t + parryNote.at) / 0.3) });
  }
  if (lp) {
    const rain = battleVista?.outside.rain ?? 0;
    if (!lp.place.indoor) lit.rainOn(t, rain, weather.gusting);
    // Who stands behind the company, holding something back.
    const ally = battle.ally === 'vespera' ? { key: 'vespera1', x: 128, y: 6, a: foeArt('vespera1'), pose: 'cast' as const } : battle.ally === 'wren' ? { key: 'wren', x: 144, y: 19, a: heroArt('wren'), pose: 'idle' as const } : null;
    if (ally) litStands.push({ uid: 'ally', key: ally.key, side: 'party', x: ally.x + ox, y: ally.y + oy, w: ally.a.w, h: ally.a.h, pose: ally.pose, from: null, k: 1, hurt: 0, dying: 0, dark: false, unmade: 0, palms: 0, weapon: '' });
    lit.battle({
      houses: battle.ward ? houseRose.map((at) => Math.min(1, (t - at) / 1.1)) : [],
      t, place: lp.place, placeKey: lp.key, stands: litStands, wind: weather.gusting, rain: lp.place.indoor ? 0 : rain,
      flame: battle.flame, edge: battle.revealed > 0 ? null : (LANTERN_X - battle.reach()) * 6,
      flash: fx.flash, flashInk: fx.flashInk, fx, marks: litMarks,
      matte: (s) => {
        if (battleVista) drawVista(s, battleVista, t);
      },
    });
  } else fx.draw(screen, ox, oy);

  drawHeader(screen, battle);
  drawQueue(screen, battle);
  drawPartyWindow(screen, battle, t);
  drawLogWindow(screen, battle);
  drawCommandWindow(screen, battle, hudState(), t);
  drawFooter(screen);
  battleHits();
}

/** What a mouse can do in a fight, as the page stands: the rows of the menu, whoever can be aimed at, and AUTO. */
function battleHits(): void {
  if (isTouch()) return;
  const own = battle.awaiting && !battle.runner && !battle.outcome && battle.active?.side === 'party';
  if (autoBattle.on && !battle.outcome) hit(1, 38, 38, 58, undefined, () => keys.push('auto'));
  // While a blow is on its way, a click anywhere is the hand that turns it.
  else if (!own) hit(0, 0, COLS, 58, undefined, () => keys.push('confirm'), { plain: true });
  else if (menu === 'target') {
    // (The menu itself, as for a finger: back.)
    hit(1, 38, 38, 54, undefined, () => keys.push('cancel'));
    const aim = (i: number): void => {
      if (i === targetIdx) return;
      targetIdx = i;
      audio.sfx('move');
    };
    const cell = (c: { x: number; y: number }): { x: number; y: number } => ({ x: Math.floor(c.x), y: Math.floor(c.y) });
    hit(0, 3, COLS, 38, (c) => aim(aimedAt(cell(c))), () => keys.push('confirm'), { is: (c) => aimedAt(cell(c)) >= 0 });
    // The company's names in their own window are the company, too.
    targetList().forEach((u, i) => {
      const at = battle.party.indexOf(u);
      if (at >= 0) hit(41, 40 + at * 4, 96, 43 + at * 4, () => aim(i), () => keys.push('confirm'));
    });
  } else for (const h of commandHits) rowHit(h.x0, h.y0, h.x1 + 1, h.y1 + 1, h.idx === sel, () => (sel = h.idx));
  hit(autoHit.x0, 58, autoHit.x1 + 1, 60, undefined, () => keys.push('auto'));
}

/** Whether a foe carries its name and its health over its head all the time. */
const bossSaid = (u: Unit): boolean => u.def.id === 'vespera1' || u.def.id === 'vespera2' || (BOSSES[u.def.id]?.w ?? 0) >= 26;

function targetList(): Unit[] {
  if (targetSide === 'foes') return battle.living('foes');
  // On the Row, Ilm can be healed like anyone in the party.
  const ward = battle.ward && battle.ward.hp > 0 ? [battle.ward] : [];
  if (pendingItem?.id === 'tonic' || pendingSkill?.id === 'lastRite') return [...battle.party, ...ward];
  return [...battle.living('party'), ...ward];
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
    // What is being aimed, said again while choosing who at: on a phone this is where it is read.
    hint = pendingSkill ? `${pendingSkill.name.toUpperCase()}  ${pendingSkill.desc}` : pendingItem ? pendingItem.desc : 'Choose a target.';
  } else if (menu === 'switch') {
    const w = battle.waiting()[sel];
    hint = w ? `${w.def.name}, ${w.def.role.toLowerCase().replace('quire', 'Quire')}. Steps in and acts now.` : 'Back to the commands.';
  } else if (menu === 'command' && sel === 4) {
    hint = battle.waiting().length ? 'Trade places with someone waiting.' : 'No one is waiting.';
  } else if (menu === 'command' && sel === 5) {
    hint = 'Act with another of the party. Pick who, then what for.';
  } else if (menu === 'command' && sel === 6) {
    hint = battle.namesToSay().length ? 'Say a name you hold to a foe, or burn it in the lantern.' : 'No names held. Read them off foes in the light.';
  } else if (menu === 'command' && sel === 7) {
    hint = `The light reaches ${battle.reach()} across the field. Past it, blows can miss.`;
  }
  let rows: HudState['rows'];
  if (menu === 'partner' && active) {
    rows = partners().map((u) => ({ label: `${u.def.short}  ${pairName(active.def.id as HeroKey, u.def.id as HeroKey)}`, ok: true, note: `${u.mp}` }));
    rows.push({ label: 'Back', ok: true });
    hint = 'Who with? They give up their next turn.';
  } else if (menu === 'goal' && active && pendingPartner) {
    const p = pendingPartner;
    rows = GOALS.map((g) => ({ label: GOAL_LABEL[g], ok: battle.canTeam(active, p, g), note: `${GOAL_COST[g]}` }));
    rows.push({ label: 'Back', ok: true });
    const g = GOALS[sel];
    hint = g ? teamDesc(g, active.def.id as HeroKey, p.def.id as HeroKey) : 'Back to who.';
  } else if (menu === 'names') {
    const names = battle.namesToSay();
    rows = names.map((id) => ({ label: NAMES[id]?.name ?? id, ok: true, note: battle.burned.has(id) ? 'burnt' : '' }));
    rows.push({ label: 'Back', ok: true });
    const id = names[sel];
    hint = id ? NAMES[id]?.where ?? '' : 'Back to the commands.';
  } else if (menu === 'nameHow') {
    const burnt = !!pendingName && !battle.canBurn(pendingName);
    rows = [
      { label: 'Say it to...', ok: true },
      { label: 'Burn it', ok: !burnt },
      { label: 'Back', ok: true },
    ];
    hint = sel === 0 ? 'Say it to whoever it belongs to, or whoever loved them: they can go.' : sel === 1 ? 'Hits harder and lights further, this turn and the next two. Something comes to see.' : 'Back.';
  } else if (menu === 'lantern') {
    const oil = battle.items.find((st) => st.item.id === 'oil')?.count ?? 0;
    rows = [
      { label: 'Turn it up', ok: battle.flame < 3 && battle.oil > 0 },
      { label: 'Turn it down', ok: battle.flame > 0 },
      { label: 'Feed it', ok: oil > 0 && battle.oil < 100, note: `${oil}` },
      { label: 'Back', ok: true },
    ];
    hint = sel === 0 ? 'Further light, faster burning.' : sel === 1 ? 'Less light, longer burning.' : sel === 2 ? 'A flask of lamp oil: +40.' : 'Back.';
    if (active?.def.id === 'sera' && sel < 3) hint += ' Sera does it without stopping.';
  }
  const list = targetList();
  const target = menu === 'target' ? list[Math.min(targetIdx, Math.max(0, list.length - 1))] ?? null : null;
  const reserves = battle.waiting().map((u) => ({ name: u.def.short, hp: `${u.hp}/${u.def.stats.hp}` }));
  return { menu, sel, active, target, skills, items, hint, reserves, rows, choose: (i) => (sel = i) };
}

/** A place as the header has it, in capitals, said in a sentence: FERROW GREEN, Ferrow Green. */
const placeSaid = (place: string): string =>
  place.toLowerCase().replace(/(^|[ -])([a-z])/g, (_, a: string, b: string) => a + b.toUpperCase()).replace(/ (Of|The|And|In|On|At|By|Under|Over|To|Where)(?= )/g, (w) => w.toLowerCase());

function drawResults(win: boolean): void {
  const lp = litPlace();
  if (lp && battleVista) {
    // The place it happened in, and whoever is still on their feet in it, either side of the page.
    const up = battle.party.filter((p) => p.hp > 0).slice(0, 4);
    litPicture({ v: battleVista, indoor: lp.place.indoor, sunk: 0, key: lp.key }, 80, 55, up.map((p, i) => ({ key: p.def.sprite as string, x: [12, 148, 4, 156][i], foot: i < 2 ? 55 : 51, tall: heroArt(p.def.sprite as HeroKey).h * 1.15, flip: i % 2 === 0, unmade: p.unmade })));
    screen.hole(0, 0, COLS, ROWS);
  } else {
    screen.fill(0, 0, 160, 60, INK.ink);
  }
  screen.window(24, 8, 112, 44);
  screen.text(30, 10, win ? (battle.endedByName ? 'GIVEN BACK' : 'THE PAGE TURNS') : 'THE PAGE CLOSES', INK.brass);
  screen.hline(30, 12, 100, '-', INK.dust);
  const court = battle.encounter === 'court';
  const district = DISTRICTS.find((d) => d.id === battle.encounter);

  const old = battle.encounter === 'old';
  const downs = battle.encounter === 'downs';
  const salt = battle.encounter === 'salt';
  const glass = battle.encounter === 'glass';
  const quire = battle.encounter === 'quire';
  const bell = battle.encounter === 'bell';
  // What came up at sea is a fight of the road's kind, fought from the boat.
  const afloat = battle.encounter === 'road' && !!roadSetup.company;
  // On the islands and after them (walked as the bell towns are), and after anyone with a name of their own, it is the place that is quiet.
  const afterFlood = (bell && storyFlags.has('ch15')) || (battle.encounter === 'boss' && !court);
  if (win) {
    const road = battle.encounter === 'road';
    if (battle.endedByName && battle.givenBack.length) {
      // No fanfare: the name, and the quiet after it.
      const names = battle.givenBack.slice(-3).join(', ').toUpperCase();
      screen.tracked(30, 16, names.length > 48 ? names.slice(0, 48) : names, INK.gold, 1);
      screen.text(30, 19, 'They remembered, and went.', INK.ink);
    } else screen.tracked(30, 16, afterFlood ? 'THE LANTERN STILL LIT' : road ? (afloat ? 'THE WATER CLOSES' : 'THE ROAD GOES ON') : old ? 'STILL AGAIN' : court || downs || salt || glass || quire || bell || below() ? 'THE LANTERN STILL LIT' : 'THE STREET STAYS LIT', INK.gold, 1);
    if (!battle.endedByName)
      screen.text(
        30,
        19,
        road && afloat
          ? 'Pell takes up the pole again.'
          : road || old || afterFlood
          ? `${placeSaid(battle.place)} is quiet again.`
          : downs
            ? 'The ash settles on the Downs.'
            : salt
              ? 'The pans lie still again.'
            : glass
              ? 'The orchard rings, and settles.'
            : quire
              ? 'The Stacks are in order again.'
            : bell
              ? 'The bells go on ringing names. The hills are still.'
            : court
              ? 'Vespera is quiet. The water lets go of Vell.'
              : below()
                ? 'The tunnel is quiet again, apart from the valves.'
                : `${district?.name ?? 'The street'} holds its light.`,
        INK.ink,
      );
    screen.hline(30, 22, 100, '-', INK.slate);
    const rows: Array<[string, string]> = [
      ['TURNS', String(battle.turnsTaken)],
      ['DAMAGE', String(battle.damageDealt)],
      ['ITEMS', String(battle.itemsUsed)],
      ...(battle.released ? [['LET GO BY NAME', String(battle.released)] as [string, string]] : []),
      ...(battle.parries ? [['GUARDED IN TIME', String(battle.parries)] as [string, string]] : []),
      ['STANDING', ((up) => up.join(up.length > 5 ? ' ' : '  '))([...battle.party, ...battle.reserve].filter((p) => p.hp > 0).map((p) => p.def.short)) || 'none'],
    ];
    // Everything under the rule sits a row higher than it used to, so that what the company learned
    // never runs into CONTINUE.
    screen.text(90, 24, 'MARKS', INK.slate);
    screen.text(100, 24, `+${rehearsing ? 0 : REWARD[battle.encounter] ?? 0}`, INK.brass);
    screen.text(90, 26, 'PURSE', INK.slate);
    screen.text(100, 26, `${inv.marks}`, INK.ink);
    if (victoryLine) {
      screen.text(90, 28, victoryLine.who, INK.brass);
      screen.readParagraph(90, 29, 40, `"${victoryLine.text}"`, readFresh('victory', victoryLine.text, t, 60) + 2, INK.ink, INK.brass, 2);
    }
    const rowStep = rows.length > 4 ? 1 : 2;
    rows.forEach(([k, v], i) => {
      screen.text(30, 24 + i * rowStep, k, INK.slate);
      screen.text(46, 24 + i * rowStep, v, INK.ink);
    });
    screen.hline(30, 31, 100, '-', INK.slate);
    const line = court
      ? 'Vespera is gone downriver, unbeaten, only finished for tonight. The drowned court folds back into its page.'
      : battle.encounter === 'guild'
        ? 'The guild who stayed down here are wax on the cistern floor. Nobody cut their lines either.'
        : below()
          ? 'Whatever came along the pipes has gone back to the dark.'
          : old
            ? 'Older than any name, and nothing to read on it. It goes back to keeping the place.'
            : downs
              ? 'Nothing that was burned comes back. What is left goes back to the dark of the moor.'
              : salt
                ? 'Salt goes back to salt, and the water closes over where it stood.'
              : glass
                ? 'Glass goes back to sand in the grass, and the tree it came off goes on asking.'
              : quire
                ? 'Ink goes back to ink, and the page it stood up from is a little whiter.'
              : afterFlood
                ? 'What stood there goes down the way it came up.'
              : bell
                ? 'Somewhere a bell rings a name it has rung every day for years. It does not notice the gap.'
          : battle.encounter === 'road'
            ? battle.released
              ? 'Some of what you met out here was someone once, and went home with their name.'
              : afloat
                ? 'It goes down the way it came up. In a little while there is nothing on the water but the lamp.'
                : 'Whatever it was, it was someone once. The road does not say who.'
            : (district?.saved ?? '').split('. ')[0].replace(/\.?$/, '.');
    // The rest of the street's page follows the fight, where there is one.
    if (line.length > 1) screen.paragraph(30, 32, 100, line, INK.slate, 2);
    drawGrowth(30, line.length > 100 ? 35 : 34);
  } else {
    screen.tracked(30, 16, 'THE LANTERN GUTTERS', INK.ember, 1);
    screen.text(30, 19, 'The Choir keeps the page.', INK.ink);
    screen.hline(30, 22, 100, '-', INK.slate);
    // What breaks them: the element the foes here are weakest to, read off them, for fights without their own advice.
    const weak = (): string => {
      const tally: Record<string, number> = {};
      for (const u of battle.foes) for (const [el, v] of Object.entries(u.def.affinities ?? {})) if ((v as number) > 1.2) tally[el] = (tally[el] ?? 0) + (v as number);
      const best = Object.entries(tally).sort((a, b) => b[1] - a[1])[0];
      return best ? ` They are weak to ${best[0]}.` : '';
    };
    const advice =
      old
        ? `Something here is older than the company and stronger.${weak()} Retreat to the road and come back when you have grown: the country around it is gentler.`
        : downs || salt || glass || quire || bell || battle.encounter === 'road' || battle.encounter === 'boss' || battle.encounter === 'wake' || battle.encounter === 'clock'
          ? `Keep the lantern up and guard as the blows land.${weak()}`
          : below()
        ? 'They come sooner for someone carrying names. Cut a name into a dead lamp to rest by it, or let one go at the drain.'
        : battle.encounter === 'oil'
        ? 'Light hurts them and fire does nothing. Ward Salt gives back what Gutter unwrites.'
        : battle.encounter === 'ferry'
          ? 'Bring Odalys in with Switch. Brine Hook slows the bells; Salt Line clears the slow their tolling leaves.'
          : battle.encounter === 'row'
            ? 'Keep Ilm standing while he reads. He can be healed like anyone in the party.'
          : battle.phase === 1
            ? 'The Warden hastes its bells: Errata strikes the haste out. Ward before the Lament.'
            : 'Ward before Refrain. Veil Rend follows the drop of her veil. Salt Line answers Unmake.';
    screen.paragraph(30, 25, 100, advice, INK.slate, 4);
  }

  // A chapter's fight has nowhere to go but up again; an Old Place and the road can be left.
  const onRoad = old || battle.encounter === 'road' || (battle.encounter === 'boss' && bossSetup.back === 'road');
  const options = win ? ['CONTINUE', 'CODEX'] : rehearsing ? ['RETRY', 'BACK TO THE CODEX'] : onRoad ? ['RETRY', afloat ? 'BACK TO THE BOAT' : 'BACK TO THE ROAD'] : fromWalk() ? ['STAND AGAIN', battle.encounter === 'boss' && bossSetup.id === 'firstname' ? 'LET IT SLEEP' : 'TITLE'] : ['RETRY', below() ? 'BACK TO THE LAMP' : 'MAP'];
  options.forEach((label, i) => {
    const y = 46 + i * 2;
    const active = i === optSel;
    rowHit(28, y - 1, 53, y + 1, active, () => (optSel = i));
    if (active) {
      screen.fill(29, y - 1, 22, 2, INK.ink);
      screen.set(29, y, Math.sin(t * 7) > -0.4 ? '>' : ' ', INK.gold);
    }
    screen.text(31, y, label, active ? INK.paper : INK.slate);
  });
  hints(screen, 56, 48, win ? 'Z  choose     X  go on' : rehearsing ? 'Z  choose     X  the codex     R  retry' : onRoad ? (afloat ? 'Z  choose     X  the boat' : 'Z  choose     X  the road') : fromWalk() ? 'Z  choose     X  stand again' : 'Z  choose     X  map     R  retry', INK.dust);
}

// ------------------------------------------------------------------ Act I: the map and the story pages

// ------------------------------------------------------------------ marks, the pack and Nan Tolly's stall

/** The company after a fight: each one's level, what they gained toward the next, and anything new. */
function drawGrowth(x: number, y: number): void {
  if (!growth.length) return;
  screen.text(x, y, 'THE COMPANY', INK.gold);
  const news: string[] = [];
  const per = growth.length > 6 ? 4 : 3;
  growth.forEach((g, i) => {
    const cx = x + (i % per) * (per === 4 ? 26 : 34);
    const cy = y + 2 + Math.floor(i / per) * 3;
    const rec = inv.levels[g.key];
    const up = g.to > g.from;
    screen.text(cx, cy, g.key.toUpperCase(), up ? INK.gold : g.gained ? INK.ink : INK.dust);
    screen.text(cx + 8, cy, `LV ${rec.lv}`, up ? INK.gold : INK.slate);
    screen.text(cx + 15, cy, g.gained ? `+${g.gained}` : 'waited', g.gained ? INK.brass : INK.dust);
    screen.bar(cx, cy + 1, 22, rec.lv >= LEVEL_CAP ? 1 : rec.xp / xpToNext(rec.lv), up ? INK.gold : g.gained ? INK.sage : INK.dust, INK.dust);
    if (up) news.push(`${g.key.charAt(0).toUpperCase()}${g.key.slice(1)} ${g.to - g.from > 1 ? `climbs to level ${g.to}` : `reaches level ${g.to}`}${g.learned.length ? ` and learns ${g.learned.join(' and ')}` : ''}.`);
  });
  if (news.length) screen.paragraph(x, y + 8, 100, news.join(' '), INK.ink, 2);
}

/** A won fight pays in marks, and whatever was used out of the pack stays used. */
function commitWin(): void {
  // Someone still standing says what they say when it is over.
  const standing = battle.party.filter((p) => p.hp > 0);
  const who = standing[Math.floor(Math.random() * standing.length)];
  const text = who ? bark(who.def.id, 'victory') : null;
  // A fight ended with a name gets no cheer from anyone.
  victoryLine = who && text && !battle.endedByName ? { who: who.def.short, text } : null;
  if (!rehearsing) {
    for (const st of battle.items) inv.items[st.item.id] = st.count;
    inv.marks += REWARD[battle.encounter] ?? 0;
    // A boss given a name has it now: Sera stops carrying it.
    for (const id of battle.saidBack) setFate(id, 'given');
  }
  // What the company learned from it. A rehearsal is only a rehearsal: it teaches nothing.
  // On the road, what mana they spent stays spent until a Waystone.
  if (!rehearsing && (battle.encounter === 'road' || (battle.encounter === 'boss' && bossSetup.back === 'road'))) {
    for (const u of [...battle.party, ...battle.reserve]) inv.mana[u.def.id as Hero] = u.mp;
  }
  // Only whoever stood in the light during the fight learns from it.
  growth = rehearsing || battle.asking ? [] : award(inv.levels, battle.foes.filter((f) => !f.drawn).map((f) => f.def.id), [...battle.fought] as Hero[], COMPANY.filter((h) => battle.party.concat(battle.reserve).some((u) => u.def.id === h)), (battle.released ? 1.25 : 1) * (battle.old ? 2 : 1) * (battle.encounter === 'road' ? roadSetup.pay ?? 1 : 1), battle.foeLevel);
  if (growth.some((g) => g.to > g.from)) audio.sfx('level');
  // A street saved, a boss ended: the Lantern burns stronger for it.
  if (!rehearsing) {
    if (battle.encounter === 'oil' || battle.encounter === 'ferry' || battle.encounter === 'row' || battle.encounter === 'court') lightBy(12);
    else if (battle.encounter === 'boss' && !battle.asking) lightBy(10);
  }
}

const SHOP_TABS = ['ITEMS', 'WEAPONS', 'WEARABLES', 'SPELLS', 'EQUIP'];
const TAB_SPELLS = 3;
const TAB_EQUIP = 4;
/** Who keeps the stall: Nan Tolly in the Lamplighters' hall, or Tamsin Quill on her boat at the Reedways. */
let shopKeeper: 'nan' | 'tamsin' = 'nan';
let shopBack: Scene = 'map';
/** Everyone in the company now (Ilm and Wren too, once they walk with Sera): who the stall can dress. */
function shopParty(): Hero[] {
  return rosterNow();
}
/** Rows per person on the stall's right page: four, or three once the company is too big for four. */
const shopGap = (): number => (shopParty().length > 4 ? 3 : 4);
let shopTab = 0;
let shopSel = 0;
/** Choosing who puts on what was just bought. */
let shopPick: { id: string; sel: number; spell?: boolean } | null = null;
let shopLine = '';

function openShop(keeper: 'nan' | 'tamsin' = 'nan', back: Scene = 'map'): void {
  shopKeeper = keeper;
  shopBack = back;
  shopTab = 0;
  shopSel = 0;
  shopPick = null;
  shopLine = keeper === 'nan' ? 'Marks, love. Not names. I only take the one kind.' : 'Tamsin Quill. I sell what people bring me, and people bring me all sorts. Mind the jars.';
  // The first time, who she is and why she is still anyone.
  if (keeper === 'nan' && !storyFlags.has('nan')) {
    storyFlags.add('nan');
    shopLine = 'Nan Tolly, love. Eleven of us were out on the rounds with our own lamps when they sang the walls. Marks, please. Not names.';
  }
  // Nan keeps a shop with a door; Tamsin sells off the back of a cart.
  if (keeper === 'nan') audio.sfx('door');
  go('shop');
}

/** Whether someone it suits has yet to learn a tome but is not with the company to learn it. */
function tomeAbsent(id: string): boolean {
  const tome = TOMES.find((x) => x.id === id)!;
  return tome.who.some((h) => !shopParty().includes(h) && !(inv.spells[h] ?? []).includes(id));
}

/** Who can still learn a tome: those with the company it suits who have not learned it yet. */
function tomeLearners(id: string): Hero[] {
  const tome = TOMES.find((x) => x.id === id)!;
  return tome.who.filter((h) => shopParty().includes(h) && !(inv.spells[h] ?? []).includes(id));
}

interface ShopRow {
  label: string;
  price?: number;
  note?: string;
  ok: boolean;
  id: string;
  hero?: Hero;
  slot?: 'weapon' | 'wear';
}

function shopRows(): ShopRow[] {
  if (shopTab === 0) {
    return ACT_ONE_STOCK.items.map((it) => {
      const item = ALL_ITEMS.find((x) => x.id === it.id)!;
      return { label: item.name, price: it.price, note: `x${inv.items[it.id] ?? 0}`, ok: inv.marks >= it.price, id: it.id };
    });
  }
  if (shopTab === TAB_SPELLS) {
    // Tamsin's rare stock waits for her ledger to be closed; and once it is, she is out of the grief line.
    return TOMES.filter((x) => x.keeper === shopKeeper && (!x.after || storyFlags.has(x.after)) && !(x.id === 't_griefjar' && storyFlags.has('tamsin:done'))).map((tome) => {
      const left = tomeLearners(tome.id);
      return { label: tome.skill.name, price: left.length ? tome.price : undefined, note: left.length ? tome.who.map((h) => h[0].toUpperCase()).join(' ') : tomeAbsent(tome.id) ? 'not here' : 'learned', ok: left.length > 0 && inv.marks >= tome.price, id: tome.id };
    });
  }
  if (shopTab === 1 || shopTab === 2) {
    const stock = shopKeeper === 'tamsin' ? TAMSIN_STOCK : ACT_ONE_STOCK;
    // Gear for someone who doesn't walk with Sera yet isn't put out: the Mother-Pane Shears wait for Wren.
    const rare = shopKeeper === 'tamsin' && shopTab === 2 && storyFlags.has('tamsin:done') ? ['emptyjar'] : [];
    const ids = [...(shopTab === 1 ? stock.weapons : stock.wear), ...rare].filter((id) => !gear(id)?.who || shopParty().includes(gear(id)!.who as Hero));
    return ids.map((id) => {
      const g = gear(id)!;
      const n = owns(id);
      return { label: g.name, price: g.price, note: n ? `own ${n}` : g.who ? g.who.toUpperCase() : '', ok: inv.marks >= g.price, id };
    });
  }
  const rows: ShopRow[] = [];
  for (const h of shopParty()) {
    const e = inv.equip[h];
    rows.push({ label: `${h.toUpperCase().padEnd(7, ' ')}${gear(e.weapon)?.name ?? '-'}`, ok: true, id: e.weapon, hero: h, slot: 'weapon' });
    rows.push({ label: `       ${gear(e.wear)?.name ?? '(nothing worn)'}`, ok: true, id: e.wear ?? '', hero: h, slot: 'wear' });
  }
  return rows;
}

function shopKey(k: string): void {
  if (shopPick?.spell) {
    // Who learns the spell just chosen: only those it suits who don't know it yet.
    const who = tomeLearners(shopPick.id);
    if (k === 'up') shopPick.sel = (shopPick.sel + who.length) % (who.length + 1);
    if (k === 'down') shopPick.sel = (shopPick.sel + 1) % (who.length + 1);
    if (k === 'cancel' || (k === 'confirm' && shopPick.sel === who.length)) {
      shopLine = shopKeeper === 'nan' ? 'Think on it. It keeps.' : 'No hurry. Nobody ever wants these back.';
      shopPick = null;
      return;
    }
    if (k === 'confirm') {
      const tome = TOMES.find((x) => x.id === shopPick!.id)!;
      const h = who[shopPick.sel];
      if (inv.marks < tome.price) {
        audio.sfx('deny');
        shopLine = "That's more brass than you're carrying.";
        shopPick = null;
        return;
      }
      inv.marks -= tome.price;
      inv.spells[h] = [...(inv.spells[h] ?? []), tome.id];
      audio.sfx('tome');
      shopLine = `${h.charAt(0).toUpperCase()}${h.slice(1)} knows ${tome.skill.name} now. It doesn't come out again, mind.`;
      shopPick = null;
    }
    return;
  }
  if (shopPick) {
    if (k === 'up') shopPick.sel = (shopPick.sel + shopParty().length) % (shopParty().length + 1);
    if (k === 'down') shopPick.sel = (shopPick.sel + 1) % (shopParty().length + 1);
    if (k === 'cancel' || (k === 'confirm' && shopPick.sel === shopParty().length)) {
      shopLine = "In the pack it goes. It'll keep.";
      shopPick = null;
      return;
    }
    if (k === 'confirm') {
      const h = shopParty()[shopPick.sel];
      equipPiece(h, shopPick.id);
      shopLine = `There. That suits ${h === 'sera' ? 'you' : h === 'odalys' ? 'her, whatever she says' : h === 'wren' ? 'her. Mind the glass' : 'them'}.`;
      shopPick = null;
    }
    return;
  }
  const rows = shopRows();
  if (k === 'left' || k === 'right') {
    shopTab = (shopTab + (k === 'left' ? SHOP_TABS.length - 1 : 1)) % SHOP_TABS.length;
    shopSel = 0;
    return;
  }
  if (k === 'up' && rows.length) shopSel = (shopSel + rows.length - 1) % rows.length;
  if (k === 'down' && rows.length) shopSel = (shopSel + 1) % rows.length;
  if (k === 'cancel') {
    if (shopKeeper === 'nan') audio.sfx('doorShut');
    go(shopBack);
    return;
  }
  if (k !== 'confirm') return;
  const row = rows[shopSel];
  // (Tamsin's weapons are Ilm's and Wren's: with neither aboard there is nothing on that page.)
  if (!row && shopTab !== TAB_SPELLS) {
    audio.sfx('deny');
    return;
  }
  if (shopTab === TAB_SPELLS) {
    if (!row || !tomeLearners(row.id).length) {
      audio.sfx('deny');
      shopLine = row && tomeAbsent(row.id) ? 'Nobody with you could read that one.' : 'Everyone who could read that one already has.';
      return;
    }
    if (!row.ok) {
      audio.sfx('deny');
      shopLine = "That's more brass than you're carrying.";
      return;
    }
    shopPick = { id: row.id, sel: 0, spell: true };
    shopLine = 'Who is going to learn it?';
    return;
  }
  if (shopTab === TAB_EQUIP) {
    // Equip: each press puts on the next piece that fits, from what they have and what is in the pack.
    const h = row.hero!;
    if (row.slot === 'weapon') {
      const options = [inv.equip[h].weapon, ...inv.pack.filter((id) => gear(id)?.slot === 'weapon' && gear(id)?.who === h)];
      const uniq = [...new Set(options)];
      if (uniq.length < 2) {
        shopLine = `That's the only ${h === 'sera' ? 'blade' : 'one'} ${h === 'sera' ? 'you have' : 'they have'}.`;
        return;
      }
      equipPiece(h, uniq[1]);
    } else {
      const wear = [...new Set(inv.pack.filter((id) => gear(id)?.slot === 'wear'))];
      if (!wear.length && !inv.equip[h].wear) {
        shopLine = 'Nothing in the pack to put on. I can fix that.';
        return;
      }
      if (!wear.length) unwear(h);
      else equipPiece(h, wear[0]);
    }
    audio.sfx('equip');
    return;
  }
  if (!row.ok || row.price === undefined) {
    audio.sfx('deny');
    shopLine = "That's more brass than you're carrying.";
    return;
  }
  inv.marks -= row.price;
  audio.sfx('coins');
  if (shopTab === 0) {
    inv.items[row.id] = (inv.items[row.id] ?? 0) + 1;
    shopLine = ['Mind how you go.', "That's the last of the good batch.", 'Keep it dry.'][Math.floor(t * 7) % 3];
    return;
  }
  const g = gear(row.id)!;
  inv.pack.push(g.id);
  if (g.slot === 'weapon' && g.who) {
    equipPiece(g.who, g.id);
    shopLine = `${g.who === 'sera' ? 'Yours' : g.who.charAt(0).toUpperCase() + g.who.slice(1) + "'s"} now. The old one's in the pack.`;
  } else {
    shopPick = { id: g.id, sel: 0 };
    shopLine = 'Who is it for?';
  }
}

function statLine(h: Hero): string {
  const d = equippedDef(h).stats;
  return `HP ${d.hp}  MP ${d.mp}  ATK ${d.atk}  DEF ${d.def}  MAG ${d.mag}  RES ${d.res}  SPD ${d.spd}`;
}

let stallAt = 0;
let stallSeen = -9;
/** What the keeper said last, and when: their mouth goes with it. */
let stallLine = '';
let stallSaid = -9;
function drawShop(): void {
  screen.fill(0, 0, COLS, ROWS, INK.ink);
  const nan = shopKeeper === 'nan';
  // After the Flood she is on a crate of jars on the Kiln Island, by no boat anyone has seen.
  const crate = !nan && storyFlags.has('ch15');
  const board = nan ? "NAN TOLLY'S STALL" : crate ? "TAMSIN QUILL'S CRATE" : "TAMSIN QUILL'S BOAT";
  screen.sweep(2, 1, board, readFresh('shop', board, t), INK.gold, INK.brass, INK.paper);
  screen.text(nan ? 21 : crate ? 24 : 23, 1, nan ? "THE LAMPLIGHTERS' HALL" : crate ? 'ON THE KILN ISLAND' : 'MOORED AT THE REEDWAYS', INK.lilac);
  const purse = `${inv.marks} MARKS`;
  screen.text(157 - purse.length, 1, purse, INK.brass);
  screen.hline(0, 2, COLS, '-', INK.slate);

  // The stall: shelves of jars and coats in the drowned hall, and Nan behind her counter.
  screen.window(2, 4, 40, 52);
  if (t - stallSeen > 0.5) stallAt = t;
  if (stallLine !== shopLine) {
    stallLine = shopLine;
    stallSaid = t;
  }
  stallSeen = t;
  lit.start();
  lit.model(stallModel(nan ? 'nan' : crate ? 'crate' : 'boat', {
    t, wind: weather.gusting * 0.5 + 0.1, up: Math.min(1, (t - stallAt) / 0.5), said: t - stallSaid,
  }));
  litPage.rows = ROWS;
  screen.hole(3, 5, 38, 34);
  screen.text(5, 41, nan ? 'NAN TOLLY' : 'TAMSIN QUILL', INK.brass);
  screen.readParagraph(5, 43, 34, `"${shopLine}"`, readFresh('keeper', shopLine, t, 60) + 2, INK.ink, INK.brass, 8);

  // The list.
  screen.window(44, 4, 60, 52);
  let tx = 47;
  SHOP_TABS.forEach((tab, i) => {
    const on = i === shopTab;
    if (!shopPick && !on) hit(tx - 2, 5, tx + tab.length + 2, 8, undefined, () => {
      shopTab = i;
      shopSel = 0;
      audio.sfx('move');
    });
    if (on) screen.fill(tx - 1, 6, tab.length + 2, 1, INK.ink);
    screen.text(tx, 6, tab, on ? INK.paper : INK.slate);
    tx += tab.length + 4;
  });
  screen.hline(46, 8, 56, '-', INK.slate);
  const rows = shopRows();
  rows.forEach((row, i) => {
    const y = 10 + i * 2;
    const on = i === shopSel && !shopPick;
    if (!shopPick) rowHit(45, y - 0.5, 103, y + 1.5, on, () => (shopSel = i));
    if (on) {
      screen.fill(46, y, 56, 1, INK.ink);
      screen.set(45, y, Math.sin(t * 7) > -0.4 ? '>' : ' ', INK.gold);
    }
    screen.text(47, y, row.label, !row.ok ? (on ? INK.lilac : INK.dust) : on ? INK.paper : INK.slate);
    if (row.note) screen.text(84, y, row.note, on ? INK.bone : INK.dust);
    if (row.price !== undefined) {
      const p = `${row.price}`;
      screen.text(101 - p.length, y, p, row.ok ? (on ? INK.gold : INK.brass) : on ? INK.lilac : INK.dust);
    }
  });
  screen.hline(46, 50, 56, '-', INK.slate);
  hints(screen, 47, 52, shopPick?.spell ? 'UP/DOWN  who     Z  learn it     X  not yet' : shopPick ? 'UP/DOWN  who     Z  put it on     X  pack' : shopTab === TAB_EQUIP ? 'UP/DOWN  choose     Z  change     X  leave' : 'UP/DOWN  choose     Z  buy     X  leave', INK.dust);
  screen.text(47, 54, 'LEFT/RIGHT  items, weapons, wearables, spells, equip', INK.dust);

  // The details: what a thing does, and for gear, what it would change for each of them.
  screen.window(106, 4, 52, 52, 'DETAILS');
  const row = rows[Math.min(shopSel, rows.length - 1)];
  if (shopTab === 0 && row) {
    const item = ALL_ITEMS.find((x) => x.id === row.id)!;
    screen.text(109, 8, item.name, INK.ink);
    screen.paragraph(109, 10, 46, item.desc, INK.slate, 4);
    screen.text(109, 16, `IN THE PACK  ${inv.items[row.id] ?? 0}`, INK.brass);
    return;
  }
  if (shopTab === TAB_SPELLS && row) {
    // A spell: what it does, what it costs to cast, and who can learn it.
    const tome = TOMES.find((x) => x.id === row.id)!;
    const k = tome.skill;
    screen.text(109, 8, k.name, INK.ink);
    screen.paragraph(109, 10, 46, k.desc, INK.slate, 4);
    const what = k.kind === 'heal' ? 'HEAL' : k.kind === 'buff' ? (k.status ?? 'buff').toUpperCase() : k.kind === 'status' ? (k.status ?? '').toUpperCase() : `${k.element === 'none' ? (k.kind === 'phys' ? 'PHYS' : 'INK') : k.element.toUpperCase()} ${k.power}`;
    const at = k.target === 'foes' ? 'EVERY FOE' : k.target === 'foe' ? 'ONE FOE' : k.target === 'allies' ? 'EVERYONE' : k.target === 'self' ? 'THEMSELF' : 'ONE ALLY';
    screen.text(109, 15, `${what} · ${at} · ${k.cost} MP`, INK.plum);
    screen.text(109, 17, 'NO LEVEL TEACHES THIS', INK.dust);
    screen.text(109, 19, shopPick?.spell ? 'WHO LEARNS IT' : 'WHO CAN LEARN IT', INK.gold);
    const left = tomeLearners(tome.id);
    tome.who.forEach((h, i) => {
      const y = 21 + i * 2;
      const pickIdx = left.indexOf(h);
      const on = shopPick?.spell && shopPick.sel === pickIdx && pickIdx >= 0;
      if (shopPick?.spell && pickIdx >= 0) rowHit(107, y - 0.5, 157, y + 1.5, !!on, () => (shopPick!.sel = pickIdx));
      if (on) {
        screen.fill(108, y, 48, 1, INK.ink);
        screen.set(107, y, '>', INK.gold);
      }
      screen.text(109, y, h.toUpperCase(), on ? INK.paper : pickIdx >= 0 ? INK.ink : INK.dust);
      screen.text(118, y, pickIdx >= 0 ? `LV ${inv.levels[h].lv}` : 'knows it', on ? INK.lilac : pickIdx >= 0 ? INK.slate : INK.dust);
    });
    if (shopPick?.spell) {
      const y = 21 + tome.who.length * 2;
      const on = shopPick.sel === left.length;
      rowHit(107, y - 0.5, 157, y + 1.5, on, () => (shopPick!.sel = left.length));
      if (on) {
        screen.fill(108, y, 48, 1, INK.ink);
        screen.set(107, y, '>', INK.gold);
      }
      screen.text(109, y, 'NOT YET', on ? INK.paper : INK.slate);
    }
    return;
  }
  if (shopTab === TAB_EQUIP && row?.hero) {
    screen.text(109, 8, row.hero.toUpperCase(), INK.ink);
    screen.paragraph(109, 10, 46, statLine(row.hero), INK.slate, 3);
    const e = inv.equip[row.hero];
    [gear(e.weapon), gear(e.wear)].forEach((g, k) => {
      if (!g) return;
      const y = 14 + k * 6;
      screen.text(109, y, g.name, INK.brass);
      traitText(g)
        .slice(0, 4)
        .forEach((line, i) => screen.text(Math.min(109, 157 - line.length), y + 1 + i, line, INK.plum));
    });
    const spare = inv.pack.map((id) => gear(id)?.name).filter(Boolean);
    screen.text(109, 27, 'IN THE PACK', INK.gold);
    // (More than the page has room for: the newest are named, and the rest counted.)
    let named = spare;
    const list = (): string => (named.length < spare.length ? `${named.join(', ')}, and ${spare.length - named.length} more` : named.join(', '));
    while (named.length > 1 && screen.wrap(list(), 46).length > 8) named = named.slice(1);
    screen.paragraph(109, 29, 46, spare.length ? list() : 'nothing spare', INK.slate, 8);
    return;
  }
  const g = gear(shopPick ? shopPick.id : row?.id ?? null);
  if (!g) return;
  screen.text(109, 8, g.name, INK.ink);
  screen.paragraph(109, 10, 46, g.desc, INK.slate, 4);
  // What it does beyond the numbers.
  traitText(g)
    .slice(0, 4)
    .forEach((line, i) => screen.text(Math.min(109, 157 - line.length), 14 + i, line, INK.plum));
  screen.text(109, 19, shopPick ? 'WHO WEARS IT' : 'FOR EACH OF THEM', INK.gold);
  shopParty().forEach((h, i) => {
    const y = 21 + i * shopGap();
    const on = shopPick?.sel === i;
    if (shopPick) rowHit(107, y - 0.5, 157, y + shopGap() - 0.5, on, () => (shopPick!.sel = i));
    if (on) {
      screen.fill(108, y, 48, 1, INK.ink);
      screen.set(107, y, '>', INK.gold);
    }
    screen.text(109, y, h.toUpperCase(), on ? INK.paper : INK.ink);
    if (!canWear(h, g)) {
      screen.text(118, y, 'not theirs to carry', on ? INK.lilac : INK.dust);
      return;
    }
    const now = gear(g.slot === 'weapon' ? inv.equip[h].weapon : inv.equip[h].wear);
    screen.text(118, y, now ? `now: ${now.name}` : 'now: nothing', on ? INK.lilac : INK.dust);
    const d = diff(h, g);
    const text = d.length ? d.map(([k, v]) => `${k} ${v > 0 ? '+' : ''}${v}`).join('  ') : 'no change';
    let x = 118;
    for (const [k, v] of d.length ? d : [['', 0] as [string, number]]) {
      const part = k ? `${k} ${v > 0 ? '+' : ''}${v}  ` : text;
      screen.text(x, y + 1, part, !k ? INK.dust : v > 0 ? INK.sage : INK.ember);
      x += part.length;
    }
  });
  if (shopPick) {
    const y = 21 + shopParty().length * shopGap();
    const on = shopPick.sel === shopParty().length;
    rowHit(107, y - 0.5, 157, y + 1.5, on, () => (shopPick!.sel = shopParty().length));
    if (on) {
      screen.fill(108, y, 48, 1, INK.ink);
      screen.set(107, y, '>', INK.gold);
    }
    screen.text(109, y, 'KEEP IT IN THE PACK', on ? INK.paper : INK.slate);
  }
}

function drawMap(): void {
  screen.fill(0, 0, COLS, ROWS, INK.ink);
  screen.text(2, 1, 'ACT I', INK.gold);
  screen.text(9, 1, 'THE LANTERN CITY', INK.bone);
  const kept = (['ferry', 'row', 'oil'] as EncounterId[]).filter((id) => saved.has(id)).length;
  const count = `STREETS LIT ${kept}/3`;
  screen.text(157 - count.length, 1, count, kept === 3 ? INK.gold : INK.lilac);
  screen.hline(0, 2, COLS, '-', INK.slate);

  // Lampwrights' Row to the Oil Market, the market to the Ferry Steps, the Steps to the Clock Tower, the tower to the Court.
  const roads: Array<[number, number]> = [
    [1, 2],
    [2, 0],
    [0, 3],
    [3, 4],
  ];
  // Built, and seen from over it: only the names are printed.
  lit.start();
  lit.model(cityModel({ t, wind: weather.gusting, rain: weather.rain, nodes: mapNodes(), paths: roads }));
  litPage.rows = ROWS;
  drawVellMap(screen, t, mapNodes());
  // Its streets: the name, and the houses over it. (One still in the dark can no more be chosen than with the keys.)
  mapNodes().forEach((n, i) => {
    if (n.state === 'locked') return;
    const w = Math.max(12, n.name.length + 4);
    const x0 = Math.max(0, Math.min(101 - w, n.x - w / 2));
    rowHit(x0, n.y - 4, x0 + w, n.y + 3.5, n.selected, () => (mapSel = i));
  });

  const d = DISTRICTS[mapSel];
  const state = districtState(d.id);
  screen.window(103, 4, 55, 54, 'VELL');
  screen.text(106, 8, d.name, INK.ink);
  screen.tracked(106, 10, d.kicker, INK.brass, 0);
  screen.hline(105, 12, 50, '-', INK.slate);
  const status =
    state === 'lit'
      ? d.id === 'row'
        ? 'LIT, while Ilm reads it.'
        : 'LIT'
      : state === 'locked'
        ? d.id === 'row'
          ? 'DARK - the Ferry Steps first'
          : d.id === 'oil'
            ? "DARK - Lampwrights' Row first"
            : d.id === 'clock'
              ? 'DARK - the Oil Market first'
              : 'DARK - the bridges are held until the clock runs'
        : 'DARK';
  screen.paragraph(106, 14, 49, status, state === 'lit' ? INK.brass : INK.plum, 2);
  screen.text(106, 17, 'IN THE DARK', INK.gold);
  screen.paragraph(106, 19, 49, d.foes, INK.slate, 2);
  screen.text(106, 23, 'THE STREET', INK.gold);
  screen.paragraph(106, 25, 49, d.id === 'court' ? 'The cathedral where the Choir sang the Reading backwards. Vespera waits inside.' : d.body, INK.slate, 9);
  screen.hline(105, 48, 50, '-', INK.slate);
  screen.text(106, 50, 'ARROWS  district', INK.dust);
  if (!isTouch()) hints(screen, 131, 50, 'C  the codex', INK.dust);
  hints(screen, 106, 52, state === 'locked' ? 'Z  (dark)     X  pause' : d.id === 'oil' && state === 'lit' ? 'Z  go down under the market' : 'Z  enter     X  pause', d.id === 'oil' && state === 'lit' ? INK.gold : INK.dust);
  if (d.id === 'oil' && state === 'lit') {
    screen.paragraph(106, 14, 49, storyFlags.has('under:done') ? (storyFlags.has('under:let') ? 'LIT. Below it, the Keeper keeps the living lines.' : 'LIT. Below it, the dead lines are still fed.') : 'LIT. A stair behind the vats goes down. Something below is still pumping.', INK.brass, 2);
  }
  // The party talking between fights, each in their own voice.
  const stage = saved.has('clock') ? 'clock' : saved.has('oil') ? 'oil' : saved.has('row') ? 'row' : saved.has('ferry') ? 'ferry' : 'start';
  // Only by whoever is still with Sera; and nobody has seen Ilm read the widow's lamp if its wick was never trimmed.
  const talk = MAP_TALK[stage].filter(([k, line]) => rosterNow().includes(k as Hero) && (storyFlags.has('wick') || !line.includes('widow')));
  const no = roadNo >= 0 && mapTalkT - roadNo < 6;
  const ln = no ? ['bryn', 'Road’ll keep. There’s still someone out on the Ferry Steps, and that lamp of yours is going past them first.'] : talk[Math.floor(mapTalkT / 7) % talk.length];
  const age = no ? mapTalkT - roadNo : mapTalkT % 7;
  const who = PERSONAS[ln[0]];
  screen.hline(105, 36, 50, '-', INK.slate);
  screen.sweep(106, 38, ln[0].toUpperCase(), readFresh('map talk', ln[0], t, 24, 0.05), INK.brass, INK.brass);
  const talkLines = screen.wrap(ln[1], 48);
  let leftTalk = (age - BEAT) * 60 * (who?.pace ?? 1);
  talkLines.slice(0, 4).forEach((tl, i) => {
    screen.sweep(106, 40 + i * 2, tl, Math.max(0, leftTalk), INK.ink, INK.brass);
    leftTalk -= tl.length;
  });
  const spoken = Math.floor((age - BEAT) * 60 * (who?.pace ?? 1));
  if (spoken < ln[1].length && spoken > mapTalkSpoken) audio.voice(who?.voice ?? NARRATOR);
  mapTalkSpoken = spoken;
  // (There is no B on a phone's pad: it is on the page X opens.)
  hints(screen, 106, 54, `${isTouch() ? 'X' : 'B'}  Nan Tolly's stall`, INK.brass);
  screen.text(106, 56, `THE LANTERN ${inv.light}`, inv.light < 25 ? INK.ember : INK.gold);
  hints(screen, 131, 54, 'G  the atlas', INK.dust);
  hints(screen, 131, 56, roadOpen() ? 'J  the road' : 'J  (the Steps first)', roadOpen() ? INK.gold : INK.dust);
  const purse = `${inv.marks} MARKS`;
  screen.text(155 - purse.length, 46, purse, INK.brass);
}

// ------------------------------------------------------------------ pictures, in the lit look

interface Sitter {
  key: string;
  /** Page cells: the middle of them, and the row under their feet. */
  x: number;
  foot: number;
  /** Rows tall, and no more than this many cells wide. */
  tall: number;
  wide?: number;
  pose?: Stand['pose'];
  flip?: boolean;
  lantern?: boolean;
  unmade?: number;
  palms?: number;
  state?: Record<string, number>;
  style?: FolkStyle;
}
/** Which place is up behind the page, which is wanted, and since when: the light goes down between one and the next. */
const pic = { key: '', want: '', wantAt: 0, at: 0, last: 0, home: null as Home | null };

/**
 * People in a place, under the whole page; the page is then printed over it, with `screen.hole` wherever they are to
 * be seen. `x` is the page's cell that the middle of the place stands at, `foot` the row it is stood on.
 */
function litPicture(home: Home, x: number, foot: number, who: Sitter[], what?: Thing): void {
  const v = home.v;
  const key = home.key ?? `pic:${v.cell.x},${v.cell.y},${v.act},${v.light},${home.indoor}`;
  if (t - pic.last > 0.5) pic.key = '';
  pic.last = t;
  if (key !== pic.want) {
    pic.want = key;
    pic.wantAt = t;
  }
  // Turning quickly through a list, only the place stopped at is built.
  if (key !== pic.key && (!pic.key || t - pic.wantAt > 0.18)) {
    pic.key = key;
    pic.home = home;
    pic.at = t;
  }
  const up = key === pic.key ? Math.min(1, (t - pic.at) / 0.4) : Math.max(0, 1 - (t - pic.wantAt) / 0.16);
  const h = pic.home!;
  const stands = who.map((o, i): Stand => {
    const hero = o.key in HERO_SPRITES;
    const a = o.style ? { w: FOLK_W, h: FOLK_H } : hero ? heroArt(o.key as HeroKey) : foeArt(o.key);
    const k = Math.min(o.tall / a.h, (o.wide ?? 99) / a.w);
    const w = a.w * k;
    const tall = a.h * k;
    return {
      uid: `pic-${i}-${o.key}`, key: o.key, side: hero || o.style ? 'party' : 'foes', x: o.x - w / 2, y: o.foot - tall - (KIN[o.key]?.hover ? 2 : 0), w, h: tall, pose: o.pose ?? 'idle', from: null, k: 1, hurt: 0, dying: 0, dark: false,
      unmade: o.unmade ?? 0, palms: o.palms ?? 0, weapon: hero ? inv.equip[o.key as Hero]?.weapon ?? '' : '', flip: o.flip, flame: o.lantern === false ? 0 : 1, sunk: h.sunk || undefined, state: o.state, hp: 1, style: o.style,
    };
  });
  lit.start();
  lit.battle({
    t, place: { terrain: h.v.cell.terrain, region: h.v.cell.region, landmark: h.v.cell.landmark, seed: h.v.cell.seed, light: h.v.light as LitFrame['place']['light'], rain: 0, fog: h.v.outside.fog, act: h.v.act, indoor: h.indoor || indoorsAt(h.v.cell) },
    placeKey: pic.key, stands, wind: weather.gusting * 0.6 + 0.12, rain: 0, flame: 3, edge: null, flash: 0, flashInk: INK.paper, houses: [], fx: noFx,
    matte: (s) => drawVista(s, h.v, t), page: { x: x * 6, foot: foot * 9 - 2 }, up,
    // Somebody holds a lamp for the picture, just off the edge of it.
    thing: what && { what, x: x * 6, foot: foot * 9 - 12 },
    lamps: who.slice(0, 7).map((o) => ({ x: (o.x - 5) * 6, foot: o.foot * 9 - 2 })),
  });
  litPage.rows = ROWS;
}
const noFx = new Fx();
const HERO_SPRITES: Record<string, true> = { sera: true, bryn: true, linnet: true, odalys: true, ilm: true, wren: true, tollen: true };
/** A creature in its picture moves the way it does in a fight: stands, gathers itself, strikes, stands, does its other thing. */
/** Held in one pose, for whoever is taking its picture (__aether.posing). */
let heldPose: Pose | null = null;
const shownPose = (): Pose => {
  if (heldPose) return heldPose;
  const q = t % 9;
  return q > 7.6 ? 'cast' : q > 4.4 && q < 5 ? 'windup' : q >= 5 && q < 5.4 ? 'strike' : 'idle';
};

let mapTalkT = 0;
let mapTalkSpoken = 0;

function plateVista(): Vista {
  if (plate === 'actEnd') return { cell: cellAt(PLACES.steps.x, PLACES.steps.y, 1), light: 'dawn', outside: PRESETS.mist, act: 1 };
  if (plate === 'act2End') return { cell: cellAt(PLACES.everbell.x, PLACES.everbell.y, 3), light: 'night', outside: PRESETS.mist, act: 3 };
  if (plate === 'act3End') return { cell: cellAt(PLACES.saltmere.x, PLACES.saltmere.y, 3), light: 'night', outside: PRESETS.mist, act: 3 };
  if (plate === 'hold' || (plate === 'credits' && creditsOf === 'hold')) return { cell: cellAt(PLACES.steps.x, PLACES.steps.y, 1), light: 'dusk', outside: PRESETS.mist, act: 1 };
  if (plate === 'bloom' || (plate === 'credits' && creditsOf === 'bloom')) return { cell: cellAt(PLACES.steps.x, PLACES.steps.y, 1), light: 'dawn', outside: PRESETS.mist, act: 1 };
  if (plate === 'release' || plate === 'credits') return { cell: cellAt(PLACES.still.x, PLACES.still.y, 3), light: 'dawn', outside: PRESETS.mist, act: 3 };
  const place = PLACES[ENCOUNTER_PLACE[plateId] ?? 'steps'];
  return { cell: cellAt(place.x, place.y, world.act), light: world.light, outside: PRESETS[world.story], act: world.act };
}

/** The delta, a year after: reeds and open sky, early. */
const DELTA: Home = { v: { cell: cellAt(13, 24, 1), light: 'dawn', outside: PRESETS.clear, act: 1 }, indoor: false, sunk: 0 };
function plateThing(): Thing | undefined {
  if (plate === 'credits' && creditsOf === 'release' && creditsT >= 0 && t - creditsT > 7) {
    creditsT = -1;
    audio.music('lullaby');
  }
  return plate === 'oilEnd' ? 'shade' : plate === 'bloom' ? 'flowers' : plate === 'credits' ? (creditsOf === 'release' ? 'lamp' : 'lamplit') : undefined;
}
/** Who a story page is about, for the lit look to stand there. Nobody, where the picture is of a thing (plateThing). */
function platePeople(): Sitter[] {
  const one = (key: string, tall = 23, o: Partial<Sitter> = {}): Sitter[] => [{ key, x: 123, foot: 40, tall, wide: 34, ...o }];
  if (plate === 'district' && plateId === 'ferry') return one('odalys', 21.5, { pose: t % 7 > 5.6 ? 'cast' : 'idle' });
  if ((plate === 'district' && plateId === 'row') || plate === 'rowEnd') return one('ilm', 23, { pose: 'cast' });
  if (plate === 'district') return one('wickman', 21);
  if (plate === 'court') return one('vespera1', 25);
  if (plate === 'release') return one('sera', 23, { lantern: false, unmade: 1 });
  if (plate === 'hold' || plate === 'act2End') return one('sera', 23, { unmade: 1 });
  if (plate === 'act3End') return [{ key: 'sera', x: 115, foot: 40, tall: 22, unmade: 1 }, { key: 'bryn', x: 132, foot: 39.4, tall: 18, flip: true }];
  if (plate === 'actEnd') return [{ key: 'sera', x: 115, foot: 40, tall: 22, unmade: 1 }, { key: 'ilm', x: 132, foot: 39.4, tall: 21.5, flip: true }];
  return [];
}
function plateCaption(): string {
  if (plate === 'district') return plateId === 'ferry' ? 'ODALYS FENN' : plateId === 'row' ? 'AN OLD MAN, READING' : 'A WICK-MAN';
  if (plate === 'credits') return creditsOf === 'hold' ? 'VELL, KEPT' : creditsOf === 'bloom' ? 'A NEW LAMP' : 'A LAMP, ON THE SEA WALL';
  return ({ oilEnd: 'THE LAMPWRIGHT\'S KNIFE', bloom: 'THE DELTA, A YEAR ON', rowEnd: 'ILM, READING THE ROW', court: 'VESPERA', release: 'A STRANGER', hold: 'THE FERRY STEPS', act2End: 'SERA', act3End: 'SERA AND BRYN', actEnd: 'SERA AND ILM' } as Record<string, string>)[plate] ?? '';
}

function drawPlate(): void {
  // The page lies over the place it is about; its picture is a window onto that place.
  const pv = plateVista();
  const who = platePeople();
  const what = plateThing();
  litPicture(what === 'flowers' ? DELTA : { v: pv, indoor: false, sunk: 0 }, 123, 41, who, what);
  screen.hole(0, 0, COLS, ROWS);
  const card = plateText();
  screen.window(12, 10, 136, 36);
  const label = plate === 'release' || plate === 'hold' || plate === 'bloom' ? 'AN ENDING' : plate === 'credits' ? 'THE END' : plate === 'act3End' ? 'ACT III' : plate === 'act2End' ? 'ACT II' : 'ACT I';
  screen.text(18, 12, label, INK.brass);
  screen.sweep(18, 14, card.kicker, readFresh('kicker', card.kicker, t), INK.brass, INK.brass, INK.ember, 1);
  const { title, body, total } = plateLines();
  cardTitle(title, card.title);
  const bodyTop = 17 + title.length + 2;
  let left = Math.min(total, Math.floor(plateReveal));
  body.forEach((line, i) => {
    // Pages are written in the world's own script; reading them sweeps English through.
    screen.sweep(18, bodyTop + i * 2, line, Math.max(0, left), INK.slate, INK.brass);
    left -= line.length;
  });
  screen.set(103, 13, ',', INK.dust);
  screen.set(142, 13, '.', INK.dust);
  screen.set(103, 41, '`', INK.dust);
  screen.set(142, 41, "'", INK.dust);
  let caption = '';
  screen.hole(104, 14, 38, 27);
  caption = plateCaption();
  screen.sweep(103 + Math.floor((40 - caption.length) / 2), 43, caption, readFresh('caption', caption, t, 0, 0.6), INK.dust, INK.brass);

  const done = plateReveal >= total;
  anywhere();
  if (!done) {
    screen.text(18, 42, said('PRESS Z TO FINISH THE LINE'), INK.dust);
    return;
  }
  if (plate === 'court') {
    hints(screen, 18, 42, 'Z  FACE THE BELLS     X  MAP', Math.sin(t * 2.5) > -0.3 ? INK.ink : INK.dust, 0, true);
  } else if (plate === 'district') {
    hints(screen, 18, 42, 'Z  ENTER THE STREET     X  MAP', Math.sin(t * 2.5) > -0.3 ? INK.ink : INK.dust, 0, true);
  } else if (plate === 'release' || plate === 'hold' || plate === 'bloom') {
    hints(screen, 18, 42, 'Z  THE END', Math.sin(t * 2.5) > -0.3 ? INK.ink : INK.dust);
  } else if (plate === 'credits') {
    hints(screen, 18, 42, 'Z  BACK TO THE TITLE', Math.sin(t * 2.5) > -0.3 ? INK.ink : INK.dust);
  } else if (plate === 'act2End' || plate === 'act3End') {
    hints(screen, 18, 42, 'Z  GO ON', Math.sin(t * 2.5) > -0.3 ? INK.ink : INK.dust);
  } else if (plate === 'rowEnd' || plate === 'oilEnd') {
    hints(screen, 18, 42, 'Z  BACK TO THE MAP', Math.sin(t * 2.5) > -0.3 ? INK.ink : INK.dust);
  } else {
    hints(screen, 18, 42, 'Z  GO ON DOWNRIVER', Math.sin(t * 2.5) > -0.3 ? INK.ink : INK.dust);
  }
}

/** A row of the codex, and which row its long lists start at: for a mouse. */
const codexRow = (x0: number, y: number, x1: number, i: number): void => rowHit(x0, y - 1, x1, y + 1, i === codexIdx, () => (codexIdx = i));
const codexFrom = (first: number, shown: number, n: number, x1: number): number => listFrom(`codex:${codexTab}`, first, codexIdx, shown, n, (i) => (codexIdx = i), [8, 11, x1, 51]);

function drawCodex(): void {
  litCodex();
  screen.hole(0, 0, COLS, ROWS);
  screen.window(5, 3, 150, 53);
  screen.text(8, 5, 'APPENDIX · AETHERBLOOM', INK.brass);
  screen.hline(8, 7, 144, '-', INK.dust);
  let tx = 10;
  CODEX_TABS.forEach((tab, i) => {
    const active = i === codexTab;
    if (!active) hit(tx - 2, 8, tx + tab.length + 2, 11, undefined, () => {
      codexTab = i;
      codexIdx = Math.min(codexIdx, tabLength() - 1);
      audio.sfx('move');
    });
    screen.text(tx, 9, tab, active ? INK.ink : INK.dust);
    if (active) screen.hline(tx, 10, tab.length, '-', INK.gold);
    tx += tab.length + 6;
  });
  hints(screen, 136, 9, 'X  CLOSE', INK.dust);
  screen.hline(8, 11, 144, '-', INK.slate);

  if (codexTab === 0) drawCodexParty();
  else if (codexTab === 1) drawCodexBestiary();
  else if (codexTab === 3) drawCodexBosses();
  else if (codexTab === 4) drawSoundTest();
  else if (codexTab === GUIDE_TAB) drawGuide();
  else if (codexTab === TESTIMONY_TAB) drawTestimonies();
  else if (codexTab === BOOK_TAB) drawReturnedBook();
  else drawCodexPlates();

  if (codexTab !== 2) hints(screen, 8, 52, codexTab === 3 ? 'ARROWS  select      Z  rehearse the fight      LEFT / RIGHT  tabs      X  close' : codexTab === 4 ? 'ARROWS  select      Z  play it      LEFT / RIGHT  tabs      X  close' : codexTab === GUIDE_TAB || codexTab === TESTIMONY_TAB || codexTab === BOOK_TAB ? 'ARROWS  select      LEFT / RIGHT  tabs      X  close' : 'ARROWS  select      LEFT / RIGHT  plates      X  close', INK.dust, 145);
}

/** The long ones, whose bodies reach past the edge of their picture: how much smaller they stand in it, and how far over. */
const LONG: Record<string, number[]> = {
  gutterlost: [0.7, 1], lineleech: [0.76, 0.5], weireel: [0.74, 0], shelfgolem: [0.88, -3], tagswarm: [0.88], indexcrawler: [0.86], hedgeecho: [0.82, -4], steepleback: [0.9, -1], pruner: [0.95, -2], pageray: [0.9, 1], glassfox: [0.92, 1], brood: [0.9, 2],
  overfedkiln: [0.76, -2], leviathan: [0.8, -1], overgraft: [0.74], censor: [0.86], concordance: [0.88], register: [0.94, -2], everkept: [0.94], firstname: [0.94],
};
/** Whoever the page in front of us is about, standing where they come from, under it. */
function litCodex(): void {
  if (codexTab === 0) {
    const key = CODEX_HEROES[Math.min(codexIdx, CODEX_HEROES.length - 1)].key;
    const gone = !!gaps.ilm && key === 'ilm';
    litPicture(homeOf(key), 54, 40, gone ? [] : [{ key, x: 54, foot: 39.6, tall: heroArt(key).h * 1.3, wide: 27 }]);
  } else if (codexTab === 1) {
    const id = CREATURE_IDS[Math.min(codexIdx, CREATURE_IDS.length - 1)];
    const a = foeArt(id);
    const long = LONG[id] ?? [1];
    litPicture(homeOf(id), 56, 41.5, [{ key: id, x: 53.5 + (long[1] ?? 0), foot: 41.2, tall: Math.min(26, a.h * 1.35) * long[0], wide: 31 * long[0], pose: shownPose() }]);
  } else if (codexTab === 3) {
    const { id } = BOSS_ORDER[Math.min(codexIdx, BOSS_ORDER.length - 1)];
    const a = foeArt(id);
    const long = LONG[id] ?? [1];
    litPicture(homeOf(id), 59, 41.5, [{ key: id, x: 57 + (long[1] ?? 0), foot: 41.2, tall: Math.min(26.5, a.h * 1.3) * long[0], wide: 38 * long[0], pose: shownPose(), state: { chime: Math.floor(t) % 3, tones: Math.floor(t / 2) % 6, phase: Math.floor(t / 3) % 6, part: 0, known: 1 } }]);
  } else if (codexTab === 2) litPicture(homeOf('sera'), 80, 53, STUDY.map((key, i) => ({ key, x: 18 + i * 21, foot: 53, tall: heroArt(key).h * 0.94, wide: 20 })));
  else litPicture(homeOf('sera'), 80, 53, []);
}
const STUDY: HeroKey[] = ['sera', 'bryn', 'linnet', 'odalys', 'ilm', 'wren', 'tollen'];
/** A picture's place on the page: clear glass over the scene. */
function pictureAt(x: number, y: number, w: number, h: number): void {
  screen.hole(x, y, w, h);
}

const CODEX_TABS = ['PARTY', 'BESTIARY', 'PLATES', 'BOSSES', 'SOUND', 'HOW TO PLAY', 'TESTIMONIES', 'THE BOOK'];
const TESTIMONY_TAB = 6;
const BOOK_TAB = 7;
const GUIDE_TAB = 5;

/** Everything somebody else has told them: the Old Places' testimonies (oldplaces.ts), then what the outer waters kept (waters.ts). */
const TELLINGS: Array<{ flag: string; testimony: { title: string; who: string; lines: Array<[string, string]> }; hint: string }> = [
  ...Object.values(OLD_PLACES).map((op) => ({ flag: `testimony:${op.id}`, testimony: op.testimony, hint: 'Somewhere off the road there is an old place that remembers this. It is stronger than the country around it.' })),
  ...Object.values(WATERS).flatMap((w) => (w.find ? [{ flag: `find:${w.id}`, testimony: w.find, hint: `Something of somebody’s is under ${w.said}, danger ${w.level}. What lives there has to be fought before it shows.` }] : [])),
];

/** The testimonies: each place's memory, from the side of someone who was there. */
function drawTestimonies(): void {
  const list = TELLINGS;
  list.forEach((op, i) => {
    const y = 14 + i * 2;
    const on = i === codexIdx;
    const found = storyFlags.has(op.flag);
    codexRow(8, y, 54, i);
    if (on) screen.fill(8, y - 1, 46, 2, INK.ink);
    screen.text(10, y, found ? op.testimony.title : '. . .', on ? INK.paper : found ? INK.slate : INK.dust);
  });
  const op = list[Math.min(codexIdx, list.length - 1)];
  if (!storyFlags.has(op.flag)) {
    screen.text(60, 14, 'Not yet found', INK.brass);
    screen.paragraph(60, 17, 90, op.hint, INK.dust);
    return;
  }
  screen.text(60, 14, op.testimony.title, INK.brass);
  screen.text(60, 16, op.testimony.who, INK.dust);
  let y = 19;
  for (const [who, text] of op.testimony.lines) {
    if (y > 48) break;
    y += screen.paragraph(60, y, 90, who ? `${who}: ${text}` : text, who ? INK.ink : INK.slate);
  }
}

/**
 * The Book of Returned Names: a page for each named foe. Unknown until met or found; what they lost, where it lay,
 * once found; given back or not. Twenty-four given back fill the book.
 */
function drawReturnedBook(): void {
  const SHOWN = 17;
  const from = codexFrom(Math.max(0, Math.min(BOOK_ORDER.length - SHOWN, codexIdx - 8)), SHOWN, BOOK_ORDER.length, 54);
  if (from > 0) screen.text(46, 13, '^', INK.dust);
  if (from + SHOWN < BOOK_ORDER.length) screen.text(46, 48, 'v', INK.dust);
  BOOK_ORDER.slice(from, from + SHOWN).forEach((id, k) => {
    const i = from + k;
    const y = 14 + k * 2;
    const on = i === codexIdx;
    const met = fateOf(id) !== undefined || storyFlags.has(`trace:${id}`);
    const given = fateOf(id) === 'given';
    codexRow(8, y, 54, i);
    if (on) screen.fill(8, y - 1, 46, 2, INK.ink);
    screen.text(10, y, met ? pageName(id) : '. . .', on ? INK.paper : given ? INK.gold : met ? INK.slate : INK.dust);
    if (storyFlags.has(`trace:${id}`)) screen.text(48, y, '§', INK.gold);
    if (given) screen.text(50, y, '*', INK.gold);
  });
  const n = Math.min(returnedCount(), BOOK_PAGES);
  screen.text(60, 14, `THE BOOK OF RETURNED NAMES   ${n} of ${BOOK_PAGES} pages`, n >= BOOK_PAGES ? INK.gold : INK.brass);
  const id = BOOK_ORDER[Math.min(codexIdx, BOOK_ORDER.length - 1)];
  const met = fateOf(id) !== undefined || storyFlags.has(`trace:${id}`);
  const found = storyFlags.has(`trace:${id}`);
  let y = 17;
  screen.text(60, y, met ? pageName(id).toUpperCase() : 'NOT YET MET', met ? INK.ink : INK.dust);
  y += 2;
  if (met && NAMES[id]) y += screen.paragraph(60, y, 90, NAMES[id].note, INK.slate) + 1;
  screen.text(60, y, 'WHAT THEY LOST', INK.brass);
  y += 2;
  const at = traceMap()[id];
  const lostToSea = at && !diveable(at[0], at[1]);
  y += screen.paragraph(60, y, 90, found ? TRACES[id].thing : TRACES[id].region === 'sea' ? `Not found. It lies somewhere under the sea: look for § on the map, and dive there.` : `Not found. It lies somewhere in ${countryOf(id)}: look for § on the map and look around there${lostToSea ? '. Go while the road there is open. Once that country is gone, so is this.' : ', or, where the water covers it, dive for it.'}`, found ? INK.ink : INK.dust) + 1;
  screen.paragraph(60, y, 90, fateOf(id) === 'given' ? 'Given back. They heard their own name, put down what they were, and walked out of the light.' : found ? 'Found. In a fight their name shows as soon as the light reaches them, and can be said sooner.' : 'Not yet given back.', fateOf(id) === 'given' ? INK.gold : INK.dust);
  screen.paragraph(8, 50, 145, '§ what they lost has been found      * given back. Ten pages teach Given Back, eighteen Remembered, and twenty-four, the whole book, First Light.', INK.dust, 1);
}

/** The guide's pages: at a computer, the keys and the mouse before the rest. (On a phone they are what is drawn on the pad.) */
const CONTROLS_PAGE = { id: 'controls', title: 'CONTROLS', order: 0, lines: [] as string[] };
const guide = (): typeof LESSONS => [...(isTouch() ? [] : [CONTROLS_PAGE]), ...[...LESSONS].sort((a, b) => a.order - b.order)];

/** The guide in the codex: every lesson, in the order a player meets them, to read again. */
function drawGuide(): void {
  const list = guide();
  list.forEach((l, i) => {
    const y = 14 + i * 2;
    const on = i === codexIdx;
    codexRow(8, y, 54, i);
    if (on) screen.fill(8, y - 1, 46, 2, INK.ink);
    screen.text(10, y, l.title, on ? INK.paper : l.id !== 'controls' && tips.due(l.id) ? INK.dust : INK.slate);
  });
  const l = list[Math.min(codexIdx, list.length - 1)];
  screen.text(60, 14, l.title, INK.brass);
  let y = 17;
  if (l.id === 'controls') drawControls(screen, 60, 17);
  else for (const para of lessonParagraphs(l.id)) y += screen.paragraph(60, y, 90, para, INK.ink) + 1;
  screen.text(60, 48, tips.on ? 'Tips are on: each shows the first time it comes up. Turn them off in the pause menu.' : 'Tips are off. Turn them back on in the pause menu.', INK.dust);
}

/** A lesson as paragraphs: a line that does not end a sentence runs on into the next. */
function lessonParagraphs(id: string): string[] {
  const out: string[] = [];
  let cur = '';
  for (const line of lessonLines(id)) {
    cur = cur ? `${cur} ${line}` : line;
    if (/[.:)"]$/.test(line)) {
      out.push(cur);
      cur = '';
    }
  }
  if (cur) out.push(cur);
  return out;
}

/** A lesson's lines, for a phone where they differ. */
function lessonLines(id: string): string[] {
  const l = lesson(id);
  if (!l) return [];
  return isTouch() && l.touch ? l.touch : l.lines.map((line) => said(line));
}

/** The cards about a page rather than a fight. */
const PLACE_CARDS = new Set(['map', 'shop', 'road', 'sea', 'under', 'gallery']);
/** Lessons waiting to show (one at a time, over whatever is happening, which waits). */
const lessonQueue: Array<{ id: string; extra?: string }> = [];
/** With Auto on, a card over a fight goes on by itself after this many seconds: Auto never waits under one for ever. */
const LESSON_AUTO = 6;
/** When the last card over a fight closed: the next waits a few seconds, so cards never stack back to back. */
let cardClosedAt = -99;
const CARD_GAP = 3;
function teach(id: string, extra?: string): void {
  if (!tips.due(id) || lessonQueue.some((q) => q.id === id) || (overlay?.kind === 'lesson' && overlay.id === id)) return;
  lessonQueue.push({ id, extra });
}

/** What the player is meeting for the first time right now, each lesson at the moment it matters. */
function lessonsDue(): void {
  if (tr || (overlay && overlay.kind !== 'lesson')) return;
  // A card about a fight has nothing to say once the fight is over.
  if (scene !== 'battle' || battle.outcome) for (let i = lessonQueue.length - 1; i >= 0; i--) if (!PLACE_CARDS.has(lessonQueue[i].id)) lessonQueue.splice(i, 1);
  if (scene === 'battle' && !battle.outcome && !rehearsing) {
    const foes = battle.foes.filter((f) => f.hp > 0);
    if (battle.tell && battle.active?.side === 'foes') teach('guard');
    if (battle.awaiting && battle.active?.side === 'party') {
      teach('fight');
      if (battle.waiting().length && encounter === 'ferry') teach('switch');
      if (encounter === 'ferry' && battle.round >= 2) teach('defend');
      if (encounter === 'ferry' && battle.party.some((u) => u.def.id === 'odalys')) teach('ember');
      if (battle.ward) teach('reader');
      if (encounter === 'oil' || foes.some((f) => !battle.lit(f))) teach('lantern');
      if (battle.party.some((u) => u.unmade > 0)) teach('unmade');
      else if (battle.party.some((u) => u.hp > 0 && u.statuses.length)) teach('status');
      if (encounter === 'court') teach('together');
      if (foes.some((f) => f.nameRead)) teach('names');
      const asking = foes.find((f) => {
        const m = BOSSES[f.def.id]?.meter?.(f) ?? '';
        return BOSSES[f.def.id]?.named && /SAY|ASKING|NAMES ON IT/.test(m);
      });
      if (asking) teach('bossname', asking.def.id === 'wickmother' ? 'Here: choose NAME, then AUBEL, then the Wick-mother.' : undefined);
    }
  }
  if (scene === 'map') teach('map');
  if (scene === 'shop') teach('shop');
  if (scene === 'journey') teach('road');
  // The first time something sees the lantern (waters.ts).
  if (scene === 'journey' && journey.trouble) teach('sea');
  if (scene === 'explore') teach('under');
  if (scene === 'gallery') teach('gallery');
  if (overlay?.kind === 'lesson' && scene === 'battle' && autoBattle.on && t - overlay.at > LESSON_AUTO) {
    tips.done(overlay.id);
    overlay = null;
    cardClosedAt = t;
  }
  // In a fight, a few seconds of the fight between cards; the card on how to end a boss by its name never waits.
  const spaced = scene !== 'battle' || t - cardClosedAt > CARD_GAP || lessonQueue[0]?.id === 'bossname';
  if (!overlay && lessonQueue.length && spaced) {
    const next = lessonQueue.shift()!;
    if (tips.due(next.id)) overlay = { kind: 'lesson', id: next.id, extra: next.extra, at: t };
  }
}

/** A lesson card: over the page, which stays visible beneath it so what it describes can be seen. */
function drawLesson(o: { id: string; extra?: string }): void {
  const w = 112;
  const x = Math.floor((COLS - w) / 2);
  const rows: Array<{ text: string; ink: number }> = [];
  lessonParagraphs(o.id).forEach((para, i) => {
    if (i) rows.push({ text: '', ink: INK.ink });
    for (const ln of screen.wrap(para, w - 6)) rows.push({ text: ln, ink: INK.ink });
  });
  if (o.extra) {
    rows.push({ text: '', ink: INK.ink });
    for (const ln of screen.wrap(o.extra, w - 6)) rows.push({ text: ln, ink: INK.gold });
  }
  // Border, title and its rule above; a blank row and the footer below.
  const h = rows.length + 7;
  const y = Math.max(2, Math.floor((ROWS - h) / 2) - 6);
  // A margin of ink round it: over a page of words, paper on paper reads as one page.
  screen.fill(x - 2, y - 1, w + 4, h + 2, INK.ink);
  screen.window(x, y, w, h, lesson(o.id)?.title ?? '');
  rows.forEach((r, i) => screen.text(x + 3, y + 3 + i, r.text, r.ink));
  const left = scene === 'battle' && autoBattle.on ? Math.max(0, Math.ceil(LESSON_AUTO - (t - (overlay?.kind === 'lesson' ? overlay.at : t)))) : -1;
  screen.text(x + 3, y + h - 2, `${isTouch() ? 'TOUCH  go on' : said('Z or a click  go on')}${left >= 0 ? `      AUTO goes on in ${left}` : ''}`, INK.brass);
  anywhere();
  if (scene === 'battle') hit(autoHit.x0, 58, autoHit.x1 + 1, 60, undefined, () => keys.push('auto'));
  screen.text(x + w - 44, y + h - 2, 'tips can be turned off in the pause menu', INK.dust);
}

/** The sound test's names for things: every room there is, every piece of music, every floor. (All of them: a missing one does not compile.) */
const ROOM_NAMES: Record<Room, string> = {
  open: 'the open road', moor: 'the High Moor, and the salt pans', shore: 'a shore with a cliff behind',
  sea: 'the deck of the Quiet', reeds: 'in the reeds', woods: 'among the trees',
  street: 'a street in Vell', court: 'a yard, or a ring of stones', arcade: 'Ledger Canal, under its glass',
  glass: 'the Violet Rows', cupboard: 'a glass case, a cell', cabin: 'the Tollhouse, a boat’s cabin',
  parlour: 'a room somebody lives in', cellar: 'the Brine-House', kiln: 'the mouth of the Great Kiln',
  tunnel: 'the tunnels under Vell', stair: 'the foot of a tower', bell: 'a loft with its bell',
  library: 'the Registry and the Stacks', hall: 'a carved gallery', cathedral: 'the Court of Names',
  drowned: 'the Court, with the sea in it', vast: 'the Sounding Hall', underwater: 'down the rope',
  void: 'the edge of the world',
};
const TRACK_NAMES: Record<TrackId, string> = {
  title: 'the title', dusk: 'Vell, the last evening', reading: 'the Reading', backwards: 'the Reading, from its end', run: 'the run',
  vell_dark: 'Vell with its lamps out', map: 'the map', sera: 'Sera', ilm: 'Ilm', vespera: 'Vespera',
  reedways: 'the Reedways', wilds: 'the Wilds', downs: 'the Ember Downs', saltmere: 'Saltmere', orchard: 'the Glass Orchard',
  quire: 'Quire', bellwold: 'the Bellwold', oldplace: 'the Old Places', letting: 'the song of letting go', scattering: 'the Scattering',
  still: 'the Still', sea: 'the sea', sea_vell: 'over Vell', sea_reedways: 'over the Reedways', sea_downs: 'over the Downs',
  sea_saltmere: 'over Saltmere', sea_quire: 'over Quire', sea_bellwold: 'over the Bellwold', mouth: 'the river’s mouth', inksea: 'the Ink Sea',
  under: 'Under-Vell', lethe: 'Old Lethe', grove: 'the oldest grove', theft: 'the lantern taken', hesk: 'Hesk Fenn',
  tollen: 'Tollen', tollen_cracked: 'Tollen, cracked', battle: 'a fight', battle2: 'a fight, after the Flood', battle_low: 'a fight nobody wants',
  row_fight: 'a fight, and Ilm reading', boss: 'something large', court: 'the Drowned Court', mourned: 'one a name can end', mourned_ink: 'the same, in ink',
  mourned_voices: 'the same, in three voices', engine: 'one that counts', deep: 'one like weather', everkept: 'the Everkept', victory: 'won',
  choir: 'Vespera, heard', kilnfed: 'the Kiln, fed', graft: 'the Overgraft', canon: 'the Sentries, in canon', watchkept: 'the watch, still kept', office: 'a service with nobody at it', hesk_after: 'Hesk, gone',
  sea_low: 'over Low Sedge', sea_still: 'behind the Still', sea_steeples: 'over the steeples', sea_unsung: 'the Unsung Water', sea_unmade: 'the Unmade Sea', kept_below: 'what a water kept',
  given: 'a name given back', defeat: 'lost', night_linnet: 'a night: Linnet', night_bryn: 'a night: Bryn', night_odalys: 'a night: Odalys',
  night_ilm: 'a night: Ilm', night_wren: 'a night: Wren', night_tollen: 'a night: Tollen', flood1: 'the Flood, one', flood2: 'the Flood, two',
  flood3: 'the Flood, three', flood4: 'the Flood, four', under_water: 'under it', ilm_last: 'the last pages', ilm_held: 'the last of them, held',
  ves: 'the first sound', per: 'the second', a_: 'the third', act1_end: 'the end of Act I', act2_end: 'the end of Act II',
  act3_end: 'the end of Act III', hold_loop: 'holding', unloved: 'forgetting', lullaby: 'a lullaby', hymn: 'the hymn, whole',
  ama: 'a name, for a night', downs_cold: 'the Downs, put down', eleven: 'eleven who stay',
};
const FLOOR_NAMES: Record<Surface, string> = {
  stone: 'stone', wood: 'boards', wet: 'wet stone', shallow: 'water to the ankle', mud: 'mud', gravel: 'gravel, or loose type',
  grass: 'grass and heather', ash: 'ash', salt: 'salt crust', metal: 'bronze', glass: 'glass', swim: 'nothing, under water',
};
const named = <K extends string>(r: Record<K, string>): Array<[K, string]> => Object.entries(r) as Array<[K, string]>;

/**
 * The sound test: every sound the game makes, every piece of music, and every room they can be heard in, to listen to one by one.
 * Rooms are listed first: choosing one makes everything after it echo the way it would there.
 */
const SOUND_TEST: Array<
  { kind: 'room'; id: Room; label: string } | { kind: 'music'; id: TrackId; label: string } | { kind: 'sfx'; id: Parameters<typeof audio.sfx>[0]; label: string } | { kind: 'cast'; label: string } | { kind: 'step'; id: Surface; label: string } | { kind: 'blow'; id: Material; weapon?: Weapon; label: string }
> = [
  ...named(ROOM_NAMES).map(([id, n]) => ({ kind: 'room' as const, id, label: `ROOM  ${n}` })),
  ...named(TRACK_NAMES).map(([id, n]) => ({ kind: 'music' as const, id, label: `MUSIC ${n}` })),
  ...named(FLOOR_NAMES).map(([id, n]) => ({ kind: 'step' as const, id, label: `STEPS on ${n}` })),
  { kind: 'cast', label: 'ILM   the book, a whole cast' },
  { kind: 'blow', id: 'flesh', weapon: 'blade', label: 'BLOW  Sera’s blade' },
  { kind: 'blow', id: 'flesh', weapon: 'hook', label: 'BLOW  Bryn’s hook' },
  { kind: 'blow', id: 'flesh', weapon: 'pen', label: 'BLOW  Linnet’s pen' },
  { kind: 'blow', id: 'soft', label: 'BLOW  on ink, water, smoke' },
  { kind: 'blow', id: 'stone', label: 'BLOW  on stone (golems, the Kept)' },
  { kind: 'blow', id: 'metal', label: 'BLOW  on metal (sentries)' },
  { kind: 'blow', id: 'wood', label: 'BLOW  on wood (the shelves)' },
  { kind: 'blow', id: 'glass', label: 'BLOW  on glass (the Orchard)' },
  { kind: 'blow', id: 'bell', label: 'BLOW  on a bell' },
  { kind: 'blow', id: 'tin', label: 'BLOW  on brass tags' },
  ...(['cloth', 'lantern', 'pageTurn', 'bookOpen', 'bookClose', 'stoneDoor', 'door', 'doorShut', 'coins', 'equip', 'draw', 'hit', 'crit', 'parry', 'ward', 'death', 'heal', 'buff', 'ember', 'frost', 'storm', 'radiant', 'umbral', 'nameLit', 'nameRead', 'nameKept', 'nameLet', 'nameGiven', 'lampUp', 'lampDown', 'lampFeed', 'lampLit', 'lampFlare', 'lampGutter', 'lampOut', 'wick', 'rest', 'trace', 'tome', 'level', 'mapOpen', 'mapShut', 'packDown', 'packUp', 'load', 'ironDoor', 'valve', 'pole', 'landing', 'guard', 'early', 'heart', 'stolen', 'cutOut', 'lost', 'switch', 'save', 'move', 'confirm', 'back', 'deny', 'text'] as const).map((id) => ({ kind: 'sfx' as const, id, label: `SOUND ${id}` })),
];

let testLean = 0;
function playSoundTest(i: number): void {
  const e = SOUND_TEST[i];
  audio.unlock();
  if (e.kind === 'room') {
    audio.setRoom(e.id);
    audio.indoors(roofed(e.id));
    toast(`Now heard from here: ${e.label.slice(6)}.`);
  } else if (e.kind === 'music') {
    // Once: as it begins. Again, if it is one that leans: as it is when things go badly. Again: it stops.
    const leans = TRACKS[e.id].parts.some((p) => p.above !== undefined || p.below !== undefined);
    const on = audio.tune() === e.id;
    testLean = on && leans && !testLean ? 1 : 0;
    audio.tension(testLean);
    const next = on && !testLean ? null : e.id;
    audio.music(next);
    // (Whatever the codex was opened over is to come back when it is shut: giveBack.)
    sceneAsked = next;
    if (testLean) toast('The same, as it is when things go badly.');
  } else if (e.kind === 'cast') {
    const at = (sec: number, sfx: Parameters<typeof audio.sfx>[0]): number => window.setTimeout(() => audio.sfx(sfx), sec * 1000);
    at(0.12, 'cloth');
    at(0.32, 'bookOpen');
    for (let k = 0; k < 5; k++) at(0.44 + (1 - Math.sqrt(1 - (k + 0.5) / 5)) * (ILM_BOOK - 0.62), 'pageTurn');
    audio.state('reads', true, 112);
    // The storm in it, going out and landing as it does in a fight.
    window.setTimeout(() => audio.spell('shock/book/@/4/0', 'go', 2, 112), ILM_BOOK * 1000);
    window.setTimeout(() => audio.spell('shock/book/@/4/0', 'land', 2, 48), (ILM_BOOK + 0.52) * 1000);
    at(ILM_BOOK + 0.95, 'bookClose');
  } else if (e.kind === 'blow') {
    // A blow, the same blow as a critical, and (for what foes are made of) how it falls.
    audio.blow(e.id, false, e.weapon ?? null);
    window.setTimeout(() => audio.blow(e.id, true, e.weapon ?? null), 650);
    if (!e.weapon) window.setTimeout(() => audio.fall(e.id), 1500);
  } else if (e.kind === 'step') {
    // Six steps at walking pace on that ground.
    for (let k = 0; k < 6; k++)
      window.setTimeout(() => {
        audio.surface = e.id;
        audio.sfx('step');
      }, k * 340);
  } else if (e.id === 'stoneDoor') audio.stoneDoor();
  else if (e.id === 'death') audio.fall('flesh');
  else audio.sfx(e.id);
}

/** Which sounds have recordings: asked twice a second while the page is up, for those still coming in. */
let rec = new Set<string>();
let recAt = -Infinity;
function drawSoundTest(): void {
  if (performance.now() - recAt > 500) {
    rec = new Set(audio.recorded());
    recAt = performance.now();
  }
  const playing = audio.tune();
  const first = codexFrom(Math.max(0, Math.min(SOUND_TEST.length - 18, codexIdx - 9)), 18, SOUND_TEST.length, 68);
  SOUND_TEST.slice(first, first + 18).forEach((e, j) => {
    const i = first + j;
    const y = 14 + j * 2;
    const on = i === codexIdx;
    codexRow(8, y, 68, i);
    if (on) screen.fill(8, y - 1, 60, 2, INK.ink);
    screen.text(10, y, e.label, on ? INK.paper : e.kind === 'room' ? INK.teal : e.kind === 'music' ? INK.lilac : e.kind === 'step' || e.kind === 'cast' || e.kind === 'blow' ? INK.brass : INK.slate);
    if (e.kind === 'sfx' || e.kind === 'step' || e.kind === 'blow') {
      const has =
        e.id === 'stoneDoor' || e.id === 'death' ? rec.has('hit_stone') :
        e.kind === 'step' ? rec.has(`step_${e.id}`) || rec.has('foley_steps') : e.kind === 'blow' ? rec.has(`hit_${e.id}`) : rec.has(e.id) || ((e.id === 'hit' || e.id === 'crit') && rec.has('hit_flesh')) || (e.id === 'parry' && rec.has('crit_metal'));
      screen.text(52, y, has ? 'recorded' : 'drawn', has ? INK.gold : INK.dust);
    } else if (e.kind === 'music' && playing === e.id) screen.text(52, y, testLean ? 'playing, badly' : 'playing', INK.gold);
  });
  const lines = [
    'Every room, piece and sound in the game, one at a time.',
    '',
    'Pick a room first: the same step hangs in the air for',
    'a breath on the road and for seconds in the Sounding',
    'Hall. Then play anything after it.',
    '',
    'MUSIC plays a piece until it is picked again. Some lean',
    'on how things stand, in a fight or in the story: the',
    'second time, those play as they do when it goes badly.',
    '',
    '"recorded" sounds come from recordings shipped with the',
    'game; "drawn" ones are made by the game itself.',
    '',
    'A blow sounds like what it lands on: a golem like',
    'stone, a sentry like metal, the Orchard like glass.',
    'BLOW plays one, a critical, then how it falls.',
    'Footsteps change with the ground underfoot.',
  ];
  lines.forEach((l, i) => screen.text(78, 14 + i * 2, l, INK.slate));
}

/** The sixteen bosses, in story order: who, where, how they fight; Z rehearses any of them. */
function drawCodexBosses(): void {
  drawList(BOSS_ORDER.map((b) => `${b.act}  ${b.title.toUpperCase()}`));
  const entry = BOSS_ORDER[Math.min(codexIdx, BOSS_ORDER.length - 1)];
  pictureAt(39, 13, 40, 30);
  drawEntry(bestiaryEntry(entry.id), 82, 68);
  if (storyFlags.has(`boss:${entry.id}`)) screen.text(39, 45, 'BEATEN IN THE STORY', INK.sage);
}

/** One foe's page in the codex: who, where, how much of it, what it is and why, what it does. Returns the last row used. */
function drawEntry(e: Entry, x: number, w: number): number {
  let y = 13;
  screen.text(x, y, e.name.toUpperCase(), INK.ink);
  y += 1;
  y += screen.paragraph(x, y, w, e.role.toUpperCase(), INK.brass);
  y += screen.paragraph(x, y, w, e.where.toUpperCase(), INK.dust);
  screen.hline(x, y, w, '-', INK.slate);
  y += 1;
  screen.text(x, y, `LV ${e.level}`, INK.gold);
  screen.text(x + 7, y, `HP ${e.hp}`, INK.ink);
  screen.text(x + 16, y, `ARMOUR ${e.def}`, INK.ink);
  screen.text(x + 28, y, `WARD ${e.res}`, INK.ink);
  screen.text(x + 38, y, `SPEED ${e.spd}`, INK.ink);
  y += 1;
  y += screen.paragraph(x, y, w, e.affinity, e.affinity.startsWith('WEAK') ? INK.brass : INK.plum);
  y += 1;
  const section = (label: string, body: string, ink: number): void => {
    if (!body) return;
    screen.text(x, y, label, INK.gold);
    y += 1;
    y += screen.paragraph(x, y, w, body, ink);
    y += 1;
  };
  section('WHAT IT IS', e.what, INK.slate);
  section('WHY IT IS LIKE THIS', e.why, INK.slate);
  screen.text(x, y, 'ATTACKS', INK.gold);
  y += 1;
  for (const at of e.attacks) {
    screen.text(x, y, at.name, INK.ink);
    screen.text(x + w - at.tag.length, y, at.tag, INK.plum);
    y += 1;
    y += screen.paragraph(x + 2, y, w - 2, at.text, INK.dust);
  }
  y += 1;
  section('TELL', e.tell, INK.slate);
  section('ARMOUR', e.armour, INK.slate);
  if (e.names?.length) {
    y += screen.paragraph(x, y, w, `IT WAS SOMEONE: ${e.names.join(', ')}. Read the name off it in the light.`, INK.sage);
  }
  return y;
}

/** Fight any boss from the codex, at the strength the party would have by then. */
function endRehearsal(): void {
  rehearsing = false;
  if (beforeRehearsal) {
    Object.assign(inv, JSON.parse(beforeRehearsal.inv));
    restoreLedger(beforeRehearsal.ledger);
    beforeRehearsal = null;
  }
  // The codex goes back to the page it was opened over, however often it was opened during the rehearsal: going back
  // to the rehearsal's own fight or results would play its ending for real.
  codexPrev = rehearsedFrom;
  syncWorld();
}

function rehearse(id: string): void {
  if (codexPrev === 'battle' || codexPrev === 'results' || codexPrev === 'defeat') {
    audio.sfx('deny');
    toast('Finish the fight in hand first.');
    return;
  }
  beforeRehearsal = { inv: JSON.stringify(inv), ledger: ledgerSnapshot() };
  rehearsedFrom = codexPrev;
  rehearsedStage = null;
  const act = BOSS_ORDER.find((b) => b.id === id)?.act ?? 1;
  rehearsing = true;
  // As its chapter had it: the company at the level the boss stands at there, not its act's.
  rehearseLevel = BOSS_AT[id] ?? ACT_LEVEL[act];
  rehearseAll = act >= 2;
  // What the Flood took is the story's, not the rehearsal's.
  syncWorld();
  bossSetup.back = 'codex';
  if (id === 'warden') {
    encounter = 'court';
    newBattle();
    go('battle');
    return;
  }
  if (id === 'vespera1' || id === 'vespera2') {
    encounter = 'court';
    newBattle();
    go('battle');
    rehearsedStage = id;
    pendingStage = id;
    return;
  }
  bossSetup.id = id; bossSetup.level = undefined; bossSetup.company = undefined; bossSetup.asking = false;
  // A telling is of the fight as its chapter had it: nobody's count of who is aboard carries into it.
  bossSetup.who = undefined; bossSetup.told = undefined;
  encounter = 'boss';
  newBattle();
  go('battle');
}

function drawList(labels: string[]): void {
  // A long list scrolls: sixteen rows round the one selected.
  const spacing = labels.length > 10 ? 2 : 3;
  const rows = spacing === 2 ? 16 : 10;
  const first = codexFrom(Math.max(0, Math.min(labels.length - rows, codexIdx - Math.floor(rows / 2))), rows, labels.length, 36);
  if (first > 0) screen.text(10, 11, '^ more', INK.dust);
  if (first + rows < labels.length) screen.text(10, 13 + rows * spacing, 'v more', INK.dust);
  labels.slice(first, first + rows).forEach((label, j) => {
    const i = first + j;
    const y = 13 + j * spacing;
    const active = i === codexIdx;
    codexRow(8, y, 36, i);
    if (active) {
      screen.fill(8, y - 1, 27, 2, INK.ink);
      screen.set(8, y, '>', INK.gold);
    }
    screen.text(10, y, label, active ? INK.paper : INK.slate);
  });
}

function drawCodexParty(): void {
  // The menus with holes: where Ilm's name was, only I—.
  drawList(CODEX_HEROES.map((h) => (gaps.ilm && h.key === 'ilm' ? 'I\u2014' : h.title.split(' · ')[0])));
  const entry = CODEX_HEROES[Math.min(codexIdx, CODEX_HEROES.length - 1)];
  if (gaps.ilm && entry.key === 'ilm') {
    pictureAt(39, 13, 30, 28);
    screen.text(74, 13, 'I\u2014', INK.ink);
    screen.paragraph(74, 17, 52, 'There was someone who read. The name stops there, like a page torn down the fold.', INK.slate, 4);
    return;
  }
  const def = equippedDef(entry.key);
  const rec = inv.levels[entry.key];
  pictureAt(39, 13, 30, 28);
  screen.set(39, 13, ',', INK.dust);
  screen.set(68, 13, '.', INK.dust);
  screen.set(39, 40, '`', INK.dust);
  screen.set(68, 40, "'", INK.dust);

  const x = 74;
  screen.text(x, 13, entry.title.split(' · ')[0], INK.ink);
  screen.text(x, 15, def.role.toUpperCase(), INK.brass);
  const lvl = `LV ${rec.lv}`;
  screen.text(x + 76 - lvl.length, 13, lvl, INK.gold);
  if (rec.lv < LEVEL_CAP) {
    screen.bar(x + 54, 15, 22, rec.xp / xpToNext(rec.lv), INK.sage, INK.dust);
    const nxt = `${xpToNext(rec.lv) - rec.xp} to next`;
    screen.text(x + 76 - nxt.length, 16, nxt, INK.dust);
  }
  screen.hline(x, 17, 76, '-', INK.slate);
  screen.text(x, 19, `HP ${def.stats.hp}    MP ${def.stats.mp}    SPD ${def.stats.spd}`, INK.ink);
  screen.text(x, 21, `ATK ${def.stats.atk}   DEF ${def.stats.def}   MAG ${def.stats.mag}   RES ${def.stats.res}   LCK ${def.stats.lck}`, INK.ink);
  screen.text(x, 24, 'SKILLS', INK.gold);
  // Everything they know, two to a row; then what the next level brings.
  const half = Math.ceil(def.skills.length / 2);
  def.skills.forEach((sk, i) => {
    const cx = x + (i < half ? 0 : 39);
    const cy = 26 + (i < half ? i : i - half);
    screen.text(cx, cy, sk.name, INK.ink);
    screen.text(cx + 30, cy, `${sk.cost}`.padStart(3, ' '), INK.slate);
  });
  const next = LEARN[entry.key as Hero].find(([at]) => at > rec.lv);
  let below = 26 + half + 1;
  if (next) {
    screen.text(x, below, `NEXT  ${next[1].name} at level ${next[0]}`, INK.sage);
    below += 2;
  }
  const used = screen.paragraph(x, below, 74, entry.text, INK.slate, 5);
  screen.paragraph(x, Math.max(44, below + used + 1), 74, entry.quote, INK.plum, 3);
}

function drawCodexBestiary(): void {
  drawList(CREATURE_IDS.map((id) => (KIN[id]?.name ?? FOES[id].name).toUpperCase()));
  const id = CREATURE_IDS[Math.min(codexIdx, CREATURE_IDS.length - 1)];
  pictureAt(39, 13, 34, 30);
  screen.set(39, 13, ',', INK.dust);
  screen.set(72, 13, '.', INK.dust);
  screen.set(39, 42, '`', INK.dust);
  screen.set(72, 42, "'", INK.dust);
  drawEntry(bestiaryEntry(id), 78, 72);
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
    // (Paper on paper is a hole in the page without a line round it.)
    if (i === INK.paper) {
      screen.hline(x, y, 9, '-', INK.dust);
      screen.hline(x, y + 2, 9, '-', INK.dust);
      screen.set(x, y + 1, '|', INK.dust);
      screen.set(x + 8, y + 1, '|', INK.dust);
    }
    screen.text(x, y + 3, names[i], INK.ink);
    screen.text(x, y + 4, PALETTE_HEX[i].replace('#', ''), INK.dust);
  }

  screen.text(10, 32, 'MOTION STUDY · IDLE · THE PARTY', INK.dust);
  pictureAt(8, 33, 144, 22);
}

// ------------------------------------------------------------------ loop

let last = performance.now();
function frame(now: number): void {
  const raw = (now - last) / 1000;
  // A slow machine is shown fewer pictures of the same world, not a slower world: a long frame is lived through in short steps.
  const long = Number.isFinite(raw) ? Math.max(0, Math.min(0.25, raw)) : 0;
  const steps = Math.max(1, Math.ceil(long / 0.05 - 0.001));
  last = now;
  // Asked for first: if anything below ever throws, a frame is lost and not the game.
  requestAnimationFrame(frame);
  for (let i = 0; i < steps; i++) update(long / steps);
  listen(scene);
  listenAhead();
  breatheAir(scene);
  audio.lantern(flameFor(scene));
  if (scene !== 'battle' && scene !== 'codex' && !strain) audio.tension(placeLean());
  if (!tr) {
    wrenJoining();
    quireSplit();
    tollenJoining();
    isleSync();
  }
  // How far the glass has climbed Wren's arms, by what was chosen in the Glass Orchard (and, in it, as it is chosen).
  env.glass = wrenGlass({ has: (k: string) => storyFlags.has(k) || (scene === 'walk' && walk.mode === 'glass' && walk.flags.has(k)) });
  clearHits();
  render();
  handsFrame();
  // (Said for as long as it is so.)
  if (still && toastEl.textContent !== HELD()) toast(HELD());
  if (still) toastEl.classList.add('show');
  // In a page inside a page (the chat it is shown in), the keys go to whichever was clicked last: said, or they seem dead.
  if (document.hasFocus() || isTouch()) {
    if (away && toastEl.textContent === ELSEWHERE) toastEl.classList.remove('show');
    away = 0;
  } else if (window.top !== window && !away) away = now;
  else if (away && now - away > 1500 && !still && !toastEl.classList.contains('show')) toast(ELSEWHERE);
}
let away = 0;
const ELSEWHERE = 'Click the game, and the keys will reach it.';
requestAnimationFrame(frame);

{
  const u = new URLSearchParams(location.search).get('under');
  if (u === 'dry' || u === 'drowned') {
    for (const id of ['ferry', 'oil'] as EncounterId[]) saved.add(id);
    startUnder(u);
  }
}

// A small hook for the print room, only on a local build or with ?debug.
const debugHook =
  location.hostname === 'localhost' ||
  location.hostname === '127.0.0.1' ||
  new URLSearchParams(location.search).has('debug');
if (debugHook) {
  let wildMesh: Mesh | null = null;
  (window as unknown as { __aether: unknown }).__aether = {
    busts,
    lit,
    /** The small animals (src/wild): send for one, see who is out, or have nobody come unasked. */
    wild: { all: wild, over: overhead, send: (kind: WildKind, way?: Way) => wild.send(kind, way), out: () => wild.out.map((q) => ({ way: q.way, shows: q.shows, ...q.body, at: [...q.body.at] })), quiet: (on: boolean) => (wild.still = overhead.still = on), mesh: () => (wildMesh ??= new Mesh()) },
    startBattle: () => {
      newBattle();
      applyScene('battle');
    },
    go: (to: Scene) => {
      applyScene(to);
    },
    battle: () => battle,
    /** Which sounds have recorded takes loaded. */
    recorded: () => audio.recorded(),
    audioTap: () => audio.tap(),
    playing: () => audio.playing(),
    /** The room, the ground underfoot, and whether there is a roof (test_cues.py). */
    where: () => audio.where(),
    trackShapes: () => trackShapes(),
    music: (id: TrackId | null) => audio.music(id),
    tension: (v: number) => audio.tension(v),
    instruments: () => audio.instruments(),
    /** A reel rendered faster than it plays (scripts/tools/score_render.py): sixteen-bit stereo, as base64. */
    render: async (r: Reel) => {
      const { rate, left, right } = await audio.render(r);
      const out = new Int16Array(left.length * 2);
      let over = 0;
      for (let i = 0; i < left.length; i++) for (let c = 0; c < 2; c++) {
        const v = (c ? right : left)[i];
        if (Math.abs(v) > 1) over++;
        out[i * 2 + c] = Math.max(-1, Math.min(1, v)) * 32767;
      }
      const u = new Uint8Array(out.buffer);
      let b = '';
      for (let i = 0; i < u.length; i += 0x8000) b += String.fromCharCode(...u.subarray(i, i + 0x8000));
      return { rate, over, pcm: btoa(b) };
    },
    sfx: (id: Parameters<typeof audio.sfx>[0], surface?: Surface) => {
      if (surface) audio.surface = surface;
      audio.sfx(id);
    },
    soundTest: (i: number) => playSoundTest(i),
    overlay: () => overlay,
    lessons: () => LESSONS,
    glyphs: () => GLYPHS,
    tips,
    blow: (m: Material, crit = false, w: Weapon | null = null) => audio.blow(m, crit, w),
    fall: (m: Material) => audio.fall(m),
    stoneDoor: () => audio.stoneDoor(),
    /** Every foe there is, and what is wrong with their voices (nothing, it is to be hoped). */
    foeIds: () => [...new Set([...Object.keys(FOES), ...Object.keys(KIN), ...Object.keys(BOSSES)])],
    voiceFaults: () => voiceFaults([...new Set([...Object.keys(FOES), ...Object.keys(KIN), ...Object.keys(BOSSES)])]),
    cry: (id: string, m: Moment, x?: number) => audio.cry(id, m, x),
    soundTestLabels: () => SOUND_TEST.map((e) => e.label),
    fight: (enc: EncounterId) => {
      encounter = enc;
      newBattle();
      applyScene('battle');
    },
    key: (k: string) => handleBattleKey(k),
    posing: (p: Pose | null) => (heldPose = p),
    /** The whole bestiary as data, and how far down the codex page each entry runs. */
    bestiary: () => {
      const all = [...CREATURE_IDS, ...BOSS_IDS].map((id) => bestiaryEntry(id));
      const rows: Record<string, number> = {};
      for (const e of all) {
        screen.clear();
        rows[e.id] = BOSS_IDS.includes(e.id) ? drawEntry(e, 82, 68) : drawEntry(e, 78, 72);
      }
      const missing = new Set<string>();
      for (const e of all) for (const ch of JSON.stringify(e)) if (!(ch in GLYPHS) && ch.charCodeAt(0) > 126) missing.add(ch);
      return { entries: all, rows, creatures: CREATURE_IDS, bosses: BOSS_IDS, missing: [...missing] };
    },
    /** The balance bench: every creature and boss fought many times by a plain player, measured. */
    /** Move the balance dials for the creatures and bosses, and re-register them. */
    tune: (kin?: Partial<typeof KIN_TUNE>, boss?: Partial<typeof BOSS_TUNE>, kinIds?: typeof KIN_TUNE_ID, bossIds?: typeof BOSS_TUNE_ID) => {
      Object.assign(KIN_TUNE, kin ?? {});
      Object.assign(BOSS_TUNE, boss ?? {});
      if (kinIds) Object.assign(KIN_TUNE_ID, kinIds);
      if (bossIds) Object.assign(BOSS_TUNE_ID, bossIds);
      registerKin();
      registerBosses();
      return { kin: KIN_TUNE, boss: BOSS_TUNE };
    },
    /** One chapter fight benched as it is fought: its encounter, its foes at a level, and who is in the company (front three first). */
    benchFight: (enc: EncounterId, foes: string[], level: number, runs = 24, roster?: Hero[], ground?: Hazard | null, who?: string) =>
      bench(`${enc}:${foes.join('+')}`, enc, () => {
        belowSetup.foes = foes;
        belowSetup.level = level;
      }, level, runs, roster, ground, who ? PLAYERS[who] : undefined),
    /** The sea's dials, to try settings on the bench before writing them down. */
    seaDials: () => ({ few: SEA_FEW, fit: SEA_FIT }),
    /** Every dial of the balance that is not a creature's or a boss's own, to try settings on the bench before writing them down. */
    dials: () => ({ pack: PACK, few: SEA_FEW, fit: SEA_FIT, bossFit: BOSS_FIT, story: STORY_FIT, down: DOWN_FIT, seaBy: SEA_BY, drawn: DRAWN_FIT, packId: PACK_ID, level: LEVEL_FIT, add: ADD_FIT, waterCo: WATER_CO, waterBy: WATER_BY, waterFit: WATER_FIT, waterPack: WATER_PACK }),
    /** Set dials from one object (as arena.py --dials): creatures and bosses by id, and the rest by name. */
    setDials: (d: { kin?: typeof KIN_TUNE_ID; boss?: typeof BOSS_TUNE_ID; pack?: number[][]; few?: Array<number[] | null>; fit?: Record<string, number[]>; bossFit?: Record<string, number[]>; story?: Record<string, number[]>; down?: Record<string, number[]>; seaBy?: Record<string, number[]>; drawn?: Record<string, number[]>; one?: Record<string, number[]>; three?: Record<string, number[]>; level?: Record<string, number[]>; add?: Record<string, number[]>; waterCo?: Record<string, number[]>; waterBy?: Record<string, number[]>; waterFit?: Record<string, number[]>; waterPack?: number[][] }) => {
      for (const [k, v] of Object.entries(d.kin ?? {})) KIN_TUNE_ID[k] = v;
      for (const [k, v] of Object.entries(d.boss ?? {})) BOSS_TUNE_ID[k] = v;
      registerKin();
      registerBosses();
      (d.pack ?? []).forEach((v, i) => v && (PACK[i] = { hp: v[0], atk: v[1] }));
      (d.few ?? []).forEach((v, i) => v && (SEA_FEW[i] = { hp: v[0], atk: v[1] }));
      for (const [k, v] of Object.entries(d.fit ?? {})) SEA_FIT[k] = { hp: v[0], atk: v[1] };
      for (const [k, v] of Object.entries(d.bossFit ?? {})) BOSS_FIT[k] = { hp: v[0], atk: v[1] };
      for (const [k, v] of Object.entries(d.story ?? {})) STORY_FIT[k] = { hp: v[0], atk: v[1] };
      for (const [k, v] of Object.entries(d.down ?? {})) DOWN_FIT[Number(k)] = { hp: v[0], atk: v[1] };
      for (const [k, v] of Object.entries(d.seaBy ?? {})) SEA_BY[k] = { hp: v[0], atk: v[1] };
      for (const [k, v] of Object.entries(d.drawn ?? {})) DRAWN_FIT[k] = { hp: v[0], atk: v[1] };
      for (const [k, v] of Object.entries(d.level ?? {})) LEVEL_FIT[k] = { hp: v[0], atk: v[1] };
      for (const [k, v] of Object.entries(d.add ?? {})) ADD_FIT[k] = { hp: v[0], atk: v[1] };
      for (const [k, v] of Object.entries(d.waterCo ?? {})) WATER_CO[k] = { hp: v[0], atk: v[1] };
      for (const [k, v] of Object.entries(d.waterFit ?? {})) WATER_FIT[k] = { hp: v[0], atk: v[1] };
      for (const [k, v] of Object.entries(d.waterBy ?? {})) WATER_BY[k] = { hp: v[0], atk: v[1] };
      (d.waterPack ?? []).forEach((v, i) => v && (WATER_PACK[i] = { hp: v[0], atk: v[1] }));
      for (const [k, v] of Object.entries(d.one ?? {})) (PACK_ID[k] ??= {}).one = { hp: v[0], atk: v[1] };
      for (const [k, v] of Object.entries(d.three ?? {})) (PACK_ID[k] ??= {}).three = { hp: v[0], atk: v[1] };
      return true;
    },
    /** A fight of the sea benched as it is met: at a level, by whoever is aboard, with what Sera has lost (skills, and half the Lantern). */
    benchSea: (foes: string[], level: number, runs = 24, roster: Hero[] = ['sera'], lost = 2, boss = false, company = roster.length, ally?: 'wren') => {
      const was = { ...gaps };
      const light = inv.light;
      gaps.skills = lost;
      inv.light = Math.min(inv.light, 50 + (2 - lost) * 10);
      const r = boss
        ? bench(`sea:${foes[0]}@${level} ${roster.join('+')}`, 'boss', () => {
            bossSetup.id = foes[0];
            bossSetup.back = ally ? 'walk' : 'codex';
            belowSetup.ally = ally;
            bossSetup.level = level;
            bossSetup.company = company;
            bossSetup.asking = false;
          }, level, runs, roster, 'kiln')
        : bench(`sea:${foes.join('+')}@${level} ${roster.join('+')}`, 'bell', () => {
            belowSetup.foes = foes;
            belowSetup.level = level;
            belowSetup.company = company;
          }, level, runs, roster);
      belowSetup.company = undefined;
      belowSetup.ally = undefined;
      belowSetup.names = undefined;
      Object.assign(gaps, was);
      inv.light = light;
      bossSetup.level = undefined;
      bossSetup.company = undefined;
      return r;
    },
    /** Every fight in the game, as the bench lists it (sim.ts fights). */
    fights: () => fights().map((f) => ({ id: f.id, group: f.group, level: f.level, foes: f.foes, boss: !!f.boss, named: !!f.named })),
    /** Fights by id, played `runs` times by each of the named players (players.ts PLAYERS). */
    arena: (ids: string[], players: string[], runs: number, kit: 'bare' | 'full' = 'bare') => arena(ids, players, runs, kit),
    playerIds: () => Object.keys(PLAYERS),
    /** One fight read back: the log of its first `runs` goes by one player, and how each ended. */
    replay: (id: string, player: string, runs = 1) => {
      TRACE.on = true;
      TRACE.lines = [];
      const r = arena([id], [player], runs);
      TRACE.on = false;
      return { result: r[0], lines: TRACE.lines };
    },
    /** Every move made on the bench so far, by name and how often. */
    uses: (clear = false) => {
      const u = { ...USES };
      if (clear) for (const k of Object.keys(USES)) delete USES[k];
      return u;
    },
    bench: (what: 'creatures' | 'bosses' | 'story' | 'countries', runs?: number, only?: string[]) => (what === 'story' ? benchStory(runs) : what === 'bosses' ? benchBosses(runs, only) : what === 'countries' ? benchCountries(runs, only) : benchCreatures(runs, only)),
    /** The stall, and a story page or a leaf of the prologue, for a look at them. */
    shopAt: (keeper: 'nan' | 'tamsin') => {
      openShop(keeper, 'map');
    },
    plateAt: (kind: PlateKind, id = '') => {
      plate = kind;
      plateId = id as typeof plateId;
      plateReveal = 9999;
      applyScene('plate');
    },
    leafAt: (i: number) => {
      applyScene('prologue');
      prologueIdx = i;
      reveal = 9999;
    },
    codexAt: (tab: number, idx: number) => {
      codexTab = tab;
      codexIdx = idx;
    },
    menuState: () => ({ menu, sel }),
    journey: () => journey,
    /** What became of a name, as the ledger has it. */
    fate: (id: string, set?: 'held' | 'kept' | 'given' | 'let') => (set ? setFate(id, set) : fateOf(id)),
    book: () => returnedCount(),
    rosterNow: () => rosterNow(),
    nightsSeen: () => nightsSeen(),
    rehearse: (id: string) => rehearse(id),
    under: (state: UnderState) => startUnder(state),
    places: () => PLACES,
    dive: () => dive,
    terrainAt: (x: number, y: number) => cellAt(x, y, world.act).terrain,
    cellName: (x: number, y: number) => cellAt(x, y, world.act).name,
    /** Aboard the Quiet where she was launched, with the world as the story's flags make it. */
    toSea: () => {
      syncWorld();
      journey.launchNear(PLACES.everbell.x, PLACES.everbell.y);
      journey.mode = 'map';
      go('journey');
    },
    worldAct: () => world.act,
    gaps: () => gaps,
    def: (k: Hero) => equippedDef(k),
    fightRoad: (foes: string[]) => {
      roadSetup.foes = foes;
      roadSetup.lead = 'A test of the road.';
      roadSetup.place = 'THE ROAD';
      roadSetup.names = undefined;
      roadSetup.level = undefined;
      roadSetup.company = undefined;
      roadSetup.who = undefined;
      roadSetup.pay = undefined;
      encounter = 'road';
      newBattle();
      applyScene('battle');
    },
    walk: () => walk,
    readings,
    explore: () => explore,
    gallery: () => gallery,
    /** Straight into a gallery under Under-Vell (dry), for tests and pictures. */
    enterGallery: (id = 'letting') => {
      if (!explore) explore = new Explore('dry', storyFlags);
      gallery = new Gallery(id, explore.flags, false, storyFlags.has('ilm'), rosterNow());
      tr = null;
      go('gallery');
    },
    startUnder,
    turnVespera: () => {
      encounter = 'court';
      newBattle();
      applyScene('battle');
      battle.stageVeil();
      battle.turnToChoir();
    },
    stageVeil: () => {
      encounter = 'court';
      newBattle();
      applyScene('battle');
      battle.stageVeil();
    },
    atlas,
    inv: () => inv,
    audio,
    storyFlags: () => storyFlags,
    saved: () => saved,
    fx: () => fx,
    scene: (id: string) => playScene(({ court: () => courtOffers(true), maud: maudAtHerWindow, aubel: aubelGoesOut, night: nightWithLinnet, knot: () => nightKnot(['bryn', 'linnet', 'ilm', 'odalys']), arm: () => nightArm(['bryn', 'linnet', 'ilm', 'odalys']), hands: () => nightArm(['bryn', 'linnet', 'ilm']), stew: () => nightStew(['bryn', 'linnet', 'ilm', 'odalys']), glass: () => nightGlass(['bryn', 'linnet', 'ilm', 'odalys', 'wren'], !storyFlags.has('grove:let')), tallies: () => nightTallies(['bryn', 'linnet', 'ilm', 'odalys', 'wren']), bell: () => nightBell(['bryn', 'linnet', 'ilm', 'odalys', 'wren', 'tollen']), tollhouse: () => tollhouseHall(true) } as Record<string, () => SceneSpec>)[id](), () => go('map')),
    /** The Kiln Island once its chapter is done (the side stories). */
    isleAfter: () => startKilnAfter(),
    /** As if the Quiet had been away a night. */
    nightGone: () => {
      cinderRoundAt = -Infinity;
    },
    startDive: () => startDive(),
    streets: () => vellStreets(),
    traces: () => traceMap(),
    /** The First Name side story, straight down the clear water. */
    firstName: () => startFirstName(),
    chapter: (n: number) => (n === 2 ? startFare() : n === 5 ? startTower() : n === 7 ? startLeaving() : n === 8 ? startReedways() : n === 9 ? startDowns() : n === 10 ? startSaltmere() : n === 11 ? startGlassOrchard() : n === 12 ? startQuire() : n === 19 ? startShards() : n === 24 ? startEdge() : n === 23 ? startInkSea() : n === 22 ? startChoir() : n === 21 ? startStill() : n === 20 ? startClear() : n === 18 ? startReef() : n === 17 ? startRegistry() : n === 16 ? startKilnIsland() : n === 15 ? startShoal() : n === 14 ? startBreaking() : n === 13 ? startBellwold() : startChapterOne()),
    screen,
    state: () => ({ scene, phase: battle.phase, outcome: battle.outcome, awaiting: battle.awaiting, mapSel }),
  };
}
