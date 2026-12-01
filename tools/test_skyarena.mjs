// EP10 空岛竞技场单元测试：验证 12 外岛、4 次中岛、中岛神殿、宝箱坐标与桥面连通性。
import assert from 'node:assert/strict';
import { buildSkyArena } from '../ep10-skywars/src/skyarena.js';

const A = buildSkyArena({ homeToSubBridge: true, subToMidBridge: true, neighborBridge: true });
assert.equal(A.ISLANDS.length, 12, 'Must have 12 outer islands');
assert.equal(A.SUB_ISLANDS.length, 4, 'Must have 4 sub-mid islands');
assert.equal(A.HOME_CHESTS.length, 3, 'Must have 3 starter chests on home island');
assert.equal(A.MID_CHESTS.length, 4, 'Must have 4 tier-2 chests on mid island');
assert.ok(A.CELLS.size > 8000, `Arena too small: ${A.CELLS.size} voxels`);

// 检查出生点 (0, 0, 35) 及从出生岛一路走到中岛 (0, 0, 0) 全程桥面连续可通行（y=0 有实体方块，y=1..2 净空）
for (let z = 35; z >= 4; z--) {
  assert.ok(A.CELLS.get(`0,0,${z}`), `Missing floor at (0,0,${z})`);
  if (z !== 6 && z !== 34) {
    assert.ok(!A.CELLS.get(`0,1,${z}`), `Blocked headroom y=1 at (0,1,${z})`);
    assert.ok(!A.CELLS.get(`0,2,${z}`), `Blocked headroom y=2 at (0,2,${z})`);
  }
}
// 检查中央附魔台存在
assert.equal(A.CELLS.get('0,2,0'), 'enchant', 'Central enchanting table missing');
// 检查所有宝箱下方均有支撑方块
for (const c of A.CHESTS) {
  const [x, y, z] = c.pos;
  assert.ok(A.CELLS.get(`${x},${y - 1},${z}`), `Floating chest at ${c.pos}`);
}
console.log(`test_skyarena PASS: ${A.CELLS.size} voxels, 12 outer islands, 4 sub-mid, ${A.CHESTS.length} chests, continuous path OK`);
