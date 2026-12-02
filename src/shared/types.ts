export type Point = { x: number; y: number };
export type Pose = Point & { angle: number };
export type LayerMode = "combined" | "plate" | "filter";
export type SymbolName = "diamond" | "arrow" | "gate";
export type Direction = "right" | "left";
export interface Room {
  id: string;
  name: string;
  material: string;
  code: string;
  glyph: SymbolName;
  token: string;
  period: number;
  angle: number;
  target: Point;
  initial: Pose;
  requiredRail: number;
}
export interface RoomRun {
  pose: Pose;
  rail: number;
  hints: number;
}
export interface Finding {
  roomId: string;
  token: string;
  rail: number;
  pose: Pose;
}
export interface GameSave {
  active: string;
  rooms: Record<string, RoomRun>;
  findings: Finding[];
}
export interface Viewport {
  width: number;
  height: number;
  scale: number;
  x: number;
  y: number;
}

/** A recorded compass observation: the window actually sampled, not a plan. */
export interface CompassRecord {
  id: string;
  d: number;
  width: number;
  readBase: number;
  read: number;
  verdict: "base" | "exact" | "approx" | "none";
  err: number;
  survivors: string[];
  at: number;
}

export interface CompassRun {
  d: number;
  width: number;
  readBase: number;
  /** Permitted detent distance chosen for this visit. */
  access: number;
  samples: CompassRecord[];
  /** Candidate ids still standing after the recorded samples. */
  remaining: string[];
  doorOpen: boolean;
  direction: Direction | null;
}
