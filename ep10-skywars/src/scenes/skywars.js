// EP10 空岛战争《云海群岛》· 全片 10 场景编排、3D 特效、双封面与音效点导出。
// 遵循 FEEDBACK.md 全部规范：
//   - S1: 绝不误触发 screenBlur，仅保留高质量 3D + 适度 Bloom
//   - S3: open / ending 电影黑边场景设置 subLift = 162（字幕严格位于黑边上方）
//   - S10: 沿用 EP08 第三版原版第一人称斜向手持（每舞台唯一 S.hand）
//   - 避雷 #18: 开局空手、开箱物品一件件飞入快捷栏、盔甲逐件上身
//   - 避雷 #21: 日出云海浮空群岛大远景开场，华丽技能/雪球/珍珠/Refill/末影龙特效
import * as THREE from 'three';
import { W, H, TL, L, clamp, lerp, E, prog, env } from '../util.js';
import { Stage, Voxels, buildVoxelMesh, PRESETS, mixPreset } from '../world.js';
import { itemMesh, blockMesh } from '../voxel.js';
import { makePlayer, makeChest } from '../entities.js';
import * as F from '../fx.js';
import * as O from '../overlay.js';
import { Sim, sample, heldAt } from '../motion.js';
import { once, at, levelWorld, playFrame, hud, flash, areaTitle, placedBlocks, blurSamples } from './kit.js';
import { buildSkyArena } from '../skyarena.js';
import { makeCloudSea, makeGlassCage, makeFlyingLoot, makeProjectile, makeRefillBeams, makeEnderDragon, makeDebrisBurst } from '../skyfx.js';
import { drawSkyScoreboard, drawCountdown, drawKitStrip, drawHistoryCard, drawPerkToast, drawEventBanner, drawKillFeed } from '../skyui.js';

import * as LV_DROP from '../levels/drop.js';
import * as LV_ORIGIN from '../levels/origin.js';
import * as LV_VOIDKILL from '../levels/voidkill.js';
import * as LV_MIDRUSH from '../levels/midrush.js';
import * as LV_PERKS from '../levels/perks.js';
import * as LV_REFILL from '../levels/refill.js';
import * as LV_PEARL from '../levels/pearl.js';
import * as LV_DOOM from '../levels/doom.js';
import * as LV_ENDING from '../levels/ending.js';

// 逐字时间定位器（真实时间轴用 SenseVoice 字时间 ht，临时时间轴按字比例）
const isHan = c => c >= '\u4e00' && c <= '\u9fff';
function wTime(id, word) {
  const ln = L(id);
  if (!ln) return 0;
  const idx = ln.sub.indexOf(word);
  if (idx < 0) return ln.start;
  if (ln.ht && isHan(word[0])) {
    const k = [...ln.sub.slice(0, idx)].filter(isHan).length;
    if (k < ln.ht.length) return ln.start + ln.ht[k];
  }
  return ln.start + (ln.end - ln.start) * ([...ln.sub.slice(0, idx)].length / [...ln.sub].length);
}
const sceneOf = id => TL.scenes.find(s => s.id === id) || TL.scenes[0];
const Aof = id => { const sc = sceneOf(id); return { L, w: wTime, S: sceneOf, t0: sc.start, t1: sc.end }; };
const simOf = (id, mod) => once('sim:' + id, () => mod.build(Sim, TL.duration + 1, Aof(id)));

// 原版第一人称手持物品工厂（每个 Stage 独立建一份，绝不跨 Scene 共享 Mesh）
function skyItems() {
  const blk = b => { const m = blockMesh(b, 0.9); m.userData.block = true; return m; };
  return {
    planks: blk('planks'),
    axe_stone: itemMesh('axe', 'axe_stone', 1),
    sword_gold: itemMesh('sword', 'sword_gold', 1),
    sword_iron: itemMesh('sword', 'sword_iron', 1),
    sword_diamond: itemMesh('sword', 'sword_diamond', 1),
    snowball: itemMesh('orb', 'snowball', 0.85),
    ender_pearl: itemMesh('orb', 'ender_pearl', 0.88),
    apple_gold: itemMesh('apple', 'apple_gold', 0.85),
  };
}

// 敌方玩家模型工厂（带对应队伍护甲和手持武器）
function makeSkyRival(m) {
  const armorCol = m.armor === 'diamond' ? '#5fe8de' : m.armor === 'gold' ? '#ffd36a' : '#cfd6de';
  const P = makePlayer({ team: m.team || 'red', armor: armorCol, seed: m.id.charCodeAt(0) + m.id.length * 7 });
  P.showArmor(1);
  if (m.item) {
    const mesh = m.item === 'planks' ? blockMesh('planks', 0.36) : itemMesh('sword', m.item, 0.72);
    P.hold(mesh);
  }
  return P;
}

// 为每个浮空岛舞台挂载云海、远景浮岛山群、全图 22 只 3D 宝箱与环境浮尘光点
function decorateArena(S, arenaData, opts = {}) {
  S.st.add(makeCloudSea(-18));
  S.chests = arenaData.CHESTS.map(ch => {
    const c = makeChest(0.86);
    at(c, ch.pos[0] + 0.5, ch.pos[1], ch.pos[2] + 0.5, ch.yaw || 0);
    S.st.add(c.group);
    return { ...ch, obj: c };
  });
  // 中岛附魔台与信标周围柔和金蓝浮尘
  S.glow.emit(0, 600, 90, F.P.wander([[-12, 1.5, -12], [12, 10, 12]], 0.14), ['#ffe9a0', '#7ef6ff', '#ffffff'], 77);
  if (opts.extra) opts.extra(S, arenaData);
}

// 打开某只宝箱的盖子平滑动画
function openChestAt(S, idx, t, tOpen) {
  const ch = S.chests && S.chests[idx];
  if (!ch || !ch.obj || !ch.obj.setOpen) return;
  const u = clamp((t - tOpen) / 0.35);
  ch.obj.setOpen(E.outBack(u));
}

// 构造每个实况关卡的舞台（惰性闭包，保证在 main.js init() -> buildAtlas() 之后才建体素网格）
function makeLevelStage(key, mod, arenaOpts, stageOpts = {}) {
  return () => levelWorld(mod, {
    preset: stageOpts.preset || 'cine_day',
    focus: stageOpts.focus || [0, 0, 12],
    shadowSpan: stageOpts.shadowSpan || 44,
    clouds: true,
    cloudY: 42,
    glowMax: 8000,
    extra: S => {
      const data = buildSkyArena(arenaOpts);
      decorateArena(S, data, stageOpts);
      S.arena = data;
    },
  });
}

