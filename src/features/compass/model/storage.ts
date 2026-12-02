import type { CompassRun, CompassRecord } from "@/shared/types";
import { getCompassRoom, compassRooms } from "./rooms";

export interface CompassSave {
  active: string;
  runs: Record<string, CompassRun>;
}

const key = "jdk-049-compass-v1";

export function freshCompassSave(): CompassSave {
  return { active: compassRooms[0].id, runs: {} };
}

function validRecord(value: CompassRecord) {
  return (
    value &&
    Number.isFinite(value.d) &&
    Number.isFinite(value.width) &&
    Number.isFinite(value.readBase) &&
    Number.isFinite(value.err) &&
    Array.isArray(value.survivors)
  );
}

export function loadCompass(): CompassSave {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return freshCompassSave();
    const data = JSON.parse(raw) as CompassSave;
    if (!data || typeof data !== "object" || !data.runs) return freshCompassSave();
    if (!compassRooms.some((room) => room.id === data.active))
      return freshCompassSave();
    for (const [id, run] of Object.entries(data.runs)) {
      const room = getCompassRoom(id);
      if (room.id !== id) return freshCompassSave();
      if (
        !run ||
        !Number.isFinite(run.d) ||
        !Number.isFinite(run.width) ||
        !Number.isFinite(run.readBase) ||
        !Array.isArray(run.samples) ||
        !run.samples.every(validRecord)
      )
        return freshCompassSave();
      if (run.d < 0 || run.d > room.access) return freshCompassSave();
      if (!Number.isFinite(run.access) || run.access < 0 || run.access > room.access)
        return freshCompassSave();
      if (!Array.isArray(run.remaining)) return freshCompassSave();
      if (!run.remaining.every((id) => room.candidates.some((c) => c.id === id)))
        return freshCompassSave();
      if (run.doorOpen && run.direction !== "right" && run.direction !== "left")
        return freshCompassSave();
    }
    return data;
  } catch {
    return freshCompassSave();
  }
}

export function saveCompass(save: CompassSave) {
  try {
    localStorage.setItem(key, JSON.stringify(save));
    return true;
  } catch {
    return false;
  }
}
