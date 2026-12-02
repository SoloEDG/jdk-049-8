import type { CompassRecord, CompassRun } from "@/shared/types";
import type { CompassRoom } from "../lib/types";
import { MIN_WINDOW } from "../lib/types";
import {
  clearance,
  evaluateWindow,
  planNext,
  remainingCandidates,
  statusWord,
  trialsNeeded,
  trialSupportsTwoDirections,
  type ClearanceReport,
  type NextMove,
  type WindowSample,
} from "../lib/rules";

export function freshCompass(room: CompassRoom): CompassRun {
  return {
    d: 0,
    width: 36,
    readBase: room.reading,
    access: room.access,
    samples: [],
    remaining: room.candidates.map((c) => c.id),
    doorOpen: false,
    direction: null,
  };
}

export function toSample(
  room: CompassRoom,
  record: CompassRecord,
): WindowSample {
  return evaluateWindow(
    room,
    record.d,
    record.width,
    record.readBase,
    record.at,
    record.id,
  );
}

export function recordsOf(room: CompassRoom, run: CompassRun) {
  return run.samples.map((record) => toSample(room, record));
}

export function recordFrom(
  sample: WindowSample,
  at: number,
): CompassRecord {
  return {
    id: sample.id,
    d: sample.d,
    width: sample.width,
    readBase: sample.readBase,
    read: sample.read,
    verdict: sample.observed.verdict,
    err: Math.round(sample.observed.err * 100) / 100,
    survivors: sample.survivors,
    at,
  };
}

export function takeReading(
  room: CompassRoom,
  run: CompassRun,
): CompassRun {
  const sample = evaluateWindow(
    room,
    run.d,
    run.width,
    run.readBase,
    run.samples.length + 1,
    `s${run.samples.length + 1}@${run.d}`,
  );
  const duplicate = run.samples.some(
    (s) =>
      s.d === run.d &&
      s.width === run.width &&
      Math.abs(s.readBase - run.readBase) < 1e-9,
  );
  if (duplicate) return run;
  const samples = [...run.samples, recordFrom(sample, sample.at)];
  const remaining = remainingCandidates(room, recordsOf(room, { ...run, samples })).map(
    (c) => c.id,
  );
  return { ...run, samples, remaining };
}

export function resetCompass(room: CompassRoom): CompassRun {
  return freshCompass(room);
}

export interface CompassView {
  sample: WindowSample;
  samples: WindowSample[];
  clearance: ClearanceReport;
  next: NextMove;
  remaining: string[];
  /** A detent that would make the shared trial readable, if one is still owed. */
  trialAdvice: NextMove | null;
  widthHint: string | null;
}

export function compassView(room: CompassRoom, run: CompassRun): CompassView {
  const samples = recordsOf(room, run);
  const sample = evaluateWindow(
    room,
    run.d,
    run.width,
    run.readBase,
    samples.length + 1,
    "live",
  );
  const settings = {
    offset: run.d,
    width: run.width,
    readBase: run.readBase,
    access: Math.min(run.access, room.access),
  };
  const report = clearance(room, settings, samples);
  const next = planNext(room, settings, samples);
  const remaining = remainingCandidates(room, samples).map((c) => c.id);
  const trial = samples.find(
    (s) => s.d > 0 && s.d < room.far && trialSupportsTwoDirections(s),
  );
  const trialAdvice =
    trialsNeeded(room, settings, samples) && !trial
      ? planNext(room, settings, samples)
      : null;
  let widthHint: string | null = null;
  if (sample.observed.verdict === "approx") {
    for (let width = MIN_WINDOW; width < run.width; width += 2) {
      const narrow = evaluateWindow(room, run.d, width, run.readBase);
      if (narrow.observed.verdict === "none") {
        widthHint = `窗口收到 ${width} 以下会读不出这处峰，别收太狠`;
        break;
      }
    }
  }
  return {
    sample,
    samples,
    clearance: report,
    next,
    remaining,
    trialAdvice,
    widthHint,
  };
}

export function describeVerdict(verdict: CompassRecord["verdict"]) {
  return statusWord(verdict);
}
