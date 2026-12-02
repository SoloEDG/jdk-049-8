import { useCompass } from "@/features/compass";

/**
 * App-level wrapper: the compass keeps its own save slot, so a failed or
 * cleared compass archive cannot disturb the optical room progress.
 */
export function useCompassGame() {
  const c = useCompass();
  return {
    rooms: c.rooms,
    runs: c.runs,
    active: c.active,
    run: c.run,
    view: c.view,
    saved: c.saved,
    select: c.select,
    setDetent: c.setDetent,
    setWidth: c.setWidth,
    setReadBase: c.setReadBase,
    setAccess: c.setAccess,
    read: c.read,
    reset: c.reset,
    openDoor: c.openDoor,
  };
}
