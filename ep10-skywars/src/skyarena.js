// EP10 空岛战争 · 3D 浮空群岛竞技场《云海群岛》（纯数据模块，无 THREE 依赖，Node 单测与关卡模拟直接复用）。
// 坐标系：所有岛屿表面位于 y = 0（玩家站立面 y = 1）；往北 -z（yaw 0），往东 +x。
// 布局：
//   - 中央主岛神殿 (0, 0, 0)，半径 12，四角拱门 + 附魔祭坛 + 4 只 Tier 2 中岛宝箱 + 岩浆/水流瀑
//   - 4 座次中岛：南(0, 0, 22)、北(0, 0, -22)、东(22, 0, 0)、西(-22, 0, 0)，各半径 4.5
//   - 12 座主题外岛（半径 4.5，分布于 R = 35 圆环）：1 号岛 (0, 0, 35) 为我方出生岛，2 号岛 (18, 0, 30) 为右翼抢桥邻岛
import { makeMap, hash } from './levels/lib.js';

function addTree(M, x, y, z, leavesBlock = 'leaves', logBlock = 'log', h = 4) {
  for (let i = 0; i < h; i++) M.put(x, y + i, z, logBlock);
  const top = y + h;
  for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) {
    if (Math.abs(dx) === 2 && Math.abs(dz) === 2) continue;
    M.put(x + dx, top - 1, z + dz, leavesBlock);
    if (Math.abs(dx) <= 1 && Math.abs(dz) <= 1) M.put(x + dx, top, z + dz, leavesBlock);
  }
  M.put(x, top + 1, z, leavesBlock);
}

function addLampPost(M, x, y, z, glowBlock = 'lantern') {
  M.put(x, y, z, 'fence');
  M.put(x, y + 1, z, 'fence');
  M.put(x, y + 2, z, glowBlock);
}

// 构造一座带自然岩石尖底的浮空岛（顶面在 y = 0）
function addFloatingIsland(M, cx, cz, r, opts = {}) {
  const topBlock = opts.top || 'grass';
  const subBlock = opts.sub || 'dirt';
  const rockBlock = opts.rock || 'stone';
  const depth = opts.depth || Math.round(r * 1.45);
  const ri = Math.ceil(r);
  for (let dx = -ri; dx <= ri; dx++) for (let dz = -ri; dz <= ri; dz++) {
    const x = cx + dx, z = cz + dz;
    const d = Math.hypot(dx, dz);
    if (d > r + 0.15) continue;
    const n = hash(x * 1.3 + cx, z * 1.7 + cz);
    const localDepth = Math.max(1, Math.round(depth * Math.pow(Math.max(0, 1 - d / (r + 0.5)), 0.8) * (0.72 + n * 0.45)));
    for (let y = 0; y >= -localDepth; y--) {
      let b = rockBlock;
      if (y === 0) b = typeof topBlock === 'function' ? topBlock(x, z, d, n) : topBlock;
      else if (y === -1) b = subBlock;
      else if (y <= -localDepth + 1 && n > 0.65) b = 'cobble';
      else if (opts.vein && y < -2 && n < 0.08) b = opts.vein;
      M.put(x, y, z, b);
    }
  }
}

// 铺设一座方块桥（x0,z0 → x1,z1），y = 0（玩家站立面 y = 1）
export function addBridge(CELLS, x0, z0, x1, z1, y = 0, block = 'planks', width = 1) {
  const steps = Math.max(Math.abs(x1 - x0), Math.abs(z1 - z0));
  const placed = [];
  for (let i = 0; i <= steps; i++) {
    const u = steps === 0 ? 0 : i / steps;
    const bx = Math.round(x0 + (x1 - x0) * u);
    const bz = Math.round(z0 + (z1 - z0) * u);
    for (let w = 0; w < width; w++) {
      const ox = Math.abs(x1 - x0) >= Math.abs(z1 - z0) ? 0 : w;
      const oz = Math.abs(x1 - x0) >= Math.abs(z1 - z0) ? w : 0;
      const k = `${bx + ox},${y},${bz + oz}`;
      CELLS.set(k, block);
      placed.push([bx + ox, y, bz + oz]);
    }
  }
  return placed;
}

