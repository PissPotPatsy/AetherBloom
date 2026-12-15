/**
 * Fitted numbers: the dials of the balance that are not a creature's or a boss's own stats. They are found by
 * playing every fight in the game hundreds of times as each of the bench's players (players.ts) and driving each
 * fight toward the bands (scripts/tools/bands.py in the ship-loop skill). bake_arena.py writes the tables below;
 * change a number here by fitting it, not by hand.
 */

export interface Fit {
  hp: number;
  atk: number;
}

/** How a pack is sized to its number, for any creature without its own entry below: one alone, two, three. */
export const PACK: Fit[] = [{ hp: 3, atk: 1.3 }, { hp: 1, atk: 1 }, { hp: 0.7, atk: 0.75 }];

/** The same for one creature, where its own kind alone or in threes was played and fitted: [alone, three]. */
export const PACK_ID: Record<string, { one?: Fit; three?: Fit }> = {
  ashhound: { one: { hp: 5.25, atk: 0.91 }, three: { hp: 1.15, atk: 0.581 } },
  belfrybat: { one: { hp: 3.529, atk: 1.15 }, three: { hp: 0.972, atk: 0.73 } },
  bellhound: { one: { hp: 3.051, atk: 1.477 }, three: { hp: 0.58, atk: 0.825 } },
  brined: { one: { hp: 3, atk: 1.553 }, three: { hp: 0.63, atk: 0.73 } },
  brineeel: { one: { hp: 2.154, atk: 1.699 }, three: { hp: 0.805, atk: 0.69 } },
  censorling: { one: { hp: 5.25, atk: 1.3 }, three: { hp: 0.632, atk: 0.534 } },
  clapperhound: { one: { hp: 2.542, atk: 1.495 }, three: { hp: 0.95, atk: 0.66 } },
  embercrow: { one: { hp: 2.154, atk: 1.477 }, three: { hp: 0.826, atk: 0.726 } },
  faretaker: { one: { hp: 2.991, atk: 1.105 }, three: { hp: 0.629, atk: 0.825 } },
  ferryghost: { one: { hp: 1.508, atk: 2.686 }, three: { hp: 0.805, atk: 0.69 } },
  glassfox: { one: { hp: 2.542, atk: 1.438 }, three: { hp: 0.593, atk: 0.83 } },
  grafted: { one: { hp: 4.35, atk: 0.978 }, three: { hp: 0.826, atk: 0.725 } },
  gutterlost: { one: { hp: 2.718, atk: 1.15 }, three: { hp: 1.353, atk: 0.452 } },
  hedgeecho: { one: { hp: 2.542, atk: 1.495 }, three: { hp: 0.684, atk: 0.75 } },
  heronthing: { three: { hp: 0.702, atk: 0.847 } },
  indexcrawler: { one: { hp: 2.542, atk: 1.3 }, three: { hp: 0.95, atk: 0.581 } },
  inkscribe: { one: { hp: 3, atk: 1.495 }, three: { hp: 0.7, atk: 0.825 } },
  kilngolem: { one: { hp: 2.991, atk: 1.3 }, three: { hp: 0.593, atk: 0.581 } },
  lampmoth: { one: { hp: 2.542, atk: 1.3 }, three: { hp: 0.826, atk: 0.745 } },
  marginghost: { one: { hp: 1.78, atk: 1.994 }, three: { hp: 0.826, atk: 0.75 } },
  mudmourner: { one: { hp: 1.945, atk: 2.364 }, three: { hp: 0.42, atk: 1.326 } },
  nameburnt: { one: { hp: 2.154, atk: 1.477 } },
  prismmoth: { one: { hp: 2.542, atk: 1.477 }, three: { hp: 0.826, atk: 0.75 } },
  reedwraith: { one: { hp: 2.542, atk: 1.3 }, three: { hp: 0.534, atk: 0.825 } },
  saltcrab: { one: { hp: 2.542, atk: 1.477 }, three: { hp: 0.593, atk: 0.963 } },
  saltwight: { three: { hp: 0.63, atk: 0.525 } },
  sentry: { one: { hp: 3.6, atk: 1.477 }, three: { hp: 1.115, atk: 0.597 } },
  shadecutter: { one: { hp: 2.586, atk: 1.495 }, three: { hp: 0.805, atk: 0.726 } },
  shardling: { one: { hp: 3, atk: 1.495 }, three: { hp: 0.595, atk: 0.75 } },
  shelfgolem: { one: { hp: 2.55, atk: 1.3 }, three: { hp: 0.535, atk: 0.75 } },
  smokewife: { one: { hp: 1.5, atk: 1.841 }, three: { hp: 0.98, atk: 0.56 } },
  smoothface: { one: { hp: 3.66, atk: 1.3 }, three: { hp: 0.807, atk: 0.726 } },
  thedeaf: { three: { hp: 0.619, atk: 0.726 } },
  tollbandit: { one: { hp: 4.336, atk: 1.105 }, three: { hp: 0.7, atk: 0.82 } },
  weightgolem: { three: { hp: 0.446, atk: 0.932 } },
  weireel: { one: { hp: 2.845, atk: 1.175 }, three: { hp: 0.682, atk: 0.852 } },
  wickman: { one: { hp: 3, atk: 1.323 }, three: { hp: 0.826, atk: 0.664 } },
};

