# EP10 空岛战争 · 制作进度

> 全程采用 **GitHub Actions 云端方案 1**（8 路并行 Qwen3-TTS 配音 + 20 路 1080p120 并行渲染 + 自动 S1–S13 门禁），零本机重负载，成品已归档至 `D:\我的世界素材\空岛战争1\` 并同步推送至 `https://github.com/z3363225414/kdzz1`。

## 进度

- [x] 1. 仓库骨架、引擎底座与云端工作流（`cloud-tts.yml` / `cloud-render.yml`）
- [x] 2. 查证 21 条史实 `facts.md` + 64 句旁白 `script.json`（`lintscript` 0 error / 0 warning）+ 6 份子集化 `.woff2` 字体（`missing_han=0`）
- [x] 3. 3D 浮空群岛 `skyarena.js`（8,490 体素 / 12 主题外岛 / 4 副中岛 / 中岛神殿）+ `skyfx.js` + `skyui.js` + 单元测试
- [x] 4. 10 场景关卡 `levels/*.js` + `scenes/skywars.js` + 双封面（16:9 / 4:3）+ `leveltest` / `smoothtest` / 静帧目检
- [x] 5. 云端 8 路并行配音（Run `#46738238085`）+ 5 句英文专名精修（Run `#46758630346`）→ `encheck` + 392.71s 真实时间轴 + S4 混音（`music under voice: 19.9 dB`）
- [x] 6. 云端 20 路 1080p120 渲染（Run `#46761093915`，47,125 帧 0 失败）→ 10 段两遍分章（77.78–80.91 MiB）+ 无缝音轨 + 90 kHz MPEG-TS 精确 `120/1` CFR 合片 + 60fps 8.3 Mbps 预览 + 云端 S1–S13 自动门禁 + GitHub Releases `ep10-skywars-full`
- [x] 7. 归档至 `D:\我的世界素材\空岛战争1\`、本地 `ffprobe` / PTS 唯一 `[128]` 帧精确校验、9 处接缝音画对齐复测、成片抽帧目检，更新 `README.md` 与 `PROGRESS.md`

## S1–S13 实测验收表

| 项 | 标准 | 实测结果 | 状态 |
|---|---|---|---|
| **S1 清晰度** | 抽帧对比原图拉普拉斯方差 > 0.5，无误触发全屏模糊 | 云端 5 处代表帧全过；本地抽检 `open` / `doom` / `ending` 编码帧锐利无块状噪点 | PASS |
| **S2 音画同步** | 精确 `120/1` CFR、0 丢帧、全接缝 ≤ 2 ms | `47,125 / 47,125` 帧，PTS 间隔唯一 `[128]` ticks；9 处章节接缝与 `mix.m4a` 互相关最大偏移 `-0.06 ms`（8/9 为 `+0.00 ms`） | PASS |
| **S3 黑边字幕** | 电影黑边场景字幕严格位于 138px 黑边上方 | `open` / `ending` 均设 `subLift = 162`，云端自动像素检测底部 120px 纯黑 + 本地抽帧目检通过 | PASS |
| **S4 混音信噪比** | 说话时配乐比人声低 ≥ 16 dB（目标 ≥ 18 dB），响度 -15 LUFS | `music under voice: 19.9 dB`（`music_gain = 0.24`），`mix.m4a` 48 kHz 立体声 198 kbps | PASS |
| **S5–S6 旁白与英文** | 全片 64 句零错读、外国专名保原名、零变速 | 64 句云端 Qwen3-TTS 克隆音色，5 句英文专名二次精修，CER ≤ 0.16 | PASS |
| **S7 关卡物理** | `leveltest.mjs` 全部动作可达无卡墙 | 9 实况关卡 `all levels OK` | PASS |
| **S8–S10 画面细节** | 空手开局、物品飞入快捷栏、原版斜向第一人称手持、双封面无遮挡 | `drop` 零帧空手开箱飞入，`cover.png` / `cover-4x3.png` 末影龙与主标题错落无遮挡 | PASS |
| **S11 分段体积** | 每段 ≤ 85 MiB，独立无缝音轨与独立 `.srt` | 10 段介于 `77.78–80.91 MiB`（码率 `13.97–25.09 Mbps`），`chapter_audio.py --check` 通过 | PASS |
| **S12 预览版** | 60fps 8 Mbps 清晰预览 | `1920×1080`、`60/1` CFR、`8,326 kbps`、`389.81 MiB` | PASS |
| **S13 120 帧丝滑度** | `smoothtest` + `probe` 转身 ≤ 180°/s、角加速度 ≤ 1500°/s² | `smooth OK`；全片 47,125 帧探针最高转身 `174 °/s`、最高角加速度 `1315 °/s²`、零跳变 | PASS |
