// EP10 空岛战争 · 3D 场景视觉特效库（全纯函数 f(t)，保证 20 路云端分段渲染 100% 一致）：
// - 云海层 + 远景浮空山峰（彻底告别虚空孤岛，避雷 #21）
// - 玻璃出生笼与 3-2-1 晶体碎裂
// - 开箱物品飞入流光（避雷 #18）
// - 雪球 / 末影珍珠 3D 抛物线投掷物 + 拖尾 + 命中爆裂 / 紫雾瞬移冲击波
// - Bulldozer 力量红环 & Juggernaut 再生绿星粒子
// - Refill 全图宝箱冲天金色光柱
// - 3D 关节可动末影龙（黑曜石龙身、发光紫眼、平滑扇动双翼、龙息喷吐、桥面碎块飞溅）
// - 胜利漫天烟花
import * as THREE from 'three';
import { rng, clamp, lerp, E, env } from './util.js';
import { itemMesh, blockMesh } from './voxel.js';
import * as F from './fx.js';

const ADD = { transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false };

// ---------------------------------------------------------------- 云海与远景浮空山群
export function makeCloudSea(y = -18) {
  const g = new THREE.Group();
  const r = rng(101);
  // 下层翻涌云海（双层体素云板，高空俯瞰极具纵深感）
  const geo = new THREE.BoxGeometry(14, 3.2, 14);
  const mat = new THREE.MeshLambertMaterial({ color: '#fff8ec', transparent: true, opacity: 0.78, emissive: '#6e6478', emissiveIntensity: 0.25 });
  const pts = [];
  for (let x = -220; x <= 220; x += 14) for (let z = -220; z <= 220; z += 14) {
    const n = Math.sin(x * 0.032) * Math.cos(z * 0.028) + (r() - 0.5) * 0.85;
    if (n > -0.15) pts.push([x, y + (r() - 0.5) * 3.5, z]);
  }
  const inst = new THREE.InstancedMesh(geo, mat, pts.length);
  const M = new THREE.Matrix4();
  pts.forEach(([x, py, z], i) => { M.makeTranslation(x, py, z); inst.setMatrixAt(i, M); });
  g.add(inst);

  // 远景阶梯状体素浮空岛群剪影（分布在 R = 115..180 远环，自然融入晨雾）
  const rockMat = new THREE.MeshLambertMaterial({ color: '#6b758a' });
  const darkRock = new THREE.MeshLambertMaterial({ color: '#555d70' });
  const capMat = new THREE.MeshLambertMaterial({ color: '#589642' });
  const leafMat = new THREE.MeshLambertMaterial({ color: '#3f7f2f' });
  for (let i = 0; i < 16; i++) {
    const ang = (i / 16) * Math.PI * 2 + 0.22;
    const rad = 118 + (i % 3) * 26 + r() * 14;
    const w = 10 + r() * 8, h = 4 + r() * 4;
    const cy = -8 + (r() - 0.4) * 20;
    const spire = new THREE.Group();
    const t0 = new THREE.Mesh(new THREE.BoxGeometry(w, 1.4, w), capMat);
    t0.position.y = 0.7;
    const t1 = new THREE.Mesh(new THREE.BoxGeometry(w * 0.88, h, w * 0.88), rockMat);
    t1.position.y = -h / 2;
    const t2 = new THREE.Mesh(new THREE.BoxGeometry(w * 0.62, h * 0.9, w * 0.62), darkRock);
    t2.position.y = -h - h * 0.45;
    const t3 = new THREE.Mesh(new THREE.BoxGeometry(w * 0.34, h * 0.8, w * 0.34), darkRock);
    t3.position.y = -h * 1.9 - h * 0.4;
    const crown = new THREE.Mesh(new THREE.BoxGeometry(3.4, 2.8, 3.4), leafMat);
    crown.position.set((r() - 0.5) * 3, 2.8, (r() - 0.5) * 3);
    spire.add(t0, t1, t2, t3, crown);
    spire.position.set(Math.cos(ang) * rad, cy, Math.sin(ang) * rad);
    g.add(spire);
  }
  return g;
}

