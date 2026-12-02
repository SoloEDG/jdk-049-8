import { ArrowLeftRight, Crosshair, DoorOpen, RotateCcw } from "lucide-react";
import type { CompassRun } from "@/shared/types";
import type { CompassRoom } from "../lib/types";
import { directionWord, plannedReproductions, statusWord } from "../lib/rules";
import type { CompassView as View } from "../model/compass";

interface Props {
  room: CompassRoom;
  run: CompassRun;
  view: View;
  onDetent: (d: number) => void;
  onWidth: (width: number) => void;
  onReadBase: (value: number) => void;
  onAccess: (value: number) => void;
  onRead: () => void;
  onReset: () => void;
  onOpen: () => void;
}

function signed(n: number) {
  return n === 0 ? "0" : n > 0 ? `+${n}` : `${n}`;
}

export function CompassPanel({
  room,
  run,
  view,
  onDetent,
  onWidth,
  onReadBase,
  onAccess,
  onRead,
  onReset,
  onOpen,
}: Props) {
  const { sample, clearance: report } = view;
  const remaining = run.remaining;
  const canOpen = Boolean(report.direction) && !run.doorOpen;
  const doorReadout = run.doorOpen
    ? `门已按 ${directionWord(run.direction ?? "right")} 落闩`
    : report.direction
      ? `远窗共同指向 ${directionWord(report.direction)}`
      : "远窗证据不足";

  return (
    <section className="compass" aria-label="窄窗罗盘">
      <header className="compass-head">
        <div>
          <p>
            档案室 <span className="compass-code">{room.code}</span> ·{" "}
            {room.material}
          </p>
          <h2>{room.name}</h2>
        </div>
        <span className="compass-detent">{signed(sample.d / 10)} 挡</span>
      </header>

      <p className="compass-opening">{room.opening}</p>

      <div className="compass-transport">
        <button
          className="icon-button"
          onClick={() => onDetent(sample.d - 10)}
          disabled={sample.d <= 0}
          aria-label="向左拨一挡"
          title="向左拨一挡"
        >
          <ArrowLeftRight size={17} style={{ transform: "rotate(180deg)" }} />
        </button>
        <div className="compass-track" aria-label="拨轨">
          {room.stops.map((stop) => (
            <button
              key={stop}
              className="stop"
              data-active={stop === sample.d}
              data-far={stop >= room.far}
              onClick={() => onDetent(stop)}
              title={`${signed(stop)}${stop >= room.far ? " · 远区" : ""}`}
            >
              <i />
              <small>{signed(stop)}</small>
            </button>
          ))}
        </div>
        <button
          className="icon-button"
          onClick={() => onDetent(sample.d + 10)}
          disabled={sample.d >= room.access}
          aria-label="向右拨一挡"
          title="向右拨一挡"
        >
          <ArrowLeftRight size={17} />
        </button>
      </div>

      <div className="compass-ranges">
        <label className="range-row">
          <span>窗宽</span>
          <input
            type="range"
            min={18}
            max={60}
            step={2}
            value={run.width}
            onChange={(e) => onWidth(Number(e.currentTarget.value))}
            aria-label="观察窗宽度"
          />
          <output>{run.width} 格</output>
        </label>
        <label className="range-row">
          <span>误差</span>
          <input
            type="range"
            min={0.4}
            max={1.2}
            step={0.05}
            value={run.readBase}
            onChange={(e) => onReadBase(Number(e.currentTarget.value))}
            aria-label="允许的读数误差"
          />
          <output>±{run.readBase.toFixed(2)}</output>
        </label>
        <label className="range-row">
          <span>限位</span>
          <input
            type="range"
            min={0}
            max={room.access}
            step={10}
            value={run.access}
            onChange={(e) => onAccess(Number(e.currentTarget.value))}
            aria-label="拨片限位"
          />
          <output>±{run.access}</output>
        </label>
      </div>

      <div className="compass-read">
        <div className="compass-verdict" data-verdict={sample.observed.verdict}>
          <strong>{statusWord(sample.observed.verdict)}</strong>
          <span>
            {sample.observed.verdict === "none"
              ? "两层没有对齐"
              : sample.observed.verdict === "base"
                ? "尚未拨动"
                : `残余 ${sample.observed.err.toFixed(2)} 格 · 读数 ±${sample.read.toFixed(2)}`}
          </span>
        </div>
        <div className="compass-candidates">
          {sample.candidates.map((c) => (
            <span key={c.scale.id} data-ok={c.compatible} data-exact={c.exactHere}>
              {c.scale.name} · {directionWord(c.scale.direction)}
              {c.compatible ? " 可解释" : " 排除"}
            </span>
          ))}
        </div>
      </div>

      <div className="compass-actions">
        <button className="scan-button" type="button" onClick={onRead}>
          <Crosshair size={16} /> 在 d={sample.d} 取样
        </button>
        <button
          className="icon-button"
          onClick={onReset}
          title="清空本室样本"
          aria-label="清空本室样本"
        >
          <RotateCcw size={16} />
        </button>
      </div>

      <ol className="compass-log" aria-label="观察记录">
        {view.samples.length === 0 && <li className="empty">还没有取样</li>}
        {view.samples.map((s) => (
          <li key={s.id}>
            <span>#{s.at}</span>
            <span>d={s.d}</span>
            <span>窗 {s.width}</span>
            <span data-verdict={s.observed.verdict}>
              {statusWord(s.observed.verdict)}
            </span>
            <span>{s.survivors.length ? `剩 ${s.survivors.length}` : "全排除"}</span>
            <button
              className="log-jump"
              onClick={() => onDetent(s.d)}
              aria-label={`回到 d=${s.d}`}
            >
              回看
            </button>
          </li>
        ))}
      </ol>

      <div className="compass-planned" aria-label="复现距离">
        <span className="planned-head">复现距离（格）</span>
        {room.candidates.map((scale) => {
          const plan = plannedReproductions(
            scale,
            room,
            Math.min(run.access, room.access),
          );
          return (
            <div className="planned-row" key={scale.id}>
              <strong>{scale.name}</strong>
              <span>
                精确 {plan.exact.length ? plan.exact.join(" · ") : "无"}
              </span>
              <span>
                近似{" "}
                {plan.approx.length
                  ? plan.approx
                      .slice(0, 4)
                      .map((a) => `${a.d}~${a.err.toFixed(1)}`)
                      .join(" · ")
                  : "无"}
                {plan.approx.length > 4 ? " …" : ""}
              </span>
            </div>
          );
        })}
        <small>
          近似复现只在残余落入 ±{run.readBase.toFixed(2)} 时成立；精确回归要求两层相位同时归零。
        </small>
      </div>

      <div className="compass-advice" data-kind={view.next.kind}>
        <strong>下一次拨动</strong>
        <span>{view.next.label}</span>
        {view.next.offset != null && (
          <button
            className="advice-jump"
            type="button"
            onClick={() => onDetent(view.next.offset!)}
            aria-label={`拨到 d=${view.next.offset}`}
          >
            拨过去
          </button>
        )}
      </div>

      <div className="compass-door" data-open={run.doorOpen}>
        <div className="door-state">
          <DoorOpen size={16} />
          <strong>{doorReadout}</strong>
        </div>
        <p>
          {report.reason ??
            `远窗 ${report.admissible
              .map(
                (a) =>
                  `d=${a.sample.d}（${a.status === "exact" ? "精确 0.00" : `近似 ${a.error.toFixed(2)}`}）`,
              )
              .join("、")}`}
        </p>
        <div className="door-meta">
          <span>
            剩余候选 {remaining.length}
            {remaining.length > 0 && (
              <em>
                {" "}
                {remaining
                  .map((id) => room.candidates.find((c) => c.id === id)?.name)
                  .join("、")}
              </em>
            )}
          </span>
          <span>
            试走 {report.trialWindow == null ? "未完成" : `d=${report.trialWindow}`}
          </span>
          <span>远窗 {report.admissible.length} 处</span>
        </div>
        {view.trialAdvice && (
          <small className="trial-note">
            试走还欠一次：{view.trialAdvice.label}
          </small>
        )}
        <button
          className="scan-button"
          onClick={onOpen}
          disabled={!canOpen}
          title={canOpen ? "按共同证成的朝向开门" : "证据不足，门闩不动"}
        >
          <DoorOpen size={16} />{" "}
          {run.doorOpen
            ? "已开门"
            : report.direction
              ? `按 ${directionWord(report.direction)} 开门`
              : "证据不足，不能开门"}
        </button>
      </div>
    </section>
  );
}
