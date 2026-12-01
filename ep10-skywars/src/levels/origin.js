// EP10 第 3 场 origin：蹲姿后退搭木板桥冲向南次中岛 + 穿插 2011 SkyBlock → 2013 Skyblock Warriors → CubeCraft 起源史。
import { build as buildSim } from './lib.js';
import { buildSkyArena } from '../skyarena.js';

export const SCENE = 'origin';
const ARENA = buildSkyArena({});
export const CELLS = ARENA.CELLS;
export const START = [0.5, 1, 31.4];
export const START_YAW = 0.8;
export const MOBS = [];

export function plan(G, A, K) {
  const { me } = G;
  const t0 = A.t0;
  const tBridge = A.w('H01', '木板');
  const tSky = A.w('H02', 'SkyBlock');
  const tSwipe = A.w('H04', 'SwipeShot');
  const tCube = A.w('H08', 'CubeCraft');

  me.hold(t0, 'planks');
  me.look(t0, { yaw: 1.5, pitch: -0.20, w: 3.5, vmax: 1.8 });
  me.look(tBridge - 0.35, { yaw: 2.55, pitch: -0.65, w: 3.5, vmax: 1.8 });

  // 经典原版蹲姿后退搭桥：往北 (-z) 搭 4 块橡木板直通南次中岛 (z = 30..27，无缝衔接 z=26 岛沿)
  me.bridge(tBridge, [0, -1], 4, { block: 'planks' });

  // 搭桥上岛后，在南次中岛漫步环视远方中岛与 12 座外岛（配合历史时间轴卡片）
  K.walk(tSwipe - 1.5, [[0.5, 24.0], [-1.2, 22.0], [0.5, 20.0]], { pitch: -0.08 });
  me.look(tSwipe + 0.5, { yaw: -0.45, pitch: -0.06, w: 3.5, vmax: 1.6 });
  me.look(tCube - 0.6, { yaw: 0.32, pitch: -0.10, w: 3.5, vmax: 1.6 });
  me.look(A.t1 - 2.2, { yaw: 0.0, pitch: -0.12, w: 3.5, vmax: 1.6 });

  G.marks.bridgeStart = tBridge;
  G.marks.skyblock = tSky;
  G.marks.swipeshot = tSwipe;
  G.marks.cubecraft = tCube;
  G.marks.clear = A.t1 - 1.3;
}

export function build(Sim, dur, A) { return buildSim(Sim, { SCENE, CELLS, START, START_YAW, MOBS, plan }, dur, A); }
