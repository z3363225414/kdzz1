// EP10 空岛战争 · 2D 原版风游戏浮层 UI（严格避让底部字幕与快捷栏，不与任何黑边冲突）：
// - 右侧空岛记分板（剩余人数、击杀数、事件倒计时）
// - 开局 3-2-1 玻璃笼倒数
// - 左上角职业 Kits 卡片 / 被动技能 Perks 触发浮标 / 历史时间轴徽章
// - 顶部中心阶段事件横幅（Refill / Doom 末影龙 / VICTORY #1）
// - 右上角击杀播报条
import { W, H, clamp, E, prog, env } from './util.js';
import { FONT, pixelIcon } from './overlay.js';
import { mcText } from './hud.js';

function roundRect(g, x, y, w, h, r) {
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}

// 右侧空岛记分板（y=220 起，远离顶部击杀条和底部字幕）
export function drawSkyScoreboard(g, state = {}) {
  const { alive = 12, kills = 0, mode = 'INSANE', nextLabel = '首次刷新', nextTime = '02:58', urgent = false, alpha = 1 } = state;
  if (alpha <= 0) return;
  const w = 310, h = 232, x = W - w - 28, y = 240;
  g.save();
  g.globalAlpha *= alpha;
  roundRect(g, x, y, w, h, 8);
  g.fillStyle = 'rgba(12, 16, 26, 0.72)';
  g.fill();
  g.strokeStyle = urgent ? 'rgba(255, 80, 120, 0.75)' : 'rgba(255, 211, 106, 0.42)';
  g.lineWidth = 2;
  g.stroke();

  mcText(g, 'SKYWARS · 空岛战争', x + w / 2, y + 36, { size: 22, color: '#ffd36a', align: 'center' });
  g.fillStyle = 'rgba(255,255,255,0.16)';
  g.fillRect(x + 16, y + 48, w - 32, 2);

  const row = (ry, k, v, vc) => {
    mcText(g, k, x + 20, ry, { size: 21, color: '#cfd8e6' });
    mcText(g, v, x + w - 20, ry, { size: 22, color: vc, align: 'right' });
  };
  row(y + 84, '模式', mode, mode === 'INSANE' ? '#ff7060' : '#7ae898');
  row(y + 120, '存活玩家', `${alive} / 12`, alive <= 2 ? '#ff6b6b' : '#7ef0ff');
  row(y + 156, '本局击杀', `${kills}`, '#ffd36a');
  row(y + 194, nextLabel, nextTime, urgent ? '#ff5588' : '#a8ff78');
  g.restore();
}

// 开局 3-2-1 倒数（居中偏上，绝不压字幕）
export function drawCountdown(g, t, tStart) {
  const dt = t - tStart;
  if (dt < 0 || dt > 3.6) return;
  const idx = Math.floor(dt);
  const frac = dt - idx;
  const labels = ['3', '2', '1', 'GO!'];
  const colors = ['#ff6050', '#ffb840', '#ffe850', '#70ff88'];
  const lbl = labels[Math.min(3, idx)];
  const col = colors[Math.min(3, idx)];
  const sc = idx < 3 ? (1.45 - 0.45 * E.outCubic(clamp(frac / 0.35))) : (1.1 + 0.25 * E.outBack(clamp(frac / 0.3)));
  const a = idx < 3 ? clamp(1 - Math.max(0, frac - 0.72) / 0.25) : clamp(1 - Math.max(0, dt - 3.2) / 0.4);
  if (a <= 0) return;
  g.save();
  g.globalAlpha *= a;
  g.translate(W / 2, 330);
  g.scale(sc, sc);
  mcText(g, lbl, 0, 28, { size: 112, color: col, align: 'center' });
  g.restore();
}

// 左上角职业流派展示卡（drop 场景用）
export function drawKitStrip(g, t, t0, t1, activeIdx = 0) {
  const a = env(t, t0, t1, 0.35, 0.4);
  if (a <= 0) return;
  const kits = [
    { name: '生态学家 Ecologist', sub: '石斧 + 原木 · 极速劈箱抢中', icon: 'sprite:axe:axe_stone', col: '#7ef098' },
    { name: '骑士 Knight', sub: '锋利金剑 + 金盔 · 前期压制', icon: 'sprite:sword:sword_gold', col: '#ffd36a' },
    { name: '护甲师 Armorer', sub: '开局高防护甲 · 稳健换血', icon: 'sprite:chest:chest_iron', col: '#7ecbff' },
  ];
  const x = 36, y = 44, w = 440, rh = 68, gap = 10;
  g.save();
  g.globalAlpha *= a;
  kits.forEach((k, i) => {
    const ry = y + i * (rh + gap);
    const hi = i === activeIdx;
    roundRect(g, x, ry, w, rh, 10);
    g.fillStyle = hi ? 'rgba(26, 36, 56, 0.88)' : 'rgba(14, 18, 28, 0.68)';
    g.fill();
    g.strokeStyle = hi ? k.col : 'rgba(255,255,255,0.16)';
    g.lineWidth = hi ? 2.5 : 1.5;
    g.stroke();
    pixelIcon(g, k.icon, x + 38, ry + rh / 2, 40);
    g.font = `700 22px ${FONT.sans}`;
    g.fillStyle = hi ? k.col : '#e2e8f0';
    g.fillText(k.name, x + 74, ry + 30);
    g.font = `500 17px ${FONT.sans}`;
    g.fillStyle = '#b6c2d4';
    g.fillText(k.sub, x + 74, ry + 54);
  });
  g.restore();
}

