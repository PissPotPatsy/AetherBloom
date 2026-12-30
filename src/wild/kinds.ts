// The small things that live here: what each is, and what a body needs to be told each frame.
// Nothing in src/wild is part of the game's rules: it is never saved, never touched, and never in anybody's way.

import type { Mesh, P3, PointLight } from '../lit/gl';

export type WildKind =
  | 'cat' | 'rat' | 'crow' | 'gull' | 'heron' | 'pigeon' | 'owl' | 'bat' | 'moth' | 'dragonfly' | 'hare' | 'frog' | 'crab' | 'wader';

/** What it is doing. A body eases from one to the next by itself (see `since`). */
export type WildDoing = 'stand' | 'walk' | 'run' | 'hop' | 'sit' | 'wash' | 'peck' | 'look' | 'rise' | 'fly' | 'glide' | 'land' | 'gone';

export interface WildBody {
  kind: WildKind;
  /** Feet (or the middle of the body, on the wing), in the lit scene's metres. */
  at: P3;
  /** 1 right, -1 left. */
  face: 1 | -1;
  /** Turned toward us or away, in radians, as Fig's yaw. */
  yaw: number;
  doing: WildDoing;
  was: WildDoing;
  /** Seconds since `doing` began. */
  since: number;
  /** How far it has gone along the ground, in metres: feet go by this, so they never slide. */
  gone: number;
  /** Metres a second, along and up. */
  speed: number;
  climb: number;
  /** Seconds, its own, for breath and blinking; a number of its own, 0 to 1, for its colouring. */
  t: number;
  own: number;
  /** 0 to 1: coming out of the dark or going back into it. */
  here: number;
  /** Life size is 1. */
  size: number;
}

/** src/lit/fauna.ts: puts one on the page this frame. */
export type DrawWild = (m: Mesh, lights: PointLight[], b: WildBody, wind: number) => void;
