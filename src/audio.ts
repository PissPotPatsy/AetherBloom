/**
 * Sound and music, synthesised in Web Audio: no sound files, in keeping with no image files.
 *
 * A handful of instruments (music box bell, flute, pluck, bass, string pad, a small choir, drums) play
 * hand-written patterns through a light reverb. Tracks cross-fade when the scene changes, and short
 * effects answer menus, text, footsteps and every kind of hit and spell.
 */

type Inst = 'bell' | 'flute' | 'lead' | 'pluck' | 'bass' | 'pad' | 'choir' | 'voice' | 'kick' | 'snare' | 'hat';

interface Part {
  inst: Inst;
  gain: number;
  /** One token per step: a note ('D4'), a chord ('D3+F3+A3'), '-' to hold, '.' or 'x' (drums) to rest or hit. Bars are marked with '|'. */
  pattern: string;
}

/** A track being played: where it has got to, and its own gain (which is what fades). */
interface Playing {
  id: TrackId;
  gain: GainNode;
  step: number;
  next: number;
  tokens: string[][];
  /** Set on a track that is fading out: when the fade ends and it stops. */
  until?: number;
}

/** Stop a gain where it is now, mid-ramp, so the next ramp starts from what is actually sounding. */
function holdAt(g: AudioParam, now: number): void {
  if (typeof g.cancelAndHoldAtTime === 'function') g.cancelAndHoldAtTime(now);
  else {
    const v = g.value;
    g.cancelScheduledValues(now);
    g.setValueAtTime(v, now);
  }
}

/** Every piece of music comes in and goes out; none is cut. A looping piece takes its time; a short one-shot (a win, a loss) comes in quickly so its first note is heard. */
const FADE_IN = 2.2;
const FADE_IN_SHORT = 0.25;
const FADE_OUT = 3;

interface Track {
  bpm: number;
  /** Steps per beat: 1 for quarter notes, 2 for eighths. */
  steps: number;
  parts: Part[];
  loop: boolean;
}

export type TrackId = 'still' | 'lullaby' | 'title' | 'dusk' | 'reading' | 'backwards' | 'run' | 'map' | 'battle' | 'boss' | 'victory' | 'defeat' | 'given' | 'hymn' | 'vespera' | 'sera' | 'ilm' | 'reedways' | 'downs' | 'theft' | 'hesk' | 'wilds' | 'saltmere' | 'orchard' | 'quire' | 'bellwold' | 'oldplace' | 'letting' | 'scattering';

/**
 * The hymn of the Reading: the game's one melody (docs/CRAFT.md). Three lines, one bar a beat:
 *   lamp by lamp we read you home / the river keeps what we let go / say the name and it stays lit.
 * The second line ends on the leading note, unresolved. Only the third resolves it, and the third is
 * heard once in the whole game, at the end of the Bloom. Everything else quotes the first two.
 */
const HYMN = [
  'A4 - D5 - | D5 - C5 Bb4 | A4 - - - | G4 - E4 - |',
  'F4 - A4 - | Bb4 - D5 - | C5 - Bb4 A4 | C#5 - - - |',
  'D5 - F5 E5 | D5 - C5 Bb4 | A4 - G4 E4 | D4 - - - |',
];