// ---------------------------------------------------------------- 玻璃出生笼 + 碎裂晶体
export function makeGlassCage(cx, cy, cz) {
  const g = new THREE.Group();
  const frameMat = new THREE.MeshLambertMaterial({ color: '#bce8ff', transparent: true, opacity: 0.42, emissive: '#60c8ff', emissiveIntensity: 0.35 });
  const edgeMat = new THREE.MeshBasicMaterial({ color: '#e6f8ff', transparent: true, opacity: 0.85 });
  const wall = (w, h, d, x, y, z) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), frameMat);
    m.position.set(x, y, z); g.add(m);
  };
  wall(3, 0.18, 3, cx, cy, cz);           // 笼底（站在 cy + 0.1）
  wall(3, 0.18, 3, cx, cy + 3.6, cz);     // 笼顶
  wall(3, 3.6, 0.14, cx, cy + 1.8, cz - 1.5);
  wall(3, 3.6, 0.14, cx, cy + 1.8, cz + 1.5);
  wall(0.14, 3.6, 3, cx - 1.5, cy + 1.8, cz);
  wall(0.14, 3.6, 3, cx + 1.5, cy + 1.8, cz);
  // 四角亮边
  for (const sx of [-1.5, 1.5]) for (const sz of [-1.5, 1.5]) {
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.12, 3.6, 0.12), edgeMat);
    p.position.set(cx + sx, cy + 1.8, cz + sz); g.add(p);
  }

  // 72 块晶体碎片（碎裂瞬间四散飞落）
  const shards = new THREE.Group();
  const shardGeo = new THREE.BoxGeometry(0.28, 0.28, 0.08);
  const r = rng(202);
  const shardList = [];
  for (let i = 0; i < 72; i++) {
    const m = new THREE.Mesh(shardGeo, frameMat);
    const ox = (r() - 0.5) * 3.0, oy = r() * 3.4, oz = (r() - 0.5) * 3.0;
    const vx = ox * (1.8 + r() * 2.2) + (r() - 0.5) * 2.0;
    const vy = 1.5 + r() * 3.5;
    const vz = oz * (1.8 + r() * 2.2) + (r() - 0.5) * 2.0;
    shardList.push({ m, p0: [cx + ox, cy + oy, cz + oz], v: [vx, vy, vz], spin: [r() * 8, r() * 8, r() * 8] });
    shards.add(m);
  }
  shards.visible = false;
  const root = new THREE.Group();
  root.add(g, shards);
  return {
    group: root,
    update(t, shatterT) {
      if (t < shatterT) {
        g.visible = true; shards.visible = false;
      } else {
        g.visible = false;
        const dt = t - shatterT;
        shards.visible = dt >= 0 && dt < 1.8;
        if (!shards.visible) return;
        const sc = clamp(1 - dt / 1.8);
        for (const s of shardList) {
          s.m.position.set(s.p0[0] + s.v[0] * dt, s.p0[1] + s.v[1] * dt - 6.5 * dt * dt, s.p0[2] + s.v[2] * dt);
          s.m.rotation.set(s.spin[0] * dt, s.spin[1] * dt, s.spin[2] * dt);
          s.m.scale.setScalar(sc);
        }
      }
    },
  };
}

// ---------------------------------------------------------------- 开箱物品飞入玩家快捷栏（避雷 #18）
export function makeFlyingLoot(entries) {
  // entries: [{ t0, dur, from:[x,y,z], toFn:(t)=>[x,y,z], item:{block|shape,pal} }]
  const group = new THREE.Group();
  const list = entries.map(e => {
    const m = e.item.block
      ? blockMesh(e.item.block, 0.36)
      : itemMesh(e.item.shape, e.item.pal, 0.55);
    m.visible = false;
    group.add(m);
    return { ...e, m };
  });
  return {
    group,
    update(t) {
      for (const it of list) {
        const u = (t - it.t0) / (it.dur || 0.65);
        it.m.visible = u >= 0 && u < 1;
        if (!it.m.visible) continue;
        const k = E.inOutCubic(u);
        const to = it.toFn(t);
        it.m.position.set(
          lerp(it.from[0], to[0], k),
          lerp(it.from[1], to[1], k) + Math.sin(u * Math.PI) * 1.15,
          lerp(it.from[2], to[2], k),
        );
        it.m.rotation.y = u * 8;
        it.m.scale.setScalar(0.5 + 0.6 * Math.sin(u * Math.PI));
      }
    },
  };
}

