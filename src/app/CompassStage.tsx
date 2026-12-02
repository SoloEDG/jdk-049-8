import { AudioLines, Compass as CompassIcon, ShieldQuestion } from "lucide-react";
import type { CompassRun } from "@/shared/types";
import type { CompassRoom } from "@/features/compass";
import type { CompassView as View } from "@/features/compass/model/compass";
import { WindowPaint } from "@/features/compass";

export function CompassStage({
  room,
  run,
  view,
}: {
  room: CompassRoom;
  run: CompassRun;
  view: View;
}) {
  return (
    <section className="stage compass-stage" aria-label="窄窗观察台">
      <WindowPaint room={room} run={run} sample={view.sample} />
      <div className="stage-label">
        <AudioLines size={16} />
        <span>窄窗 / 罗盘室 {room.code}</span>
      </div>
      <div className="compass-stage-badge">
        {run.doorOpen ? (
          <>
            <CompassIcon size={15} /> 已定向
          </>
        ) : (
          <>
            <ShieldQuestion size={15} /> 未定向
          </>
        )}
      </div>
    </section>
  );
}