// 左上角历史时间轴徽章（origin / perks / refill 穿插历史用，不遮挡准星）
export function drawHistoryCard(g, t, t0, t1, year, title, sub, accent = '#ffd36a') {
  const a = env(t, t0, t1, 0.35, 0.4);
  if (a <= 0) return;
  const slide = (1 - E.outCubic(prog(t, t0, 0.4))) * -40;
  const x = 36 + slide, y = 48, w = 520, h = 112;
  g.save();
  g.globalAlpha *= a;
  roundRect(g, x, y, w, h, 10);
  g.fillStyle = 'rgba(12, 16, 28, 0.84)';
  g.fill();
  g.strokeStyle = accent;
  g.lineWidth = 2.5;
  g.stroke();
  g.fillStyle = accent;
  g.fillRect(x, y + 12, 6, h - 24);
  g.font = `900 20px ${FONT.sans}`;
  g.fillStyle = accent;
  g.fillText(year, x + 24, y + 34);
  g.font = `900 28px ${FONT.serif}`;
  g.fillStyle = '#ffffff';
  g.fillText(title, x + 24, y + 68);
  g.font = `500 19px ${FONT.sans}`;
  g.fillStyle = '#c8d4e6';
  g.fillText(sub, x + 24, y + 96);
  g.restore();
}

// 左上角被动技能（Perks）触发成就式 Toast
export function drawPerkToast(g, t, t0, t1, slotY, title, sub, accent = '#ff6b50', icon = 'sprite:sword:sword_diamond') {
  const a = env(t, t0, t1, 0.25, 0.4);
  if (a <= 0) return;
  const slide = (1 - E.outBack(prog(t, t0, 0.35))) * -60;
  const x = 36 + slide, y = slotY, w = 440, h = 78;
  g.save();
  g.globalAlpha *= a;
  roundRect(g, x, y, w, h, 10);
  g.fillStyle = 'rgba(20, 14, 24, 0.88)';
  g.fill();
  g.strokeStyle = accent;
  g.lineWidth = 2.5;
  g.stroke();
  pixelIcon(g, icon, x + 42, y + h / 2, 42);
  g.font = `900 23px ${FONT.sans}`;
  g.fillStyle = accent;
  g.fillText(title, x + 78, y + 34);
  g.font = `500 18px ${FONT.sans}`;
  g.fillStyle = '#e8eef6';
  g.fillText(sub, x + 78, y + 60);
  g.restore();
}

// 顶部中心重要阶段事件横幅（Refill / Doom / VICTORY #1）
export function drawEventBanner(g, t, t0, t1, main, sub, color = '#ffd36a') {
  const a = env(t, t0, t1, 0.3, 0.5);
  if (a <= 0) return;
  const sc = 0.88 + 0.12 * E.outBack(prog(t, t0, 0.35));
  g.save();
  g.globalAlpha *= a;
  const gr = g.createLinearGradient(0, 0, W, 0);
  gr.addColorStop(0, 'rgba(10,8,16,0)');
  gr.addColorStop(0.5, 'rgba(10,8,16,0.72)');
  gr.addColorStop(1, 'rgba(10,8,16,0)');
  g.fillStyle = gr;
  g.fillRect(0, 130, W, 128);
  g.translate(W / 2, 192);
  g.scale(sc, sc);
  mcText(g, main, 0, -4, { size: 54, color, align: 'center' });
  mcText(g, sub, 0, 36, { size: 24, color: '#f0f4fa', align: 'center' });
  g.restore();
}

// 右上角击杀播报（y=48..190，完全位于记分板上方）
export function drawKillFeed(g, t, kills = []) {
  const vis = kills.filter(k => t >= k.t && t < k.t + 4.8);
  if (!vis.length) return;
  g.save();
  vis.forEach((k, idx) => {
    const a = env(t, k.t, k.t + 4.8, 0.18, 0.45);
    const y = 52 + idx * 42;
    g.globalAlpha = a;
    const text = k.text;
    g.font = `700 20px ${FONT.sans}`;
    const tw = g.measureText(text).width + 32;
    const x = W - tw - 28;
    roundRect(g, x, y, tw, 34, 6);
    g.fillStyle = 'rgba(14, 18, 28, 0.76)';
    g.fill();
    g.strokeStyle = k.color || 'rgba(255, 211, 106, 0.65)';
    g.lineWidth = 1.5;
    g.stroke();
    g.fillStyle = '#ffffff';
    g.fillText(text, x + 16, y + 24);
  });
  g.restore();
}