/** The Choir's own (a Sentry, a wick-man, an Echo) when they are met loose on the road or below the streets. */
export const DRAWN_FIT: Record<string, Fit> = { sentry: { hp: 1.3, atk: 1.76 }, wickman: { hp: 2.2, atk: 2.26 }, echo: { hp: 1, atk: 1.2 } };

/**
 * The chapters' own set fights, each by how hard its foes stand where it is fought (its ground, who is there, what
 * the chapter has taken away): `<encounter>:<foes joined with +>`, or `<encounter>` alone for a whole encounter.
 * The Court is the Choir's, and is not here.
 */
export const STORY_FIT: Record<string, Fit> = {
  "bell:belfrybat+belfrybat": { hp: 1.45, atk: 0.85 },
  "bell:belfrybat+weightgolem": { hp: 1.2, atk: 1 },
  "bell:inkscribe+inkscribe+inkscribe": { hp: 0.935, atk: 1 },
  "boss:concordance": { hp: 1.32, atk: 0.91 },
  "clock:sentry+lampmoth": { hp: 1.55, atk: 1 },
  "clock:sentry+sentry": { hp: 1.55, atk: 1.5 },
  "downs:ashhound+ashhound": { hp: 1.75, atk: 0.6 },
  "downs:nameburnt+nameburnt": { hp: 1, atk: 0.72 },
  "downs:nameburnt+nameburnt+nameburnt": { hp: 0.85, atk: 1 },
  ferry: { hp: 1, atk: 1.3 },
  "glass:echo+pruner+echo": { hp: 1.45, atk: 1.35 },
  "quire:inkscribe+inkscribe+inkscribe": { hp: 1, atk: 0.72 },
  "quire:shelfgolem+shelfgolem": { hp: 0.85, atk: 1 },
  "road:ashhound+hedgeecho@10": { hp: 1.45, atk: 0.85 },
  "road:ashhound+kilngolem@10": { hp: 1.2, atk: 1 },
  "road:ashhound+smokewife@10": { hp: 1.75, atk: 0.72 },
  "road:belfrybat+weightgolem@19": { hp: 1.2, atk: 0.85 },
  "road:bellhound+clapperhound+clapperhound@19": { hp: 1.45, atk: 0.85 },
  "road:bellhound+clapperhound+weightgolem@19": { hp: 1, atk: 0.85 },
  "road:clapperhound+clapperhound+weightgolem@19": { hp: 0.85, atk: 1 },
  "road:clapperhound+weightgolem+weightgolem@19": { hp: 0.85, atk: 1 },
  "road:faretaker+mudmourner+mudmourner@7": { hp: 0.85, atk: 1.35 },
  "road:heronthing+mudmourner+mudmourner@7": { hp: 0.85, atk: 1.35 },
  "road:mudmourner+mudmourner+mudmourner@7": { hp: 0.85, atk: 1 },
  "road:mudmourner+mudmourner+reedwraith@9": { hp: 0.85, atk: 1.6 },
  "road:mudmourner+mudmourner@7": { hp: 1.45, atk: 0.72 },
  "road:saltwight+tollbandit@13": { hp: 1, atk: 1.15 },
  "road:smokewife+smokewife@10": { hp: 1.45, atk: 0.72 },
  "road:thedeaf+weightgolem+weightgolem@19": { hp: 1.2, atk: 1 },
  row: { hp: 1, atk: 0.85 },
  "under:wickman+echo": { hp: 1.2, atk: 1.15 },
};

