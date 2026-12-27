/**
 * Who everyone is when they talk: a voice (the blip their words make as they print), a pace, and the
 * short things they say in a fight and on the road. Sera is quiet and counts things; Bryn is blunt and
 * salt-dry; Linnet is precise, nervous and corrects herself in brackets; Odalys is rude, quick and
 * tired; Ilm is slow and formal, and loses words; Wren listens first, talks to things, and never mentions her hands.
 */

export interface Voice {
  wave: OscillatorType;
  pitch: number;
  spread: number;
  /** Length of each blip, seconds. */
  len: number;
}

export type BarkKind = 'start' | 'attack' | 'skill' | 'hurt' | 'low' | 'kill' | 'fall' | 'friendFell' | 'switch' | 'healed' | 'victory';

export interface Persona {
  /** One line on how they talk, for the codex and the bible. */
  style: string;
  voice: Voice;
  /** How fast their words print, against the standard pace. */
  pace: number;
  barks: Partial<Record<BarkKind, string[]>>;
  /** Things they say walking a street. */
  chatter?: Record<string, string[]>;
}

export const PERSONAS: Record<string, Persona> = {
  hesper: {
    style: 'The Keeper of the Lines. Plain, exact, unhurried; talks like she is reading out the oil book. Never raises her voice. Says her son\'s name as if it might spill.',
    voice: { wave: 'triangle', pitch: 430, spread: 30, len: 0.045 },
    pace: 0.8,
    barks: {},
  },
  corin: {
    style: 'A lamplighter, mostly wax. Talks like a man woken too early.',
    voice: { wave: 'sine', pitch: 260, spread: 30, len: 0.05 },
    pace: 0.75,
    barks: {},
  },
  sera: {
    style: 'Quiet, careful, kind. Counts things when she is afraid. Says the least anyone can and means all of it.',
    voice: { wave: 'triangle', pitch: 620, spread: 60, len: 0.035 },
    pace: 1,
    barks: {
      start: ['Light ahead. Stay close.', 'Count off. Good.', 'Behind the lamp.'],
      attack: ['Hold still.', 'One.', 'Light first.'],
      skill: ['Stay in the light.', 'Lumen.', 'Behind me.'],
      hurt: ['Still standing.', 'That’s one.', 'I can count past that.'],
      low: ['Not yet. Not tonight.', 'The lamp’s still lit.'],
      kill: ['One fewer.', 'Rest.', 'I’ll remember you.'],
      fall: ['Keep the lamp…'],
      friendFell: ['No. Stay with me.', 'Up. Please.'],
      switch: ['I’m here.'],
      healed: ['Thank you.'],
      victory: ['Everyone? Count off.', 'Still lit.', 'All of us. Good.'],
    },
  },
  bryn: {
    style: 'Blunt, practical, dry. Talks like a barge deck: short words, rope and salt and weather. Kind underneath and would deny it.',
    voice: { wave: 'square', pitch: 300, spread: 40, len: 0.04 },
    pace: 1.15,
    barks: {
      start: ['Right. Who’s first?', 'Hold your water.', 'Fend off!'],
      attack: ['Hup!', 'Mind the hook.', 'Off you get.'],
      skill: ['Salt it.', 'Line holds.', 'Haul!'],
      hurt: ['Ha. Felt that.', 'Had worse off a bad knot.', 'Oi.'],
      low: ['Taking water, here.', 'Bit of a list on.'],
      kill: ['Overboard.', 'That’s that.', 'Brine’ll keep you.'],
      fall: ['Tie me… off…'],
      friendFell: ['Man down. Woman. Whoever. Down!', 'Get up, you daft thing.'],
      switch: ['Shove over.', 'My watch.'],
      healed: ['Ta.', 'That’s the stuff.'],
      victory: ['Done. Who’s hungry?', 'Salt’s dry. We’re good.', 'Easy. Mostly.'],
    },
    chatter: {
      row: ['Smells of hot brass. Like the barge yards at home, only fancier.', 'Every door’s got a lamp. We’d need a bigger boat.'],
      market: ['Six names on one lamp. In Saltmere we keep ours in jars.', 'Oil and bread. Smells like payday.'],
      steps: ['There’s my barge. Don’t look at the knots.', 'Tide’s high for this time of night. Funny.'],
    },
  },
  linnet: {
    style: 'Precise, polite, nervous. Corrects herself as she goes, in brackets. Talks in records, footnotes and tallies.',
    voice: { wave: 'sine', pitch: 900, spread: 150, len: 0.025 },
    pace: 1.35,
    barks: {
      start: ['Three of them. No, four. (Three.)', 'Noted. All of them noted.', 'Oh. Oh, there are a lot.'],
      attack: ['Sorry— no, not sorry.', 'Struck through.', 'Noted!'],
      skill: ['Entered into the record.', 'Amending—', 'Errata, page one.'],
      hurt: ['That will need a footnote.', 'Ow. (Recorded.)', 'That was not in the ledger.'],
      low: ['I’d like it noted I’m frightened.', 'Margins. Running out of margins.'],
      kill: ['Closed. (Filed.)', 'Struck from the record.', 'Deceased, as of now. I think.'],
      fall: ['Mark me… absent…'],
      friendFell: ['That’s not— that isn’t allowed!', 'Get up. I haven’t finished the list.'],
      switch: ['Present! (Here.)', 'Reporting.'],
      healed: ['Oh, thank you. (Thank you.)'],
      victory: ['Tally: us, still. Them, none.', 'I’ll write this up properly later.', 'Was that— did we— good.'],
    },
    chatter: {
      row: ['Lampwrights’ Row. (I have it on my map. My map is wrong.)', 'Nobody here has asked to see my papers. It’s unsettling.'],
      market: ['Everything here is written on lamps. In Quire we’d file it.', 'That baker has six names on one lamp. That’s four over regulation.'],
      steps: ['Is the Court always this… tall?', 'I counted the steps. Twice. Different numbers.'],
    },
  },
  odalys: {
    style: 'Rude, quick and very tired. Gallows humour. Says exactly what she means and expects everyone else to keep up.',
    voice: { wave: 'sawtooth', pitch: 420, spread: 30, len: 0.03 },
    pace: 1.25,
    barks: {
      start: ['More of them. Lovely.', 'Stand downwind.', 'Fine.'],
      attack: ['Move.', 'Burn.', 'Hold still. It’s quicker.'],
      skill: ['Ash keeps.', 'Into the fire.', 'Warm yourselves.'],
      hurt: ['Is that all.', 'Tch.', 'Rude.'],
      low: ['Somebody do something useful.', 'I’m not dying in a puddle.'],
      kill: ['Kept. You’re welcome.', 'Ash.', 'Next.'],
      fall: ['Don’t… burn me yet…'],
      friendFell: ['Oh, don’t you dare.', 'Up. I’m not carrying you.'],
      switch: ['My turn. Stand downwind.', 'Out of the way.'],
      healed: ['Hm.', 'Fine. Thanks.'],
      victory: ['Done. I’m tired.', 'Count your fingers.', 'Nobody burned. Today.'],
    },
  },
  ilm: {
    style: 'Slow, formal, old-fashioned; he was a cantor. He is losing his words, and reaches for one and finds another.',
    voice: { wave: 'sine', pitch: 330, spread: 20, len: 0.07 },
    pace: 0.6,
    barks: {
      start: ['I know these voices.', 'Stand by me, child. Close.'],
      attack: ['Mm.', 'There… and there.'],
      skill: ['Thunder drowns a song.', 'Come down, storm.', 'Hush, now.'],
      hurt: ['Old bones… old bones.', 'I have had… worse words.'],
      low: ['The page… is thin, child.'],
      kill: ['Go quietly.', 'I will not… sing you.'],
      fall: ['I knew… the word for this…'],
      friendFell: ['No. Not that one.'],
      switch: ['I am here. I think I am here.'],
      healed: ['Kind. Kind.'],
      victory: ['Still… the right number of us.', 'Write it down before I forget it.'],
    },
  },
  tollen: {
    style: 'Slow and heavy, a ringer’s plainness. Says his own name when he is frightened. Takes a long time to find a word and then rings it. Will stand in front of anything.',
    voice: { wave: 'square', pitch: 180, spread: 15, len: 0.08 },
    pace: 0.6,
    barks: {
      start: ['TOL-LEN. Still here.', 'Stand behind me.', 'Ring them in.'],
      attack: ['One.', 'Hm.', 'Down.'],
      skill: ['Ring.', 'Toll.', 'The hour.'],
      hurt: ['…Rang.', 'Bronze.', 'Still here.'],
      low: ['TOL… TOL-LEN.', 'Cracking. Not yet.'],
      kill: ['Rung out.', 'Rest.', 'Go home.'],
      fall: ['…'],
      friendFell: ['Up. I’ll ring for you.', 'No. Not that name.'],
      switch: ['Ringing in.', 'My hour.'],
      healed: ['Warm. Thank you.'],
      victory: ['Everyone answer. Good.', 'Still here. All of us.', 'TOL-LEN.'],
    },
  },
  wren: {
    style: 'Soft-spoken and plain, a gardener’s patience. Listens before she answers, and answers with what she has heard. Talks to things nobody else talks to. Can’t feel her hands and doesn’t mention it.',
    voice: { wave: 'sine', pitch: 560, spread: 25, len: 0.05 },
    pace: 0.85,
    barks: {
      start: ['Let me listen first.', 'Easy. Easy, now.', 'They’re frightened. So am I.'],
      attack: ['Back.', 'Prune.', 'Sorry.'],
      skill: ['Grow.', 'Hush, I’m here.', 'Take the light.'],
      hurt: ['Didn’t feel it. Never do.', 'Glass holds.', 'Mm.'],
      low: ['I can hear it cracking.', 'Not the hands. Not yet.'],
      kill: ['Go on. You’re let go.', 'Remembered.', 'There. Quiet.'],
      fall: ['Tell them… I listened…'],
      friendFell: ['Stay rooted. Stay.', 'No— I’ve got you. I think I’ve got you.'],
      switch: ['I’m here. Gloves off.', 'My turn to tend.'],
      healed: ['Oh. I felt that.', 'Thank you. Truly.'],
      victory: ['Everyone still green? Good.', 'Listen. It’s quiet.', 'We’ll mend.'],
    },
  },
  aubel: { style: 'Warm, gruff, a craftswoman’s sayings.', voice: { wave: 'triangle', pitch: 480, spread: 40, len: 0.04 }, pace: 0.9, barks: {} },
  dace: { style: 'Teasing, quick, fond.', voice: { wave: 'square', pitch: 560, spread: 70, len: 0.03 }, pace: 1.2, barks: {} },
  maud: { style: 'Soft, far away, polite.', voice: { wave: 'sine', pitch: 520, spread: 30, len: 0.05 }, pace: 0.8, barks: {} },
  baker: { style: 'Cheerful, proud of his lamp.', voice: { wave: 'triangle', pitch: 400, spread: 50, len: 0.04 }, pace: 1.1, barks: {} },
  vespera: { style: 'Gentle and sung; every line could be a verse.', voice: { wave: 'sine', pitch: 780, spread: 10, len: 0.09 }, pace: 0.7, barks: {} },
  ottilie: { style: 'Warm, exact, unhurried; a registrar’s courtesy. Calls people by their title and their name. Never raises her voice, and never quite stops writing.', voice: { wave: 'triangle', pitch: 470, spread: 25, len: 0.045 }, pace: 0.85, barks: {} },
  // People met once or twice along the road, each with a voice of their own rather than the narrator's.
  pell: { style: 'A ferryman of few words. Says what the river is doing and nothing about himself.', voice: { wave: 'sine', pitch: 210, spread: 10, len: 0.07 }, pace: 0.7, barks: {} },
  hesk: { style: 'Odalys’s sister, burnt down to certainty. Speaks in verdicts.', voice: { wave: 'sawtooth', pitch: 360, spread: 25, len: 0.04 }, pace: 0.95, barks: {} },
  cinder: { style: 'Nameless, and blunt about it. Short sentences. Asks for the one thing and does not ask twice.', voice: { wave: 'square', pitch: 640, spread: 90, len: 0.03 }, pace: 1.2, barks: {} },
  tamsin: { style: 'A trader on the water. Brisk, fair, and already counting the next bend.', voice: { wave: 'triangle', pitch: 540, spread: 70, len: 0.035 }, pace: 1.15, barks: {} },
  sallow: { style: 'Sixty years a gardener of glass. Slow, dry, and gentle with anything that is breaking.', voice: { wave: 'triangle', pitch: 350, spread: 30, len: 0.05 }, pace: 0.9, barks: {} },
  effie: { style: 'A Harrow of Saltmere: loud with gladness, bossy with it, and quick to send Bryn about her business.', voice: { wave: 'sine', pitch: 660, spread: 50, len: 0.035 }, pace: 1.05, barks: {} },
  isk: { style: 'Of the Brine-House in Saltmere. Level and sparing; gives an order the way you hand someone a cup.', voice: { wave: 'square', pitch: 250, spread: 20, len: 0.05 }, pace: 0.9, barks: {} },
  amos: { style: 'Grandfather Salt. Very old and very slow, and in no hurry about either.', voice: { wave: 'sine', pitch: 230, spread: 15, len: 0.08 }, pace: 0.6, barks: {} },
  ashgrey: { style: 'One of the Choir’s, soft-voiced and certain, offering rest as if it were a cup of water.', voice: { wave: 'triangle', pitch: 500, spread: 20, len: 0.05 }, pace: 0.85, barks: {} },
  nan: { style: 'Chatty, calls everyone love, never stops working.', voice: { wave: 'triangle', pitch: 600, spread: 80, len: 0.03 }, pace: 1.3, barks: {} },
};

