// EP10 第 7 场 refill：倒计时归零，全图 22 只宝箱冲起金色 Refill 光柱 → 摸出末影珍珠与金苹果，讲解 3:00 / 5:00 刷新机制与 The Hive 基岩版。
import { build as buildSim } from './lib.js';
import { buildSkyArena } from '../skyarena.js';

export const SCENE = 'refill';
const ARENA = buildSkyArena({ homeToSubBridge: true, subToMidBridge: true, northMidBridge: true, eastMidBridge: true });
export const CELLS = ARENA.CELLS;
export const START = [-2.4, 1, 8.2];
export const START_YAW = 0.08;
export const MOBS = [];

export function plan(G, A, K) {
  const { me } = G;
  const t0 = A.t0;
  const tBeam = A.w('R01', '金色光柱');
  const tPearl = A.w('R04', '末影珍珠');
  const tGrab = A.w('R05', '拿上');
  const tHive = A.w('R07', 'The Hive');

  me.hold(t0, 'sword_diamond');
  me.look(t0, { yaw: 0.08, pitch: 0.02, w: 3.5, vmax: 1.6 });

  // 站在中岛南广场先远眺全图 22 道金色光柱冲天（不贴光柱，构图通透），再绕西侧走向北侧中岛宝箱 (0, 1, -6)
  K.walk(tBeam + 2.2, [[-4.8, 3.0], [-4.5, -4.2], [-1.3, -5.8]], { pitch: -0.10 });
  me.look(tPearl - 0.4, { yaw: -1.35, pitch: -0.35, w: 4.0, vmax: 1.8 });
  me.swing(tGrab - 0.1, 'use');
  // 拿到刷新出来的末影珍珠并举起检视！
  me.hold(tGrab + 0.55, 'ender_pearl');

  // 走向北门高台远眺群岛，配合 The Hive 基岩版历史卡
  K.walk(tHive - 1.5, [[0.5, -7.8]], { pitch: -0.06 });
  me.look(tHive - 0.5, { yaw: 0.15, pitch: -0.08, w: 3.5, vmax: 1.5 });

  G.marks.refill1 = tBeam;
  G.marks.refill2 = tPearl;
  G.marks.grabPearl = tGrab;
  G.marks.hive = tHive;
  G.marks.clear = A.t1 - 1.3;
}

export function build(Sim, dur, A) { return buildSim(Sim, { SCENE, CELLS, START, START_YAW, MOBS, plan }, dur, A); }
