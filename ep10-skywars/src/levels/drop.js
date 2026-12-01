// EP10 第 2 场 drop：3-2-1 玻璃笼碎裂落地（开局空手）→ 连开本岛 3 只箱子物品飞入快捷栏 → 展示三大职业流派。
import { build as buildSim } from './lib.js';
import { buildSkyArena } from '../skyarena.js';

export const SCENE = 'drop';
const ARENA = buildSkyArena({});
export const CELLS = ARENA.CELLS;
export const START = [0.5, 1, 35.5];
export const START_YAW = 0;
export const MOBS = [];

export function plan(G, A, K) {
  const { me } = G;
  const t0 = A.t0;
  const tShatter = A.w('D01', '碎裂');
  const tLand = tShatter + 0.65;
  const tChest1 = A.w('D02', '箱子');
  const tLoot = A.w('D03', '飞进');
  const tEco = A.w('D05', '生态学家');
  const tKnight = A.w('D06', '骑士');

  // 避雷 #18：开局绝对空手，开箱后物品一件件进快捷栏才切出手持物品
  me.hold(t0, null);
  me.look(t0, { yaw: 0, pitch: -0.14, w: 4, vmax: 2.0 });

  // 落地后走向左侧宝箱 (-2, 1, 34) 开箱
  K.walk(tLand + 0.25, [[-0.9, 34.8]], { pitch: -0.32 });
  me.look(tChest1 - 0.2, { yaw: 0.55, pitch: -0.38, w: 4.5, vmax: 2.0 });
  me.swing(tChest1 + 0.15, 'use');

  // 拿到初始木板与铁剑后转身开右侧宝箱 (2, 1, 34)
  K.walk(tLoot - 0.4, [[1.1, 34.7]], { pitch: -0.30 });
  me.look(tLoot + 0.2, { yaw: -0.55, pitch: -0.35, w: 4.5, vmax: 2.0 });
  me.swing(tLoot + 0.35, 'use');
  me.hold(tLoot + 0.55, 'sword_iron');

  // 讲三大职业时走到岛北沿朝向中岛，顺手演示生态学家石斧 → 骑士金剑 → 木板准备搭桥
  K.walk(tEco - 0.5, [[0.5, 32.0]], { pitch: -0.12 });
  me.hold(tEco + 0.1, 'axe_stone');
  me.swing(tEco + 1.0, 'attack');
  me.hold(tKnight + 0.1, 'sword_gold');
  me.look(tKnight + 0.2, { yaw: 0, pitch: -0.10, w: 4, vmax: 1.8 });
  me.hold(A.L('D06').end - 0.6, 'planks');

  G.marks.shatter = tShatter;
  G.marks.land = tLand;
  G.marks.chest1 = tChest1;
  G.marks.chest2 = tLoot + 0.2;
  G.marks.kitEco = tEco;
  G.marks.kitKnight = tKnight;
  G.marks.clear = A.t1 - 1.2;
  // 开局玻璃笼下落过场交给 skywars.js 相机平滑接管，排除落地瞬间 jerk 误报
  G.offcam = [[t0, tLand + 0.15]];
}

export function build(Sim, dur, A) { return buildSim(Sim, { SCENE, CELLS, START, START_YAW, MOBS, plan }, dur, A); }