/** The voice that prints narration. */
export const NARRATOR: Voice = { wave: 'triangle', pitch: 760, spread: 60, len: 0.03 };

/** Ilm with nobody left round him: his pace, and no voice in it (walk.ts, the drowned Registry; creatures.ts knows him by it). */
export const UNBODIED: Voice = { wave: 'sine', pitch: 330, spread: 20, len: 0.07 };

/** Speaker labels in the dialogue, to who they are. */
export const SPEAKER: Record<string, string> = {
  '—': 'sera',
  SERA: 'sera',
  'MOTHER AUBEL': 'aubel',
  'DACE ROOK': 'dace',
  DACE: 'dace',
  // His Echo, on the great stair of the Choir: it says what he said, as he said it.
  'AN ECHO': 'dace',
  LINNET: 'linnet',
  'TAMSIN QUILL': 'tamsin',
  'HOB SALLOW': 'sallow',
  'EFFIE HARROW': 'effie',
  'ISK MARROW': 'isk',
  'GRANDFATHER SALT': 'amos',
  'A WOMAN IN ASH-GREY': 'ashgrey',
  'A CLERK': 'linnet',
  BRYN: 'bryn',
  'A BARGEWOMAN': 'bryn',
  'MAUD FERROW': 'maud',
  'THE BAKER': 'baker',
  VESPERA: 'vespera',
  'NAN TOLLY': 'nan',
  ODALYS: 'odalys',
  ILM: 'ilm',
  WREN: 'wren',
  TOLLEN: 'tollen',
  'OTTILIE QUAIRE': 'ottilie',
  'WREN ASHGRAFT': 'wren',
  'HESPER VANE': 'hesper',
  'CORIN ASH': 'corin',
  'A VOICE': 'hesper',
  'A VOICE ON THE WATER': 'vespera',
  'A VOICE ON THE STAIR': 'vespera',
  'A VOICE IN THE WATER': 'vespera',
  'A VOICE FROM THE SEA WALL': 'vespera',
};