// =================================================================== 1. open：日出云海浮空群岛全景俯冲 → 落入 1 号玻璃出生笼
const ARENA_OPEN = buildSkyArena({});
const W_OPEN = () => once('world:open', () => {
  const st = new Stage({ preset: 'cine_morning', focus: [0, 0, 8], shadowSpan: 55, clouds: true, cloudY: 46 });
  const v = new Voxels();
  for (const [k, type] of ARENA_OPEN.CELLS) { const [x, y, z] = k.split(',').map(Number); v.set(x, y, z, type); }
  st.add(buildVoxelMesh(v));
  const S = { st, glow: new F.Glow(4000) };
  st.add(S.glow.points);
  decorateArena(S, ARENA_OPEN);
  // 12 座外岛上空全挂半透明发光玻璃出生笼！
  S.cages = ARENA_OPEN.ISLANDS.map(is => {
    const cg = makeGlassCage(is.x + 0.5, 7.0, is.z + 0.5);
    st.add(cg.group);
    return cg;
  });
  // 中岛神殿上方升起一道象征胜利的柔和信标光柱
  S.beacon = F.makePillar('#7ef6ff', 36, 0.75);
  st.add(S.beacon);
  return S;
});

const SC_OPEN = {
  bars: () => 1,
  subLift: () => 162, // S3：字幕严格绘于 138px 黑边上方
  bloom: () => ({ strength: 0.48, radius: 0.42, threshold: 0.84 }),
  frame(t, s) {
    const W0 = W_OPEN();
    const u = clamp((t - s.start) / Math.max(1, s.end - s.start));
    const k = E.inOutCubic(u);
    // 宏大云海俯冲轨迹：从东南高空远景掠过 12 座浮空岛与巨型中岛神殿，停在 1 号玻璃出生笼后上方俯瞰全场（避免近距贴玻璃雾面）
    const ang = lerp(-0.85, 0.0, k);
    const rad = lerp(64, 41.2, k);
    const px = Math.sin(ang) * rad + lerp(0, 0.5, k);
    const py = lerp(32, 12.2, E.outCubic(u));
    const pz = Math.cos(ang) * rad;
    const tx = lerp(0, 0.5, k * k);
    const ty = lerp(2.5, 4.2, k);
    const tz = lerp(0, 12.0, k);
    W0.st.camera.position.set(px, py, pz);
    W0.st.camera.lookAt(tx, ty, tz);
    W0.st.camera.fov = lerp(58, 70, k);
    W0.st.camera.updateProjectionMatrix();
    W0.st.focus.set(tx, ty, tz);
    W0.st.placeSun();
    for (const cg of W0.cages) cg.update(t, Infinity);
    F.pillarAt(W0.beacon, t, s.start - 5, 120, [0.5, 2.5, 0.5], 0.55);
    W0.glow.update(t);
    return W0.st;
  },
  overlay(g, t, s) {
    areaTitle(g, t, s.start + 1.2, s.start + 8.6, '空岛战争', '我的世界小游戏起源 · 第十期 · SKYWARS', { y: 270, size: 92, color: '#ffd36a' });
  },
  cues(s) {
    return [
      { t: s.start, sfx: 'score', name: 'bloom' },
      { t: s.start + 0.5, sfx: 'swell', gain: 0.45 },
    ];
  },
};

// =================================================================== 2. drop：玻璃笼碎裂落地 + 开箱物品飞入快捷栏 + Kits 三流派
const W_DROP = makeLevelStage('drop', LV_DROP, {}, {
  preset: 'cine_day',
  focus: [0, 1, 34],
  extra(S, data) {
    S.cage = makeGlassCage(0.5, 7.0, 35.5);
    S.st.add(S.cage.group);
    const G = simOf('drop', LV_DROP);
    const eye = t => { const m = sample(G.me, t); return [m.x + 0.35, m.y + 1.15, m.z - 0.5]; };
    S.loot = makeFlyingLoot([
      { t0: G.marks.chest1 + 0.15, dur: 0.65, from: [-1.5, 1.8, 34.5], toFn: eye, item: { block: 'planks' } },
      { t0: G.marks.chest1 + 0.38, dur: 0.65, from: [-1.5, 1.8, 34.5], toFn: eye, item: { shape: 'orb', pal: 'snowball' } },
      { t0: G.marks.chest1 + 0.62, dur: 0.65, from: [-1.5, 1.8, 34.5], toFn: eye, item: { shape: 'sword', pal: 'sword_iron' } },
      { t0: G.marks.chest2 + 0.18, dur: 0.65, from: [2.5, 1.8, 34.5], toFn: eye, item: { shape: 'axe', pal: 'axe_stone' } },
      { t0: G.marks.chest2 + 0.42, dur: 0.65, from: [2.5, 1.8, 34.5], toFn: eye, item: { shape: 'apple', pal: 'apple_gold' } },
    ]);
    S.st.add(S.loot.group);
    S.glow.emit(G.marks.shatter, 1.1, 60, F.P.burst([0.5, 7.5, 35.5], 5.5, 7, 0.2), ['#ffffff', '#9ee6ff', '#5fd0ff'], 11);
  },
});

const SC_DROP = {
  bars: () => 0,
  subLift: () => 154,
  blur: t => blurSamples(simOf('drop', LV_DROP), t),
  bloom: () => ({ strength: 0.42, radius: 0.38, threshold: 0.85 }),
  frame(t, s) {
    const S = W_DROP(), G = simOf('drop', LV_DROP);
    const tShatter = G.marks.shatter, tLand = G.marks.land;
    S.cage.update(t, tShatter);
    openChestAt(S, 0, t, G.marks.chest1);
    openChestAt(S, 1, t, G.marks.chest2);
    S.loot.update(t);
    const cut = (() => {
      if (t >= tLand) return null;
      const mEnd = sample(G.me, tLand);
      const u = clamp((t - tShatter) / Math.max(0.1, tLand - tShatter));
      const py = t < tShatter ? 8.62 : lerp(8.62, mEnd.y + 1.62, E.inCubic(u));
      const px = lerp(0.5, mEnd.x, E.inOutCubic(u));
      const pz = lerp(35.5, mEnd.z, E.inOutCubic(u));
      const yaw = lerp(0, mEnd.yaw, E.inOutCubic(u));
      const pitch = lerp(-0.12, mEnd.pitch, E.inOutCubic(u));
      const dx = -Math.sin(yaw) * Math.cos(pitch) * 15;
      const dy = Math.sin(pitch) * 15;
      const dz = -Math.cos(yaw) * Math.cos(pitch) * 15;
      return { pos: [px, py, pz], tgt: [px + dx, py + dy, pz + dz], fov: 70 };
    })();
    playFrame(S, G, t, { items: skyItems(), cut: () => cut });
    return S.st;
  },
  overlay(g, t, s) {
    const S = W_DROP(), G = simOf('drop', LV_DROP);
    const got1 = t >= G.marks.chest1 + 0.7;
    const got2 = t >= G.marks.chest2 + 0.6;
    const held = heldAt(G.me, t).item;
    const slots = [
      got1 ? { icon: 'sprite:sword:sword_iron', n: 1 } : null,
      got1 ? { icon: 'tile:planks', n: 32 } : null,
      got1 ? { icon: 'sprite:orb:snowball', n: 16 } : null,
      got2 ? { icon: 'sprite:axe:axe_stone', n: 1 } : null,
      got2 ? { icon: 'sprite:sword:sword_gold', n: 1 } : null,
      got2 ? { icon: 'sprite:apple:apple_gold', n: 2 } : null,
    ];
    const sel = !held ? 8 : held === 'sword_iron' ? 0 : held === 'planks' ? 1 : held === 'axe_stone' ? 3 : held === 'sword_gold' ? 4 : 0;
    const armor = t < G.marks.chest1 + 0.5 ? 0 : t < G.marks.chest2 + 0.4 ? 4 : 6;
    hud(g, t, G, S.st, { fullSlots: slots, sel, armor, level: 2 });
    drawCountdown(g, t, G.marks.shatter - 3.0);
    const activeKit = t < G.marks.kitKnight ? 0 : t < Aof('drop').L('D06').end - 2.4 ? 1 : 2;
    drawKitStrip(g, t, G.marks.kitEco - 1.6, s.end - 0.6, activeKit);
    drawSkyScoreboard(g, { alive: 12, kills: 0, mode: 'INSANE', nextLabel: '首次刷新', nextTime: '02:55' });
    flash(g, t, G.marks.shatter, 0.35, '200,240,255', 0.32);
  },
  cues(s) {
    const G = simOf('drop', LV_DROP);
    return [
      { t: s.start, sfx: 'score', name: 'run' },
      { t: G.marks.shatter - 3.0, sfx: 'count' },
      { t: G.marks.shatter - 2.0, sfx: 'count' },
      { t: G.marks.shatter - 1.0, sfx: 'count' },
      { t: G.marks.shatter, sfx: 'shatter', gain: 0.7 },
      { t: G.marks.chest1, sfx: 'chest', gain: 0.6 },
      { t: G.marks.chest1 + 0.55, sfx: 'equip', gain: 0.55 },
      { t: G.marks.chest2, sfx: 'chest', gain: 0.6 },
    ];
  },
};

