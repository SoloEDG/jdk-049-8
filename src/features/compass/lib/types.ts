export type Direction = "right" | "left";

export interface Scale {
  id: string;
  name: string;
  /** Positive period of the second ruled layer, in grid units. */
  period: number;
  /** Rational scales only: period as a parked, reduced fraction. */
  ratio?: [number, number];
  direction: Direction;
}

export interface CompassRoom {
  id: string;
  name: string;
  code: string;
  material: string;
  lattice: number;
  /** Candidate scales, in fixed display order. `truth` indexes into it. */
  candidates: Scale[];
  truth: number;
  /** Permitted detent distance from sea level, inclusive. */
  access: number;
  /** Start of the far band that may be opened as evidence. */
  far: number;
  /** Reproduction tolerance, grid units. */
  epsilon: number;
  /** Reading tolerance at the narrowest window. */
  reading: number;
  /** Suggested sweep stops, in reachable order. */
  stops: number[];
  opening: string;
}

export const MIN_WINDOW = 18;
export const MAX_WINDOW = 60;
export const WINDOW_STEP = 2;