export function personaOf(who?: string): Persona | undefined {
  if (!who) return undefined;
  return PERSONAS[SPEAKER[who] ?? who.toLowerCase()];
}

/** People met once, who talk as people of their kind do. */
export const STRANGERS: Record<'woman' | 'man' | 'child' | 'oldwoman' | 'oldman' | 'clerk', Voice> = {
  woman: { wave: 'triangle', pitch: 500, spread: 40, len: 0.04 },
  man: { wave: 'triangle', pitch: 340, spread: 30, len: 0.045 },
  child: { wave: 'sine', pitch: 680, spread: 80, len: 0.03 },
  oldwoman: { wave: 'sine', pitch: 440, spread: 25, len: 0.055 },
  oldman: { wave: 'sine', pitch: 250, spread: 15, len: 0.065 },
  clerk: { wave: 'triangle', pitch: 600, spread: 50, len: 0.03 },
};
const MET: Record<string, keyof typeof STRANGERS> = {
  'CORWIN HALE': 'man', 'TAM IVERS': 'man', ASHBINDER: 'woman', 'AN ASHBINDER': 'man', 'A RAIDER': 'man', 'A FERRYMAN': 'oldman', 'A KILN-KEEPER': 'man', 'A KILN-TRADER': 'man',
  'A GRAFTER': 'oldman', 'A SCRIBE': 'clerk', 'A JUNIOR CLERK': 'clerk', 'A DOOR-CLERK': 'clerk', 'AN APPRENTICE': 'child', 'A GIRL': 'child', 'A WARDEN OF THE BELL': 'man', 'A NAMEBURNT': 'man',
  AMA: 'oldwoman', ANSELMA: 'oldwoman', 'AN ELDER': 'oldman', 'A BRINED ELDER': 'oldman',
};
/** The voice a line is heard in: theirs, or somebody's like them, or (with nobody speaking) the page's own. */
export function voiceOfSpeaker(who?: string): Voice {
  if (!who) return NARRATOR;
  const p = personaOf(who);
  if (p) return p.voice;
  if (who === 'THE REGISTER') return PERSONAS.ottilie.voice;
  return STRANGERS[MET[who] ?? (/\bCHILD\b/.test(who) ? 'child' : /\bMAN\b/.test(who) ? 'man' : 'woman')];
}

