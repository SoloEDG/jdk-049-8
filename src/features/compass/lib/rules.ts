import type { CompassRoom, Direction, Scale } from "./types";
import { MAX_WINDOW, MIN_WINDOW } from "./types";

export type Verdict = "base" | "exact" | "approx" | "none";

/** Signed phase residual of one ruled layer, in grid units. */
export function residual(offset: number, period: number) {
  const cycles = offset / period;
  return (cycles - Math.round(cycles)) * period;
}

export function predict(scale: Scale, offset: number) {
  const direction = scale.direction === "right" ? 1 : -1;
  return {
    lattice: residual(offset, 10),
    scale: residual(direction * offset, scale.period),
  };
}

function gcd(num: number, den: number) {
  let a = Math.abs(num);
  let b = Math.abs(den);
  while (b) [a, b] = [b, a % b];
  return a || 1;
}

/**
 * Both layers are back at their initial phase only if the travel is a whole
 * number of lattice periods *and* a whole number of scale periods. That is an
 * exact count, never a tolerance verdict; irrational pitches have none at all.
 */
export function exactReturn(scale: Scale, offset: number, lattice: number) {
  if (offset === 0) return true;
  if (!scale.ratio) return false;
  const [num, den] = scale.ratio;
  if (!Number.isInteger(offset)) return false;
  return offset % lattice === 0 && (offset * den) % num === 0;
}

/** Smallest positive exact return of a rational scale inside this lattice. */
export function firstExactReturn(scale: Scale, lattice: number): number | null {
  if (!scale.ratio) return null;
  const [num, den] = scale.ratio;
  const step = (lattice * num) / gcd(num, lattice * den);
  return step > 100000 ? null : step;
}

export function circularDistance(a: number, b: number, period: number) {
  const d = Math.abs(a - b) % period;
  return Math.min(d, period - d);
}

export interface Observed {
  lattice: number;
  scale: number;
  /** coarsest residual; a nonzero error means an approximate reproduction */
  err: number;
  verdict: Verdict;
}

/**
 * What the window shows of the true scale: counts are whole or not, exactly;
 * the residual is what the window can measure, limited by its reading error.
 */
export function observe(room: CompassRoom, offset: number): Observed {
  const truth = room.candidates[room.truth];
  const phase = predict(truth, offset);
  if (offset === 0) return { ...phase, err: 0, verdict: "base" };
  if (exactReturn(truth, offset, room.lattice))
    return { ...phase, err: 0, verdict: "exact" };
  const err = Math.max(Math.abs(phase.lattice), Math.abs(phase.scale));
  return { ...phase, err, verdict: err <= room.epsilon ? "approx" : "none" };
}

/** Rotation sense that the scale phase would reveal, if this scale were true. */
export function directionAt(scale: Scale, offset: number): Direction {
  const sign = scale.direction === "right" ? 1 : -1;
  return Math.sign(residual(sign * offset, scale.period)) >= 0 ? "right" : "left";
}

export function effectiveReading(base: number, width: number) {
  const ratio = Math.min(MAX_WINDOW, Math.max(MIN_WINDOW, width)) / MIN_WINDOW;
  return Math.round((base / Math.sqrt(ratio)) * 100) / 100;
}

export interface CandidateView {
  scale: Scale;
  predicted: { lattice: number; scale: number };
  /** Largest per-layer phase deviation from the observation, circular. */
  delta: number;
  compatible: boolean;
  reason: "agrees" | "phases-differ" | "claims-exact" | "missing-peak";
  /** the window shows no peak, but this scale would put one here */
  predictedPeakHere: boolean;
  exactHere: boolean;
  approxHere: boolean;
}

export function compareCandidate(
  room: CompassRoom,
  scale: Scale,
  offset: number,
  reading: number,
  observed: Observed,
): CandidateView {
  const pred = predict(scale, offset);
  const exactHere = exactReturn(scale, offset, room.lattice);
  const peak = Math.max(Math.abs(pred.lattice), Math.abs(pred.scale));
  const delta = Math.round(
    Math.max(
      circularDistance(observed.lattice, pred.lattice, room.lattice),
      circularDistance(observed.scale, pred.scale, scale.period),
    ) * 10000,
  ) / 10000;
  let compatible = false;
  let reason: CandidateView["reason"] = "agrees";
  const predictedPeakHere = peak <= room.epsilon + 1e-9;
  if (observed.verdict === "none") {
    // No reproduction was seen: only a scale that also predicts none fits.
    compatible = !predictedPeakHere;
    if (!compatible) reason = "missing-peak";
  } else if (observed.verdict === "exact") {
    // A perfect return is a categorical event: a scale that would only
    // reproduce approximately here cannot account for what was seen.
    compatible = exactHere;
    if (!compatible) reason = "phases-differ";
  } else if (exactHere) {
    // The model promises an exact return but the window is not at one:
    // the exact claim is rejected, never rounded into tolerance.
    reason = "claims-exact";
  } else if (!predictedPeakHere) {
    reason = "missing-peak";
  } else {
    compatible = delta <= reading + 1e-9;
  }
  return {
    scale,
    predicted: pred,
    delta,
    compatible,
    reason,
    predictedPeakHere,
    exactHere,
    approxHere: !exactHere && predictedPeakHere,
  };
}