/** A sea boss for exactly one company: `<boss>@<who is aboard, in order, joined with +>`, on top of the sea's other dials. */
export const SEA_BY: Record<string, Fit> = {
  "brood+brood+letterkin@sera+bryn+linnet+odalys+wren": { hp: 0.8, atk: 0.7 },
  "brood+brood+letterkin@sera+bryn+linnet+odalys+wren+tollen": { hp: 0.8, atk: 0.7 },
  "brood+brood+letterkin@sera+bryn+linnet+wren": { hp: 1, atk: 0.7 },
  "brood+brood+letterkin@sera+bryn+linnet+wren+tollen": { hp: 0.8, atk: 0.7 },
  "drowned+drowned+drowned@sera+bryn+linnet+ilm+wren": { hp: 0.8, atk: 1 },
  "drowned+drowned+drowned@sera+bryn+linnet+ilm+wren+tollen": { hp: 0.48, atk: 1 },
  "drowned+drowned+drowned@sera+bryn+linnet+odalys+ilm+wren": { hp: 0.48, atk: 1 },
  "drowned+drowned+drowned@sera+bryn+linnet+odalys+ilm+wren+tollen": { hp: 0.48, atk: 1 },
  "drowned+drowned+drowned@sera+bryn+linnet+odalys+wren": { hp: 0.6, atk: 1 },
  "drowned+drowned+drowned@sera+bryn+linnet+odalys+wren+tollen": { hp: 0.48, atk: 1 },
  "drowned+drowned+drowned@sera+bryn+linnet+wren": { hp: 0.6, atk: 1 },
  "drowned+drowned+drowned@sera+bryn+linnet+wren+tollen": { hp: 0.6, atk: 1 },
  "echo+drowned+drowned@sera+bryn+linnet+ilm+wren": { hp: 1, atk: 0.85 },
  "echo+drowned+drowned@sera+bryn+linnet+ilm+wren+tollen": { hp: 1, atk: 0.85 },
  "echo+drowned+drowned@sera+bryn+linnet+wren": { hp: 0.8, atk: 1 },
  "everkept@sera+bryn+linnet+odalys+wren": { hp: 2.155, atk: 0.627 },
  "everkept@sera+bryn+linnet+odalys+wren+tollen": { hp: 1.72, atk: 0.811 },
  "everkept@sera+bryn+linnet+wren": { hp: 1.223, atk: 0.904 },
  "everkept@sera+bryn+linnet+wren+tollen": { hp: 1.612, atk: 0.805 },
  "firstname@sera+bryn+linnet+odalys+wren": { hp: 0.726, atk: 1.21 },
  "firstname@sera+bryn+linnet+odalys+wren+tollen": { hp: 0.713, atk: 1.248 },
  "firstname@sera+bryn+linnet+wren": { hp: 0.538, atk: 1.35 },
  "firstname@sera+bryn+linnet+wren+tollen": { hp: 0.475, atk: 1.283 },
  "letterkin+letterkin@sera+bryn+linnet+odalys+wren": { hp: 1, atk: 0.85 },
  "letterkin+letterkin@sera+bryn+linnet+odalys+wren+tollen": { hp: 1, atk: 0.85 },
  "letterkin+letterkin@sera+bryn+linnet+wren": { hp: 0.8, atk: 0.85 },
  "letterkin+letterkin@sera+bryn+linnet+wren+tollen": { hp: 1, atk: 0.7 },
  "leviathan@sera+bryn+linnet+odalys+wren": { hp: 1.9, atk: 0.85 },
  "leviathan@sera+bryn+linnet+odalys+wren+tollen": { hp: 0.8, atk: 1 },
  "leviathan@sera+bryn+linnet+wren": { hp: 1.25, atk: 0.7 },
  "leviathan@sera+bryn+linnet+wren+tollen": { hp: 1.25, atk: 0.7 },
  "nameburnt+nameburnt@sera+linnet+odalys+ilm": { hp: 1, atk: 0.85 },
  "nameburnt+nameburnt@sera+linnet+odalys+ilm+tollen": { hp: 1, atk: 0.85 },
  "nameburnt+nameburnt@sera+linnet+odalys+ilm+wren": { hp: 1, atk: 0.85 },
  "nameburnt+nameburnt@sera+odalys": { hp: 1.55, atk: 0.7 },
  "nameburnt+nameburnt@sera+odalys+tollen": { hp: 1.55, atk: 0.85 },
  "nameburnt+nameburnt@sera+odalys+wren": { hp: 1.55, atk: 0.85 },
  "nameburnt+nameburnt@sera+odalys+wren+tollen": { hp: 1, atk: 0.85 },
  "overfedkiln@sera+linnet+odalys+ilm": { hp: 1.55, atk: 0.85 },
  "overfedkiln@sera+linnet+odalys+ilm+tollen": { hp: 1.25, atk: 0.85 },
  "overfedkiln@sera+linnet+odalys+ilm+wren": { hp: 1.25, atk: 0.85 },
  "overfedkiln@sera+odalys": { hp: 1.25, atk: 1 },
  "overfedkiln@sera+odalys+tollen": { hp: 1.55, atk: 0.85 },
  "overfedkiln@sera+odalys+wren": { hp: 1.25, atk: 1.15 },
  "overfedkiln@sera+odalys+wren+tollen": { hp: 1.25, atk: 0.85 },
  "overgraft@sera": { hp: 1.85, atk: 0.64 },
  "overgraft@sera+linnet+ilm": { hp: 0.9, atk: 1.56 },
  "overgraft@sera+linnet+ilm+tollen": { hp: 0.72, atk: 1.43 },
  "overgraft@sera+linnet+odalys+ilm": { hp: 1, atk: 0.85 },
  "overgraft@sera+linnet+odalys+ilm+tollen": { hp: 1.25, atk: 0.77 },
  "overgraft@sera+odalys": { hp: 0.52, atk: 1.56 },
  "overgraft@sera+odalys+tollen": { hp: 0.8, atk: 1.5 },
  "overgraft@sera+tollen": { hp: 0.659, atk: 1.502 },
  "register@sera": { hp: 0.6, atk: 0.637 },
  "register@sera+odalys": { hp: 0.8, atk: 1 },
  "register@sera+odalys+wren+tollen": { hp: 0.8, atk: 0.85 },
  "register@sera+tollen": { hp: 0.48, atk: 0.85 },
  "register@sera+wren": { hp: 0.8, atk: 0.85 },
  "register@sera+wren+tollen": { hp: 0.8, atk: 1 },
  "saltwight+saltwight+saltcrab@sera+bryn+linnet+ilm+wren+tollen": { hp: 1, atk: 1.3 },
  "saltwight+saltwight+saltcrab@sera+bryn+linnet+odalys+ilm+tollen": { hp: 1, atk: 1.3 },
  "saltwight+saltwight+saltcrab@sera+bryn+linnet+odalys+ilm+wren": { hp: 1, atk: 1.3 },
  "saltwight+saltwight+saltcrab@sera+bryn+linnet+odalys+ilm+wren+tollen": { hp: 1, atk: 1.3 },
  "saltwight+saltwight+saltcrab@sera+bryn+odalys+wren+tollen": { hp: 0.6, atk: 1 },
  "sentrychoir@sera": { hp: 1.17, atk: 0.75 },
  "sentrychoir@sera+linnet+ilm": { hp: 1.25, atk: 1 },
  "sentrychoir@sera+odalys": { hp: 1.25, atk: 0.85 },
  "sentrychoir@sera+odalys+wren": { hp: 1.25, atk: 1 },
  "sentrychoir@sera+wren": { hp: 1, atk: 0.84 },
  "smokewife+embercrow@sera": { hp: 2.64, atk: 0.637 },
  "smokewife+embercrow@sera+linnet+ilm": { hp: 1, atk: 1.15 },
  "smokewife+embercrow@sera+tollen": { hp: 2.928, atk: 0.85 },
  "smokewife+embercrow@sera+wren": { hp: 2.4, atk: 0.85 },
  "smokewife+embercrow@sera+wren+tollen": { hp: 1.9, atk: 1 },
  "vespera2@sera+bryn+linnet+ilm+wren": { hp: 2.64, atk: 1.365 },
  "vespera2@sera+bryn+linnet+ilm+wren+tollen": { hp: 1.52, atk: 1.95 },
  "vespera2@sera+bryn+linnet+odalys+ilm+wren": { hp: 3, atk: 1.5 },
  "vespera2@sera+bryn+linnet+odalys+ilm+wren+tollen": { hp: 2.4, atk: 1.725 },
  "vespera2@sera+bryn+linnet+odalys+wren": { hp: 3.75, atk: 1.084 },
  "vespera2@sera+bryn+linnet+odalys+wren+tollen": { hp: 2.4, atk: 1.725 },
  "vespera2@sera+bryn+linnet+wren": { hp: 2.4, atk: 1.3 },
  "vespera2@sera+bryn+linnet+wren+tollen": { hp: 1.9, atk: 1.5 },
  "voices@sera+bryn+linnet+ilm+wren": { hp: 2.4, atk: 1.95 },
  "voices@sera+bryn+linnet+ilm+wren+tollen": { hp: 1, atk: 1.725 },
  "voices@sera+bryn+linnet+odalys+ilm+wren": { hp: 1.9, atk: 1.95 },
  "voices@sera+bryn+linnet+odalys+ilm+wren+tollen": { hp: 1.9, atk: 1.95 },
  "voices@sera+bryn+linnet+odalys+wren": { hp: 3.72, atk: 1.657 },
  "voices@sera+bryn+linnet+odalys+wren+tollen": { hp: 1.52, atk: 1.95 },
  "voices@sera+bryn+linnet+wren": { hp: 3.72, atk: 1.5 },
  "voices@sera+bryn+linnet+wren+tollen": { hp: 1.9, atk: 1.725 },
};

/**
 * A creature met at a level that is not its own tier's (a bell-hound of Vell on the Bellwold's road): `<id>@<level>`,
 * on top of what growing to that level gives it.
 */
export const LEVEL_FIT: Record<string, Fit> = {
  "bellhound@19": { hp: 1.75, atk: 1 },
  "brined@13": { hp: 1, atk: 1.15 },
  "mudmourner@7": { hp: 1.2, atk: 0.75 },
};

/**
 * What comes with a boss (the Concordance's ink-scribes), as it stands in that fight: by the boss's id. A creature's
 * own stats are fitted for the road; beside a boss it is part of that fight, and is sized for it.
 */
export const ADD_FIT: Record<string, Fit> = {
  concordance: { hp: 0.435, atk: 0.51 },
};