/** A line of theirs for the moment, or nothing. */
export function bark(key: string, kind: BarkKind): string | null {
  const list = PERSONAS[key]?.barks[kind];
  if (!list || !list.length) return null;
  return list[Math.floor(Math.random() * list.length)];
}

/**
 * Talk on the map of Vell between fights, by how far the night has gone: who is with Sera says what
 * they would say. Each entry is [speaker, line].
 */
export const MAP_TALK: Record<'start' | 'ferry' | 'row' | 'oil' | 'clock', Array<[string, string]>> = {
  clock: [
    ['sera', 'Forty-one. I keep counting them, and it keeps being forty-one.'],
    ['odalys', 'She was on the roof. Watching. She wanted us to see her.'],
    ['linnet', 'The bridges are open. The Sentries are back at their posts. (Like nothing happened.) (Something happened.)'],
    ['bryn', 'I liked the clock better stopped. At least then it wasn\u2019t counting.'],
    ['linnet', 'If I don\u2019t come back, my notes are in the left pocket. (The other left.)'],
    ['sera', 'Everyone comes back. That\u2019s the arithmetic.'],
  ],
  row: [
    ['bryn', 'He didn\u2019t even look up. Six houses, and he didn\u2019t look up once.'],
    ['linnet', 'He read them off the shades. Every letter. I checked. (I checked twice.)'],
    ['odalys', 'He knew that lamp. The widow\u2019s. He said he was there.'],
    ['sera', 'He said bring him a street that stands by itself. Then that\u2019s what we do.'],
    ['bryn', 'Wax on the cobbles, all the way to the market. Somebody walked there leaking.'],
  ],
  start: [
    ['sera', 'There\u2019s a fire on the Ferry Steps. Someone\u2019s still out there.'],
    ['bryn', 'Then we go and say hello. Carefully.'],
    ['linnet', 'The Steps are the only way to the Court. (According to my map.) (My map is wrong.)'],
    ['sera', 'Three of us. One lamp. That\u2019s enough to start.'],
  ],
  ferry: [
    ['odalys', 'You walk like people who\u2019ve never been ash. Keep up.'],
    ['bryn', 'She\u2019s charming.'],
    ['linnet', 'Odalys, could you not stand quite so close to the ledger.'],
    ['odalys', 'No.'],
    ['sera', 'One street lit. I\u2019ll count the rest later.'],
    ['linnet', 'Someone is reading on Lampwrights\u2019 Row. Out loud. I can hear it from here.'],
  ],
  oil: [
    ['sera', 'The Court. That\u2019s where she is.'],
    ['odalys', 'Good. I\u2019d like a word with her.'],
    ['linnet', 'The bridges to it are all Sentries, and they only move on the hour. (There isn\u2019t an hour. The clock\u2019s stopped.)'],
    ['bryn', 'The bells are louder this end. Don\u2019t like it.'],
    ['sera', 'The Clock Tower first, then.'],
  ],
};

