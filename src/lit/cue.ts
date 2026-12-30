// Who is talking to whom, and how they look while they do it. walk.ts writes it, bustpass.ts draws it: the two heads
// beside every conversation. (No drawing here, so the walk can say who is there without knowing how they are made.)

/** Everyone the story meets once, by the file they are made in (crowd*.ts). */
export type RiverFolk = 'prentice' | 'fisherchild' | 'eelcook' | 'netmender' | 'kilntrader' | 'copperlane' | 'ferryman' | 'rower' | 'widow' | 'lampboy' | 'surveyor' | 'corin';
export type AshFolk = 'ashbinder' | 'kilnkeeper' | 'stonewoman' | 'lineman' | 'islebinder' | 'ashchild' | 'hesk12' | 'raider' | 'stirs' | 'counts' | 'knots' | 'hums' | 'nameburnt' | 'burntchild';
export type StillFolk = 'sweeper' | 'postmistress' | 'stallman' | 'kilnwoman' | 'corwin' | 'anselma' | 'teacher' | 'stillchild' | 'reader' | 'stillman' | 'joss';
export type BellsFolk = 'waxears' | 'bellgirl' | 'warden' | 'ringdaughter' | 'jude' | 'scribe' | 'doorclerk' | 'juniorclerk' | 'tam' | 'register' | 'roadclerk' | 'bertram';
export type FarFolk = 'raker' | 'brined' | 'elder' | 'grandson' | 'grafter' | 'glassgardener' | 'ysel' | 'bess' | 'rivermother';
export type PortraitKey = RiverFolk | AshFolk | StillFolk | BellsFolk | FarFolk | 'sera' | 'aubel' | 'dace' | 'bryn' | 'linnet' | 'maud' | 'vespera' | 'baker' | 'odalys' | 'pell' | 'ilm' | 'tamsin' | 'hesk' | 'ashgrey' | 'cinder' | 'effie' | 'keeper' | 'isk' | 'amos' | 'wren' | 'sallow' | 'ottilie' | 'tollen' | 'nan' | 'hesper' | 'ysolde' | 'vey';
export type Expr = 'calm' | 'smile' | 'sad' | 'shock' | 'sing' | 'blank';

export const BUST_NAMES: Record<PortraitKey, string> = {
  sera: 'SERA', aubel: 'MOTHER AUBEL', dace: 'DACE ROOK', bryn: 'BRYN HARROW', linnet: 'LINNET CRANE', maud: 'MAUD FERROW',
  vespera: 'VESPERA', baker: 'THE BAKER', odalys: 'ODALYS FENN', pell: 'PELL', ilm: 'ILM', tamsin: 'TAMSIN QUILL', hesk: 'HESK FENN',
  ashgrey: 'A WOMAN IN ASH-GREY', cinder: 'CINDER', effie: 'EFFIE HARROW', keeper: 'ANNIS KELL', isk: 'ISK MARROW',
  amos: 'GRANDFATHER SALT', wren: 'WREN ASHGRAFT', sallow: 'HOB SALLOW', ottilie: 'OTTILIE QUAIRE', tollen: 'TOLLEN',
  nan: 'NAN TOLLY', hesper: 'HESPER VANE', ysolde: 'YSOLDE ASHGRAFT',
  // Vespera, once her name has been sung back to her and there is somebody behind the mask.
  vey: 'VESPERA',
  // Everyone met once: as the page calls them, which is all anybody told us.
  prentice: 'AN APPRENTICE', fisherchild: 'A CHILD FISHING', eelcook: 'THE EEL-COOK', netmender: 'A NET-MENDER', kilntrader: 'A KILN-TRADER', copperlane: 'A WOMAN FROM VELL', ferryman: 'A FERRYMAN', rower: 'A BARGEWOMAN', widow: "A FISHERMAN'S WIDOW", lampboy: "A LAMPLIGHTER'S APPRENTICE", surveyor: 'A REGISTRY SURVEYOR', corin: 'CORIN ASH',
  ashbinder: 'AN ASHBINDER', kilnkeeper: 'A KILN-KEEPER', stonewoman: 'A WOMAN AT A STONE', lineman: 'A MAN IN THE LINE', islebinder: 'ASHBINDER', ashchild: 'AN ASHBINDER CHILD', hesk12: 'HESK FENN, AT TWELVE', raider: 'A RAIDER', stirs: 'THE ONE WHO STIRS', counts: 'THE ONE WHO COUNTS', knots: 'THE ONE WITH THE KNOTS', hums: 'THE ONE WHO HUMS', nameburnt: 'A NAMEBURNT', burntchild: 'A CHILD OF THE NAMEBURNT',
  sweeper: 'A WOMAN SWEEPING', postmistress: 'THE POSTMISTRESS', stallman: 'A MAN AT THE STALL', kilnwoman: 'A WOMAN AT THE KILN', corwin: 'CORWIN HALE', anselma: 'ANSELMA', teacher: 'THE SCHOOLMISTRESS', stillchild: 'A CHILD', reader: 'A MAN READING', stillman: 'A MAN FROM THE STILL', joss: 'JOSS PASK',
  waxears: 'A WOMAN WITH WAX IN HER EARS', bellgirl: 'A GIRL', warden: 'A WARDEN OF THE BELL', ringdaughter: "A BELL-RINGER'S DAUGHTER", jude: 'JUDE HOLLIN', scribe: 'A SCRIBE', doorclerk: 'A DOOR-CLERK', juniorclerk: 'A JUNIOR CLERK', tam: 'TAM IVERS', register: 'THE REGISTER', roadclerk: 'A CLERK ON THE ROAD', bertram: 'BERTRAM SILL',
  raker: 'A SALT-RAKER', brined: 'A BRINED ELDER', elder: 'AN ELDER', grandson: 'A SALTMERE GRANDSON', grafter: 'A GRAFTER', glassgardener: 'A GARDENER WITH GLASS FINGERS', ysel: 'YSEL', bess: 'BESS TARRY', rivermother: 'A MOTHER OF THE RIVER COUNTRY',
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
