// Every piece of music in the game.

import type { Track } from './types';
import { VELL } from './vell';
import { FIGHTS } from './fights';
import { COUNTRIES } from './countries';
import { STORY } from './story';
import { MORE_STORY } from './more_story';
import { MORE_FIGHTS } from './more_fights';
import { MORE_WATERS } from './more_waters';

export type TrackId = keyof typeof MORE_STORY | keyof typeof MORE_FIGHTS | keyof typeof MORE_WATERS | 'still' | 'lullaby' | 'title' | 'dusk' | 'reading' | 'backwards' | 'run' | 'map' | 'battle' | 'boss' | 'victory' | 'defeat' | 'given' | 'hymn' | 'vespera' | 'sera' | 'ilm' | 'reedways' | 'downs' | 'theft' | 'hesk' | 'wilds' | 'saltmere' | 'orchard' | 'quire' | 'bellwold' | 'oldplace' | 'letting' | 'scattering' | 'battle2' | 'battle_low' | 'row_fight' | 'mourned' | 'mourned_ink' | 'mourned_voices' | 'everkept' | 'court' | 'engine' | 'deep' | 'mouth' | 'sea' | 'sea_reedways' | 'sea_downs' | 'sea_saltmere' | 'sea_quire' | 'sea_bellwold' | 'sea_vell' | 'inksea' | 'flood1' | 'flood2' | 'flood3' | 'flood4' | 'under_water' | 'ilm_last' | 'ilm_held' | 'ves' | 'per' | 'a_' | 'vell_dark' | 'tollen' | 'tollen_cracked' | 'under' | 'lethe' | 'hold_loop' | 'unloved' | 'grove' | 'act1_end' | 'act2_end' | 'act3_end' | 'night_bryn' | 'night_linnet' | 'night_odalys' | 'night_wren' | 'night_tollen' | 'night_ilm';

export const TRACKS: Record<TrackId, Track> = { ...VELL, ...FIGHTS, ...COUNTRIES, ...STORY, ...MORE_STORY, ...MORE_FIGHTS, ...MORE_WATERS } as Record<TrackId, Track>;
