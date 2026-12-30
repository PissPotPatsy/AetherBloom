// Every moment that is not in foley.ts itself, by the part of the game it belongs to.

import { BETWEEN_MOMENTS } from './between';
import { FIGHTS_MOMENTS } from './fights';
import { LATE_MOMENTS } from './late';
import type { Made } from './kit';
import { VELL_MOMENTS } from './vell';
import { WATERS_MOMENTS } from './waters';

const ALL = { ...VELL_MOMENTS, ...LATE_MOMENTS, ...BETWEEN_MOMENTS, ...FIGHTS_MOMENTS, ...WATERS_MOMENTS };
export type MoreMoments = keyof typeof ALL;
export const MORE: Partial<Record<string, Made>> = ALL;