// =================================================================== 3. origin：蹲姿后退搭桥 + 2011 SkyBlock → 2013 SwipeShot → CubeCraft 起源史
const W_ORIGIN = makeLevelStage('origin', LV_ORIGIN, {}, { preset: 'cine_day', focus: [0, 1, 26] });
const SC_ORIGIN = {
  bars: () => 0,
  subLift: () => 154,
  blur: t => blurSamples(simOf('origin', LV_ORIGIN), t),
  bloom: () => ({ strength: 0.38, radius: 0.35, threshold: 0.86 }),
  frame(t) {
    const S = W_ORIGIN(), G = simOf('origin', LV_ORIGIN);
    placedBlocks(S, G, t);
    playFrame(S, G, t, { items: skyItems() });
    return S.st;
  },
  overlay(g, t, s) {
    const S = W_ORIGIN(), G = simOf('origin', LV_ORIGIN);
    const placedN = G.sim.events.filter(e => e.kind === 'place' && e.t <= t).length;
    const slots = [
      { icon: 'sprite:sword:sword_iron', n: 1 },
      { icon: 'tile:planks', n: Math.max(1, 32 - placedN) },
      { icon: 'sprite:orb:snowball', n: 16 },
      { icon: 'sprite:apple:apple_gold', n: 2 },
    ];
    hud(g, t, G, S.st, { fullSlots: slots, sel: 1, armor: 6, level: 2 });
    drawHistoryCard(g, t, G.marks.skyblock - 1.0, G.marks.swipeshot - 0.8, '2011 · 09', 'SkyBlock · 原版空岛生存', '作者 Noobcrew：泥土孤岛 + 一棵树 + 一只箱子', '#7ef098');
    drawHistoryCard(g, t, G.marks.swipeshot - 0.4, G.marks.cubecraft - 1.2, '2013 · 03', 'Skyblock Warriors · 多人对抗雏形', '作者 SwipeShot（Planet Minecraft）：群岛围中 PvP', '#ffd36a');
    drawHistoryCard(g, t, G.marks.cubecraft - 0.6, s.end - 0.5, '2013 下半年', 'CubeCraft · 服务器插件自动开局', '告别手动重置地图，正式开启在线 SkyWars 时代', '#7ecbff');
    drawSkyScoreboard(g, { alive: 11, kills: 0, mode: 'INSANE', nextLabel: '首次刷新', nextTime: '02:20' });
  },
  cues(s) {
    const G = simOf('origin', LV_ORIGIN);
    const pl = G.sim.events.filter(e => e.kind === 'place').map(e => ({ t: e.t, sfx: 'place', gain: 0.45 }));
    return [{ t: s.start, sfx: 'score', name: 'lobby' }, ...pl];
  },
};

// =================================================================== 4. voidkill：右翼邻岛抢桥 → 雪球两连发击落虚空拿下首杀！
const W_VOID = makeLevelStage('voidkill', LV_VOIDKILL, { homeToSubBridge: true, neighborBridge: true }, {
  preset: 'cine_day',
  focus: [5, 1, 24],
  extra(S) {
    S.snow1 = makeProjectile('snowball');
    S.snow2 = makeProjectile('snowball');
    S.st.add(S.snow1.group, S.snow2.group);
    const G = simOf('voidkill', LV_VOIDKILL);
    const hitPos1 = sample(G.rival1, G.marks.hit1);
    const hitPos2 = sample(G.rival1, G.marks.hit2);
    S.glow.emit(G.marks.hit1, 0.7, 36, F.P.burst([hitPos1.x, hitPos1.y + 1.2, hitPos1.z], 4.5, 6, 0.18), ['#ffffff', '#bfeaff', '#80d4ff'], 41);
    S.glow.emit(G.marks.hit2, 1.0, 56, F.P.burst([hitPos2.x, hitPos2.y + 1.2, hitPos2.z], 6.2, 5, 0.22), ['#ffffff', '#9ee6ff', '#ffd36a'], 42);
  },
});

