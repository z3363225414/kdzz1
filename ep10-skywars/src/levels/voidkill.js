// EP10 第 4 场 voidkill：右翼邻岛玩家同步搭桥抢岛 → 急停切雪球两发命中将其击落虚空，零换血拿下首杀！
import { build as buildSim } from './lib.js';
import { buildSkyArena } from '../skyarena.js';

export const SCENE = 'voidkill';
const ARENA = buildSkyArena({ homeToSubBridge: true, neighborBridge: true });
export const CELLS = ARENA.CELLS;
export const START = [0.5, 1, 22.6];
export const START_YAW = 0.2;
export const MOBS = [
  { id: 'rival1', kind: 'player', poseAs: 'player', name: '蓝队玩家', hp: 20, pos: [14.0, 1, 27.8], yaw: -1.1, armor: 'iron', team: 'blue', item: 'planks' },
];

export function plan(G, A, K) {
  const { me, rival1 } = G;
  const t0 = A.t0;
  const tAlert = A.w('V01', '右侧');
  const tSnow = A.w('V02', '雪球');
  const tThrow1 = A.w('V04', '雪球');
  const tThrow2 = A.w('V05', '两发');
  const tHit1 = tThrow1 + 0.36;
  const tHit2 = tThrow2 + 0.34;

  me.hold(t0, 'planks');
  me.look(t0, { yaw: 0.25, pitch: -0.10, w: 4, vmax: 1.8 });

  // 对手从右侧邻岛沿窄圆石桥冲向次中岛
  rival1.goto(t0 + 0.4, [[11.0, 26.2], [7.8, 24.6]], 'walk', { look: { path: -0.05, w: 4, vmax: 2.0 } });

  // 我方立刻停步向右转头锁定对手，切换雪球
  K.walk(tAlert - 0.2, [[2.2, 23.0]], { pitch: -0.06 });
  me.look(tAlert, { at: rival1, w: 4.5, vmax: 2.2 });
  me.hold(tSnow, 'snowball');

  // 第一发雪球命中：造成真实击退摇晃（0 伤害但大幅击退）
  me.swing(tThrow1 - 0.04, 'use');
  rival1.hurtBy(tHit1, me, { power: 5.2, up: 4.0 });

  // 第二发致命雪球：直接把对手从一格宽的窄桥掀落虚空！
  me.swing(tThrow2 - 0.04, 'use');
  rival1.hurtBy(tHit2, me, { power: 13.5, up: 6.2 });
  rival1.die(tHit2 + 1.45);
  G.hits.push([tHit2, 'me', 'rival1', 20]);

  // 拿下首杀后，切回木板步向北沿准备上中岛
  me.hold(A.w('V06', '搭桥'), 'planks');
  K.walk(A.w('V06', '搭桥') + 0.3, [[0.5, 19.6]], { pitch: -0.10 });
  me.look(A.w('V06', '搭桥') + 0.5, { yaw: 0, pitch: -0.10, w: 3.5, vmax: 1.8 });

  G.marks.throw1 = tThrow1;
  G.marks.hit1 = tHit1;
  G.marks.throw2 = tThrow2;
  G.marks.hit2 = tHit2;
  G.marks.kill1 = tHit2 + 1.1;
  G.marks.clear = A.t1 - 1.3;
}

export function build(Sim, dur, A) { return buildSim(Sim, { SCENE, CELLS, START, START_YAW, MOBS, plan }, dur, A); }
