import { useMemo } from "react";
import type { CompassRoom } from "../lib/types";
import type { CompassRun } from "@/shared/types";
import { predict } from "../lib/rules";
import type { WindowSample } from "../lib/rules";

interface Props {
  room: CompassRoom;
  run: CompassRun;
  sample: WindowSample;
}

const VIEW = { x: 0, y: 0, width: 720, height: 300 };

/**
 * A narrow strip of the ruled cell. The hidden scale's carrier is drawn as
 * the moving stripe set; each candidate's predicted phase is drawn as a ghost
 * comb so a rejected reading is visibly out of step, not merely asserted.
 */
export function CompassView({ room, run, sample }: Props) {
  const truth = room.candidates[room.truth];
  const path = useMemo(() => {
    const lines: string[] = [];
    const pitch = (VIEW.width - 40) / 20;
    const travel = run.d;
    const carrier = ((travel / truth.period) % 1) * pitch;

    // carrier stripes: the true second layer, shifted by travel
    for (let i = -2; i < 26; i++) {
      const x = 20 + i * pitch + carrier;
      if (x < 18 || x > VIEW.width - 18) continue;
      lines.push(
        `M ${x.toFixed(2)} 34 L ${x.toFixed(2)} ${VIEW.height - 34}`,
      );
    }

    const windowWidth = (run.width / 60) * (VIEW.width - 60);
    const visible = sample.d > 0;
    return { lines, windowWidth, visible };
  }, [room, run, sample, truth]);

  const ghost = useMemo(() => {
    if (sample.d === 0) return [];
    return sample.candidates.map((view) => {
      const p = predict(view.scale, sample.d);
      const x =
        VIEW.width / 2 + (p.scale / view.scale.period) * 90;
      return { id: view.scale.id, x, ok: view.compatible, reason: view.reason };
    });
  }, [sample]);

  const tone =
    sample.observed.verdict === "exact"
      ? "#e7ff96"
      : sample.observed.verdict === "approx"
        ? "#cfdd8f"
        : "#7d8a72";

  return (
    <div className="compass-window" aria-label="窄窗读景">
      <svg
        viewBox={`0 0 ${VIEW.width} ${VIEW.height}`}
        role="img"
        aria-label={`窄窗 d=${sample.d}，${run.width} 格宽`}
      >
        <rect
          x={0}
          y={0}
          width={VIEW.width}
          height={VIEW.height}
          fill="#1d241d"
        />
        {path.lines.map((d, i) => (
          <path
            key={i}
            d={d}
            stroke={tone}
            strokeWidth={sample.observed.verdict === "exact" ? 2.4 : 1.6}
            opacity={
              sample.observed.verdict === "exact"
                ? 0.95
                : sample.observed.verdict === "approx"
                  ? 0.75
                  : 0.32
            }
          />
        ))}
        {path.visible &&
          ghost.map((g) => (
            <g key={g.id}>
              <line
                x1={g.x}
                x2={g.x}
                y1={26}
                y2={VIEW.height - 26}
                stroke={g.ok ? "#9bb27a" : "#b7583f"}
                strokeDasharray="3 7"
                strokeWidth={1.2}
                opacity={0.85}
              />
            </g>
          ))}
        {[0, 1, 2, 3, 4].map((n) => {
          const base = (VIEW.width - 360) / 2;
          const step = 90;
          const x = base + n * step;
          return (
            <g key={n}>
              <circle cx={x} cy={VIEW.height - 16} r={2.4} fill="#65755e" />
              <text
                x={x}
                y={VIEW.height - 4}
                fill="#93a28a"
                fontSize={9}
                textAnchor="middle"
                fontFamily="monospace"
              >
                {(sample.d + (n - 2) * 3).toFixed(0)}
              </text>
            </g>
          );
        })}
        <rect
          x={VIEW.width / 2 - path.windowWidth / 2}
          y={8}
          width={path.windowWidth}
          height={VIEW.height - 16}
          fill="none"
          stroke="#c8d6b0"
          strokeDasharray="6 4"
          strokeWidth={1.2}
          opacity={0.8}
        />
        <text x={16} y={20} fill="#b7c6a6" fontSize={10} fontFamily="monospace">
          窄窗 {run.width} 格 · 读数误差 {sample.read.toFixed(2)}
        </text>
      </svg>
      <div className="compass-ghosts" aria-label="候选相位">
        {ghost.map((g) => (
          <span key={g.id} data-ok={g.ok}>
            {labelFor(room, g.id)}
            {g.ok ? " 对齐" : reasonText(g.reason)}
          </span>
        ))}
      </div>
    </div>
  );
}

function labelFor(room: CompassRoom, id: string) {
  return room.candidates.find((c) => c.id === id)?.name ?? id;
}

function reasonText(reason: string) {
  if (reason === "claims-exact") return "宣称精确，但此处没有";
  if (reason === "missing-peak") return "应出峰而未见";
  return "相位超出读数";
}