/** Road talk for the river country, ready for the chapters that walk it. */
export const REGION_TALK: Record<string, Array<[string, string]>> = {
  reedways: [
    ['bryn', 'Stilts. Proper boats under every house. I could live here.'],
    ['odalys', 'Nobody here has a name worth burning. Restful.'],
    ['ilm', 'The Ferrymen\u2026 do not look up. They never did.'],
    ['linnet', 'They paper their walls with fares. (Unindexed!) (I need to sit down.)'],
  ],
  downs: [
    ['odalys', 'Home. Don\u2019t touch the stones.'],
    ['bryn', 'Wind\u2019s got teeth up here.'],
    ['ilm', 'Ash on the wind. Someone is\u2026 keeping someone.'],
    ['sera', 'Every stone has a name on it. I stopped counting at forty.'],
  ],
  saltmere: [
    ['bryn', 'Smell that? That\u2019s home. Mind the pans, they bite.'],
    ['linnet', 'They keep their dead in brine. (Is that a register?) (It\u2019s a register.)'],
    ['odalys', 'Salt. Slower than fire and twice as smug.'],
  ],
  orchard: [
    ['ilm', 'Listen. The trees are\u2026 asking for something.'],
    ['sera', 'They\u2019re beautiful. I don\u2019t think they want to be.'],
    ['linnet', 'Every tree is a person. I\u2019m going to be sick. (Quietly.)'],
    ['wren', 'Mind the roots. They\u2019re someone\u2019s feet.'],
  ],
  quire: [
    ['linnet', 'Home. Everything here is written down. (It doesn\u2019t help.)'],
    ['odalys', 'A whole city of paper. Don\u2019t tempt me.'],
    ['ilm', 'I have\u2026 a page here. Somewhere. Don\u2019t look for it.'],
    ['wren', 'They press flowers here. In books. I don\u2019t think I like it.'],
  ],
  bellwold: [
    ['bryn', 'Wax in the ears and shouting. Like a harbour on market day.'],
    ['ilm', 'The bells were the first\u2026 the first thing I loved. And the second.'],
    ['sera', 'Every name in the river, rung once a year. I\u2019d like to hear mine.'],
    ['wren', 'The glass hums when they ring. Like it remembers being sand.'],
  ],
};