export interface WindowSample {
  id: string;
  d: number;
  width: number;
  readBase: number;
  read: number;
  observed: Observed;
  candidates: CandidateView[];
  survivors: string[];
  ambiguous: boolean;
  /** order of sampling, for the archive */
  at: number;
}

export function evaluateWindow(
  room: CompassRoom,
  offset: number,
  width: number,
  readBase: number,
  at = 0,
  id = "",
): WindowSample {
  const read = effectiveReading(readBase, width);
  const observed = observe(room, offset);
  const candidates = room.candidates.map((scale) =>
    compareCandidate(room, scale, offset, read, observed),
  );
  const survivors = candidates.filter((c) => c.compatible).map((c) => c.scale.id);
  return {
    id: id || `d${offset}w${width}`,
    d: offset,
    width,
    readBase,
    read,
    observed,
    candidates,
    survivors,
    ambiguous: room.candidates.length > 1 && survivors.length > 1,
    at,
  };
}

export interface CompassSettings {
  offset: number;
  width: number;
  readBase: number;
  access: number;
}

/** How one candidate model would reproduce at this travel, by its own rules. */
export function scaleReproduction(scale: Scale, d: number, room: CompassRoom) {
  if (d === 0) return { kind: "base" as Verdict, err: 0 };
  if (exactReturn(scale, d, room.lattice))
    return { kind: "exact" as Verdict, err: 0 };
  const p = predict(scale, d);
  const err = Math.max(Math.abs(p.lattice), Math.abs(p.scale));
  return { kind: (err <= room.epsilon ? "approx" : "none") as Verdict, err };
}

/** All reproduction peaks of one candidate model inside the permitted travel. */
export function plannedReproductions(
  scale: Scale,
  room: CompassRoom,
  access: number,
) {
  const exact: number[] = [];
  const approx: Array<{ d: number; err: number }> = [];
  for (let d = 10; d <= Math.min(access, room.access); d += 10) {
    const rep = scaleReproduction(scale, d, room);
    if (rep.kind === "exact") exact.push(d);
    else if (rep.kind === "approx")
      approx.push({ d, err: Math.round(rep.err * 100) / 100 });
  }
  return { exact, approx };
}

/** Reproduction peaks of the true scale inside the permitted travel. */
export function reproductionPeaks(
  room: CompassRoom,
  access: number,
  width: number,
  readBase: number,
) {
  const peaks: WindowSample[] = [];
  for (let d = 10; d <= Math.min(access, room.access); d += 10) {
    const sample = evaluateWindow(room, d, width, readBase, 0, `peak${d}`);
    if (sample.observed.verdict === "exact" || sample.observed.verdict === "approx")
      peaks.push(sample);
  }
  return peaks;
}

export interface NextMove {
  kind: "settle" | "separate" | "none";
  offset: number | null;
  detents: number;
  label: string;
}

/**
 * Every stop is evidence, in both directions: a peak the observer did not see
 * refutes a scale that promised one, and a reproduction the scale cannot
 * explain refutes it too. The base stop carries no information.
 */
export function remainingCandidates(room: CompassRoom, samples: WindowSample[]) {
  const usable = samples.filter((s) => s.d > 0 && s.observed.verdict !== "base");
  if (!usable.length) return room.candidates;
  return room.candidates.filter((scale) =>
    usable.every((s) => {
      const view = s.candidates.find((v) => v.scale.id === scale.id);
      if (!view) return false;
      // A reproduction reading refutes any model that cannot explain it. A
      // "no peak" reading refutes only a model that promised a peak here;
      // it cannot confirm the model that predicted nothing either.
      if (s.observed.verdict === "none")
        return !view.predictedPeakHere;
      return view.compatible;
    }),
  );
}