export function buildSkyArena(opts = {}) {
  const M = makeMap();
  const { CELLS } = M;

  // ================================================================ 1. 中央主岛神殿 (0, 0, 0)
  addFloatingIsland(M, 0, 0, 12.2, {
    top: (x, z, d) => {
      if (d < 3.4) return (Math.abs(x) + Math.abs(z)) % 2 === 0 ? 'quartz_gold' : 'quartz';
      if (Math.abs(x) <= 1 || Math.abs(z) <= 1) return (Math.abs(x) + Math.abs(z)) % 2 === 0 ? 'stone_bricks' : 'quartz';
      if (d > 10.6) return 'stone_bricks';
      if (d > 7.6 && d < 9.2) return 'prismarine';
      return (x + z) % 3 === 0 ? 'stone_bricks' : 'grass';
    },
    sub: 'stone_bricks',
    rock: 'stone',
    vein: 'magma',
    depth: 15,
  });

  // 中央附魔祭坛（抬高 1 格台座 + 附魔台 + 书架 + 四角发光信标柱）
  for (let x = -2; x <= 2; x++) for (let z = -2; z <= 2; z++) {
    if (Math.abs(x) === 2 && Math.abs(z) === 2) continue;
    M.put(x, 1, z, (Math.abs(x) <= 1 && Math.abs(z) <= 1) ? 'quartz_gold' : 'stone_bricks');
  }
  M.put(0, 2, 0, 'enchant');
  // 四角书架微装饰（不挡第一人称视线，离中心 2.8 格）
  for (const [bx, bz] of [[-2, -2], [2, -2], [-2, 2], [2, 2]]) {
    M.put(bx, 1, bz, 'bookshelf');
    M.put(bx, 2, bz, 'glow_gold');
  }

  // 四座宏伟拱门（北/南/东/西入口，通道宽 3 格、高 4 格，绝不卡视角）
  for (const [sx, sz, horiz] of [[0, 11, true], [0, -11, true], [11, 0, false], [-11, 0, false]]) {
    for (const s of [-2, 2]) {
      const px = horiz ? sx + s : sx, pz = horiz ? sz : sz + s;
      for (let y = 1; y <= 4; y++) M.put(px, y, pz, y === 4 ? 'quartz_gold' : 'quartz');
      M.put(px, 5, pz, 'glow_gold');
    }
    for (let s = -2; s <= 2; s++) {
      const px = horiz ? sx + s : sx, pz = horiz ? sz : sz + s;
      M.put(px, 5, pz, Math.abs(s) === 2 ? 'quartz_gold' : 'stone_bricks');
    }
    M.put(sx, 6, sz, 'beacon_core');
  }

  // 四角神殿高塔 + 熔岩/水流垂落云海
  for (const [tx, tz, fluid] of [[-8, -8, 'lava'], [8, -8, 'water'], [-8, 8, 'water'], [8, 8, 'lava']]) {
    for (let y = 1; y <= 6; y++) M.put(tx, y, tz, y % 3 === 0 ? 'quartz_gold' : 'stone_bricks');
    M.put(tx, 7, tz, fluid === 'lava' ? 'glow_gold' : 'glow_cyan');
    // 垂落云海的瀑布/岩浆瀑
    const fx = tx + Math.sign(tx) * 2, fz = tz + Math.sign(tz) * 2;
    for (let y = 0; y >= -14; y--) M.put(fx, y, fz, fluid);
  }

  // ================================================================ 2. 4 座次中岛 (N/S/E/W, R = 22)
  const SUB_ISLANDS = [
    { id: 'sub_s', x: 0, z: 22, accent: 'quartz_gold', chest: [2, 1, 22] },
    { id: 'sub_n', x: 0, z: -22, accent: 'prismarine', chest: [-2, 1, -22] },
    { id: 'sub_e', x: 22, z: 0, accent: 'quartz_gold', chest: [22, 1, -2] },
    { id: 'sub_w', x: -22, z: 0, accent: 'prismarine', chest: [-22, 1, 2] },
  ];
  for (const s of SUB_ISLANDS) {
    addFloatingIsland(M, s.x, s.z, 4.4, {
      top: (x, z, d) => (d < 1.8 ? s.accent : d > 3.6 ? 'stone_bricks' : 'grass'),
      sub: 'stone',
      rock: 'stone',
      depth: 7,
    });
    // 树与灯柱都偏到侧面，保留主通道路线畅通无遮挡
    const sideX = s.x === 0 ? -3 : s.x, sideZ = s.z === 0 ? 3 : s.z;
    addLampPost(M, sideX, 1, sideZ, 'lantern');
  }

  // ================================================================ 3. 12 座外岛（R = 35 圆环）
  // 0 号 = 我方出生岛 (0, 0, 35)；1 号 = 右翼邻岛 (18, 0, 30)
  const THEMES = [
    { top: 'grass', tree: 'leaves', log: 'log', lamp: 'lantern' },           // 0: 我方出生岛（橡树绿草）
    { top: 'grass', tree: 'cherry', log: 'log', lamp: 'glow_gold' },         // 1: 右侧樱花邻岛（虚空杀对手出处）
    { top: 'sandstone', tree: null, lamp: 'glow_gold', deco: 'obelisk' },    // 2: 沙漠方尖碑岛
    { top: 'snow', tree: 'leaves', log: 'log', lamp: 'glow_cyan' },          // 3: 雪原松林岛
    { top: 'grass', tree: 'cherry', log: 'log', lamp: 'lantern' },           // 4: 樱花亭岛
    { top: 'stone_bricks', tree: null, lamp: 'glow_purple', deco: 'tower' }, // 5: 暗石哨塔岛
    { top: 'grass', tree: 'leaves', log: 'log', lamp: 'lantern' },           // 6: 北向林地岛
    { top: 'sandstone', tree: null, lamp: 'glow_gold', deco: 'obelisk' },    // 7: 砂岩遗迹岛
    { top: 'snow', tree: 'leaves', log: 'log', lamp: 'glow_cyan' },          // 8: 冰霜针叶岛
    { top: 'grass', tree: 'cherry', log: 'log', lamp: 'lantern' },           // 9: 樱花园岛
    { top: 'stone_bricks', tree: null, lamp: 'glow_gold', deco: 'tower' },   // 10: 红漆灯楼岛
    { top: 'grass', tree: 'leaves', log: 'log', lamp: 'lantern' },           // 11: 左翼橡树岛
  ];

  const ISLANDS = [];
  for (let i = 0; i < 12; i++) {
    const ang = Math.PI / 2 - (i * Math.PI * 2) / 12; // i=0 -> (0, 35), i=1 -> (18, 30)
    const ix = i === 0 ? 0 : Math.round(Math.cos(ang) * 35);
    const iz = i === 0 ? 35 : Math.round(Math.sin(ang) * 35);
    const th = THEMES[i];
    addFloatingIsland(M, ix, iz, i === 0 ? 4.8 : 4.4, {
      top: th.top,
      sub: th.top === 'sandstone' ? 'sandstone' : th.top === 'snow' ? 'stone' : 'dirt',
      rock: 'stone',
      depth: 8,
    });
    // 岛上特色装饰放在外侧（背离中心方向），绝不挡住朝向中岛的视野（避雷 #20）
    const outX = ix === 0 ? -3 : ix + Math.round(Math.cos(ang) * 2.4);
    const outZ = ix === 0 ? iz + 2 : iz + Math.round(Math.sin(ang) * 2.4);
    if (th.tree) addTree(M, outX, 1, outZ, th.tree, th.log, 4);
    else if (th.deco === 'obelisk') {
      for (let y = 1; y <= 5; y++) M.put(outX, y, outZ, y === 5 ? 'glow_gold' : 'sandstone');
    } else if (th.deco === 'tower') {
      for (let y = 1; y <= 5; y++) M.put(outX, y, outZ, y === 5 ? th.lamp : 'red_lacquer');
    }
    const lx = ix === 0 ? 3 : ix - Math.round(Math.sin(ang) * 2.2);
    const lz = ix === 0 ? iz + 2 : iz + Math.round(Math.cos(ang) * 2.2);
    addLampPost(M, lx, 1, lz, th.lamp);
    ISLANDS.push({ id: i, x: ix, z: iz, ang });
  }

  // 宝箱清单（供场景渲染 3D 宝箱 & Refill 全图光柱）
  const HOME_CHESTS = [
    { pos: [-2, 1, 34], yaw: 0.4, tier: 1 },
    { pos: [2, 1, 34], yaw: -0.4, tier: 1 },
    { pos: [0, 1, 38], yaw: Math.PI, tier: 1 },
  ];
  const MID_CHESTS = [
    { pos: [0, 1, 6], yaw: 0, tier: 2 },
    { pos: [0, 1, -6], yaw: Math.PI, tier: 2 },
    { pos: [-6, 1, 0], yaw: Math.PI / 2, tier: 2 },
    { pos: [6, 1, 0], yaw: -Math.PI / 2, tier: 2 },
  ];
  const OTHER_CHESTS = [
    ...SUB_ISLANDS.map(s => ({ pos: s.chest, yaw: 0, tier: 1 })),
    ...ISLANDS.slice(1).map(is => ({ pos: [is.x, 1, is.z], yaw: 0, tier: 1 })),
  ];
  const CHESTS = [...HOME_CHESTS, ...MID_CHESTS, ...OTHER_CHESTS];

  // 可选预铺桥段（后半程关卡直接继承已搭好的桥）
  if (opts.homeToSubBridge) addBridge(CELLS, 0, 30, 0, 26, 0, 'planks', 1);
  if (opts.subToMidBridge) addBridge(CELLS, 0, 18, 0, 12, 0, 'planks', 1);
  if (opts.neighborBridge) addBridge(CELLS, 14, 28, 5, 23, 0, 'cobble', 1);
  if (opts.northMidBridge) addBridge(CELLS, 0, -12, 0, -18, 0, 'stone_bricks', 1);
  if (opts.eastMidBridge) addBridge(CELLS, 12, 0, 18, 0, 0, 'planks', 1);

  return {
    CELLS,
    CHESTS,
    HOME_CHESTS,
    MID_CHESTS,
    ISLANDS,
    SUB_ISLANDS,
    CAGE_POS: [0, 7, 35],
  };
}
