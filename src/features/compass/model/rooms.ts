import type { CompassRoom } from "../lib/types";

const twist = Math.sqrt(2) / 40;

/**
 * All three rooms share the hidden cell's 10-unit lattice. The "narrow window"
 * is a window of 18–60 units; anything outside it is not part of the puzzle.
 */
export const compassRooms: CompassRoom[] = [
  {
    id: "compass-a",
    name: "窄窗罗盘",
    code: "A",
    material: "双刻度暗窗",
    lattice: 10,
    candidates: [
      {
        id: "right-10half",
        name: "外环 · 10½",
        period: 10.5,
        ratio: [21, 2],
        direction: "right",
      },
      {
        id: "left-recip",
        name: "外环 · 34/9",
        period: 34 / 9,
        ratio: [34, 9],
        direction: "left",
      },
      {
        id: "inner-10.4",
        name: "内环 · 10.4",
        period: 10.4,
        ratio: [52, 5],
        direction: "left",
      },
    ],
    truth: 0,
    access: 720,
    far: 300,
    epsilon: 1.2,
    reading: 1.2,
    stops: [10, 20, 190, 200, 300, 400, 500, 600,
     570, 720],
    opening:
      "d=10 与 d=20 的峰三种刻度都解释得通；但只有 10½ 会在 d=210 与 d=420 两层同时归零。窄窗放不下 420 以外的峰，先把窗口开到 50 以上。",
  },
  {
    id: "compass-b",
    name: "有理密窗",
    code: "B",
    material: "精密奇数栅",
    lattice: 10,
    candidates: [
      {
        id: "right-10half",
        name: "外环 · 10½",
        period: 10.5,
        ratio: [21, 2],
        direction: "right",
      },
      {
        id: "left-irr",
        name: "外环 · 10.5−√2/40",
        period: 10.5 - twist,
        direction: "left",
      },
      {
        id: "inner-10.4",
        name: "内环 · 10.4",
        period: 10.4,
        ratio: [52, 5],
        direction: "left",
      },
    ],
    truth: 0,
    access: 600,
    far: 400,
    epsilon: 1.2,
    reading: 1.2,
    stops: [10, 100, 220, 230, 400, 420, 500, 600],
    opening:
      "无理刻度在 d=220 附近也能与左右两种读法混同，但在 d=260 处两层会瞬间错位；d=420 的两层归零只可能来自有理的 10½。",
  },
  {
    id: "compass-c",
    name: "无理窄窗",
    code: "C",
    material: "斜置无本征栅",
    lattice: 10,
    candidates: [
      {
        id: "right-irr",
        name: "外环 · 10.5+√2/40",
        period: 10.5 + twist,
        direction: "right",
      },
      {
        id: "left-9.3",
        name: "内环 · 9.3",
        period: 9.3,
        ratio: [93, 10],
        direction: "left",
      },
      {
        id: "inner-10.4",
        name: "内环 · 10.4",
        period: 10.4,
        ratio: [52, 5],
        direction: "left",
      },
    ],
    truth: 0,
    access: 680,
    far: 500,
    epsilon: 1.2,
    reading: 1.2,
    stops: [10, 100, 380, 390, 500, 560, 570, 580, 590, 680],
    opening:
      "限位内没有一次精确回归可等；d=590 的无理峰留 0.02 偏差，被标为近似复现并按原距离记档。",
  },
];

export function getCompassRoom(id: string) {
  return compassRooms.find((room) => room.id === id) ?? compassRooms[0];
}
