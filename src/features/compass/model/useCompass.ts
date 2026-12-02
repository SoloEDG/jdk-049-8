import { useEffect, useState } from "react";
import { compassRooms, getCompassRoom } from "./rooms";
import { compassView, freshCompass, resetCompass, takeReading } from "./compass";
import {
  freshCompassSave,
  loadCompass,
  saveCompass,
  type CompassSave,
} from "./storage";
import { MAX_WINDOW, MIN_WINDOW } from "../lib/types";
import { clearance } from "../lib/rules";
import { recordsOf } from "./compass";
import type { CompassRun } from "@/shared/types";

export function useCompass() {
  const [save, setSave] = useState<CompassSave>(loadCompass);
  const [saved, setSaved] = useState(true);
  const active = getCompassRoom(save.active);
  const run = save.runs[active.id] ?? freshCompass(active);
  const view = compassView(active, run);

  useEffect(() => {
    setSaved(saveCompass(save));
  }, [save]);

  // Every mutation is derived from the latest stored run, never from the
  // render-time closure, so two quick clicks cannot drop one another.
  const derive = (id: string, change: (current: CompassRun) => CompassRun) =>
    setSave((prev) => {
      const room = getCompassRoom(id);
      const current = prev.runs[id] ?? freshCompass(room);
      return { ...prev, runs: { ...prev.runs, [id]: change(current) } };
    });

  const update = (patch: Partial<CompassRun>) =>
    derive(active.id, (current) => ({ ...current, ...patch }));

  return {
    save,
    saved,
    rooms: compassRooms,
    runs: save.runs,
    active,
    run,
    view,
    select: (id: string) =>
      setSave((prev) => ({ ...prev, active: getCompassRoom(id).id })),
    setDetent: (d: number) =>
      update({ d: Math.max(0, Math.min(active.access, d)) }),
    setWidth: (width: number) =>
      update({ width: Math.max(MIN_WINDOW, Math.min(MAX_WINDOW, width)) }),
    setReadBase: (readBase: number) => update({ readBase }),
    setAccess: (access: number) =>
      derive(active.id, (current) => {
        const clamped = Math.max(0, Math.min(active.access, access));
        return { ...current, access: clamped, d: Math.min(current.d, clamped) };
      }),
    read: () => derive(active.id, (current) => takeReading(active, current)),
    reset: () => derive(active.id, () => resetCompass(active)),
    openDoor: () => {
      // The latch only moves on a unanimous far-window report computed from
      // the recorded samples themselves, never on the live, unsaved view.
      if (!view.clearance.direction) return;
      derive(active.id, (current) => {
        const report = clearance(
          active,
          {
            offset: current.d,
            width: current.width,
            readBase: current.readBase,
            access: Math.min(current.access, active.access),
          },
          recordsOf(active, current),
        );
        if (!report.direction) return current;
        return {
          ...current,
          doorOpen: true,
          direction: report.direction,
          remaining: report.remaining.map((c) => c.id),
        };
      });
    },
    wipe: () => setSave(freshCompassSave()),
  };
}
