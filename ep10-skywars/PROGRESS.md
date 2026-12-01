# EP10 空岛战争 · 制作进度

> 设计：`docs/superpowers/specs/2026-12-02-ep10-skywars-design.md`。全程采用 **GitHub Actions 云端方案 1** 并行配音与 20 路 120 帧渲染，成品归档至 `D:\我的世界素材\空岛战争1`。

## 进度

- [x] 1. 仓库骨架、引擎底座与云端工作流（`cloud-tts.yml` / `cloud-render.yml`）
- [ ] 2. 查证 `facts.md` + 65 句旁白 `script.json` + 字体子集化
- [ ] 3. 3D 浮空群岛 `skyarena.js` + 特效 `skyfx.js` + 空岛 UI `skyui.js` + 单元测试
- [ ] 4. 10 场景关卡 `levels/*.js` + `scenes/skywars.js` + 双封面 + `leveltest` / `smoothtest` / 静帧目检
- [ ] 5. 云端 8 路并行配音（`cloud-tts.yml`）→ `encheck` + 真实时间轴 + S4 混音 → `EP10: render-ready`
- [ ] 6. 云端 20 路 1080p120 渲染（`cloud-render.yml`）→ 两遍分章 + 无缝音轨 + S1–S13 门禁 + Releases
- [ ] 7. 下载 Releases 归档至 `D:\我的世界素材\空岛战争1`、抽帧终验、更新 `README.md` 与 `PROGRESS.md`