/** Is a shared, ambiguous trial still possible and still owed? */
export function trialsNeeded(
  room: CompassRoom,
  settings: CompassSettings,
  samples: WindowSample[],
) {
  if (samples.some((s) => s.d > 0 && s.d < room.far && trialSupportsTwoDirections(s)))
    return false;
  const models = remainingCandidates(room, samples);
  if (models.length < 2) return false;
  const reading = effectiveReading(settings.readBase, settings.width);
  for (let d = 10; d < Math.min(settings.access, room.far); d += 10) {
    for (const model of models) {
      const view = observeOf(room, model, d, reading);
      if (view.observed.verdict !== "exact" && view.observed.verdict !== "approx")
        continue;
      const alive = view.candidates.filter((c) => c.compatible);
      const dirs = new Set(alive.map((c) => c.scale.direction));
      if (alive.length >= 2 && dirs.size >= 2) return true;
    }
  }
  return false;
}

/** Does this reading admit two candidate models of opposite direction? */
export function trialSupportsTwoDirections(sample: WindowSample) {
  const dirs = new Set(
    sample.candidates
      .filter((c) => c.compatible)
      .map((c) => c.scale.direction),
  );
  return dirs.size >= 2;
}

/** What one scale's window would look like if it were the true scale. */
export function observeOf(
  room: CompassRoom,
  scale: Scale,
  offset: number,
  read: number,
) {
  const observed = observeAs(room, scale, offset);
  const candidates = room.candidates.map((c) =>
    compareCandidate(room, c, offset, read, observed),
  );
  return {
    observed,
    candidates,
    survivors: candidates.filter((c) => c.compatible).map((c) => c.scale.id),
  };
}

function observeAs(room: CompassRoom, truth: Scale, offset: number): Observed {
  const clone: CompassRoom = { ...room, candidates: room.candidates, truth: room.truth };
  const index = room.candidates.findIndex((c) => c.id === truth.id);
  if (index >= 0) clone.truth = index;
  return observe(clone, offset);
}

/**
 * Where the next detent buys the most disambiguation, judged only from the
 * surviving hypotheses. Before the trial, pick a near stop where, for most
 * surviving scales, two opposite-direction models would reproduce together
 * and remain within one reading of each other. After the trial, pick a far
 * stop where the survivors fall away and the remaining reading is clean.
 */
export function planNext(
  room: CompassRoom,
  settings: CompassSettings,
  samples: WindowSample[],
): NextMove {
  const tried = new Set(
    samples
      .filter((s) => s.observed.verdict === "exact" || s.observed.verdict === "approx")
      .map((s) => s.d),
  );
  const models = remainingCandidates(room, samples);
  const open = Math.min(settings.access, room.access);
  const hasTrial = samples.some(
    (s) => s.d < room.far && trialSupportsTwoDirections(s),
  );
  if (models.length === 1 && !hasTrial) {
    // One hypothesis left, and it was never witnessed reproducing alongside a
    // rival: no shared trial can be shown, so the door stays shut.
    return noneMove("仅剩一个候选，但从未与不同朝向的候选共同复现——无法试走");
  }
  const reading = effectiveReading(settings.readBase, settings.width);
  interface Option {
    d: number;
    certifies: number;
    exact: number;
    prunes: number;
    trials: number;
  }
  const options: Option[] = [];
  for (let d = 10; d <= open; d += 10) {
    if (!hasTrial) {
      if (d >= room.far) continue;
      let trials = 0;
      for (const model of models) {
        const view = observeOf(room, model, d, reading);
        if (view.observed.verdict !== "exact" && view.observed.verdict !== "approx")
          continue;
        const alive = view.candidates.filter((c) => c.compatible);
        const directions = new Set(alive.map((c) => c.scale.direction));
        if (alive.length >= 2 && directions.size >= 2) trials++;
      }
      if (trials > 0)
        options.push({ d, trials, certifies: 0, exact: 0, prunes: 0 });
      continue;
    }
    if (d < room.far) continue;
    let certifies = 0;
    let exact = 0;
    let prunes = 0;
    for (const model of models) {
      const view = observeOf(room, model, d, reading);
      if (view.observed.verdict !== "exact" && view.observed.verdict !== "approx")
        continue;
      if (view.survivors.length === 1 && view.survivors[0] === model.id) {
        certifies++;
        if (view.observed.verdict === "exact") exact++;
      } else if (
        view.survivors.includes(model.id) &&
        view.survivors.length < models.length
      ) {
        prunes++;
      }
    }
    if (certifies > 0 || prunes > 0)
      options.push({ d, certifies, exact, prunes, trials: 0 });
  }
  const best = options
    .slice()
    .sort(
      (a, b) =>
        (tried.has(a.d) ? 1 : 0) - (tried.has(b.d) ? 1 : 0) ||
        b.certifies - a.certifies ||
        b.exact - a.exact ||
        b.prunes - a.prunes ||
        b.trials - a.trials ||
        Math.abs(a.d - settings.offset) - Math.abs(b.d - settings.offset) ||
        a.d - b.d,
    )[0];
  if (!best) return noneMove("可访问范围内没有能拆开候选的复现峰");
  if (!hasTrial) {
    return {
      kind: "settle",
      offset: best.d,
      detents: Math.abs(best.d - settings.offset) / 10,
      label: `拨到 d=${best.d}：两候选应在这里共同复现，先把试走坐实`,
    };
  }
  const removed = Math.max(0, room.candidates.length - 1);
  return {
    kind: "separate",
    offset: best.d,
    detents: Math.abs(best.d - settings.offset) / 10,
    label:
      best.certifies > 0
        ? `拨到 d=${best.d}：远区只剩一种刻度解释得通`
        : `拨到 d=${best.d}：远区窗口还能再排除 ${removed} 个候选`,
  };
}

