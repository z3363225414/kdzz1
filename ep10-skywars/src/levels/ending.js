// EP10 第 10 场 ending：阳光重洒金色云海与 12 座浮空群岛，镜头缓升全景收束，自然结束语（无评论区/无快去玩，字幕位于黑边上方）。
import { build as buildSim } from './lib.js';
import { buildSkyArena } from '../skyarena.js';

export const SCENE = 'ending';
const ARENA = buildSkyArena({ homeToSubBridge: true, subToMidBridge: true, northMidBridge: true, eastMidBridge: true });
export const CELLS = ARENA.CELLS;
export const START = [0.5, 1, 5.2];
export const START_YAW = 0;
export const MOBS = [];

export function plan(G, A, K) {
  const { me } = G;
  const t0 = A.t0;
  me.hold(t0, 'sword_diamond');
  K.walk(t0 + 0.3, [[0.5, 3.6]], { pitch: 0.04 });
  me.look(t0 + 1.2, { yaw: 0, pitch: 0.08, w: 3.0, vmax: 1.2 });

  G.marks.rise = A.w('E01', '泥土岛');
  G.marks.titleEnd = A.w('E04', '脚下');
  G.marks.clear = A.t1 - 1.5;
  // 结尾使用平滑日出航拍俯瞰收尾
  G.offcam = [[t0 + 1.8, A.t1]];
}

export function build(Sim, dur, A) { return buildSim(Sim, { SCENE, CELLS, START, START_YAW, MOBS, plan }, dur, A); }