const SC_VOID = {
  bars: () => 0,
  subLift: () => 154,
  blur: t => blurSamples(simOf('voidkill', LV_VOIDKILL), t),
  bloom: () => ({ strength: 0.42, radius: 0.38, threshold: 0.85 }),
  frame(t) {
    const S = W_VOID(), G = simOf('voidkill', LV_VOIDKILL);
    const m1 = sample(G.me, G.marks.throw1), r1 = sample(G.rival1, G.marks.hit1);
    const m2 = sample(G.me, G.marks.throw2), r2 = sample(G.rival1, G.marks.hit2);
    S.snow1.update(t, G.marks.throw1, G.marks.hit1, [m1.x, m1.y + 1.45, m1.z], [r1.x, r1.y + 1.2, r1.z], 1.1);
    S.snow2.update(t, G.marks.throw2, G.marks.hit2, [m2.x, m2.y + 1.45, m2.z], [r2.x, r2.y + 1.2, r2.z], 1.0);
    playFrame(S, G, t, { items: skyItems(), makeModel: makeSkyRival });
    return S.st;
  },
  overlay(g, t) {
    const S = W_VOID(), G = simOf('voidkill', LV_VOIDKILL);
    const held = heldAt(G.me, t).item;
    const snowLeft = t < G.marks.throw1 ? 16 : t < G.marks.throw2 ? 15 : 14;
    const slots = [
      { icon: 'sprite:sword:sword_iron', n: 1 },
      { icon: 'tile:planks', n: 28 },
      { icon: 'sprite:orb:snowball', n: snowLeft },
      { icon: 'sprite:apple:apple_gold', n: 2 },
    ];
    hud(g, t, G, S.st, { fullSlots: slots, sel: held === 'snowball' ? 2 : 1, armor: 6, level: 3 });
    const killed = t >= G.marks.kill1;
    drawSkyScoreboard(g, { alive: killed ? 9 : 10, kills: killed ? 1 : 0, mode: 'INSANE', nextLabel: '首次刷新', nextTime: '01:45' });
    drawKillFeed(g, t, [{ t: G.marks.kill1, text: '你 用 雪球 将 蓝队玩家 击落虚空  (+1)', color: '#7ef0ff' }]);
    flash(g, t, G.marks.hit2, 0.28, '160,230,255', 0.22);
  },
  cues(s) {
    const G = simOf('voidkill', LV_VOIDKILL);
    return [
      { t: s.start, sfx: 'score', name: 'duel' },
      { t: G.marks.throw1, sfx: 'whoosh', gain: 0.55 },
      { t: G.marks.hit1, sfx: 'hit', gain: 0.65 },
      { t: G.marks.throw2, sfx: 'whoosh', gain: 0.55 },
      { t: G.marks.hit2, sfx: 'hit', gain: 0.8 },
      { t: G.marks.hit2 + 0.25, sfx: 'fall', gain: 0.65 },
      { t: G.marks.kill1, sfx: 'ding', gain: 0.6 },
    ];
  },
};

// =================================================================== 5. midrush：登中岛开 Tier 2 附魔神箱 + 正面刀剑对拼
const W_MID = makeLevelStage('midrush', LV_MIDRUSH, { homeToSubBridge: true, subToMidBridge: true, northMidBridge: true }, {
  preset: 'cine_day',
  focus: [2, 1, 2],
  extra(S) {
    const G = simOf('midrush', LV_MIDRUSH);
    const eye = t => { const m = sample(G.me, t); return [m.x + 0.35, m.y + 1.15, m.z - 0.45]; };
    S.loot = makeFlyingLoot([
      { t0: G.marks.midChest + 0.1, dur: 0.65, from: [0.5, 1.8, 6.5], toFn: eye, item: { shape: 'sword', pal: 'sword_diamond' } },
      { t0: G.marks.midChest + 0.35, dur: 0.65, from: [0.5, 1.8, 6.5], toFn: eye, item: { shape: 'apple', pal: 'apple_gold' } },
      { t0: G.marks.midChest + 0.55, dur: 0.65, from: [0.5, 1.8, 6.5], toFn: eye, item: { shape: 'gem', pal: 'gem_diamond' } },
    ]);
    S.st.add(S.loot.group);
    S.glow.emit(G.marks.midChest, 1.4, 55, F.P.rise([0.5, 1.5, 6.5], 1.2, 4.0, 0.18), ['#7ef6ff', '#ffd36a', '#ffffff'], 51);
  },
});

const SC_MID = {
  bars: () => 0,
  subLift: () => 154,
  blur: t => blurSamples(simOf('midrush', LV_MIDRUSH), t),
  bloom: () => ({ strength: 0.46, radius: 0.4, threshold: 0.84 }),
  frame(t) {
    const S = W_MID(), G = simOf('midrush', LV_MIDRUSH);
    openChestAt(S, 3, t, G.marks.midChest); // MID_CHESTS[0] = index 3
    S.loot.update(t);
    playFrame(S, G, t, { items: skyItems(), makeModel: makeSkyRival });
    return S.st;
  },
  overlay(g, t, s) {
    const S = W_MID(), G = simOf('midrush', LV_MIDRUSH);
    const hasDia = t >= G.marks.midChest + 0.6;
    const slots = [
      { icon: hasDia ? 'sprite:sword:sword_diamond' : 'sprite:sword:sword_iron', n: 1 },
      { icon: 'tile:planks', n: 28 },
      { icon: 'sprite:orb:snowball', n: 14 },
      { icon: 'sprite:apple:apple_gold', n: hasDia ? 4 : 2 },
    ];
    hud(g, t, G, S.st, { fullSlots: slots, sel: 0, armor: hasDia ? 9 : 6, level: 4 });
    const killed = t >= G.marks.kill2;
    drawSkyScoreboard(g, { alive: killed ? 6 : 7, kills: killed ? 2 : 1, mode: 'INSANE', nextLabel: '首次刷新', nextTime: '00:52' });
    drawKillFeed(g, t, [{ t: G.marks.kill2, text: '你 用 附魔钻石剑 击败了 红队强敌  (+1)', color: '#ffd36a' }]);
    const tMode = Aof('midrush').w('M06', 'Normal');
    drawHistoryCard(g, t, tMode - 0.4, s.end - 0.5, 'MODE 对比', 'Normal 普通 vs Insane 疯狂', '普通偏稳健拉扯 · 疯狂满地神装高爆发', '#ff8060');
  },
  cues(s) {
    const G = simOf('midrush', LV_MIDRUSH);
    return [
      { t: s.start, sfx: 'score', name: 'duel' },
      { t: G.marks.midChest, sfx: 'chest', gain: 0.65 },
      { t: G.marks.midChest + 0.4, sfx: 'equip', gain: 0.6 },
      ...G.hits.map(([t]) => ({ t, sfx: 'hit', gain: 0.6 })),
      { t: G.marks.kill2, sfx: 'ding', gain: 0.65 },
    ];
  },
};

// =================================================================== 6. perks：残血反杀劝架（Bulldozer 力量红环 + Juggernaut 回血绿星 + 2015.6.14 Hypixel）
const W_PERKS = makeLevelStage('perks', LV_PERKS, { homeToSubBridge: true, subToMidBridge: true, northMidBridge: true, eastMidBridge: true }, {
  preset: 'cine_gold',
  focus: [1, 1, 3],
  extra(S) {
    const G = simOf('perks', LV_PERKS);
    S.bullRing = F.makeRing('#ff5030');
    S.jugRing = F.makeRing('#40ff88');
    S.st.add(S.bullRing, S.jugRing);
    // Bulldozer 力量红光粒子 + Juggernaut 再生绿星螺旋升腾
    S.glow.emit(G.marks.bulldozer - 0.3, 6.5, 90, (i, u, r, o, dt) => {
      const m = sample(G.me, G.marks.bulldozer - 0.3 + dt);
      const ang = r[0] * 6.283 + dt * 5.2, rad = 1.15 + r[1] * 0.55;
      o[0] = m.x + Math.cos(ang) * rad; o[1] = m.y + 0.3 + ((dt * 1.1 + r[2]) % 1) * 2.1; o[2] = m.z + Math.sin(ang) * rad;
      return [0.22 * (1 - u * 0.4), Math.sin(u * Math.PI)];
    }, ['#ff4028', '#ff9830', '#ffe070'], 61);
    S.glow.emit(G.marks.juggernaut - 0.2, 5.5, 70, (i, u, r, o, dt) => {
      const m = sample(G.me, G.marks.juggernaut - 0.2 + dt);
      const ang = r[0] * 6.283 - dt * 3.8, rad = 0.9 + r[1] * 0.6;
      o[0] = m.x + Math.cos(ang) * rad; o[1] = m.y + 0.2 + ((dt * 0.9 + r[2]) % 1) * 2.2; o[2] = m.z + Math.sin(ang) * rad;
      return [0.20, Math.sin(u * Math.PI)];
    }, ['#40ff88', '#a0ffbe', '#ffffff'], 62);
  },
});

