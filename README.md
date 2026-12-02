# 我的世界小游戏起源 · EP10《空岛战争》（SkyWars）

> 全片采用 **1080p 120 帧（精确 `120/1` CFR，0 丢帧）** 高码率两遍编码，由 Three.js 体素实时引擎 + Qwen3-TTS 克隆旁白 + 原创程序化配乐与音效（S4 混音 `19.9 dB` 人声分离）制作，并通过 GitHub Actions 云端 20 路并行渲染与 **S1–S13 全项自动化验收**。

![EP10 空岛战争封面](ep10-skywars/out/cover.png)

## 成品下载

### 方式一：直接下载完整成片（推荐）
前往本仓库 **[GitHub Releases `ep10-skywars-full`](https://github.com/z3363225414/kdzz1/releases/tag/ep10-skywars-full)** 下载一键整合包：
- **完整版（1080p 120fps，793.21 MiB，16.94 Mbps）**：`ep10-skywars-1080p120-完整.mp4`（47,125 帧，PTS 唯一 `[128]` ticks，9 处章节接缝音画偏移 `±0.06 ms`）
- **60fps 预览版（1080p 60fps，389.81 MiB，8.33 Mbps）**：`ep10-skywars-60fps-preview.mp4`
- **完整外挂字幕**：`ep10-skywars-1080p120-完整.srt`
- **双封面**：`cover.png`（16:9 1920×1080）、`cover-4x3.png`（4:3 1440×1080）

### 方式二：仓库内 10 段高清分章（每段 ≤ 85 MiB，含无缝音轨与独立字幕）
全部 10 段成品位于 [`ep10-skywars/out/`](ep10-skywars/out/)，每段配有同名 `.srt` 字幕与双击合并脚本（Windows `合并成整条.bat` / macOS `合并成整条.command`）：

| 段号 | 场景 | 时间范围 | 时长 | 帧数 (120fps) | 体积 | 码率 | 文件 |
|---:|---|---|---:|---:|---:|---:|---|
| 第 1 段 | `open` 云海浮空群岛全景 | `00:00.00–00:26.00` | 26.00s | 3,120 | 77.78 MiB | 25.09 Mbps | `ep10-skywars-1080p120-第1段.mp4` |
| 第 2 段 | `drop` 玻璃笼碎裂与 Kits 职业 | `00:26.00–01:02.68` | 36.67s | 4,401 | 78.12 MiB | 17.87 Mbps | `ep10-skywars-1080p120-第2段.mp4` |
| 第 3 段 | `origin` 搭桥与 SkyBlock → CubeCraft 起源 | `01:02.68–01:49.58` | 46.90s | 5,628 | 78.53 MiB | 14.04 Mbps | `ep10-skywars-1080p120-第3段.mp4` |
| 第 4 段 | `voidkill` 雪球击退与零换血首杀 | `01:49.58–02:28.26` | 38.68s | 4,643 | 79.78 MiB | 17.30 Mbps | `ep10-skywars-1080p120-第4段.mp4` |
| 第 5 段 | `midrush` 冲中岛与 Normal / Insane | `02:28.26–03:12.35` | 44.09s | 5,290 | 79.57 MiB | 15.14 Mbps | `ep10-skywars-1080p120-第5段.mp4` |
| 第 6 段 | `perks` 推土机/主宰反杀与 Hypixel 2015 | `03:12.35–04:00.44` | 48.10s | 5,771 | 80.08 MiB | 13.97 Mbps | `ep10-skywars-1080p120-第6段.mp4` |
| 第 7 段 | `refill` 3:00 / 5:00 全图金光刷新与基岩版 | `04:00.44–04:41.12` | 40.67s | 4,881 | 78.78 MiB | 16.24 Mbps | `ep10-skywars-1080p120-第7段.mp4` |
| 第 8 段 | `pearl` 坠落末影珍珠极限拉回反攻 | `04:41.12–05:21.30` | 40.18s | 4,822 | 78.81 MiB | 16.45 Mbps | `ep10-skywars-1080p120-第8段.mp4` |
| 第 9 段 | `doom` 7:30 末影龙末日突袭与决赛收官 | `05:21.30–06:01.45` | 40.16s | 4,818 | 80.61 MiB | 16.84 Mbps | `ep10-skywars-1080p120-第9段.mp4` |
| 第 10 段 | `ending` 云海升镜与收尾 | `06:01.45–06:32.71` | 31.26s | 3,751 | 80.91 MiB | 21.31 Mbps | `ep10-skywars-1080p120-第10段.mp4` |
| **合计** | **10 章节** | **`00:00.00–06:32.71`** | **392.71s** | **47,125** | **793.21 MiB（无损整条）** | **16.94 Mbps** | **[Releases 下载完整版](https://github.com/z3363225414/kdzz1/releases/tag/ep10-skywars-full)** |

## 云端工作流复用

本仓库内置两套零本机 CPU 占用的 GitHub Actions 流水线：
- [`.github/workflows/cloud-tts.yml`](.github/workflows/cloud-tts.yml)：多机并行 Qwen3-TTS 配音、时间轴对齐、英文复检与 S4 混音。
- [`.github/workflows/cloud-render.yml`](.github/workflows/cloud-render.yml)：20 路矩阵 1080p120 渲染、两遍分章（≤ 85 MiB）、90 kHz MPEG-TS 精确 CFR 无损合片、60fps 8 Mbps 预览、S1–S13 自动门禁与 Releases 发布。

详细制作与验收记录见 [`ep10-skywars/PROGRESS.md`](ep10-skywars/PROGRESS.md) 与史实查证 [`ep10-skywars/facts.md`](ep10-skywars/facts.md)。