// ---------------------------------------------------------------- 3D 抛物线投掷物（雪球 / 末影珍珠）
export function makeProjectile(kind = 'snowball') {
  const isPearl = kind === 'ender_pearl';
  const g = new THREE.Group();
  const core = new THREE.Mesh(
    new THREE.SphereGeometry(isPearl ? 0.22 : 0.17, 14, 12),
    new THREE.MeshBasicMaterial({ color: isPearl ? '#28d8b8' : '#f4fbff', toneMapped: false })
  );
  const halo = new THREE.Mesh(
    new THREE.SphereGeometry(isPearl ? 0.36 : 0.26, 12, 10),
    new THREE.MeshBasicMaterial({ color: isPearl ? '#b050ff' : '#9ee0ff', opacity: 0.55, ...ADD })
  );
  g.add(core, halo);
  g.visible = false;
  return {
    group: g,
    update(t, t0, t1, p0, p1, arcH = 2.2) {
      const u = (t - t0) / Math.max(0.01, t1 - t0);
      g.visible = u >= 0 && u <= 1;
      if (!g.visible) return null;
      const x = lerp(p0[0], p1[0], u);
      const y = lerp(p0[1], p1[1], u) + Math.sin(u * Math.PI) * arcH;
      const z = lerp(p0[2], p1[2], u);
      g.position.set(x, y, z);
      g.rotation.set(u * 12, u * 16, 0);
      return [x, y, z];
    },
  };
}

// ---------------------------------------------------------------- Refill 全图宝箱金色光柱
export function makeRefillBeams(chests) {
  const group = new THREE.Group();
  const list = chests.map(ch => {
    const p = F.makePillar(ch.tier === 2 ? '#ffd858' : '#ffb838', ch.tier === 2 ? 22 : 16, ch.tier === 2 ? 0.36 : 0.24);
    group.add(p);
    return { p, pos: [ch.pos[0] + 0.5, ch.pos[1] + 0.5, ch.pos[2] + 0.5] };
  });
  return {
    group,
    update(t, t0, dur = 2.8) {
      for (const b of list) F.pillarAt(b.p, t, t0, dur, b.pos, 0.44);
    },
  };
}

// ---------------------------------------------------------------- 3D 关节可动末影龙（Doom 终局 Boss）
export function makeEnderDragon() {
  const root = new THREE.Group();
  const obs = new THREE.MeshLambertMaterial({ color: '#1b1628', emissive: '#381e58', emissiveIntensity: 0.52 });
  const spine = new THREE.MeshLambertMaterial({ color: '#54466c', emissive: '#3c2a5a', emissiveIntensity: 0.45 });
  const wingMem = new THREE.MeshLambertMaterial({ color: '#2b1e40', emissive: '#26143c', emissiveIntensity: 0.4, side: THREE.DoubleSide });
  const eyeMat = new THREE.MeshBasicMaterial({ color: '#f060ff', toneMapped: false });

  // 躯干（朝 +z 飞行）
  const body = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.8, 5.2), obs);
  root.add(body);
  for (let i = 0; i < 4; i++) {
    const plate = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.65, 0.8), spine);
    plate.position.set(0, 1.15, -1.6 + i * 1.1);
    root.add(plate);
  }

  // 颈部 + 龙头 + 发光紫眼 + 张合下颚
  const headGrp = new THREE.Group();
  headGrp.position.set(0, 0.4, 3.0);
  for (let i = 0; i < 3; i++) {
    const seg = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.0, 1.05), obs);
    seg.position.set(0, i * 0.12, i * 0.95);
    headGrp.add(seg);
  }
  const skull = new THREE.Mesh(new THREE.BoxGeometry(1.7, 1.4, 2.0), obs);
  skull.position.set(0, 0.45, 3.5);
  const snout = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.75, 1.4), obs);
  snout.position.set(0, 0.35, 5.0);
  const jaw = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.35, 1.35), obs);
  jaw.position.set(0, -0.25, 4.95);
  const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.24, 0.42), eyeMat);
  eyeL.position.set(0.82, 0.65, 4.0);
  const eyeR = eyeL.clone(); eyeR.position.x = -0.82;
  const hornL = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.6, 0.9), spine);
  hornL.position.set(0.55, 1.25, 2.9);
  const hornR = hornL.clone(); hornR.position.x = -0.55;
  headGrp.add(skull, snout, jaw, eyeL, eyeR, hornL, hornR);
  root.add(headGrp);

  // 分段龙尾
  const tailSegs = [];
  for (let i = 0; i < 7; i++) {
    const s = 1 - i * 0.09;
    const seg = new THREE.Mesh(new THREE.BoxGeometry(1.1 * s, 0.95 * s, 1.2), obs);
    seg.position.set(0, 0, -3.1 - i * 1.15);
    root.add(seg);
    tailSegs.push(seg);
  }

  // 左右巨翼（内翼 + 外翼双段关节，扇动更像真龙）
  const makeWing = side => {
    const inner = new THREE.Group();
    inner.position.set(side * 1.1, 0.6, 0.6);
    const spar1 = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.32, 0.45), spine);
    spar1.position.set(side * 2.2, 0, 0);
    const web1 = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.08, 3.6), wingMem);
    web1.position.set(side * 2.2, -0.06, -1.6);
    inner.add(spar1, web1);

    const outer = new THREE.Group();
    outer.position.set(side * 4.3, 0, 0);
    const spar2 = new THREE.Mesh(new THREE.BoxGeometry(5.0, 0.24, 0.35), spine);
    spar2.position.set(side * 2.5, 0, -0.3);
    const web2 = new THREE.Mesh(new THREE.BoxGeometry(5.0, 0.06, 3.2), wingMem);
    web2.position.set(side * 2.5, -0.05, -1.8);
    outer.add(spar2, web2);
    inner.add(outer);
    root.add(inner);
    return { inner, outer };
  };
  const wingL = makeWing(1), wingR = makeWing(-1);

  // 龙息锥光束（俯冲吐息时点亮，收窄锥角避免画面洗白）
  const breathGeo = new THREE.ConeGeometry(1.9, 14, 18, 1, true);
  breathGeo.translate(0, -7, 0);
  breathGeo.rotateX(-Math.PI / 2);
  const breath = new THREE.Mesh(breathGeo, new THREE.MeshBasicMaterial({ color: '#d840ff', opacity: 0.36, side: THREE.DoubleSide, ...ADD }));
  breath.position.set(0, 0.1, 5.6);
  breath.visible = false;
  headGrp.add(breath);

  root.visible = false;
  return {
    group: root,
    // posAt(t) -> { pos:[x,y,z], dir:[dx,dy,dz], breathing:bool, scale?:number }
    update(t, info) {
      if (!info) { root.visible = false; return; }
      root.visible = true;
      root.position.set(...info.pos);
      const tgt = [info.pos[0] + info.dir[0], info.pos[1] + info.dir[1], info.pos[2] + info.dir[2]];
      root.lookAt(...tgt);
      root.scale.setScalar(info.scale ?? 1.0);
      const flap = Math.sin(t * 5.2);
      const flap2 = Math.sin(t * 5.2 - 0.65);
      wingL.inner.rotation.z = flap * 0.52;
      wingL.outer.rotation.z = flap2 * 0.42;
      wingR.inner.rotation.z = -flap * 0.52;
      wingR.outer.rotation.z = -flap2 * 0.42;
      headGrp.rotation.x = Math.sin(t * 2.6) * 0.08 + (info.breathing ? 0.18 : 0);
      jaw.rotation.x = info.breathing ? 0.42 : 0.06 + Math.abs(Math.sin(t * 3.1)) * 0.08;
      breath.visible = !!info.breathing;
      if (breath.visible) {
        breath.scale.set(1 + 0.15 * Math.sin(t * 24), 1 + 0.15 * Math.cos(t * 21), 1);
      }
      tailSegs.forEach((seg, i) => {
        seg.position.x = Math.sin(t * 4.5 - i * 0.55) * (0.18 * (i + 1));
        seg.position.y = Math.cos(t * 3.2 - i * 0.4) * (0.10 * (i + 1));
      });
    },
  };
}