function noneMove(label: string): NextMove {
  return { kind: "none", offset: null, detents: 0, label };
}

export interface AdmissibleWindow {
  sample: WindowSample;
  status: "exact" | "approx";
  error: number;
  direction: Direction;
  scaleId: string;
}

export interface ClearanceReport {
  admissible: AdmissibleWindow[];
  remaining: Scale[];
  direction: Direction | null;
  unanimous: boolean;
  trialWindow: number | null;
  reason: string | null;
}

/**
 * The door may only follow a direction when a recorded far window (beyond the
 * far threshold and inside the limiter) reproduces to within tolerance with
 * exactly one survivor, the joint evidence leaves one remaining candidate,
 * and every such certifying window names the same direction. The near trial
 * with two different-direction candidates must have been witnessed first.
 */
export function clearance(
  room: CompassRoom,
  settings: CompassSettings,
  samples: WindowSample[],
): ClearanceReport {
  const remaining = remainingCandidates(room, samples);
  const trial = samples.find(
    (s) => s.d > 0 && s.d < room.far && trialSupportsTwoDirections(s),
  );
  const farUnique = samples.filter(
    (s) =>
      s.d >= room.far &&
      s.d <= Math.min(settings.access, room.access) &&
      s.survivors.length === 1 &&
      s.candidates.every((c) => c.reason !== "claims-exact") &&
      s.candidates.find((c) => c.compatible)?.approxHere ===
        (s.observed.verdict === "approx") &&
      (s.observed.verdict === "exact" || s.observed.verdict === "approx"),
  );
  const admissible: AdmissibleWindow[] = farUnique.map((sample) => {
    const survivor = sample.candidates.find((c) => c.compatible)!;
    const status = sample.observed.verdict === "exact" ? "exact" : "approx";
    return {
      sample,
      status,
      error: status === "exact" ? 0 : Math.round(sample.observed.err * 100) / 100,
      direction: survivor.scale.direction,
      scaleId: survivor.scale.id,
    };
  });
  const directions = new Set(admissible.map((a) => a.direction));
  const unanimous = directions.size === 1;
  let reason: string | null = null;
  if (Math.min(settings.access, room.access) < room.far)
    reason = "拨片限位未覆盖远区，无法在远窗取证";
  else if (!trial) reason = "尚缺两候选同时成立的近区复现（试走未完成）";
  else if (!farUnique.length) reason = "尚未在远区采到唯一候选的复现窗口";
  else if (remaining.length !== 1)
    reason = `联合证据仍剩 ${remaining.length} 个候选，朝向不唯一`;
  else if (!unanimous) reason = "已采远窗给出的朝向不一致，不能共同证成";
  return {
    admissible,
    remaining,
    direction: unanimous && admissible.length ? admissible[0].direction : null,
    unanimous,
    trialWindow: trial ? trial.d : null,
    reason,
  };
}

export function directionWord(direction: Direction) {
  return direction === "right" ? "右旋" : "左旋";
}

export function statusWord(verdict: Verdict) {
  if (verdict === "base") return "基准位";
  if (verdict === "exact") return "精确回归";
  if (verdict === "approx") return "近似复现";
  return "无复现";
}