const SC_PERKS = {
  bars: () => 0,
  subLift: () => 154,
  blur: t => blurSamples(simOf('perks', LV_PERKS), t),
  bloom: () => ({ strength: 0.54, radius: 0.42, threshold: 0.80 }),
  frame(t) {
    const S = W_PERKS(), G = simOf('perks', LV_PERKS);
    const me = sample(G.me, t);
    F.ringAt(S.bullRing, t, G.marks.bulldozer - 0.2, 1.3, [me.x, me.y + 0.1, me.z], 0.5, 5.0, 0.85);
    F.ringAt(S.jugRing, t, G.marks.juggernaut - 0.1, 1.3, [me.x, me.y + 0.15, me.z], 0.5, 4.5, 0.85);
    playFrame(S, G, t, { items: skyItems(), makeModel: makeSkyRival });
    return S.st;
  },
  overlay(g, t, s) {
    const S = W_PERKS(), G = simOf('perks', LV_PERKS);
    // Juggernaut 触发后血量平滑回升！
    const baseHp = G.hpAt('me', t);
    const heal = t >= G.marks.juggernaut ? Math.min(8, Math.floor((t - G.marks.juggernaut) * 2.5)) : 0;
    const slots = [
      { icon: 'sprite:sword:sword_diamond', n: 1 },
      { icon: 'tile:planks', n: 28 },
      { icon: 'sprite:orb:snowball', n: 14 },
      { icon: 'sprite:apple:apple_gold', n: 4 },
    ];
    hud(g, t, G, S.st, { fullSlots: slots, sel: 0, armor: 9, hearts: Math.min(10, (baseHp + heal) / 2), level: 6 });
    drawPerkToast(g, t, G.marks.bulldozer - 0.5, G.marks.kill3 + 1.5, 46, 'Bulldozer 推土机已触发', '击杀赋予 力量 I（短时刀伤暴增）', '#ff6440', 'sprite:sword:sword_ember');
    drawPerkToast(g, t, G.marks.juggernaut - 0.4, G.marks.kill3 + 1.5, 134, 'Juggernaut 主宰已触发', '击杀赋予 生命恢复 + 抗性提升', '#50f090', 'sprite:heart:heart');
    drawHistoryCard(g, t, G.marks.hypixel - 0.8, s.end - 0.5, '2015 · 06 · 14', 'Hypixel SkyWars 正式上线', '玻璃笼 · 职业 · 技能树 · 刷新机制全面定型', '#ffd36a');
    const killed = t >= G.marks.kill3;
    drawSkyScoreboard(g, { alive: killed ? 3 : 4, kills: killed ? 3 : 2, mode: 'INSANE', nextLabel: '首次刷新', nextTime: '00:12' });
    drawKillFeed(g, t, [{ t: G.marks.kill3, text: '你 触发 Bulldozer 瞬秒 紫队收割者  (+1)', color: '#ff7050' }]);
    flash(g, t, G.marks.bulldozer, 0.35, '255,90,50', 0.22);
    flash(g, t, G.marks.kill3, 0.3, '255,220,100', 0.25);
  },
  cues(s) {
    const G = simOf('perks', LV_PERKS);
    return [
      { t: s.start, sfx: 'score', name: 'hypixel' },
      { t: G.marks.bulldozer, sfx: 'rise', gain: 0.65 },
      { t: G.marks.juggernaut, sfx: 'heart', gain: 0.6 },
      ...G.hits.filter(h => h[0] > s.start).map(([t]) => ({ t, sfx: 'hit', gain: 0.7 })),
      { t: G.marks.kill3, sfx: 'ding', gain: 0.7 },
    ];
  },
};

// =================================================================== 7. refill：全图 22 只宝箱冲起金色光柱 + 拿末影珍珠 + The Hive 基岩版
const W_REFILL = makeLevelStage('refill', LV_REFILL, { homeToSubBridge: true, subToMidBridge: true, northMidBridge: true, eastMidBridge: true }, {
  preset: 'cine_gold',
  focus: [0, 1, -2],
  extra(S, data) {
    S.beams = makeRefillBeams(data.CHESTS);
    S.st.add(S.beams.group);
    const G = simOf('refill', LV_REFILL);
    const eye = t => { const m = sample(G.me, t); return [m.x + 0.35, m.y + 1.15, m.z - 0.45]; };
    S.loot = makeFlyingLoot([
      { t0: G.marks.grabPearl + 0.08, dur: 0.65, from: [0.5, 1.8, -5.5], toFn: eye, item: { shape: 'orb', pal: 'ender_pearl' } },
      { t0: G.marks.grabPearl + 0.35, dur: 0.65, from: [0.5, 1.8, -5.5], toFn: eye, item: { shape: 'apple', pal: 'apple_gold' } },
    ]);
    S.st.add(S.loot.group);
    for (const ch of data.MID_CHESTS) {
      S.glow.emit(G.marks.refill1, 2.4, 35, F.P.rise([ch.pos[0] + 0.5, ch.pos[1] + 0.5, ch.pos[2] + 0.5], 1.1, 8, 0.2), ['#ffe870', '#ffbf30', '#ffffff'], 70 + Math.abs(ch.pos[0] + ch.pos[2]));
    }
  },
});

