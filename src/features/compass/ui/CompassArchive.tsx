import { Archive, Compass, DoorOpen } from "lucide-react";
import type { CompassRun } from "@/shared/types";
import type { CompassRoom } from "../lib/types";
import { statusWord } from "../lib/rules";

export function CompassArchive({
  rooms,
  runs,
  active,
  onSelect,
}: {
  rooms: CompassRoom[];
  runs: Record<string, CompassRun>;
  active: string;
  onSelect: (id: string) => void;
}) {
  return (
    <section className="archive compass-archive" aria-label="罗盘档案">
      <div className="section-heading">
        <h2>
          <Archive size={16} /> 罗盘档案
        </h2>
        <span>
          {Object.values(runs).filter((r) => r.doorOpen).length} / {rooms.length} 已定向
        </span>
      </div>
      <ul>
        {rooms.map((room) => {
          const run = runs[room.id];
          const last = run?.samples.at(-1);
          return (
            <li key={room.id} data-active={room.id === active}>
              <button className="archive-row" onClick={() => onSelect(room.id)}>
                <span className="archive-icon">
                  {run?.doorOpen ? <DoorOpen size={14} /> : <Compass size={14} />}
                </span>
                <span className="archive-text">
                  <strong>
                    {room.code} · {room.name}
                  </strong>
                  <small>
                    {run?.doorOpen
                      ? `定向完成 · ${run.direction === "right" ? "右旋" : "左旋"}`
                      : last
                        ? `末次 d=${last.d} · ${statusWord(last.verdict)}`
                        : "未取样"}
                  </small>
                </span>
                <span className="archive-count">
                  {run?.samples.length ?? 0} 帧
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
