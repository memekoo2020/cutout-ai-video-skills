<div align="center">

# ✂️ Cutout AI Video Skills

### 16:9 横屏「复古剪纸」AI 小白科普视频 · 全流程 Agent Skills 套件与零 Python 工具链

[![Node.js](https://img.shields.io/badge/Node.js-%3E%3D22.0-132d4a?style=flat-square&logo=node.js&logoColor=f4ecdb)](https://nodejs.org/)
[![Zero Python](https://img.shields.io/badge/Python-Zero%20Dependency-ef7200?style=flat-square)](package.json)
[![Platform](https://img.shields.io/badge/Platform-Windows%20%7C%20macOS%20%7C%20Linux-221414?style=flat-square)](#快速开始)
[![Skills](https://img.shields.io/badge/Agent%20Skills-5%20Self--Contained-d41928?style=flat-square)](#技能矩阵)
[![License: MIT](https://img.shields.io/badge/License-MIT-132d4a?style=flat-square)](LICENSE)

**面向 Antigravity · Claude Code · Cursor · Codex 的一站式视频生产流水线**  
三层评论区抓选题 → 固定 16:9 复古剪纸封面 → 实时热梗 + 钩中钩口播 + 三道自审 → 分幕配音合并 → 15fps 剪纸动画 → 4 路并行渲染 → 48kHz 真实纸张音效混音 → 硬性验收交付

[效果预览](#效果预览) · [核心特性](#核心特性) · [技能矩阵](#技能矩阵) · [全流程架构](#全流程架构) · [快速开始](#快速开始) · [命令行与目录](#命令行与目录) · [常见问题](#常见问题)

</div>

---

## 效果预览

> 专为「**不露脸、横屏 16:9（1920×1080）、大白话讲透 AI 术语 + 30 秒酷炫轻实操**」的知识博主设计，一鱼多吃同步适配抖音横屏、B 站、小红书、视频号。

<table>
  <tr>
    <th align="center" width="50%">🎨 16:9 复古剪纸固定封面模板</th>
    <th align="center" width="50%">🎬 15fps 复古剪纸动画样板（实渲预览）</th>
  </tr>
  <tr>
    <td align="center">
      <img src="docs/preview-cover.png" alt="16:9 复古剪纸固定封面示例" width="100%" />
      <br />
      <sub>支持 Before/After 对比卡 · 单图卡 · 网点插画三种模式，一键换文案与专属头像</sub>
    </td>
    <td align="center">
      <img src="docs/preview-demo.gif" alt="16:9 复古剪纸动画预览" width="100%" />
      <br />
      <sub>揉皱奶油纸底 · 15fps 拍纸停格 · 彩纸横扫转场 · 底部白纸条红标关键词字幕</sub>
    </td>
  </tr>
</table>

---

## 核心特性

| 亮点 | 解决什么真实痛点 |
| :--- | :--- |
| **🧩 5 个 100% 自包含 Skills** | 无需到处找第三方依赖 Skill：直接内置「去 AI 味 + 相邻句三关系逻辑 + 平台合规三道终审」「一拍一重音字幕切分」「四平台发布包装包」。 |
| **🛑 3 道人工签字硬门禁** | ① 选题+封面+终稿口播签字 → ② 7 幕静帧视觉核验签字 → ③ `ffprobe` + 4 关键帧 + 发布包交付，绝不盲渲返工。 |
| **⚡ 4 路并行渲染提速 ~3x** | 纯 2D Canvas 避开多进程 WebGL 抢显卡崩溃，按整数帧边界自动切分并发渲染并无损拼接，`ffprobe` 自动核验总帧数。 |
| **🔊 开箱自带无版权剪纸音效** | `npm run gen-sfx` 纯代码合成 6 类 48kHz 立体声纸张滑动 / 撕纸横扫 / 拍纸重音 / 相机快门 / 弹窗 / 风声 WAV，零版权风险，也支持替换自定义音效库。 |
| **🌍 零 Python 跨平台开箱即用** | 纯 Node.js（≥ 22）运行于 Windows / macOS / Linux，自带一键初始化 `setup`、一键环境体检 `doctor` 与多客户端 Skill 安装器 `install-skills`。 |

---

## 技能矩阵

每个 Skill 既能由总控串联全流程，也可以在你的 AI 客户端里单独唤起：

| Skill | 职责定位 | 典型唤起指令 |
| :--- | :--- | :--- |
| **[cutout-ai-studio](skills/cutout-ai-studio/SKILL.md)** | 全流程总控指挥官（7 阶段调度 + 3 道门禁 + 四平台 `PUBLISH.md`） | `用 cutout-ai-studio 从头做一期 AI 小白科普视频` |
| **[cutout-topic-hunter](skills/cutout-topic-hunter/SKILL.md)** | 三层评论区漏斗抓选题（自家 → 同类爆款 → 官方号）+ 4 关立项打分 | `帮我按三层评论区找一个下一期 AI 小白选题` |
| **[cutout-meme-radar](skills/cutout-meme-radar/SKILL.md)** | 近 30 天中文网络热梗实时抓取、语义核验、平台合规筛查 + 常备词库 | `帮我查 2 个适合 AI 失忆痛点的新鲜热梗` |
| **[cutout-copywriter](skills/cutout-copywriter/SKILL.md)** | 第 4 秒起钩中钩逐拍兑现 + 真人口语 + 2.8s 快闪抄作业卡 + 内置三道终审 | `用 cutout-copywriter 写 EP02 口播稿并过三关审稿` |
| **[cutout-video-prod](skills/cutout-video-prod/SKILL.md)** | 分幕配音合并、一拍一重音字幕、7 幕静帧 QA、4 路并行渲染、48kHz 混音与硬验收 | `稿子定了，开始分幕配音并出 7 幕复古剪纸静帧` |

---

## 全流程架构

```mermaid
flowchart TD
    S1["阶段 1 · cutout-topic-hunter<br/>三层评论区抓痛点 + 4关立项卡"] --> S2["阶段 2 · 固定封面资产<br/>16:9 复古剪纸封面 + 390px 手机小图"]
    S2 --> S3["阶段 3 · cutout-meme-radar + cutout-copywriter<br/>1-2个新鲜热梗 + 第4秒钩中钩口播"]
    S3 --> S4["阶段 4 · 内置三道终审门禁<br/>去AI味 / 相邻句三关系 / 平台合规"]
    S4 --> G1{{"🛑 门禁 ① 人工签字<br/>选题 + 封面 + 终稿口播"}}
    G1 --> S5A["阶段 5A · 分幕配音与对齐<br/>tts-gemini / 自备WAV → merge-audio + 一拍一重音字幕"]
    S5A --> S5B["阶段 5B · 真实对比素材 + 7幕复古剪纸动画<br/>出全片 7 幕静帧自检"]
    S5B --> G2{{"🛑 门禁 ② 人工签字<br/>核验抄作业卡例句 / 开放结尾 / 字幕净空"}}
    G2 --> S6["阶段 6 · 4路并行渲染 + 48kHz 混音<br/>render-parallel → mix-audio → 封装 1080p MP4"]
    S6 --> S7["阶段 7 · 硬验收 + 多平台发布包<br/>ffprobe + 4关键帧抽检 + PUBLISH.md"]
    S7 --> G3{{"✅ 门禁 ③ 交付上线<br/>抖音横屏 / B站 / 小红书 / 视频号"}}
```

---

## 快速开始

### 前置环境
- **Node.js `>= 22.0.0`**（需内置 WebSocket 与 ESM）
- **Chrome / Edge / Chromium**（无头浏览器渲染封面与逐帧动画）
- **FFmpeg & FFprobe**（支持 `libx264` 与 `aac`；Windows 可 `winget install Gyan.FFmpeg`，macOS 可 `brew install ffmpeg`）
- **Git**（用于自动拉取上游复古剪纸渲染引擎）
- **Gemini API Key（可选）**：仅使用内置 `npm run tts` 自动配音时需要，也完全支持直接放入你自己的配音 WAV。

### 3 分钟跑起来

```bash
# 1. 克隆仓库并安装极简依赖（仅 @google/genai 与 dotenv）
git clone https://github.com/memekoo2020/cutout-ai-video-skills.git
cd cutout-ai-video-skills
npm install

# 2. 一键初始化（自动拉取复古剪纸引擎、合成 6 类内置音效、生成 creator-profile.md 和 .env）
npm run setup

# 3. 环境一键体检（逐项检查 Node / Chrome / FFmpeg / 引擎 / 音效 / API Key）
npm run doctor

# 4. 一键安装 5 个 Agent Skills 到你的 AI 客户端
# 支持 --target antigravity | claude | codex | cursor | --dir <自定义路径> | --all
npm run install-skills -- --target antigravity
```

初始化完成后：
1. 打开根目录生成的 `creator-profile.md`，改成你自己的频道名、定位与 10 期课表；
2. 把你的头像图片放到 `templates/cover/assets/`（默认使用无隐私矢量占位头像 `avatar-placeholder.svg`）；
3. 如需自动配音，在 `.env` 填入 `GEMINI_API_KEY`；
4. 直接对你的 AI 助手说：**「用 cutout-ai-studio 帮我做新一期 AI 小白科普视频」**！

---

## 命令行与目录

<details>
<summary><b>🛠 点击展开：完整 CLI 速查表（支持脱离 Agent 独立运行）</b></summary>

```bash
# 1. 渲染 16:9 复古剪纸封面（先试跑内置示例）
npm run cover -- templates/cover/cover.example.json tmp/demo-cover.png

# 2. 单句或批量分幕配音（Gemini 3.8 TTS，需 .env 配置 GEMINI_API_KEY）
npm run tts -- "为什么别人用 AI 出电影大片？" --voice Puck --out episodes/ep01/audio/s01.wav
npm run tts -- --batch episodes/ep01/scenes.json --outdir episodes/ep01/audio

# 3. 合并分幕 WAV（默认幕间 0.18s 呼吸间隔）并输出 scenes_timing.json
npm run merge-audio -- episodes/ep01/audio --out episodes/ep01/narration.wav --timing episodes/ep01/scenes_timing.json

# 4. 生成/重置 6 类内置无版权复古剪纸音效 WAV（输出至 assets/sfx/）
npm run gen-sfx

# 5. 4 路并行渲染 1920x1080 复古剪纸动画（自动寻 Chrome/FFmpeg + 校验总帧数）
npm run render -- episodes/ep01/index.html --out episodes/ep01/video_raw.mp4 --workers 4 --fps 30

# 6. 48kHz 立体声混音（人声自动归一 -16 dBFS + 纸张/拍纸/快门音效 + -1.2 dBFS 柔限幅）
npm run mix-audio -- --voice episodes/ep01/narration.wav --cues episodes/ep01/cues.json --out episodes/ep01/mixed_audio.wav

# 7. 封装最终成片（H.264 + AAC 48kHz 192kbps）
ffmpeg -y -i episodes/ep01/video_raw.mp4 -i episodes/ep01/mixed_audio.wav -map 0:v:0 -map 1:a:0 -c:v copy -c:a aac -b:a 192k -ar 48000 -ac 2 -shortest -movflags +faststart episodes/ep01/EP01_1080p.mp4
```

</details>

<details>
<summary><b>📂 点击展开：项目目录结构</b></summary>

```text
cutout-ai-video-skills/
├── docs/                           # README 预览封面与演示动图
├── skills/                         # 5 个自包含开源 Agent Skills
│   ├── cutout-ai-studio/           # 全流程总控 + 3道门禁 + 多平台发布包模板
│   ├── cutout-topic-hunter/        # 三层评论区抓选题 + 4关立项卡
│   ├── cutout-meme-radar/          # 实时中文热梗抓取 + 安全常备词库
│   ├── cutout-copywriter/          # 钩中钩口播成稿 + 内置三道终审门禁
│   └── cutout-video-prod/          # 配音/静帧QA/并行渲染/48kHz混音/硬验收指南
├── scripts/                        # 8 个跨平台纯 Node.js 工具脚本
│   ├── setup.mjs                   # 一键初始化（拉引擎、生音效、建模板配置）
│   ├── doctor.mjs                  # 一键环境体检
│   ├── install-skills.mjs          # 一键安装 Skills 到主流 AI 客户端
│   ├── tts-gemini.mjs              # Gemini 3.8 TTS 单句/批量分幕配音
│   ├── merge-audio.mjs             # 纯 Node 分幕 WAV 合并 + scenes_timing.json
│   ├── gen-sfx.mjs                 # 程序化合成 6 类无版权 48kHz 剪纸音效 WAV
│   ├── mix-audio.mjs               # 48kHz 立体声人声归一 + 音效混音器
│   └── render-parallel.mjs         # 4 路并行渲染 + 无损拼接 + ffprobe 帧校验
├── templates/                      # 开箱模板（不含任何个人隐私或硬编码路径）
│   ├── creator-profile.example.md  # 可定制的频道档案与 10 期课表模板
│   ├── cover/                      # 16:9 复古剪纸封面 HTML + 渲染器 + 矢量占位头像
│   └── episode/                    # 7 幕复古剪纸动画入门样板 + 时间轴/音效卡点示例
├── .env.example
├── package.json
└── LICENSE
```

</details>

---

## 常见问题

<details>
<summary><b>1. 不想用 Gemini TTS，可以用自己的录音或其他配音工具吗？</b></summary>

完全可以。只要把分幕配音放进 `episodes/epXX/audio/s01.wav` … `s07.wav`（标准 16-bit PCM WAV），后续的 `merge-audio`、`mix-audio` 和并行渲染全程不依赖 Gemini API。

</details>

<details>
<summary><b>2. 如何换成我自己的专业音效库？</b></summary>

运行 `mix-audio.mjs` 时加上 `--sfx-dir <你的音效目录>`，并在 `cues.json` 里填写对应文件名（支持 `.wav` / `.mp3` / `.m4a`）即可。

</details>

<details>
<summary><b>3. 如何把封面左下角头像和频道名换成我自己的？</b></summary>

把头像放到 `templates/cover/assets/my-avatar.jpg`，然后在 `cover.json` 里把 `"ipAvatar"` 改成 `"assets/my-avatar.jpg"`、把 `"ipName"` 改成你的频道名，重新运行 `npm run cover` 即可。

</details>

<details>
<summary><b>4. Windows 上跑 <code>render.mjs --stills</code> 报 <code>No such filter: 'vstack'</code> 怎么办？</b></summary>

部分精简版 FFmpeg 省略了 `vstack` 滤镜，这不影响单张 1920×1080 PNG 静帧正常写出；建议安装完整版 FFmpeg（Windows 可运行 `winget install Gyan.FFmpeg`），或在抽静帧时逐张单点截取。

</details>

---

## 致谢与协议

- 复古剪纸底层无头渲染引擎与动效美学致敬开源项目 **[chuspeeism/dashi-animationstyle](https://github.com/chuspeeism/dashi-animationstyle)**（本仓库不直接打包上游源码，通过 `npm run setup` 自动克隆至 `vendor/dashi-engine`）。
- 本项目基于 **[MIT License](LICENSE)** 开源。如果这套工作流帮到了你，欢迎点个 ⭐️ **Star** 支持！