const SC_REFILL = {
  bars: () => 0,
  subLift: () => 154,
  blur: t => blurSamples(simOf('refill', LV_REFILL), t),
  bloom: () => ({ strength: 0.40, radius: 0.36, threshold: 0.86 }),
  frame(t) {
    const S = W_REFILL(), G = simOf('refill', LV_REFILL);
    S.beams.update(t, G.marks.refill1 - 0.2, 3.6);
    openChestAt(S, 4, t, G.marks.grabPearl); // MID_CHESTS[1] (0,1,-6) = index 4
    S.loot.update(t);
    playFrame(S, G, t, { items: skyItems() });
    return S.st;
  },
  overlay(g, t, s) {
    const S = W_REFILL(), G = simOf('refill', LV_REFILL);
    const hasPearl = t >= G.marks.grabPearl + 0.5;
    const held = heldAt(G.me, t).item;
    const slots = [
      { icon: 'sprite:sword:sword_diamond', n: 1 },
      { icon: 'tile:planks', n: 28 },
      { icon: 'sprite:orb:snowball', n: 14 },
      { icon: 'sprite:apple:apple_gold', n: hasPearl ? 5 : 4 },
      hasPearl ? { icon: 'sprite:orb:ender_pearl', n: 3 } : null,
    ];
    hud(g, t, G, S.st, { fullSlots: slots, sel: held === 'ender_pearl' ? 4 : 0, armor: 10, level: 7 });
    drawEventBanner(g, t, G.marks.refill1 - 0.1, G.marks.refill1 + 3.4, '全图宝箱已刷新 · REFILL', '3:00 首刷升级中岛品质 · 5:00 二刷全箱必出末影珍珠', '#ffe066');
    drawHistoryCard(g, t, G.marks.hive - 0.6, s.end - 0.5, '跨平台演进', 'The Hive · 基岩版精选服务器', '几分钟一局的快节奏空岛，覆盖主机与移动端玩家', '#7ef0ff');
    const secLeft = Math.max(0, Math.ceil(G.marks.refill1 - t));
    drawSkyScoreboard(g, {
      alive: 2, kills: 3, mode: 'INSANE',
      nextLabel: secLeft > 0 ? '首次刷新' : '末日突袭',
      nextTime: secLeft > 0 ? `00:0${secLeft}` : '00:45',
      urgent: secLeft === 0,
    });
    flash(g, t, G.marks.refill1, 0.45, '255,220,100', 0.28);
  },
  cues(s) {
    const G = simOf('refill', LV_REFILL);
    return [
      { t: s.start, sfx: 'score', name: 'egg' },
      { t: G.marks.refill1, sfx: 'rise', gain: 0.75 },
      { t: G.marks.refill1 + 0.15, sfx: 'ding', gain: 0.7 },
      { t: G.marks.grabPearl, sfx: 'chest', gain: 0.6 },
      { t: G.marks.grabPearl + 0.4, sfx: 'equip', gain: 0.55 },
    ];
  },
};

// =================================================================== 8. pearl：击退剑打飞出岛沿 → 半空甩末影珍珠瞬移回台 → 金苹果反压！
const W_PEARL = makeLevelStage('pearl', LV_PEARL, { homeToSubBridge: true, subToMidBridge: true, northMidBridge: true, eastMidBridge: true }, {
  preset: 'cine_dusk',
  focus: [2, 1, -6],
  extra(S) {
    S.pearl = makeProjectile('ender_pearl');
    S.tpRing = F.makeRing('#c050ff');
    S.st.add(S.pearl.group, S.tpRing);
    const G = simOf('pearl', LV_PEARL);
    // 瞬移落地紫雾冲击粒子 + 珍珠飞行轨迹紫光
    S.glow.emit(G.marks.pearlTp, 1.3, 85, F.P.burst([4.5, 1.8, -3.5], 5.5, 4, 0.22), ['#d860ff', '#50ffd8', '#ffffff'], 81);
    S.glow.emit(G.marks.pearlThrow, Math.max(0.5, G.marks.pearlTp - G.marks.pearlThrow), 65, (i, u, r, o) => {
      const pu = clamp(u - r[0] * 0.18);
      o[0] = lerp(9.2, 4.5, pu) + (r[1] - 0.5) * 0.35;
      o[1] = lerp(-3.5, 1.4, pu) + Math.sin(pu * Math.PI) * 3.8 + (r[2] - 0.5) * 0.35;
      o[2] = lerp(-14.2, -3.5, pu) + (r[3] - 0.5) * 0.35;
      return [0.22 * (1 - r[0]), 1 - u * 0.3];
    }, ['#c050ff', '#50ffe0', '#ffffff'], 82);
  },
});

const SC_PEARL = {
  bars: () => 0,
  subLift: () => 154,
  blur: t => blurSamples(simOf('pearl', LV_PEARL), t),
  bloom: () => ({ strength: 0.58, radius: 0.45, threshold: 0.78 }),
  frame(t) {
    const S = W_PEARL(), G = simOf('pearl', LV_PEARL);
    const tK = G.marks.knock, tTh = G.marks.pearlThrow, tTp = G.marks.pearlTp;
    // 惊险半空被击飞出岛沿 → 回头瞄准中岛甩出珍珠 → 顺滑接管瞬移回台！
    let cut = null;
    if (t >= tK && t < tTp) {
      const u = clamp((t - tK) / Math.max(0.2, tTp - tK));
      const arcX = lerp(2.2, 9.6, E.outCubic(u));
      const arcY = lerp(2.6, -4.2, u * u) + Math.sin(u * Math.PI * 0.7) * 2.2;
      const arcZ = lerp(-8.8, -14.8, E.outCubic(u));
      cut = { pos: [arcX, arcY, arcZ], tgt: [4.5, 1.5, -3.5], fov: lerp(70, 82, Math.sin(u * Math.PI)) };
    }
    S.pearl.update(t, tTh, tTp, [9.2, -2.6, -14.2], [4.5, 1.4, -3.5], 3.8);
    F.ringAt(S.tpRing, t, tTp, 1.1, [4.5, 1.1, -3.5], 0.4, 6.2, 0.95);
    playFrame(S, G, t, { items: skyItems(), makeModel: makeSkyRival, cut: () => cut });
    return S.st;
  },
  overlay(g, t) {
    const S = W_PEARL(), G = simOf('pearl', LV_PEARL);
    const held = heldAt(G.me, t).item;
    const baseHp = G.hpAt('me', t);
    const gappleHeal = t >= G.marks.apple + 0.4 ? Math.min(8, Math.floor((t - G.marks.apple) * 4)) : 0;
    const slots = [
      { icon: 'sprite:sword:sword_diamond', n: 1 },
      { icon: 'tile:planks', n: 28 },
      { icon: 'sprite:orb:snowball', n: 14 },
      { icon: 'sprite:apple:apple_gold', n: t >= G.marks.apple + 0.5 ? 4 : 5 },
      { icon: 'sprite:orb:ender_pearl', n: t >= G.marks.pearlThrow ? 2 : 3 },
    ];
    const sel = held === 'ender_pearl' ? 4 : held === 'apple_gold' ? 3 : 0;
    hud(g, t, G, S.st, { fullSlots: slots, sel, armor: 10, hearts: Math.min(10, (baseHp + gappleHeal) / 2), level: 8 });
    drawPerkToast(g, t, G.marks.pearlTp - 0.1, G.marks.pearlTp + 4.2, 48, '末影珍珠 · 绝境自救！', '命中中岛高台瞬间传送拉回（落地扣少量血量）', '#c870ff', 'sprite:orb:ender_pearl');
    drawSkyScoreboard(g, { alive: 2, kills: 3, mode: 'INSANE', nextLabel: '末日突袭', nextTime: '00:08', urgent: true });
    flash(g, t, G.marks.knock, 0.3, '255,60,60', 0.3);
    flash(g, t, G.marks.pearlTp, 0.45, '190,80,255', 0.42);
  },
  cues(s) {
    const G = simOf('pearl', LV_PEARL);
    return [
      { t: s.start, sfx: 'score', name: 'peak' },
      { t: G.marks.knock, sfx: 'hit', gain: 0.85 },
      { t: G.marks.knock + 0.15, sfx: 'whoosh', gain: 0.65 },
      { t: G.marks.pearlThrow, sfx: 'whoosh', gain: 0.7 },
      { t: G.marks.pearlTp, sfx: 'boom', gain: 0.7 },
      { t: G.marks.apple, sfx: 'heart', gain: 0.65 },
    ];
  },
};

