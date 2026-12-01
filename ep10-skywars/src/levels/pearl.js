// EP10 第 8 场 pearl：与决赛圈强敌在北沿对拼被击飞出岛沿 → 切末影珍珠回头精准甩回中岛高台瞬移自救 → 咬金苹果反压！
import { build as buildSim } from './lib.js';
import { buildSkyArena } from '../skyarena.js';

export const SCENE = 'pearl';
const ARENA = buildSkyArena({ homeToSubBridge: true, subToMidBridge: true, northMidBridge: true, eastMidBridge: true });
export const CELLS = ARENA.CELLS;
export const START = [0.5, 1, -6.5];
export const START_YAW = 0;
export const MOBS = [
  { id: 'finalist', kind: 'player', poseAs: 'player', name: '决赛圈冠军', hp: 30, pos: [0.5, 1, -13.5], yaw: Math.PI, armor: 'diamond', team: 'yellow', item: 'sword_diamond' },
];

export function plan(G, A, K) {
  const { me, finalist } = G;
  const t0 = A.t0;
  const tKnock = A.w('P02', '打飞');
  const tThrow = A.w('P03', '甩出去');
  const tTp = A.w('P05', '瞬移');
  const tApple = A.w('P05', '金苹果');

  me.hold(t0, 'sword_diamond');
  // 对手沿北桥压进中岛北门，与我方正面撞刀
  finalist.goto(t0 + 0.3, [[0.5, -8.5]], 'sprint', { look: { path: -0.05, w: 4, vmax: 2.0 } });
  me.look(t0 + 0.2, { at: finalist, w: 4.5, vmax: 2.0 });
  K.walk(t0 + 0.6, [[1.8, -8.8]], { pitch: -0.06 });

  // 正面撞刀后被击退剑轰飞！
  me.swing(tKnock - 0.35, 'attack');
  finalist.swing(tKnock - 0.05, 'attack');
  me.hurtBy(tKnock, finalist, { power: 8.5, up: 6.2 });
  G.hits.push([tKnock, 'finalist', 'me', 6]);

  // 空中惊险切末影珍珠甩向中岛高台 (4.5, 1, -3.5) → 瞬移拉回安全区！
  me.hold(tThrow - 0.45, 'ender_pearl');
  me.swing(tThrow, 'use');
  me.teleport(tTp, [4.5, 1, -3.5], -0.45);
  G.hits.push([tTp, 'finalist', 'me', 2]); // 珍珠落地少量伤害（facts #19）

  // 落地切金苹果回血稳住，再切回钻石剑反压对手
  me.hold(tApple - 0.15, 'apple_gold');
  me.swing(tApple + 0.15, 'use');
  me.hold(tApple + 1.5, 'sword_diamond');
  K.walk(tApple + 1.8, [[3.6, -5.2]], { pitch: -0.08 });
  me.look(tApple + 1.6, { at: finalist, w: 4.2, vmax: 2.0 });

  G.marks.knock = tKnock;
  G.marks.pearlThrow = tThrow;
  G.marks.pearlTp = tTp;
  G.marks.apple = tApple;
  G.marks.clear = A.t1 - 1.3;
  // 空中击退回望丢珍珠与瞬移这一段由 skywars.js 接管惊险滞空视角，避免模拟边缘落地误判
  G.offcam = [[tKnock - 0.05, tTp + 0.25]];
}

export function build(Sim, dur, A) { return buildSim(Sim, { SCENE, CELLS, START, START_YAW, MOBS, plan }, dur, A); }
