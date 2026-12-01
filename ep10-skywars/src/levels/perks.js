// EP10 第 6 场 perks：刚打残血，第三人冲上来劝架收残血 → 触发 Bulldozer（力量）与 Juggernaut（回血）反身三刀瞬秒！
import { build as buildSim } from './lib.js';
import { buildSkyArena } from '../skyarena.js';

export const SCENE = 'perks';
const ARENA = buildSkyArena({ homeToSubBridge: true, subToMidBridge: true, northMidBridge: true, eastMidBridge: true });
export const CELLS = ARENA.CELLS;
export const START = [4.8, 1, 2.2];
export const START_YAW = 1.35;
export const MOBS = [
  { id: 'cleaner', kind: 'player', poseAs: 'player', name: '紫队收割者', hp: 26, pos: [-7.5, 1, 4.2], yaw: -1.4, armor: 'iron', team: 'purple', item: 'sword_diamond' },
];

export function plan(G, A, K) {
  const { me, cleaner } = G;
  const t0 = A.t0;
  const tPerk = A.w('K03', 'Perks');
  const tBull = A.w('K04', 'Bulldozer');
  const tJug = A.w('K05', 'Juggernaut');
  const tSlash = A.w('K06', '三刀');

  me.hold(t0, 'sword_diamond');
  // 模拟残血起手（初始先扣 10 点，触发 Juggernaut 后回血）
  G.hits.push([t0 - 0.1, 'cleaner', 'me', 10]);

  // 劝架者从西侧提剑高速冲来
  cleaner.goto(t0 + 0.5, [[-3.5, 5.2], [1.2, 5.0]], 'sprint', { look: { path: -0.05, w: 4, vmax: 2.0 } });
  K.walk(t0 + 0.6, [[3.8, 4.6]], { pitch: -0.08 });
  me.look(t0 + 0.8, { at: cleaner, w: 4.2, vmax: 2.0 });

  // 借 Bulldozer 力量加成三刀暴击反杀劝架者！
  const tk = K.fight('cleaner', tSlash - 0.35, [0.40, 0.95, 1.50], [0.68], {
    dmg: [15, 16, 18],
    dist: 1.9,
    myDist: 2.2,
    lead: 1.4,
    power: 7.5,
    up: 5.5,
  });

  // 击杀后在神殿广场巡视，配合 2015.6.14 Hypixel SkyWars 历史卡片
  K.walk(tk + 1.4, [[2.5, 5.5], [-2.5, 5.0]], { pitch: -0.08 });
  me.look(A.w('K07', 'Hypixel'), { yaw: -0.25, pitch: -0.14, w: 3.2, vmax: 1.5 });

  G.marks.perkOn = tPerk;
  G.marks.bulldozer = tBull;
  G.marks.juggernaut = tJug;
  G.marks.kill3 = tk;
  G.marks.hypixel = A.w('K07', 'Hypixel');
  G.marks.clear = A.t1 - 1.3;
}

export function build(Sim, dur, A) { return buildSim(Sim, { SCENE, CELLS, START, START_YAW, MOBS, plan }, dur, A); }