// =================================================================== 9. doom：末日突袭（7:30）3D 末影龙俯冲吐息掀桥 → 绝杀吃鸡 + 烟花 VICTORY #1！
const W_DOOM = makeLevelStage('doom', LV_DOOM, { homeToSubBridge: true, subToMidBridge: true, northMidBridge: true, eastMidBridge: true }, {
  preset: 'cine_dusk',
  focus: [0, 2, -6],
  extra(S) {
    S.dragon = makeEnderDragon();
    S.debris = makeDebrisBurst([0.5, 1.2, -13.0], 909);
    S.breathRing = F.makeRing('#d840ff');
    S.st.add(S.dragon.group, S.debris.group, S.breathRing);
    const G = simOf('doom', LV_DOOM);
    // 龙息紫焰席卷中岛北桥
    S.glow.emit(G.marks.breath - 0.3, 4.5, 140, F.P.burst([0.5, 1.4, -12.5], 7.5, 3, 0.28), ['#e050ff', '#8a20c0', '#ff90ff'], 91);
    // 吃鸡胜利 6 枚多色礼花冲天！
    const fwSpots = [
      [[-8, 2, -8], [-8, 17, -8], ['#ffd36a', '#fff6b0', '#ff9830']],
      [[8, 2, -8], [8, 19, -8], ['#50f8ff', '#a0ffff', '#ffffff']],
      [[0, 2, -14], [0, 21, -14], ['#ff60a0', '#ffd36a', '#ffffff']],
      [[-10, 2, 4], [-10, 18, 4], ['#70ff88', '#d0ff90', '#ffffff']],
      [[10, 2, 4], [10, 18, 4], ['#c870ff', '#ffa0ff', '#ffffff']],
      [[0, 3, -6], [0, 22, -6], ['#ffd36a', '#ff5050', '#ffffff']],
    ];
    fwSpots.forEach(([a, b, cols], i) => {
      S.glow.emit(G.marks.firework + i * 0.42, 3.6, 110, F.firework(a, b, 0.85, 8.5, 0.32), cols, 920 + i);
    });
  },
});

const SC_DOOM = {
  bars: () => 0,
  subLift: () => 154,
  blur: t => blurSamples(simOf('doom', LV_DOOM), t),
  bloom: () => ({ strength: 0.64, radius: 0.48, threshold: 0.76 }),
  frame(t, s) {
    const S = W_DOOM(), G = simOf('doom', LV_DOOM);
    // 天空在 Doom 降临时平滑由黄昏转入深邃末地紫黑夜空，胜利烟花升起后再柔和回暖
    const darkK = clamp((t - (G.marks.doom - 0.8)) / 1.8) * (1 - 0.55 * clamp((t - G.marks.victory - 1.5) / 3.0));
    S.st.setPreset(mixPreset(PRESETS.cine_dusk, PRESETS.cine_end, darkK));

    // 末影龙沿大弧线呼啸俯冲掠过神殿上空并喷吐紫色龙息
    if (t >= G.marks.doom - 0.3 && t < s.end) {
      const dt = t - (G.marks.doom - 0.3);
      const u = dt / 24;
      const ang = -1.2 + u * Math.PI * 2.2;
      const rad = 22 - 9 * env(t, G.marks.swoop - 2.0, G.marks.breath + 2.5, 2.0, 2.5);
      const x = Math.cos(ang) * rad;
      const z = Math.sin(ang) * rad - 8;
      const y = 16 - 9.5 * env(t, G.marks.swoop - 1.5, G.marks.breath + 2.2, 2.0, 2.5) + Math.sin(dt * 1.4) * 1.6;
      const dx = -Math.sin(ang) * rad, dz = Math.cos(ang) * rad;
      const breathing = t >= G.marks.swoop + 0.5 && t <= G.marks.breath + 2.6;
      S.dragon.update(t, { pos: [x, y, z], dir: [dx, breathing ? -0.35 : 0.05, dz], breathing, scale: 1.05 });
    } else {
      S.dragon.update(t, null);
    }

    S.debris.update(t, G.marks.breath - 0.1, 2.8);
    F.ringAt(S.breathRing, t, G.marks.breath - 0.1, 1.6, [0.5, 1.1, -12.5], 0.8, 10.5, 0.95);
    const shake = t => 0.14 * env(t, G.marks.breath - 0.1, G.marks.breath + 1.2, 0.08, 0.9);
    playFrame(S, G, t, { items: skyItems(), makeModel: makeSkyRival, shake });
    return S.st;
  },
  overlay(g, t, s) {
    const S = W_DOOM(), G = simOf('doom', LV_DOOM);
    const won = t >= G.marks.victory;
    const slots = [
      { icon: 'sprite:sword:sword_diamond', n: 1 },
      { icon: 'tile:planks', n: 28 },
      { icon: 'sprite:orb:snowball', n: 14 },
      { icon: 'sprite:apple:apple_gold', n: 4 },
      { icon: 'sprite:orb:ender_pearl', n: 2 },
    ];
    hud(g, t, G, S.st, { fullSlots: slots, sel: 0, armor: 10, level: won ? 12 : 9 });
    drawEventBanner(g, t, G.marks.doom - 0.2, G.marks.doom + 4.2, '末日突袭 · DOOM', '7:30 末影龙已降临战场 · 全图清场开始', '#ff5088');
    drawEventBanner(g, t, G.marks.victory + 0.5, s.end - 0.3, 'VICTORY  #1', '十二人空岛乱斗 · 最终胜者', '#ffd36a');
    drawSkyScoreboard(g, {
      alive: won ? 1 : 2, kills: won ? 4 : 3, mode: 'INSANE',
      nextLabel: won ? '对局结束' : '末日突袭',
      nextTime: won ? 'VICTORY' : '进行中!',
      urgent: !won,
    });
    drawKillFeed(g, t, [{ t: G.marks.victory, text: '你 蓄力横扫将 决赛圈冠军 击落云海  (终局制胜!)', color: '#ffd36a' }]);
    flash(g, t, G.marks.breath, 0.45, '210,70,255', 0.34);
    flash(g, t, G.marks.victory, 0.5, '255,220,90', 0.38);
  },
  cues(s) {
    const G = simOf('doom', LV_DOOM);
    return [
      { t: s.start, sfx: 'score', name: 'peak' },
      { t: G.marks.doom, sfx: 'braam', gain: 0.85 },
      { t: G.marks.breath, sfx: 'boom', gain: 0.85 },
      ...G.hits.map(([t]) => ({ t, sfx: 'hit', gain: 0.7 })),
      { t: G.marks.victory, sfx: 'boom', gain: 0.75 },
      { t: G.marks.firework, sfx: 'confetti', gain: 0.8 },
      { t: G.marks.firework + 0.9, sfx: 'confetti', gain: 0.7 },
    ];
  },
};

// =================================================================== 10. ending：日出金色云海浮空群岛缓升航拍收束（S3 黑边上方字幕，S8 完整收尾）
const W_END = makeLevelStage('ending', LV_ENDING, { homeToSubBridge: true, subToMidBridge: true, northMidBridge: true, eastMidBridge: true }, {
  preset: 'cine_morning',
  focus: [0, 2, 0],
  shadowSpan: 55,
  extra(S) {
    S.beacon = F.makePillar('#ffe690', 38, 0.8);
    S.st.add(S.beacon);
  },
});

