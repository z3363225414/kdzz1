// EP10 第 5 场 midrush：冲上巨型浮空中岛神殿 → 开 Tier 2 中岛宝箱拿附魔钻石剑与金苹果 → 与强敌正面刀剑对拼胜出。
import { build as buildSim } from './lib.js';
import { buildSkyArena } from '../skyarena.js';

export const SCENE = 'midrush';
const ARENA = buildSkyArena({ homeToSubBridge: true, subToMidBridge: true, northMidBridge: true });
export const CELLS = ARENA.CELLS;
export const START = [0.5, 1, 16.5];
export const START_YAW = 0;
export const MOBS = [
  { id: 'mid_foe', kind: 'player', poseAs: 'player', name: '红队强敌', hp: 26, pos: [6.2, 1, -5.2], yaw: Math.PI, armor: 'iron', team: 'red', item: 'sword_iron' },
];

export function plan(G, A, K) {
  const { me, mid_foe } = G;
  const t0 = A.t0;
  const tChest = A.w('M03', '二级');
  const tDuel = A.w('M05', '迎战');

  me.hold(t0, 'sword_iron');
  // 沿石桥穿过南拱门冲上中岛，停在南侧中岛宝箱 (0, 1, 6) 旁
  K.walk(t0 + 0.2, [[0.5, 11.5], [1.4, 7.2]], { gait: 'sprint', pitch: -0.10 });
  me.look(tChest - 0.5, { yaw: 0.65, pitch: -0.35, w: 4.5, vmax: 2.0 });
  me.swing(tChest - 0.05, 'use');
  // 拿到二级附魔钻石剑！
  me.hold(tChest + 0.7, 'sword_diamond');

  // 绕到东侧广场正面迎击同样抢上中岛的红队强敌（真实双向攻防、掉血击退，S7）
  K.walk(tChest + 1.6, [[4.6, 4.8], [5.2, 1.5]], { pitch: -0.06 });
  mid_foe.goto(tDuel - 3.6, [[5.4, -1.8]], 'walk', { look: { path: -0.05, w: 4, vmax: 2.0 } });

  const tk = K.fight('mid_foe', tDuel, [0.45, 1.15, 1.85, 2.55], [0.80, 1.50], {
    dmg: [6, 7, 6, 7],
    dist: 1.9,
    myDist: 2.25,
    lead: 1.3,
    power: 5.8,
    up: 4.2,
  });

  // 赢下中岛首战后转向中央附魔神殿，顺势讲 Normal / Insane 双模式
  me.look(tk + 1.0, { yaw: 0.4, pitch: -0.12, w: 3.5, vmax: 1.6 });

  G.marks.midChest = tChest;
  G.marks.duelStart = tDuel;
  G.marks.kill2 = tk;
  G.marks.clear = A.t1 - 1.3;
}

export function build(Sim, dur, A) { return buildSim(Sim, { SCENE, CELLS, START, START_YAW, MOBS, plan }, dur, A); }
