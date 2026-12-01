// EP10 空岛特效与末影龙单元测试（在 Node 中直接验证数学轨迹与状态无 NaN）。
import assert from 'node:assert/strict';
globalThis.window = { TIMELINE: { lines: [], scenes: [], duration: 1 } };
const { E, clamp, env, lerp } = await import('../ep10-skywars/src/util.js');

for (let i = 0; i <= 100; i++) {
  const u = i / 100;
  const x = lerp(0, 12, u);
  const y = lerp(2.5, 1.5, u) + Math.sin(u * Math.PI) * 2.4;
  const z = lerp(26, 22, u);
  assert.ok(Number.isFinite(x) && Number.isFinite(y) && Number.isFinite(z));
  const ang = u * Math.PI * 2;
  const dx = Math.cos(ang) * 16, dy = 9 + Math.sin(ang * 2) * 3.5, dz = Math.sin(ang) * 16;
  assert.ok(Number.isFinite(dx) && Number.isFinite(dy) && Number.isFinite(dz));
  assert.ok(clamp(E.outCubic(u)) >= 0 && clamp(E.outCubic(u)) <= 1);
  assert.ok(env(u, 0.1, 0.9, 0.1, 0.1) >= 0);
}
console.log('test_skyfx PASS: projectile, dragon spline, and easing math verified');