const SC_END = {
  bars: () => 1,
  subLift: () => 162, // S3：字幕严格绘于 138px 黑边上方
  bloom: () => ({ strength: 0.5, radius: 0.42, threshold: 0.82 }),
  frame(t, s) {
    const S = W_END(), G = simOf('ending', LV_ENDING);
    const u = clamp((t - (s.start + 1.8)) / Math.max(1, s.end - s.start - 1.8));
    const k = E.inOutSine(u);
    const ang = lerp(0.05, 0.72, k);
    const rad = lerp(12, 58, k);
    const cut = t >= s.start + 1.8 ? {
      pos: [Math.sin(ang) * rad, lerp(3.4, 28, k), Math.cos(ang) * rad],
      tgt: [0, lerp(2.2, 1.5, k), 0],
      fov: lerp(68, 56, k),
    } : null;
    F.pillarAt(S.beacon, t, s.start - 5, 120, [0.5, 2.5, 0.5], 0.5);
    playFrame(S, G, t, { items: skyItems(), cut: () => cut });
    return S.st;
  },
  overlay(g, t, s) {
    const G = simOf('ending', LV_ENDING);
    areaTitle(g, t, G.marks.titleEnd - 0.5, s.end - 0.3, '空岛战争', '我的世界小游戏起源 · 第十期 · 完', { y: 270, size: 90, color: '#ffd36a' });
  },
  cues(s) {
    return [{ t: s.start, sfx: 'score', name: 'outro' }];
  },
};

// =================================================================== 双封面（16:9 横版 & 4:3）
const W_COVER = () => once('world:cover', () => {
  const data = buildSkyArena({ homeToSubBridge: true, subToMidBridge: true, northMidBridge: true, eastMidBridge: true });
  const st = new Stage({ preset: 'cine_gold', focus: [0, 3, -2], shadowSpan: 55, clouds: true, cloudY: 44 });
  const v = new Voxels();
  for (const [k, type] of data.CELLS) { const [x, y, z] = k.split(',').map(Number); v.set(x, y, z, type); }
  st.add(buildVoxelMesh(v));
  const S = { st, glow: new F.Glow(4000) };
  st.add(S.glow.points);
  decorateArena(S, data);

  // 前景中岛桥头英姿英雄（钻石护甲 + 发光附魔钻石剑）
  const hero = makePlayer({ team: 'blue', armor: '#5fe8de', seed: 10 });
  hero.showArmor(1);
  hero.hold(itemMesh('sword', 'sword_diamond', 0.85));
  hero.pose({ walk: 0.45, walkAmt: 0.6, swing: 0.32, look: [-0.25, -0.18], lean: 0.14 });
  at(hero, 1.6, 1.0, 12.2, 2.75);
  st.add(hero.group);

  // 空中盘旋吐息的 3D 末影龙（稳居中景空域，完全位于上方金字标题之下，零遮挡！）
  S.dragon = makeEnderDragon();
  S.dragon.update(4.2, { pos: [3.4, 9.8, -11.0], dir: [-0.92, -0.18, 0.35], breathing: true, scale: 1.08 });
  st.add(S.dragon.group);

  // 中岛宝箱柔和金色 Refill 光柱 + 浮光粒子
  S.beam = F.makePillar('#ffd858', 30, 0.42);
  F.pillarAt(S.beam, 1.0, 0.0, 10.0, [0.5, 1.2, 6.5], 0.52);
  st.add(S.beam);
  S.glow.emit(0, 10, 140, F.P.burst([0.5, 5.5, -4], 9, 0.5, 0.24), ['#ffd36a', '#d860ff', '#7ef6ff', '#ffffff'], 1001);
  S.glow.update(1.2);
  return S;
});

function renderCover(is43) {
  return {
    bars: () => 0,
    bloom: () => ({ strength: 0.48, radius: 0.40, threshold: 0.84 }),
    frame() {
      const S = W_COVER();
      S.st.camera.position.set(is43 ? 6.8 : 8.5, is43 ? 5.6 : 5.2, is43 ? 21.8 : 20.5);
      S.st.camera.lookAt(-0.8, 5.4, -4.0);
      S.st.camera.fov = is43 ? 62 : 58;
      S.st.camera.updateProjectionMatrix();
      S.st.focus.set(0, 3, -2);
      S.st.placeSun();
      return S.st;
    },
    overlay(g) {
      // 上下轻暗角托起金色大标题，保留完整 3D 末影龙与浮空神殿视觉冲击
      const gr = g.createLinearGradient(0, 0, 0, H);
      gr.addColorStop(0, 'rgba(8,10,20,0.42)');
      gr.addColorStop(0.32, 'rgba(8,10,20,0)');
      gr.addColorStop(0.68, 'rgba(8,10,20,0)');
      gr.addColorStop(1, 'rgba(8,10,20,0.72)');
      g.fillStyle = gr;
      g.fillRect(0, 0, W, H);

      const cx = W / 2;
      const topY = is43 ? 168 : 162;
      O.kicker(g, '我的世界小游戏起源 · 第十期', cx, topY - 62, 1, { size: is43 ? 30 : 32, spacing: 10, color: '#ffe07a', family: O.FONT.serif, weight: 600 });
      O.txt(g, '空岛战争', cx, topY + 62, { size: is43 ? 132 : 148, family: O.FONT.serif, weight: 900, color: '#fff8e2', spacing: 14, align: 'center', shadowBlur: 34, shadowColor: 'rgba(255,160,40,0.75)' });

      // 底部金色高亮副标胶囊（16:9 与 4:3 裁切安全区内均完整居中）
      const pill = '12人浮空乱斗 · 规则技巧与十年演变';
      g.save();
      g.font = `900 ${is43 ? 34 : 38}px ${O.FONT.sans}`;
      const pw = g.measureText(pill).width + 68, ph = is43 ? 64 : 70;
      const px = cx - pw / 2, py = H - (is43 ? 136 : 126);
      g.fillStyle = 'rgba(14, 18, 32, 0.84)';
      g.beginPath();
      g.roundRect(px, py, pw, ph, 14);
      g.fill();
      g.strokeStyle = '#ffd36a';
      g.lineWidth = 3;
      g.stroke();
      g.fillStyle = '#ffe9a8';
      g.textAlign = 'center';
      g.fillText(pill, cx, py + ph * 0.67);
      g.restore();
    },
  };
}

export const coverScene = renderCover(false);
export const cover43Scene = renderCover(true);
export const placeholderScene = SC_OPEN;

export const SCENES_SKYWARS = {
  open: SC_OPEN,
  drop: SC_DROP,
  origin: SC_ORIGIN,
  voidkill: SC_VOID,
  midrush: SC_MID,
  perks: SC_PERKS,
  refill: SC_REFILL,
  pearl: SC_PEARL,
  doom: SC_DOOM,
  ending: SC_END,
};
