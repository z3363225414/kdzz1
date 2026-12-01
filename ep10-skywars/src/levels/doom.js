// EP10 第 9 场 doom：7 分 30 秒末日突袭（Doom）末影龙降临俯冲吐息掀翻石桥 → 龙息火海中贴身绝杀最后强敌 → 金色烟花 VICTORY #1！
import { build as buildSim } from './lib.js';
import { buildSkyArena } from '../skyarena.js';

export const SCENE = 'doom';
const ARENA = buildSkyArena({ homeToSubBridge: true, subToMidBridge: true, northMidBridge: true, eastMidBridge: true });
export const CELLS = ARENA.CELLS;
export const START = [4.2, 1, -4.5];
export const START_YAW = 0.5;
export const MOBS = [
  { id: 'finalist', kind: 'player', poseAs: 'player', name: '决赛圈冠军', hp: 32, pos: [-2.8, 1, -7.8], yaw: -2.2, armor: 'diamond', team: 'yellow', item: 'sword_diamond' },
];

export function plan(G, A, K) {
  const { me, finalist } = G;
  const t0 = A.t0;
  const tDoom = A.w('B01', 'Doom');
  const tSwoop = A.w('B03', '掠过');
  const tBreath = A.w('B03', '崩塌');
  const tClash = A.w('B05', '贴身');

  me.hold(t0, 'sword_diamond');
  // 仰头目击天空骤暗、末影龙呼啸俯冲掠过神殿并喷吐紫色龙息炸碎北桥！
  me.look(t0, { yaw: 0.45, pitch: 0.22, w: 3.5, vmax: 1.6 });
  K.walk(tDoom + 0.8, [[3.2, -5.2]], { pitch: 0.24 });
  me.look(tSwoop - 0.4, { yaw: 0.15, pitch: 0.30, w: 3.8, vmax: 1.8 });
  me.look(tBreath + 0.8, { at: finalist, w: 4.5, vmax: 2.0 });

  // 最终强敌顶着龙息冲向中岛广场，与我方爆发终局死斗，最后一记蓄力横扫轰落云海！
  finalist.goto(tBreath + 0.4, [[-0.8, -5.6]], 'walk', { look: { path: -0.05, w: 4, vmax: 2.0 } });
  const tk = K.fight('finalist', tClash - 0.2, [0.42, 0.98, 1.55, 2.15], [0.72, 1.32], {
    dmg: [7, 8, 8, 18],
    dist: 1.85,
    myDist: 2.2,
    lead: 1.5,
    power: 11.5,
    up: 7.4,
  });

  // 胜利瞬间抬头望向冲天烟花
  me.look(tk + 1.0, { yaw: 0.0, pitch: 0.26, w: 3.2, vmax: 1.5 });

  G.marks.doom = tDoom;
  G.marks.swoop = tSwoop;
  G.marks.breath = tBreath;
  G.marks.victory = tk;
  G.marks.firework = A.w('B06', '烟花');
  G.marks.clear = A.t1 - 1.2;
}

export function build(Sim, dur, A) { return buildSim(Sim, { SCENE, CELLS, START, START_YAW, MOBS, plan }, dur, A); }