/** A pattern moved by whole octaves. */
function octave(pattern: string, by: number): string {
  return pattern.replace(/([A-G][#b]?)(\d)/g, (_m, n: string, o: string) => n + (Number(o) + by));
}

/** A line of the hymn run backwards, the way Vespera sang the Reading: the same notes, last to first. */
function backwardsOf(pattern: string, stretch = 1): string {
  const toks = pattern.split(/\s+/).filter((t) => t && t !== '|');
  const events: Array<[string, number]> = [];
  for (const t of toks) {
    if (t === '-' && events.length) events[events.length - 1][1] += 1;
    else events.push([t, 1]);
  }
  return events
    .reverse()
    .map(([n, len]) => [n, ...Array(len * stretch - 1).fill('-')].join(' '))
    .join(' ');
}

const TRACKS: Record<TrackId, Track> = {
  // A music box turning over a lamp: D minor, three in a bar.
  title: {
    bpm: 84,
    steps: 2,
    loop: true,
    parts: [
      {
        inst: 'bell',
        gain: 0.34,
        // The hymn's first two lines on the music box, three in a bar. It stops on the leading note and turns over.
        pattern:
          'A4 - - - D5 - | D5 - C5 - Bb4 - | A4 - - - - - | G4 - - - E4 - | F4 - - - A4 - | Bb4 - - - D5 - | C5 - Bb4 - A4 - | C#5 - - - - .',
      },
      {
        inst: 'pad',
        gain: 0.12,
        pattern:
          'D3+F3+A3 - - - - - | Bb2+D3+F3 - - - - - | F3+A3+C4 - - - - - | C3+E3+G3 - - - - - | D3+F3+A3 - - - - - | G2+Bb2+D3 - - - - - | F3+A3+C4 - - - - - | A2+C#3+E3 - - - - -',
      },
    ],
  },
  // Vell at dusk: a slow, sighing waltz in D minor, a flute over soft plucked chords.
  dusk: {
    bpm: 76,
    steps: 2,
    loop: true,
    parts: [
      {
        inst: 'flute',
        gain: 0.24,
        pattern:
          'A4 - - - D5 - | D5 - - - C5 Bb4 | A4 - - - - - | G4 - - - E4 - | G4 - - - Bb4 - | A4 - - - F4 - | E4 - - - - - | . . . . C#5 - | ' +
          'D5 - - - F5 - | F5 - - - D5 - | D5 - - - Bb4 G4 | A4 - - - - - | Bb4 - - - D5 - | C5 - - - A4 - | G4 - - - E4 C#4 | D4 - - - - -',
      },
      {
        inst: 'bass',
        gain: 0.22,
        pattern:
          'D2 - - - - - | Bb1 - - - - - | F2 - - - - - | C2 - - - - - | G1 - - - - - | D2 - - - - - | A1 - - - - - | A1 - - - - - | ' +
          'D2 - - - - - | Bb1 - - - - - | G1 - - - - - | D2 - - - - - | Bb1 - - - - - | F2 - - - - - | A1 - - - - - | D2 - - - - -',
      },
      {
        inst: 'pluck',
        gain: 0.08,
        pattern:
          '. . A3+D4+F4 . A3+D4+F4 . | . . Bb3+D4+F4 . Bb3+D4+F4 . | . . A3+C4+F4 . A3+C4+F4 . | . . G3+C4+E4 . G3+C4+E4 . | . . Bb3+D4+G4 . Bb3+D4+G4 . | . . A3+D4+F4 . A3+D4+F4 . | . . A3+C#4+E4 . A3+C#4+E4 . | . . A3+C#4+E4 . . . | ' +
          '. . A3+D4+F4 . A3+D4+F4 . | . . Bb3+D4+F4 . Bb3+D4+F4 . | . . Bb3+D4+G4 . Bb3+D4+G4 . | . . A3+D4+F4 . A3+D4+F4 . | . . Bb3+D4+F4 . Bb3+D4+F4 . | . . A3+C4+F4 . A3+C4+F4 . | . . A3+C#4+E4 . A3+C#4+E4 . | . . A3+D4+F4 . . .',
      },
    ],
  },
  // The Reading: the Choir, slow, and one voice above it.
  reading: {
    bpm: 58,
    steps: 1,
    loop: true,
    parts: [
      {
        inst: 'choir',
        gain: 0.1,
        pattern:
          'D3+F3+A3+D4 - - - | Bb2+F3+Bb3+D4 - - - | F3+A3+C4+F4 - - - | E3+G3+C4+G4 - - - | D3+F3+A3+D4 - - - | G3+Bb3+D4+G4 - - - | A2+E3+A3+C#4 - - - | D3+F3+A3+D4 - - -',
      },
      // The hymn's first two lines. The last line never comes: the voice stops on the leading note, and the
      // Choir begins the year again.
      { inst: 'voice', gain: 0.15, pattern: HYMN[0] + ' ' + HYMN[1] },
    ],
  },
  // The Reading, backwards: the chords slide down a semitone at a time over a low pulse.
  backwards: {
    bpm: 66,
    steps: 2,
    loop: true,
    parts: [
      { inst: 'choir', gain: 0.1, pattern: 'D4+F4+A4 - - - - - - - | C#4+F4+A4 - - - - - - - | C4+E4+A4 - - - - - - - | B3+D4+G#4 - - - - - - -' },
      { inst: 'bass', gain: 0.24, pattern: 'D2 . D2 . D2 . D2 . | D2 . D2 . D2 . D2 . | D2 . D2 . D2 . D2 . | D2 . D2 . D2 . D2 .' },
      // The hymn, last note to first, an octave up: the Reading run backwards.
      { inst: 'bell', gain: 0.2, pattern: backwardsOf(HYMN[0] + ' ' + HYMN[1], 2).replace(/([A-G][#b]?)(\d)/g, (_m, n: string, o: string) => n + (Number(o) + 1)) },
    ],
  },
  // The run: a heartbeat and the Choir falling away underneath it. Urgent, not bright.
  run: {
    bpm: 116,
    steps: 2,
    loop: true,
    parts: [
      {
        inst: 'choir',
        gain: 0.09,
        pattern:
          'D3+F3+A3 - - - - - - - | - - - - - - - - | Bb2+D3+F3 - - - - - - - | - - - - - - - - | G2+Bb2+D3 - - - - - - - | - - - - - - - - | A2+C#3+E3 - - - - - - - | - - - - - - - -',
      },
      {
        inst: 'voice',
        gain: 0.12,
        pattern:
          'A4 - - - - - - - | G4 - F4 - E4 - - - | F4 - - - - - - - | E4 - D4 - C4 - - - | D4 - - - - - - - | E4 - F4 - G4 - - - | A4 - - - - - - - | C#4 - - - E4 - - -',
      },
      {
        inst: 'bass',
        gain: 0.26,
        pattern: 'D2 . D2 . D2 . D2 . | D2 . D2 . D2 . D2 . | Bb1 . Bb1 . Bb1 . Bb1 . | Bb1 . Bb1 . Bb1 . Bb1 . | G1 . G1 . G1 . G1 . | G1 . G1 . G1 . G1 . | A1 . A1 . A1 . A1 . | A1 . A1 . A1 . A1 .',
      },
      { inst: 'kick', gain: 0.45, pattern: 'x . x . . . . . | x . x . . . . .' },
    ],
  },
  // The map of Vell: a quiet pad and a few plucked notes.
  map: {
    bpm: 72,
    steps: 2,
    loop: true,
    parts: [
      {
        inst: 'pad',
        gain: 0.12,
        pattern:
          'D3+A3+E4+F4 - - - - - - - | - - - - - - - - | Bb2+F3+A3+D4 - - - - - - - | - - - - - - - - | G2+D3+A3+Bb3 - - - - - - - | - - - - - - - - | A2+E3+G3+C#4 - - - - - - - | - - - - - - - -',
      },
      {
        inst: 'pluck',
        gain: 0.22,
        pattern: '. . A5 . . . E5 . | F5 - - - . . . . | . . F5 . . . D5 . | C5 - - - . . . . | . . D5 . . . A4 . | Bb4 - - - . . . . | . . C#5 . . . E5 . | A4 - - - . . . .',
      },
    ],
  },
  // Battle: a slow pulse in A minor, a flute keening over it. A fight you would rather not be in.
  battle: {
    bpm: 96,
    steps: 2,
    loop: true,
    parts: [
      {
        inst: 'flute',
        gain: 0.22,
        pattern:
          'E5 - - - - - D5 C5 | C5 - - - - - B4 A4 | A4 - - - F4 - A4 - | G#4 - - - - - - - | E5 - - - - - F5 E5 | D5 - - - C5 - B4 - | A4 - C5 - D5 - F5 - | E5 - - - - - - -',
      },
      {
        inst: 'bass',
        gain: 0.26,
        pattern: 'A1 . A1 . A1 . A1 . | F1 . F1 . F1 . F1 . | D2 . D2 . D2 . D2 . | E1 . E1 . E1 . E1 . | A1 . A1 . A1 . A1 . | F1 . F1 . F1 . F1 . | D2 . D2 . D2 . D2 . | E1 . E1 . E1 . E1 .',
      },
      { inst: 'choir', gain: 0.08, pattern: 'A2+E3+A3+C4 - - - - - - - | F2+C3+F3+A3 - - - - - - - | D3+F3+A3+D4 - - - - - - - | E2+B2+E3+G#3 - - - - - - -' },
      { inst: 'pluck', gain: 0.16, pattern: '. . . . . . . . | . . . . . . . . | . . . . . . . . | B5 . . . G#5 . . . | . . . . . . . . | . . . . . . . . | . . . . . . . . | E5 . . . . . . .' },
      { inst: 'kick', gain: 0.4, pattern: 'x . . . . . . . | x . . . . . x .' },
      { inst: 'snare', gain: 0.12, pattern: '. . . . x . . .' },
    ],
  },
  // The Drowned Court: the Choir under a heavy half-time beat, one voice above it.
  boss: {
    bpm: 112,
    steps: 2,
    loop: true,
    parts: [
      {
        inst: 'choir',
        gain: 0.09,
        pattern: 'D3+F3+A3+D4 - - - - - - - | - - - - - - - - | Bb2+F3+Bb3+D4 - - - - - - - | - - - - - - - - | G2+D3+G3+Bb3 - - - - - - - | - - - - - - - - | A2+E3+A3+C#4 - - - - - - - | - - - - - - - -',
      },
      {
        inst: 'voice',
        gain: 0.13,
        pattern:
          'D5 - - - - - E5 F5 | E5 - - - D5 - C5 - | D5 - - - - - F5 G5 | F5 - - - D5 - Bb4 - | G4 - - - Bb4 - D5 - | C5 - - - Bb4 - A4 - | A4 - - - C#5 - E5 - | D5 - - - - - - -',
      },
      {
        inst: 'bass',
        gain: 0.32,
        pattern:
          'D2 . D2 D2 . D2 F2 E2 | D2 . D2 D2 . D2 F2 E2 | Bb1 . Bb1 Bb1 . Bb1 D2 C2 | Bb1 . Bb1 Bb1 . Bb1 D2 C2 | G1 . G1 G1 . G1 Bb1 A1 | G1 . G1 G1 . G1 Bb1 A1 | A1 . A1 A1 . A1 C#2 E2 | A1 . A1 A1 . A1 C#2 E2',
      },
      { inst: 'kick', gain: 0.55, pattern: 'x . . . x . . . | x . . . x . . x' },
      { inst: 'snare', gain: 0.24, pattern: '. . . . x . . . ' },
      { inst: 'hat', gain: 0.06, pattern: '. x . x . x . x' },
    ],
  },
  // The whole hymn, the one time it is heard: the end of the Bloom. The last line resolves.
  hymn: {
    bpm: 54,
    steps: 1,
    loop: false,
    parts: [
      {
        inst: 'choir',
        gain: 0.1,
        pattern:
          'D3+F3+A3+D4 - - - | Bb2+F3+Bb3+D4 - - - | F3+A3+C4+F4 - - - | C3+G3+C4+E4 - - - | D3+F3+A3+D4 - - - | G3+Bb3+D4+G4 - - - | F3+A3+C4+F4 - - - | A2+E3+A3+C#4 - - - | ' +
          'Bb2+F3+Bb3+D4 - - - | G2+D3+G3+Bb3 - - - | A2+E3+A3+C#4 - - - | D3+A3+D4+F4 - - -',
      },
      { inst: 'voice', gain: 0.16, pattern: HYMN.join(' ') },
    ],
  },
  // Vespera: the hymn reversed, one voice, very slow, over a low drone. What the Choir sang the night Vell fell,
  // and what her voice carries every time she speaks to someone who is tired.
  vespera: {
    bpm: 46,
    steps: 1,
    loop: true,
    parts: [
      { inst: 'pad', gain: 0.1, pattern: 'D2+A2 - - - - - - - | D2+A2 - - - - - - - | Bb1+F2 - - - - - - - | A1+E2 - - - - - - -' },
      { inst: 'voice', gain: 0.13, pattern: backwardsOf(HYMN[0] + ' ' + HYMN[1]) },
      { inst: 'choir', gain: 0.035, pattern: 'A4+D5 - - - - - - - | . . . . . . . . | F4+Bb4 - - - - - - - | . . . . . . . . | E4+A4 - - - - - - - | . . . . . . . . | C#5+E5 - - - - - - - | . . . . . . . .' },
    ],
  },
  // Sera: the hymn's first line on a flute, and an answer of her own that will not come home either.
  sera: {
    bpm: 62,
    steps: 2,
    loop: true,
    parts: [
      {
        inst: 'flute',
        gain: 0.2,
        pattern:
          'A4 - - - D5 - - - | D5 - - - C5 - Bb4 - | A4 - - - - - - - | G4 - - - E4 - - - | F4 - - - G4 - A4 - | Bb4 - - - A4 - G4 - | F4 - E4 - D4 - E4 - | A3 - - - - - - .',
      },
      {
        inst: 'pluck',
        gain: 0.12,
        pattern:
          'D3 . A3 . F4 . A3 . | Bb2 . F3 . D4 . F3 . | F3 . C4 . A4 . C4 . | C3 . G3 . E4 . G3 . | D3 . A3 . F4 . A3 . | G2 . D3 . Bb3 . D3 . | Bb2 . F3 . D4 . F3 . | A2 . E3 . C#4 . E3 .',
      },
      { inst: 'pad', gain: 0.07, pattern: 'D3+F3+A3 - - - - - - - | Bb2+D3+F3 - - - - - - - | F3+A3+C4 - - - - - - - | C3+E3+G3 - - - - - - - | D3+F3+A3 - - - - - - - | G2+Bb2+D3 - - - - - - - | Bb2+D3+F3 - - - - - - - | A2+C#3+E3 - - - - - - -' },
    ],
  },
  // Ilm: a cantor's line, low, under the hymn plucked far off. He was a cantor of the Choir; he deserted it.
  ilm: {
    bpm: 52,
    steps: 1,
    loop: true,
    parts: [
      { inst: 'pluck', gain: 0.1, pattern: HYMN[0] + ' ' + HYMN[1] },
      { inst: 'choir', gain: 0.11, pattern: 'D3 - - - | F3 - - - | F3 - - - | C3 - - - | D3 - - - | G3 - - - | F3 - E3 - | E3 - - - |' },
      { inst: 'pad', gain: 0.06, pattern: 'D2+A2 - - - | Bb1+F2 - - - | F2+C3 - - - | C2+G2 - - - | D2+A2 - - - | G1+D2 - - - | F2+C3 - - - | A1+E2 - - - |' },
    ],
  },
  // The Reedways: a reedy flute walks the hymn's first line very slowly over still water, and under it the pad
  // holds D against E flat, a semitone that never settles. Drips in the high plucks; once a bar, the Tollhouse
  // pluck, low, like the Tollhouse door. A kind town on a river that keeps every name it takes, and the music knows it.
  reedways: {
    bpm: 58,
    steps: 1,
    loop: true,
    parts: [
      { inst: 'pad', gain: 0.1, pattern: 'D3+A3+Eb4 - - - | - - - - | D3+A3+Eb4 - - - | - - - - | Bb2+F3+E4 - - - | - - - - | A2+E3+Bb3 - - - | - - - - |' },
      { inst: 'flute', gain: 0.13, pattern: HYMN[0].replace(/ -/g, ' - -').replace(/\|/g, '') + ' . . . . | . . . . |' },
      { inst: 'pluck', gain: 0.05, pattern: '. . A5 . | . . . . | . D6 . . | . . . . | . . . A5 | . . . . | Eb5 . . . | . . . . |' },
      { inst: 'pluck', gain: 0.07, pattern: 'D3 . . . | . . . . | . . . . | . . . . | D3 . . . | . . . . | . . . . | . . . . |' },
    ],
  },
  // The river country: wide and empty. A low flute playing the hymn's first line an octave down, too slow to
  // hear as a tune; open fifths in the pad with a flat sixth leaning on them, like wind over the water.
  wilds: {
    bpm: 48,
    steps: 1,
    loop: true,
    parts: [
      { inst: 'pad', gain: 0.1, pattern: 'D3+A3 - - - | - - - - | D3+A3+Bb3 - - - | - - - - | G2+D3 - - - | - - - - | A2+E3+F3 - - - | - - - - |' },
      { inst: 'flute', gain: 0.06, pattern: octave(HYMN[0], -1) + ' . . . . | . . . . | . . . . | . . . . |' },
      { inst: 'bass', gain: 0.07, pattern: 'D2 - - - | - - - - | - - - - | - - - - | G1 - - - | - - - - | A1 - - - | - - - - |' },
    ],
  },
  // Saltmere: hard white noon on the salt pans. A held choir cluster like heat, and the hymn's unresolved second
  // line picked very high and thin, like salt crystals; it stops on the leading note, as it always does.
  saltmere: {
    bpm: 46,
    steps: 1,
    loop: true,
    parts: [
      { inst: 'choir', gain: 0.05, pattern: 'D4+E4+A4 - - - | - - - - | C#4+D4+A4 - - - | - - - - |' },
      { inst: 'pluck', gain: 0.06, pattern: octave(HYMN[1], 1) + ' . . . . | . . . . | . . . . | . . . . |' },
      { inst: 'pad', gain: 0.08, pattern: 'D2+A2 - - - | - - - - | - - - - | - - - - |' },
    ],
  },
  // The Glass Orchard: glass plucked high and dry, the hymn's first line pulled out of shape by tritones,
  // a glass harmonica of a pad that won't resolve. Beautiful, and wrong.
  orchard: {
    bpm: 64,
    steps: 2,
    loop: true,
    parts: [
      { inst: 'pluck', gain: 0.07, pattern: 'A5 - - - G#5 - - - | D6 - - - . . . . | A5 - - - - - - - | G#5 - - - E5 - - - | . . . . . . . . | . . . . . . . . | Ab5 - - - D5 - - - | . . . . . . . . |' },
      { inst: 'pad', gain: 0.09, pattern: 'D3+G#3+C#4 - - - - - - - | - - - - - - - - | Bb2+E3+A3 - - - - - - - | - - - - - - - - |' },
      { inst: 'voice', gain: 0.04, pattern: '. . . . . . . . | A4 - - - - - - - | . . . . . . . . | G#4 - - - - - - - |' },
    ],
  },
  // Quire, the Registry City: everything counted. A pen-scratch on the hat every beat, plucks stepping up and
  // down in strict time like a clerk's finger down a column, and a choir singing the hymn's first line in
  // even quarters with no breath in it. Order, and nothing living in the order.
  quire: {
    bpm: 84,
    steps: 2,
    loop: true,
    parts: [
      // Measured in the mix it sat 6.5 dB under the other countries, so coming into Quire the sound dropped
      // away: every part is up by a little under 3 dB, which puts it beside the Bellwold. Still the quietest.
      { inst: 'hat', gain: 0.042, pattern: 'x . x . x . x . | x . x . x . x . | x . x . x . x . | x . x . x . x . |' },
      { inst: 'pluck', gain: 0.098, pattern: 'D4 . F4 . A4 . F4 . | D4 . F4 . A4 . F4 . | C#4 . E4 . A4 . E4 . | C#4 . E4 . G4 . E4 . |' },
      { inst: 'choir', gain: 0.07, pattern: 'A3 - D4 - D4 - C4 - | Bb3 - A3 - G3 - E3 - | A3 - D4 - D4 - C4 - | Bb3 - A3 - G3 - E3 - |' },
      { inst: 'bass', gain: 0.112, pattern: 'D2 - - - - - - - | D2 - - - - - - - | A1 - - - - - - - | A1 - - - - - - - |' },
    ],
  },
  // The Bellwold: the hymn's first line tolled very slowly on a deep bell, the next bell already ringing before
  // the last has died, under a low choir holding its breath.
  bellwold: {
    bpm: 38,
    steps: 1,
    loop: true,
    parts: [
      { inst: 'bell', gain: 0.1, pattern: octave(HYMN[0], -2) },
      { inst: 'choir', gain: 0.05, pattern: 'D3+F3 - - - | - - - - | C#3+E3 - - - | - - - - |' },
      { inst: 'bass', gain: 0.08, pattern: 'D2 - - - | - - - - | A1 - - - | - - - - |' },
    ],
  },
  // An Old Place at night: a low cluster like wind in a ruin, a far plucked string, and somewhere a voice singing the old
  // releasing song, which is the hymn backwards (World Bible: the Reading is the Letting song run the wrong way).
  oldplace: {
    bpm: 44,
    steps: 1,
    loop: true,
    parts: [
      { inst: 'pad', gain: 0.09, pattern: 'D2+A2+Eb3 - - - | - - - - | C#2+G#2+D3 - - - | - - - - |' },
      { inst: 'voice', gain: 0.05, pattern: '. . . . | . . . . | ' + octave(backwardsOf(HYMN[0]), -1) + ' . . . . | . . . . |' },
      { inst: 'pluck', gain: 0.05, pattern: 'D3 . . . | . . . . | . . . . | . . . . | . . . . | . . . . | Eb3 . . . | . . . . |' },
    ],
  },
  // The Still: the hymn's first line turned into a major key, on a music box, every note the same length, over one
  // chord that never moves. It never goes on to the second line. Nothing is wrong with it, which is what is wrong.
  still: {
    bpm: 66,
    steps: 1,
    loop: true,
    parts: [
      { inst: 'pluck', gain: 0.09, pattern: 'A4 . D5 . | D5 . C#5 B4 | A4 . . . | G4 . E4 . | . . . . | . . . . | . . . . | . . . . |' },
      { inst: 'pad', gain: 0.076, pattern: 'D3+F#3+A3 - - - | - - - - | - - - - | - - - - |' },
      { inst: 'bell', gain: 0.038, pattern: '. . . . | . . . . | . . . . | . . . . | . . . . | . . . . | . . . . | F#5 . . . |' },
    ],
  },
  // After the Release's credits: the hymn's first two lines hummed, slowly, by one voice, the way you would to a child.
  // The second line ends on the leading note and is not answered. Then nothing.
  lullaby: {
    bpm: 46,
    steps: 1,
    loop: false,
    parts: [
      { inst: 'voice', gain: 0.1, pattern: HYMN[0] + ' ' + HYMN[1] + ' . . . . | . . . . |' },
      { inst: 'pad', gain: 0.045, pattern: 'D3+A3 - - - | - - - - | - - - - | - - - - | Bb2+F3 - - - | - - - - | A2+E3 - - - | - - - - | . . . . | . . . . |' },
    ],
  },
  // The Letting, a thousand years ago: the releasing song sung the right way, which is the hymn backwards, over
  // an open fifth. Not sad. It goes up at the end, like a door opening.
  letting: {
    bpm: 60,
    steps: 1,
    loop: true,
    parts: [
      { inst: 'voice', gain: 0.12, pattern: backwardsOf(HYMN[0] + ' ' + HYMN[1]) + ' D5 - - - | - - - - |' },
      { inst: 'pad', gain: 0.08, pattern: 'D3+A3 - - - | - - - - | G2+D3 - - - | - - - - | D3+A3 - - - | - - - - | A2+E3 - - - | D3+A3 - - - | - - - - | - - - - |' },
      { inst: 'pluck', gain: 0.04, pattern: 'D4 . A4 . | . . . . | G3 . D4 . | . . . . | D4 . A4 . | . . . . | G3 . D4 . | . . . . | . . . . | . . . . |' },
    ],
  },
  // Hesk at twelve, in the ring: the Downs' drone on the wind, and a thin flute playing the hymn's first line the way
  // the Downs sing it, stopping one note short every time. The lid going back on. Then the wind alone for a bar.
  scattering: {
    bpm: 50,
    steps: 1,
    loop: true,
    parts: [
      { inst: 'pad', gain: 0.1, pattern: 'D2+A2 - - - | - - - - | - - - - | - - - - | D2+A2 - - - | - - - - | C2+G2 - - - | - - - - |' },
      { inst: 'flute', gain: 0.09, pattern: 'A5 - D6 - | D6 - C6 Bb5 | A5 - - - | G5 - . . | . . . . | A5 - D6 - | D6 - . . | . . . . |' },
      { inst: 'pluck', gain: 0.04, pattern: '. . . . | . . . . | . . . . | . . E3 . | . . . . | . . . . | . . . . | . . . . |' },
    ],
  },
  // The Ember Downs: one low voice singing the hymn's first line on a moor, over an open fifth like a pipe's drone,
  // a harp picking fifths. The first line only: the Ashbinders keep what they have, and go no further.
  downs: {
    bpm: 54,
    steps: 1,
    loop: true,
    parts: [
      { inst: 'pad', gain: 0.11, pattern: 'D2+A2 - - - - - - - | - - - - - - - - | D2+A2 - - - - - - - | - - - - - - - -' },
      { inst: 'voice', gain: 0.12, pattern: octave(HYMN[0], -1) + ' . . . . | . . . . | . . . . | . . . . |' },
      { inst: 'pluck', gain: 0.07, pattern: 'D3 . A3 . | . . D4 . | D3 . A3 . | . . E4 . | Bb2 . F3 . | . . D4 . | A2 . E3 . | . . C#4 . |' },
    ],
  },
  // The theft: a pulse under the hymn's first three notes, over and over, never getting further.
  theft: {
    bpm: 132,
    steps: 2,
    loop: true,
    parts: [
      { inst: 'bass', gain: 0.12, pattern: 'D2 D2 . D2 D2 . D2 . | D2 D2 . D2 D2 . D2 . | Bb1 Bb1 . Bb1 Bb1 . Bb1 . | A1 A1 . A1 A1 . C#2 . |' },
      { inst: 'kick', gain: 0.1, pattern: 'x . . . x . . . | x . . . x . . . | x . . . x . . . | x . . . x . x . |' },
      { inst: 'flute', gain: 0.13, pattern: 'A4 - D5 - D5 - - - | . . . . . . . . | A4 - D5 - D5 - - - | . . . . . . . . |' },
      { inst: 'choir', gain: 0.05, pattern: 'D3+F3+A3 - - - - - - - | - - - - - - - - | Bb2+D3+F3 - - - - - - - | A2+C#3+E3 - - - - - - - |' },
    ],
  },
  // Hesk at the Kiln: the hymn's first line plucked low, under heavy held chords.
  hesk: {
    bpm: 50,
    steps: 1,
    loop: true,
    parts: [
      { inst: 'pluck', gain: 0.09, pattern: octave(HYMN[0], -1) },
      { inst: 'choir', gain: 0.06, pattern: 'D3+F3+A3 - - - | - - - - | Bb2+D3+F3 - - - | A2+C#3+E3 - - - |' },
      { inst: 'bass', gain: 0.1, pattern: 'D2 - - - | - - - - | Bb1 - - - | A1 - - - |' },
    ],
  },
  // A fight ended with a name: no fanfare. The hymn's first phrase, once, plucked, slow.
  given: {
    bpm: 50,
    steps: 1,
    loop: false,
    parts: [{ inst: 'pluck', gain: 0.22, pattern: 'A4 - D5 - | D5 - C5 Bb4 | A4 - - - | - - - -' }],
  },
  // A street holds its light: relief, not triumph.
  victory: {
    bpm: 70,
    steps: 2,
    loop: false,
    parts: [
      { inst: 'pluck', gain: 0.28, pattern: 'E5 - C5 - A4 - - - | B4 - - - A4 - - - | - - - - - - - -' },
      { inst: 'pad', gain: 0.11, pattern: 'F3+A3+C4 - - - - - - - | E3+A3+C4 - - - - - - - | - - - - - - - -' },
    ],
  },
  defeat: {
    bpm: 70,
    steps: 2,
    loop: false,
    parts: [
      { inst: 'pluck', gain: 0.3, pattern: 'E5 - D5 - C5 - B4 - | A4 - - - - - - -' },
      { inst: 'pad', gain: 0.12, pattern: 'A2+E3+C4 - - - - - - - | - - - - - - - -' },
    ],
  },
};

export type Sfx =
  | 'move'
  | 'confirm'
  | 'back'
  | 'text'
  | 'step'
  | 'hit'
  | 'crit'
  | 'heal'
  | 'buff'
  | 'ember'
  | 'frost'
  | 'storm'
  | 'radiant'
  | 'umbral'
  | 'death'
  | 'switch'
  | 'name'
  | 'lampOut'
  | 'save'
  | 'deny'
  // Foley: recorded where there is a recording (public/sfx), drawn by hand where there is not.
  | 'pageTurn'
  | 'bookOpen'
  | 'bookClose'
  | 'cloth'
  | 'stoneDoor'
  | 'lantern'
  | 'coins'
  | 'equip'
  | 'door'
  | 'doorShut'
  | 'draw'
  | 'parry'
  | 'ward';

/** What a blow lands on: each has its own recorded body (a punch, a pick on stone, a plate, a bell...). */
export type Material = 'flesh' | 'soft' | 'stone' | 'metal' | 'wood' | 'glass' | 'bell' | 'tin';
/** What a blow is struck with, layered over what it lands on, for the heroes whose weapons have a sound. */
export type Weapon = 'blade' | 'hook' | 'pen';

/** What the company is walking on: footsteps are recorded per surface. */
export type Surface = 'stone' | 'wood' | 'wet';

/**
 * How loud each recorded sound sits in the mix. Every take is loudness-normalised on import, so this is the
 * whole of the balance: footsteps and cloth under everything, page turns close and intimate, blows forward.
 */
const TAKE_GAIN: Partial<Record<string, number>> = {
  step_stone: 0.09,
  step_wood: 0.1,
  step_wet: 0.12,
  cloth: 0.18,
  pageTurn: 0.3,
  bookOpen: 0.36,
  bookClose: 0.34,
  lantern: 0.24,
  equip: 0.3,
  coins: 0.32,
  door: 0.3,
  doorShut: 0.3,
  draw: 0.3,
  hit_flesh: 0.32,
  hit_soft: 0.38,
  hit_stone: 0.34,
  hit_metal: 0.36,
  hit_wood: 0.42,
  hit_glass: 0.34,
  hit_bell: 0.26,
  hit_tin: 0.36,
  crit_flesh: 0.5,
  crit_soft: 0.5,
  crit_stone: 0.52,
  crit_metal: 0.58,
  crit_wood: 0.56,
  crit_glass: 0.54,
  blade: 0.3,
  hook: 0.26,
  pen: 0.24,
  parry: 0.42,
  ward: 0.3,
  move: 0.1,
  confirm: 0.08,
  back: 0.1,
  deny: 0.1,
  stoneDoor: 0.5,
};
/** How much of each recorded sound goes into the room's echo (quiet foley stays mostly dry). */
const TAKE_VERB: Partial<Record<string, number>> = { move: 0, confirm: 0.05, back: 0.05, deny: 0.05, step_stone: 0.5, step_wood: 0.3, step_wet: 0.35, cloth: 0.25, pageTurn: 0.35, equip: 0.2, coins: 0.3 };

/**
 * The acoustics of where the company is: how long a sound hangs in the air, how bright the echo is, how
 * much of every sound comes back. Every place has its own, so a blade in a tunnel does not sound like a
 * blade on the road.
 */
export type Room = 'open' | 'street' | 'tunnel' | 'hall' | 'cathedral' | 'vast';
const ROOMS: Record<Room, { len: number; decay: number; pre: number; dark: number; wet: number }> = {
  open: { len: 0.7, decay: 4.5, pre: 0.0, dark: 0.55, wet: 0.12 },
  street: { len: 1.3, decay: 3.6, pre: 0.01, dark: 0.45, wet: 0.2 },
  tunnel: { len: 1.9, decay: 2.6, pre: 0.012, dark: 0.7, wet: 0.34 },
  hall: { len: 2.8, decay: 2.8, pre: 0.025, dark: 0.5, wet: 0.36 },
  cathedral: { len: 4.2, decay: 2.4, pre: 0.04, dark: 0.45, wet: 0.42 },
  vast: { len: 6.5, decay: 2.1, pre: 0.08, dark: 0.35, wet: 0.48 },
};

/** Recorded sounds: each id has a few takes, and one is picked at random, its pitch nudged, every time. */
type SampleSet = Record<string, string[]>;

const NOTE: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

function freq(note: string): number {
  const m = /^([A-G])([#b]?)(-?\d)$/.exec(note);
  if (!m) return 0;
  const semi = NOTE[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + (Number(m[3]) + 1) * 12;
  return 440 * Math.pow(2, (semi - 69) / 12);
}

function tokens(pattern: string): string[] {
  return pattern.split(/\s+/).filter((t) => t && t !== '|');
}

const SETTINGS_KEY = 'aetherbloom.sound';

class AudioEngine {
  private ctx: AudioContext | null = null;
  private master!: GainNode;
  private musicBus!: GainNode;
  private sfxBus!: GainNode;
  private verb!: ConvolverNode;
  private verbSend!: GainNode;
  private noise!: AudioBuffer;
  private current: Playing | null = null;
  /** Tracks on their way out: still played, under a falling gain, until `until`. */
  private fading: Playing[] = [];
  private timer: number | undefined;
  private wanted: TrackId | null = null;
  private lastSfx = new Map<Sfx, number>();
  private lastTake = new Map<string, number>();
  /** Recorded takes, by sound, once loaded. */
  private takes = new Map<string, AudioBuffer[]>();
  private room: Room = 'street';
  /** The ground underfoot, set by whatever scene is walking. */
  surface: Surface = 'stone';
  muted = false;

  /** The sounds the game ships recordings of, known before any are decoded (for the sound test). */
  private listed: string[] = [];

  constructor() {
    try {
      this.muted = localStorage.getItem(SETTINGS_KEY) === 'muted';
    } catch {
      this.muted = false;
    }
    try {
      void fetch(new URL('sfx/manifest.json', document.baseURI))
        .then((r) => (r.ok ? r.json() : {}))
        .then((m: SampleSet) => (this.listed = Object.keys(m)))
        .catch(() => undefined);
    } catch {
      /* no manifest: every sound is drawn */
    }
  }

  /** Browsers only allow sound after a key or a click: call on the first one. */
  unlock(): void {
    if (this.ctx) {
      // 'interrupted' as well as 'suspended': a phone call or a switch of apps leaves it so on iOS.
      if (this.ctx.state !== 'running') this.ctx.resume().catch(() => undefined);
      return;
    }
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    const ctx = new AC();
    this.ctx = ctx;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14;
    comp.ratio.value = 3;
    this.master = ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 0.7;
    this.master.connect(comp).connect(ctx.destination);
    this.musicBus = ctx.createGain();
    this.musicBus.gain.value = 0.55;
    this.musicBus.connect(this.master);
    this.sfxBus = ctx.createGain();
    this.sfxBus.gain.value = 0.6;
    this.sfxBus.connect(this.master);
    this.verb = ctx.createConvolver();
    this.verbSend = ctx.createGain();
    this.verbSend.connect(this.verb).connect(this.master);
    this.applyRoom();
    void this.loadTakes();
    this.noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const nd = this.noise.getChannelData(0);
    for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
    this.timer = window.setInterval(() => this.schedule(), 30);
    if (this.wanted) {
      const w = this.wanted;
      this.wanted = null;
      this.music(w);
    }
  }

  /** The company has come somewhere that sounds different. */
  setRoom(room: Room): void {
    if (room === this.room) return;
    this.room = room;
    if (this.ctx) this.applyRoom();
  }

  /** Build the room's echo: decaying noise, with a gap before it (big rooms), darker as it fades. */
  private applyRoom(): void {
    const ctx = this.ctx!;
    const r = ROOMS[this.room];
    const len = Math.floor(ctx.sampleRate * r.len);
    const pre = Math.floor(ctx.sampleRate * r.pre);
    const imp = ctx.createBuffer(2, len + pre, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = imp.getChannelData(ch);
      let lp = 0;
      for (let i = 0; i < len; i++) {
        const k = i / len;
        // A one-pole low-pass whose cutoff falls as the tail goes on: stone eats the highs first.
        const a = 1 - r.dark * k * 0.95;
        lp = lp + a * ((Math.random() * 2 - 1) - lp);
        // Early reflections: a few distinct echoes off near walls before the wash.
        const early = i < len * 0.08 && Math.random() < 0.004 ? (Math.random() * 2 - 1) * 1.5 : 0;
        d[pre + i] = (lp + early) * Math.pow(1 - k, r.decay);
      }
    }
    this.verb.buffer = imp;
    this.verbSend.gain.setTargetAtTime(r.wet, ctx.currentTime, 0.3);
  }

  /** Load whatever recorded takes the game ships with (public/sfx/manifest.json); missing ones stay synthesized. */
  private async loadTakes(): Promise<void> {
    const ctx = this.ctx;
    if (!ctx) return;
    try {
      const base = new URL('sfx/', document.baseURI);
      const res = await fetch(new URL('manifest.json', base));
      if (!res.ok) return;
      const set = (await res.json()) as SampleSet;
      await Promise.all(
        Object.entries(set).map(async ([id, files]) => {
          const bufs: AudioBuffer[] = [];
          for (const f of files ?? []) {
            try {
              const r = await fetch(new URL(f, base));
              if (r.ok) bufs.push(await ctx.decodeAudioData(await r.arrayBuffer()));
            } catch {
              /* a take that will not load is skipped */
            }
          }
          if (bufs.length) this.takes.set(id, bufs);
        }),
      );
    } catch {
      /* no recordings shipped: every sound is synthesized */
    }
  }

  /** Play a recorded take of this sound, if there is one: a random take, pitch nudged a little. */
  private take(name: Sfx, rate = 1): boolean {
    const key = name === 'step' ? (this.takes.has(`step_${this.surface}`) ? `step_${this.surface}` : 'step_stone') : name === 'parry' ? 'crit_metal' : name;
    return this.takeKey(key, rate);
  }

  /** Play one recorded take by its manifest key, at a rate and a share of its usual level. */
  private takeKey(key: string, rate = 1, scale = 1, delay = 0): boolean {
    const bufs = this.takes.get(key);
    const ctx = this.ctx;
    if (!bufs?.length || !ctx) return false;
    const src = ctx.createBufferSource();
    // Never the same take twice running: a repeat is what gives a recording away.
    const last = this.lastTake.get(key) ?? -1;
    let i = Math.floor(Math.random() * bufs.length);
    if (bufs.length > 1 && i === last) i = (i + 1) % bufs.length;
    this.lastTake.set(key, i);
    src.buffer = bufs[i];
    src.playbackRate.value = rate * (0.95 + Math.random() * 0.1);
    const g = ctx.createGain();
    g.gain.value = scale * (TAKE_GAIN[key] ?? 0.35) * (0.85 + Math.random() * 0.15);
    src.connect(g);
    g.connect(this.sfxBus);
    const send = ctx.createGain();
    send.gain.value = TAKE_VERB[key] ?? 0.6;
    g.connect(send).connect(this.verbSend);
    src.start(ctx.currentTime + delay);
    return true;
  }

  /**
   * A blow: what it lands on (a punch for flesh, a pick for stone, a plate for metal, a bell ringing), what
   * it was struck with where the weapon has a sound of its own, and a drawn thump under both for weight. A
   * critical is the heavy version, lower. `light` is for a spell's blow, whose own sound leads.
   */
  blow(mat: Material, crit = false, weapon: Weapon | null = null, light = false): void {
    const ctx = this.ctx;
    if (!ctx) return;
    const now = ctx.currentTime;
    if (now - (this.lastSfx.get('hit') ?? -1) < 0.03) return;
    this.lastSfx.set('hit', now);
    const scale = light ? 0.55 : 1;
    const heavy = crit && this.takes.has(`crit_${mat}`);
    const took =
      this.takeKey(heavy ? `crit_${mat}` : `hit_${mat}`, crit && !heavy ? 0.82 : 1, scale) ||
      this.takeKey(crit ? 'crit_flesh' : 'hit_flesh', 1, scale);
    if (weapon) this.takeKey(weapon, crit ? 0.9 : 1, scale);
    const t = now + 0.005;
    const thump = (f: number, len: number, peak: number, to: number): void => {
      const g = ctx.createGain();
      g.connect(this.sfxBus);
      this.env(g, t, peak * scale, 0.004, len * 0.3, len * 0.7);
      const o = this.osc('sine', f, t, t + len + 0.05, g);
      o.frequency.exponentialRampToValueAtTime(to, t + len);
    };
    if (took) {
      thump(crit ? 140 : 120, crit ? 0.16 : 0.12, crit ? 0.2 : 0.14, crit ? 45 : 50);
      return;
    }
    // Nothing recorded: the drawn blow, as it always was. (This call has just stamped the key; clear it, or the
    // drawn blow throttles itself out and a plain hit is silent wherever the takes cannot be loaded.)
    this.lastSfx.delete(crit ? 'crit' : 'hit');
    this.sfx(crit ? 'crit' : 'hit');
  }

  /**
   * A name rung on bronze, in two strokes: TOL. LEN. The patched bell of the Shards is the size of a bucket and
   * cracked, so it is the recorded bell struck low, the second stroke lower. Knuckles on Tollen himself are the
   * same bell small, dry and close.
   */
  toll(how: 'patched' | 'knuckles'): void {
    const big = how === 'patched';
    const first = this.takeKey('hit_bell', big ? 0.72 : 1.3, big ? 1.3 : 0.6);
    if (!first) {
      // Nothing recorded to strike: what stood in for it before.
      this.sfx('storm');
      return;
    }
    this.takeKey('hit_bell', big ? 0.6 : 1.1, big ? 1.2 : 0.55, big ? 0.55 : 0.3);
  }

  /**
   * Something falling: the sound of what it was made of coming apart. Stone crumbles in a run of smaller
   * knocks, glass shatters into falling shards, a bell gives its last toll, brass scatters, and the soft
   * things (ink, water, smoke, ghosts) slump and hiss away. The drawn hiss of a body leaving goes under all.
   */
  fall(mat: Material): void {
    const ctx = this.ctx;
    if (!ctx) return;
    const now = ctx.currentTime;
    if (now - (this.lastSfx.get('death') ?? -1) < 0.05) return;
    // The drawn dissolve, always: it is the sound of a body leaving the fight.
    this.sfx('death');
    if (!this.takes.has('hit_flesh')) return;
    const k = (key: string, rate: number, scale: number, at: number): void => {
      this.takeKey(key, rate, scale, at);
    };
    switch (mat) {
      case 'stone':
        k('crit_stone', 0.6, 0.9, 0);
        [0.16, 0.3, 0.47, 0.68].forEach((at, i) => k('hit_stone', 0.55 + Math.random() * 0.2, 0.55 - i * 0.1, at));
        break;
      case 'glass':
        k('crit_glass', 0.95, 0.9, 0);
        [0.08, 0.15, 0.24, 0.36, 0.5].forEach((at, i) => k('hit_glass', 1.15 + Math.random() * 0.35, 0.45 - i * 0.07, at));
        break;
      case 'metal':
        k('crit_metal', 0.8, 0.85, 0);
        k('hit_metal', 0.7, 0.5, 0.28);
        k('hit_metal', 0.75, 0.3, 0.5);
        break;
      case 'wood':
        k('crit_wood', 0.8, 0.9, 0);
        k('hit_wood', 0.7, 0.5, 0.22);
        k('hit_wood', 0.65, 0.3, 0.4);
        break;
      case 'bell':
        k('hit_bell', 0.62, 1.2, 0);
        break;
      case 'tin':
        for (let i = 0; i < 6; i++) k('hit_tin', 0.9 + Math.random() * 0.5, 0.5 - i * 0.06, i * 0.07 + Math.random() * 0.04);
        break;
      case 'soft':
        k('crit_soft', 0.65, 0.7, 0);
        break;
      default:
        k('crit_soft', 0.75, 0.8, 0.05);
    }
  }

  /**
   * The round door rolling aside in its groove: the drawn bed of stone on stone, grit catching (recorded
   * stone, slowed), and the weight of it settling at the end.
   */
  stoneDoor(): void {
    this.sfx('stoneDoor');
    if (!this.takes.has('hit_stone')) return;
    for (let i = 0; i < 9; i++) this.takeKey('hit_stone', 0.38 + Math.random() * 0.15, 0.22 + Math.random() * 0.15, 0.1 + i * 0.15 + Math.random() * 0.08);
    this.takeKey('crit_stone', 0.45, 1.1, 1.5);
  }

  /**
   * For tests and the mix check: a tap on the final output. `level(ms)` reports the loudest peak and the
   * average loudness (RMS) of what plays in the next ms; `stream` carries the output so it can be recorded.
   */
  tap(): { level: (ms: number) => Promise<{ peak: number; rms: number }>; stream: MediaStream } | null {
    const ctx = this.ctx;
    if (!ctx) return null;
    const an = ctx.createAnalyser();
    an.fftSize = 2048;
    const dest = ctx.createMediaStreamDestination();
    this.master.connect(an);
    this.master.connect(dest);
    const buf = new Float32Array(an.fftSize);
    const level = (ms: number): Promise<{ peak: number; rms: number }> =>
      new Promise((done) => {
        let peak = 0;
        let sum = 0;
        let n = 0;
        const end = performance.now() + ms;
        const tick = (): void => {
          an.getFloatTimeDomainData(buf);
          for (const v of buf) {
            peak = Math.max(peak, Math.abs(v));
            sum += v * v;
            n++;
          }
          if (performance.now() < end) window.setTimeout(tick, 20);
          else done({ peak, rms: Math.sqrt(sum / Math.max(1, n)) });
        };
        tick();
      });
    return { level, stream: dest.stream };
  }

  /** Which sounds have a recording loaded (for the sound test). */
  recorded(): string[] {
    return [...new Set([...this.takes.keys(), ...this.listed])].sort();
  }

  toggleMute(): boolean {
    this.muted = !this.muted;
    try {
      localStorage.setItem(SETTINGS_KEY, this.muted ? 'muted' : 'on');
    } catch {
      // Storage can be unavailable; the setting simply won't persist.
    }
    if (this.ctx) this.master.gain.setTargetAtTime(this.muted ? 0 : 0.7, this.ctx.currentTime, 0.05);
    return this.muted;
  }

  // ---------------------------------------------------------------- music

  music(id: TrackId | null): void {
    if (!this.ctx) {
      this.wanted = id;
      return;
    }
    if (this.current?.id === id) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const leaving = this.current;
    if (leaving) {
      // The old piece goes on playing while it falls away: a fade, not a stop with an echo.
      const g = leaving.gain.gain;
      holdAt(g, now);
      g.linearRampToValueAtTime(0, now + FADE_OUT);
      leaving.until = now + FADE_OUT;
      this.fading.push(leaving);
      this.current = null;
    }
    if (!id) return;
    // Coming back to a piece that is still fading out: it turns round where it is, instead of starting over on top of itself.
    const back = this.fading.find((f) => f.id === id);
    if (back) {
      this.fading = this.fading.filter((f) => f !== back);
      const g = back.gain.gain;
      holdAt(g, now);
      g.linearRampToValueAtTime(1, now + FADE_IN);
      back.until = undefined;
      this.current = back;
      return;
    }
    // The new piece waits a breath for the old one to thin, then comes up under it.
    const start = now + (leaving ? 0.8 : 0.12);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0, now);
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(1, start + (TRACKS[id].loop ? FADE_IN : FADE_IN_SHORT));
    gain.connect(this.musicBus);
    this.current = { id, gain, step: 0, next: start, tokens: TRACKS[id].parts.map((p) => tokens(p.pattern)) };
  }

  /** For the suite and the reel: what is playing, what is on its way out, and how loud each is now. */
  playing(): { now: string | null; level: number; leaving: Array<{ id: string; level: number }> } {
    return { now: this.current?.id ?? null, level: this.current?.gain.gain.value ?? 0, leaving: this.fading.map((f) => ({ id: f.id, level: f.gain.gain.value })) };
  }

  private schedule(): void {
    const ctx = this.ctx;
    if (!ctx) return;
    if (this.fading.length) {
      for (const f of this.fading) {
        if (ctx.currentTime < (f.until ?? 0) && this.play(f)) continue;
        f.until = -1;
        const g = f.gain;
        window.setTimeout(() => g.disconnect(), 2500);
      }
      this.fading = this.fading.filter((f) => f.until !== -1);
    }
    if (this.current && !this.play(this.current)) this.current = null;
  }

  /** Schedule the next notes of one playing track. False when a piece that does not loop has run out. */
  private play(cur: Playing): boolean {
    const ctx = this.ctx!;
    const tr = TRACKS[cur.id];
    const stepDur = 60 / tr.bpm / tr.steps;
    let longest = 0;
    for (const t of cur.tokens) if (t.length > longest) longest = t.length;
    // Fallen behind (a stall, a throttled timer in a hidden tab): skip what was missed, not play it all at once.
    if (cur.next < ctx.currentTime - 0.25) {
      const skip = Math.ceil((ctx.currentTime - cur.next) / stepDur);
      cur.step += skip;
      cur.next += skip * stepDur;
    }
    while (cur.next < ctx.currentTime + 0.18) {
      if (!tr.loop && cur.step >= longest) return false;
      tr.parts.forEach((part, pi) => {
        const toks = cur.tokens[pi];
        const i = cur.step % toks.length;
        const tok = toks[i];
        if (tok === '.' || tok === '-') return;
        let hold = 1;
        while (toks[(i + hold) % toks.length] === '-' && hold < toks.length) hold++;
        if (part.inst === 'kick' || part.inst === 'snare' || part.inst === 'hat') {
          if (tok === 'x') this.drum(part.inst, cur.next, part.gain, cur.gain);
          return;
        }
        for (const n of tok.split('+')) this.note(part.inst, freq(n), cur.next, hold * stepDur, part.gain, cur.gain);
      });
      cur.step += 1;
      cur.next += stepDur;
    }
    return true;
  }

  // ---------------------------------------------------------------- instruments

  private env(g: GainNode, t: number, peak: number, attack: number, hold: number, release: number): void {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(peak, t + attack);
    g.gain.setValueAtTime(peak, t + Math.max(attack, hold));
    g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(attack, hold) + release);
  }

  private osc(type: OscillatorType, f: number, t: number, end: number, out: AudioNode, detune = 0): OscillatorNode {
    const ctx = this.ctx!;
    const o = ctx.createOscillator();
    o.type = type;
    o.frequency.value = f;
    o.detune.value = detune;
    o.connect(out);
    o.start(t);
    o.stop(end);
    return o;
  }

  private vibrato(o: OscillatorNode, t: number, end: number, rate: number, cents: number, delay: number): void {
    const ctx = this.ctx!;
    const lfo = ctx.createOscillator();
    lfo.frequency.value = rate;
    const depth = ctx.createGain();
    depth.gain.setValueAtTime(0, t);
    depth.gain.linearRampToValueAtTime(cents, t + delay);
    lfo.connect(depth).connect(o.detune);
    lfo.start(t);
    lfo.stop(end);
  }

  private note(inst: Inst, f: number, t: number, dur: number, gain: number, out: AudioNode): void {
    const ctx = this.ctx!;
    if (!f) return;
    const g = ctx.createGain();
    g.connect(out);
    if (inst === 'bell') {
      // A music-box tine: a sine with two inharmonic partials, ringing on into the hall.
      const end = t + 2.2;
      this.env(g, t, gain, 0.003, 0.003, 1.9);
      this.osc('sine', f, t, end, g);
      const p2 = ctx.createGain();
      p2.gain.value = 0.28;
      p2.connect(g);
      this.osc('sine', f * 2.76, t, end, p2);
      const p3 = ctx.createGain();
      p3.gain.value = 0.08;
      p3.connect(g);
      this.osc('sine', f * 5.4, t, t + 0.6, p3);
      g.connect(this.verbSend);
    } else if (inst === 'flute') {
      const end = t + dur + 0.25;
      this.env(g, t, gain, 0.05, dur * 0.9, 0.22);
      const o = this.osc('triangle', f, t, end, g);
      this.vibrato(o, t, end, 5.2, 9, 0.25);
      const breath = ctx.createGain();
      breath.gain.value = 0.12;
      breath.connect(g);
      this.osc('sine', f * 2, t, end, breath);
      g.connect(this.verbSend);
    } else if (inst === 'lead') {
      const end = t + dur + 0.12;
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 2600;
      lp.connect(g);
      this.env(g, t, gain, 0.01, dur * 0.8, 0.1);
      const o = this.osc('square', f, t, end, lp);
      this.vibrato(o, t, end, 5.8, 7, 0.18);
    } else if (inst === 'pluck') {
      const end = t + 0.5;
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(3200, t);
      lp.frequency.exponentialRampToValueAtTime(500, t + 0.25);
      lp.connect(g);
      this.env(g, t, gain, 0.004, 0.01, 0.4);
      this.osc('square', f, t, end, lp);
      g.connect(this.verbSend);
    } else if (inst === 'bass') {
      const end = t + dur + 0.1;
      this.env(g, t, gain, 0.006, dur * 0.85, 0.08);
      this.osc('triangle', f, t, end, g);
      const sub = ctx.createGain();
      sub.gain.value = 0.5;
      sub.connect(g);
      this.osc('sine', f / 2, t, end, sub);
    } else if (inst === 'pad') {
      const end = t + dur + 1.2;
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 1000;
      lp.connect(g);
      this.env(g, t, gain, 0.5, dur, 1.0);
      this.osc('sawtooth', f, t, end, lp, -7);
      this.osc('sawtooth', f, t, end, lp, 7);
      g.connect(this.verbSend);
    } else if (inst === 'choir' || inst === 'voice') {
      // Three slightly detuned voices through an 'ah' formant, with a slow vibrato: the Choir.
      const end = t + dur + 1.5;
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = inst === 'voice' ? 1800 : 1300;
      const formant = ctx.createBiquadFilter();
      formant.type = 'peaking';
      formant.frequency.value = 750;
      formant.Q.value = 2;
      formant.gain.value = 9;
      lp.connect(formant).connect(g);
      this.env(g, t, gain, inst === 'voice' ? 0.12 : 0.7, dur, inst === 'voice' ? 0.5 : 1.3);
      const spread = inst === 'voice' ? [0] : [-9, 0, 9];
      for (const d of spread) {
        const o = this.osc(inst === 'voice' ? 'triangle' : 'sawtooth', f, t, end, lp, d);
        this.vibrato(o, t, end, 4.8 + d * 0.02, inst === 'voice' ? 14 : 6, 0.4);
      }
      g.connect(this.verbSend);
    }
  }

  private noiseSource(t: number, end: number, out: AudioNode): void {
    const ctx = this.ctx!;
    const n = ctx.createBufferSource();
    n.buffer = this.noise;
    n.connect(out);
    n.start(t, Math.random() * 0.5);
    n.stop(end);
  }

  private drum(inst: Inst, t: number, gain: number, out: AudioNode): void {
    const ctx = this.ctx!;
    const g = ctx.createGain();
    g.connect(out);
    if (inst === 'kick') {
      this.env(g, t, gain, 0.002, 0.01, 0.22);
      const o = this.osc('sine', 140, t, t + 0.3, g);
      o.frequency.setValueAtTime(140, t);
      o.frequency.exponentialRampToValueAtTime(42, t + 0.14);
    } else if (inst === 'snare') {
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 1900;
      bp.Q.value = 0.8;
      bp.connect(g);
      this.env(g, t, gain, 0.002, 0.01, 0.14);
      this.noiseSource(t, t + 0.2, bp);
      const body = ctx.createGain();
      body.gain.value = 0.4;
      body.connect(g);
      this.osc('triangle', 190, t, t + 0.08, body);
    } else {
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 7000;
      hp.connect(g);
      this.env(g, t, gain, 0.001, 0.005, 0.04);
      this.noiseSource(t, t + 0.06, hp);
    }
  }

  // ---------------------------------------------------------------- effects

  /** One blip of someone's voice as their words print. */
  voice(v: { wave: OscillatorType; pitch: number; spread: number; len: number }): void {
    const ctx = this.ctx;
    if (!ctx) return;
    const now = ctx.currentTime;
    if (now - (this.lastSfx.get('text') ?? -1) < Math.max(0.04, v.len * 0.9)) return;
    this.lastSfx.set('text', now);
    const g = ctx.createGain();
    g.connect(this.sfxBus);
    const peak = v.wave === 'square' || v.wave === 'sawtooth' ? 0.018 : 0.035;
    this.env(g, now + 0.005, peak, 0.004, v.len * 0.3, v.len * 0.7);
    this.osc(v.wave, v.pitch + (Math.random() - 0.5) * 2 * v.spread, now + 0.005, now + v.len + 0.06, g);
  }

  sfx(name: Sfx): void {
    const ctx = this.ctx;
    if (!ctx) return;
    const now = ctx.currentTime;
    const gap = name === 'text' ? 0.045 : name === 'step' ? 0.12 : 0.03;
    if (now - (this.lastSfx.get(name) ?? -1) < gap) return;
    this.lastSfx.set(name, now);
    // A recording, where there is one; the synthesized sound is the fallback (and the magic stays drawn by
    // hand, layered on top of any recorded body).
    const MAGIC: Sfx[] = ['ember', 'frost', 'storm', 'radiant', 'umbral', 'heal', 'buff', 'name', 'save'];
    // Blows keep a drawn body under the recorded blade, so they land with weight; a critical is the same
    // blade, lower and harder.
    // A plain 'hit' or 'crit' (the sound test, a thorn's sting) is a blow on flesh.
    if ((name === 'hit' || name === 'crit') && this.takes.has('hit_flesh')) {
      this.lastSfx.delete('hit');
      this.blow('flesh', name === 'crit');
      return;
    }
    const took = this.take(name);
    if (took && !MAGIC.includes(name)) return;
    const t = now + 0.005;
    const out = this.sfxBus;
    const tone = (type: OscillatorType, f: number, at: number, len: number, peak: number, slideTo?: number, verb = false): void => {
      const g = ctx.createGain();
      g.connect(out);
      if (verb) g.connect(this.verbSend);
      this.env(g, at, peak, 0.004, len * 0.3, len * 0.7);
      const o = this.osc(type, f, at, at + len + 0.05, g);
      if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, at + len);
    };
    const hiss = (at: number, len: number, peak: number, filter: BiquadFilterType, f: number, sweep?: number): void => {
      const g = ctx.createGain();
      const bq = ctx.createBiquadFilter();
      bq.type = filter;
      bq.frequency.setValueAtTime(f, at);
      if (sweep) bq.frequency.exponentialRampToValueAtTime(sweep, at + len);
      bq.connect(g).connect(out);
      this.env(g, at, peak, 0.004, len * 0.2, len * 0.8);
      this.noiseSource(at, at + len + 0.05, bq);
    };
    switch (name) {
      case 'move':
        tone('square', 880, t, 0.04, 0.05);
        break;
      case 'confirm':
        tone('square', 660, t, 0.05, 0.06);
        tone('square', 990, t + 0.05, 0.07, 0.06);
        break;
      case 'back':
        tone('square', 660, t, 0.05, 0.05);
        tone('square', 440, t + 0.05, 0.07, 0.05);
        break;
      case 'deny':
        tone('square', 180, t, 0.12, 0.06);
        break;
      case 'text':
        tone('triangle', 700 + Math.random() * 120, t, 0.03, 0.035);
        break;
      case 'step':
        hiss(t, 0.05, 0.05, 'lowpass', 900);
        break;
      case 'hit':
        hiss(t, 0.12, 0.22, 'lowpass', 2400, 300);
        tone('sine', 120, t, 0.12, 0.25, 50);
        break;
      case 'parry':
        tone('triangle', 1320, t, 0.4, 0.08, undefined, true);
        tone('triangle', 1980, t, 0.3, 0.05, undefined, true);
        break;
      case 'ward':
        tone('triangle', 900, t, 0.12, 0.05, 700, true);
        break;
      case 'crit':
        hiss(t, 0.16, 0.28, 'lowpass', 3500, 300);
        tone('sine', 140, t, 0.16, 0.3, 45);
        tone('triangle', 1760, t + 0.02, 0.3, 0.08, undefined, true);
        break;
      case 'coins':
        [0, 0.05, 0.09, 0.16].forEach((d, i) => tone('triangle', 2600 + i * 310, t + d, 0.06, 0.03));
        break;
      case 'equip':
        hiss(t, 0.18, 0.06, 'bandpass', 900, 500);
        break;
      case 'door':
        hiss(t, 0.5, 0.05, 'bandpass', 300, 180);
        tone('triangle', 190, t + 0.05, 0.35, 0.03, 150);
        break;
      case 'doorShut':
        hiss(t, 0.12, 0.1, 'lowpass', 600);
        tone('sine', 90, t, 0.15, 0.15, 50);
        break;
      case 'draw':
        hiss(t, 0.3, 0.05, 'highpass', 2500, 6000);
        break;
      case 'heal':
        [0, 4, 7, 12].forEach((s, i) => tone('sine', 523 * Math.pow(2, s / 12), t + i * 0.06, 0.4, 0.07, undefined, true));
        break;
      case 'buff':
        tone('triangle', 660, t, 0.25, 0.09, 990, true);
        break;
      case 'ember':
        hiss(t, 0.45, 0.3, 'bandpass', 600, 2500);
        tone('sawtooth', 110, t, 0.3, 0.08, 220);
        break;
      case 'frost':
        [0, 7, 12, 19].forEach((s, i) => tone('sine', 1046 * Math.pow(2, s / 12), t + i * 0.03, 0.5, 0.05, undefined, true));
        break;
      case 'storm':
        hiss(t, 0.35, 0.3, 'lowpass', 5000, 200);
        tone('sawtooth', 70, t, 0.35, 0.12, 40);
        break;
      case 'radiant':
        [0, 4, 7, 11, 14].forEach((s, i) => tone('triangle', 784 * Math.pow(2, s / 12), t + i * 0.025, 0.45, 0.05, undefined, true));
        break;
      case 'umbral':
        tone('sawtooth', 220, t, 0.6, 0.1, 70, true);
        tone('sawtooth', 226, t, 0.6, 0.08, 72, true);
        break;
      case 'death':
        hiss(t, 0.6, 0.2, 'lowpass', 1200, 100);
        tone('sine', 180, t, 0.5, 0.08, 60, true);
        break;
      case 'switch':
        hiss(t, 0.2, 0.2, 'bandpass', 400, 3000);
        break;
      case 'name':
        // The naming: a lamp chord that rings on.
        [0, 7, 12, 16, 19, 24].forEach((s, i) => this.note('bell', 293.66 * Math.pow(2, s / 12), t + i * 0.08, 1, 0.12, out));
        break;
      case 'lampOut':
        tone('sine', 520, t, 0.35, 0.05, 260, true);
        break;
      case 'save':
        [0, 7, 12].forEach((s, i) => this.note('bell', 587 * Math.pow(2, s / 12), t + i * 0.1, 1, 0.12, out));
        break;
      case 'pageTurn':
        // Paper: a soft swish that brightens as the page lifts, and a small slap as it lands.
        hiss(t, 0.16, 0.07, 'bandpass', 1800, 5200);
        hiss(t + 0.15, 0.04, 0.05, 'highpass', 3000);
        break;
      case 'bookOpen':
        hiss(t, 0.1, 0.06, 'lowpass', 1400);
        tone('sine', 140, t + 0.05, 0.08, 0.08, 90);
        hiss(t + 0.06, 0.2, 0.05, 'bandpass', 2500, 4000);
        break;
      case 'bookClose':
        tone('sine', 120, t, 0.09, 0.14, 70);
        hiss(t, 0.06, 0.1, 'lowpass', 1800);
        break;
      case 'cloth':
        hiss(t, 0.18, 0.05, 'bandpass', 900, 2200);
        break;
      case 'stoneDoor':
        // A wheel of stone rolling in its groove: a low bed, grit catching unevenly along the way, and the
        // weight of it settling at the end.
        hiss(t, 1.6, 0.3, 'lowpass', 320, 110);
        tone('sawtooth', 48, t, 1.5, 0.07, 40, true);
        for (let k = 0; k < 14; k++) {
          const at = t + 0.05 + Math.random() * 1.4;
          hiss(at, 0.05 + Math.random() * 0.08, 0.05 + Math.random() * 0.07, 'bandpass', 500 + Math.random() * 500);
        }
        tone('sine', 70, t + 1.5, 0.35, 0.32, 38, true);
        hiss(t + 1.5, 0.18, 0.22, 'lowpass', 500, 120);
        break;
      case 'lantern':
        tone('triangle', 2400, t, 0.08, 0.03, undefined, true);
        tone('triangle', 3100, t + 0.03, 0.1, 0.02, undefined, true);
        break;
    }
  }
}

/** For the suite: each track's part lengths in steps, and whether it loops. */
export function trackShapes(): Record<string, { loop: boolean; lengths: number[] }> {
  const out: Record<string, { loop: boolean; lengths: number[] }> = {};
  for (const [id, tr] of Object.entries(TRACKS)) out[id] = { loop: tr.loop, lengths: tr.parts.map((p) => tokens(p.pattern).length) };
  return out;
}

export const audio = new AudioEngine();
