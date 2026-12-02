import { useState } from "react";
import { AudioLines, BookOpen, ChevronRight, CircleCheck } from "lucide-react";
import { FilterControls } from "@/features/filter";
import { RailControl } from "@/features/mechanism";
import { LayerControls } from "@/features/patterns";
import { Readout } from "@/features/clues";
import { Archive, RoomMap, rooms } from "@/features/progress";
import { CompassArchive, CompassPanel } from "@/features/compass";
import { useGame } from "./useGame";
import { useCompassGame } from "./useCompassGame";
import { Stage } from "./Stage";
import { CompassStage } from "./CompassStage";

type Mode = "optics" | "compass";

export function App() {
  const optics = useGame();
  const compass = useCompassGame();
  const [mode, setMode] = useMode();
  const next = rooms[rooms.findIndex((room) => room.id === optics.room.id) + 1];
  const allOptics = optics.game.findings.length === rooms.length;
  const allCompass = compass.rooms.every(
    (room) => compass.runs[room.id]?.doorOpen ?? false,
  );

  return (
    <>
      <header className="topbar">
        <div className="identity">
          <span className="mark">
            <AudioLines size={25} />
          </span>
          <div>
            <h1>{mode === "optics" ? "条纹档案" : "条纹罗盘"}</h1>
            <p>{mode === "optics" ? "FRINGE ARCHIVE" : "NARROW-WINDOW COMPASS"}</p>
          </div>
        </div>
        <nav className="mode-switch" aria-label="器械切换">
          <button
            data-active={mode === "optics"}
            onClick={() => setMode("optics")}
          >
            莫尔纹机关
          </button>
          <button
            data-active={mode === "compass"}
            onClick={() => setMode("compass")}
          >
            窄窗罗盘
          </button>
        </nav>
        <span className="save-state">
          <CircleCheck size={15} />{" "}
          {mode === "optics"
            ? optics.saved
              ? "机关进度已保存"
              : "机关进度保存失败"
            : compass.saved
              ? "罗盘档案已保存"
              : "罗盘档案保存失败"}
        </span>
      </header>

      {mode === "optics" ? (
        <main className="layout">
          <aside className="left-rail">
            <RoomMap game={optics.game} onSelect={optics.select} />
            <Archive findings={optics.game.findings} />
          </aside>
          <section className="work">
            <header className="room-title">
              <div>
                <p>
                  档案室 <ChevronRight size={12} /> {optics.room.code}
                </p>
                <h2>{optics.room.name}</h2>
              </div>
              <span className="material">
                <BookOpen size={15} /> {optics.room.material}
              </span>
            </header>
            <Stage
              key={optics.room.id}
              room={optics.room}
              run={optics.run}
              mode={optics.mode}
              zoom={optics.zoom}
              ready={optics.reading.ready}
              onZoom={optics.setZoom}
              onPose={optics.pose}
              onScan={optics.onScan}
            />
            <footer className="stage-footer">
              <span>
                <i className={optics.reading.ready ? "ready-dot" : ""} />
                {optics.reading.ready ? "印记可辨识" : "滤片待校合"}
              </span>
              {optics.collected && next && (
                <button className="next" onClick={() => optics.select(next.id)}>
                  进入{next.name}
                  <ChevronRight size={16} />
                </button>
              )}
              {allOptics && <strong>全部档案室已解锁</strong>}
            </footer>
          </section>
          <aside className="instrument" aria-label="操作面板">
            <LayerControls mode={optics.mode} onMode={optics.setMode} />
            <FilterControls
              pose={optics.run.pose}
              onPose={optics.pose}
              onReset={optics.reset}
            />
            <RailControl rail={optics.run.rail} onRail={optics.setRail} />
            <Readout
              room={optics.room}
              hints={optics.run.hints}
              ready={optics.reading.ready}
              collected={optics.collected}
              quality={optics.reading.quality}
              onHint={optics.hint}
              onScan={() => optics.onScan()}
            />
          </aside>
        </main>
      ) : (
        <main className="layout compass-layout">
          <aside className="left-rail">
            <CompassArchive
              rooms={compass.rooms}
              runs={compass.runs}
              active={compass.active.id}
              onSelect={compass.select}
            />
          </aside>
          <section className="work">
            <header className="room-title">
              <div>
                <p>
                  窄窗 <ChevronRight size={12} /> {compass.active.code}
                </p>
                <h2>{compass.active.name}</h2>
              </div>
              <span className="material">
                <BookOpen size={15} /> {compass.active.material}
              </span>
            </header>
            <CompassStage
              room={compass.active}
              run={compass.run}
              view={compass.view}
            />
            <footer className="stage-footer">
              <span>
                <i
                  className={
                    compass.view.sample.observed.verdict === "exact" ||
                    compass.view.sample.observed.verdict === "approx"
                      ? "ready-dot"
                      : ""
                  }
                />
                {compass.run.doorOpen
                  ? "门闩已按共同证成的朝向落下"
                  : compass.view.clearance.direction
                    ? "远窗证据一致，可开门"
                    : "证据未合，门闩不动"}
              </span>
              {allCompass && <strong>三室罗盘均已定向</strong>}
            </footer>
          </section>
          <aside className="instrument" aria-label="罗盘操作面板">
            <CompassPanel
              room={compass.active}
              run={compass.run}
              view={compass.view}
              onDetent={compass.setDetent}
              onWidth={compass.setWidth}
              onReadBase={compass.setReadBase}
              onAccess={compass.setAccess}
              onRead={compass.read}
              onReset={compass.reset}
              onOpen={compass.openDoor}
            />
          </aside>
        </main>
      )}
    </>
  );
}

function useMode() {
  const [mode, setMode] = useState<Mode>("compass");
  return [mode, setMode] as const;
}