// ---------------------------------------------------------------- 龙息掀翻桥面碎块飞溅
export function makeDebrisBurst(origin, seed = 909) {
  const g = new THREE.Group();
  const r = rng(seed);
  const blocks = ['stone_bricks', 'planks', 'cobble', 'obsidian'];
  const list = [];
  for (let i = 0; i < 28; i++) {
    const m = blockMesh(blocks[i % blocks.length], 0.42 + r() * 0.25);
    const ang = r() * Math.PI * 2, sp = 3.5 + r() * 7.0;
    list.push({
      m,
      p0: [origin[0] + (r() - 0.5) * 3.5, origin[1] + r() * 0.8, origin[2] + (r() - 0.5) * 3.5],
      v: [Math.cos(ang) * sp, 4.5 + r() * 7.5, Math.sin(ang) * sp],
      rot: [(r() - 0.5) * 9, (r() - 0.5) * 9, (r() - 0.5) * 9],
    });
    g.add(m);
  }
  g.visible = false;
  return {
    group: g,
    update(t, t0, dur = 2.4) {
      const dt = t - t0;
      g.visible = dt >= 0 && dt < dur;
      if (!g.visible) return;
      const sc = clamp(1 - (dt / dur) * 0.7);
      for (const b of list) {
        b.m.position.set(b.p0[0] + b.v[0] * dt, b.p0[1] + b.v[1] * dt - 8.5 * dt * dt, b.p0[2] + b.v[2] * dt);
        b.m.rotation.set(b.rot[0] * dt, b.rot[1] * dt, b.rot[2] * dt);
        b.m.scale.setScalar(sc);
      }
    },
  };
}
