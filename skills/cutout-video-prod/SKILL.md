---
name: cutout-video-prod
description: 16:9 横屏复古剪纸视频完整工程与并行出片指南（跨平台纯 Node 开源版）。覆盖分幕 TTS 配音、纯 Node 合并音频与「一拍一重音」字幕时间轴、真实对比素材采集、复古剪纸 7 幕动画与静帧 QA、4 路并行渲染（scripts/render-parallel.mjs）、48kHz 真实纸张音效混音（scripts/mix-audio.mjs）及 ffprobe + 4 关键帧硬验收。触发词：做复古剪纸视频、开始配音出静帧、并行渲染复古剪纸、混音合成终片、cutout-video-prod。
---

# Cutout Video Prod · 16:9 复古剪纸视频制作与并行出片

本 Skill 覆盖从终稿口播 `SCRIPT.md` 到 1080p 最终成片的全套跨平台纯 Node.js 工程流水线（Windows / macOS / Linux 通用，零 Python 依赖）。首次使用前请确保已跑过 `npm run setup` 和 `npm run doctor`。

---

## 一、阶段 5A：分幕配音 + 合并对齐 + 「一拍一重音」字幕时间轴

### 1. 分幕配音（推荐按 s01–s07 分 7 个 WAV）
- **使用内置 Gemini 3.8 TTS**（需在 `.env` 配置 `GEMINI_API_KEY`）：
  ```bash
  # 准备 episodes/epXX/scenes.json（数组：[{"id":"s01","text":"..."}, ...]）
  node scripts/tts-gemini.mjs --batch episodes/epXX/scenes.json --outdir episodes/epXX/audio --voice Puck
  ```
- **或者使用用户自带配音**：只要把 `s01.wav` … `s07.wav`（标准 16-bit PCM WAV）放入 `episodes/epXX/audio/`，后续全流程照常运行！
- 分幕配音的核心优势：**哪一幕改词只重配那一幕**，每幕起止时间 100% 精确。

### 2. 纯 Node 合并 `narration.wav` 与 `scenes_timing.json`
```bash
node scripts/merge-audio.mjs episodes/epXX/audio --out episodes/epXX/narration.wav --timing episodes/epXX/scenes_timing.json --gap 0.18 --fps 30
```
该脚本自动按文件名排序拼接音频、在幕间插入 `0.18s` 自然呼吸停顿，并输出精确的 `scenes_timing.json`（含 `totalSec`、`fps`、`totalFrames` 及每幕 `start`/`end`/`duration`）。

### 3. 内置「一拍一重音」字幕切分规范（生成 `subtitles.srt` 与 `timeline.js`）
> 不强依赖外部字幕 Skill，直接按以下口播呼吸节奏切分即可：
- **每拍长度**：控制在 **5–9 字**（黄金 **6–7 字**），手机横屏小图也能一眼扫完，绝不出现两行长字幕遮挡画面；
- **重音独立成拍**：核心术语、反转词、数字、热梗（如“地摊买家秀”“暂停截图”）尽量落在单拍视觉中心，并在 `timeline.js` 中标出 `highlight` 关键词（渲染时自动垫朱砂红/藏蓝/活力橙剪纸块）；
- **对齐方式**：在每幕 `[start, end]` 区间内按各拍字数权重分配起止时间，同时写出 `episodes/epXX/subtitles.srt`、`subtitles.json` 和 `timeline.js`（参考 `templates/episode/timeline.example.js`）。

---

## 二、阶段 5B：真实对比素材采集（零伪造红线）

- 若本期需要 AI 生图对比（Before VS After）：
  - 用真实生图工具（如 Google Flow `Nano Banana` 16:9 2K、即梦、Midjourney 等）分别按「普通短句」和「优化后提示词」真实出图，保存至 `episodes/epXX/assets/compare_before.png` 和 `compare_after.png`；
  - 采集完成后必须视觉检查清晰度与反差，并同步更新 `episodes/epXX/cover.json` 的 `rightCompare` 重跑一遍封面！
- 若需要对话/工具截图：真实操作截图并打码隐私信息，再嵌进白边剪报相框。

---

## 三、阶段 5C：编写 7 幕复古剪纸 `index.html` 与强制静帧 QA

### 视觉基因规范（可基于 `templates/episode/index.html` 扩展）
- **画幅与停格感**：`1920×1080`（16:9），画面动作按 `15fps` 离散采样模拟手工拍纸/撕纸停格，成片封装 `30fps`；
- **统一配色**：揉皱奶油纸底 `#e8e0d0`、活力橙 `#ef7200`、深藏蓝 `#132d4a`、朱砂红 `#d41928`、牛皮纸 `#dacdb3`、白纸条 `#f3f2ee`；
- **必须实现的引擎接口**：幂等纯函数 `window.seek(t)`、`window.DURATION`、`window.TL`、`NOSUB`（`?nosub=1` 隐藏字幕）；
- **s06 快闪抄作业卡**：停留时间精确卡在 **2.5–3.2 秒**，右上角贴醒目橙条 `来不及看 · 直接暂停截图！`。

### 抽取 7 幕静帧（全量渲染前必做）
```bash
node vendor/dashi-engine/pipeline/render.mjs episodes/epXX/index.html --stills 2.5,18.0,42.0,65.0,79.0,88.8,97.5 --outdir episodes/epXX/stills
```
> **提示**：部分精简版 FFmpeg 不含 `vstack` 滤镜，若最后一步拼 `480宽检查.png` 报错，单张 1920×1080 PNG 静帧其实已经写完，直接检查即可；另重截单张静帧时 `render.mjs` 会把同前缀旧静帧挪进 `stills/旧静帧/`，记得把未改动帧拷回。

### 🛑 门禁 ② 静帧必检清单（给用户看之前先自己逐项查完）
1. **抄作业卡例句核验**：s06 卡片每一行的「例：」必须是**可直接复制使用的真实提示词/操作原文**，绝不能写成效果形容词！
2. **结尾互动开放性核验**：s07 互动条必须是**开放式吐槽/提问**，不给过窄二选一。
3. **安全净空核验**：主卡片、对比图与底部白纸字幕条无重叠、无文字溢出或截断。
4. **图文一致核验**：Before/After 标签未贴反、期数 `EPXX` 与频道名准确。

用户明确确认静帧后，再进入阶段 6 全量并行渲染！

---

## 四、阶段 6：4 路并行渲染 + 48kHz 真实音效混音 + 硬性终检

### 6A. 4 路并行渲染（~3 倍提速）
复古剪纸采用纯 2D Canvas（不触发多进程 WebGL 显存抢占），直接运行内置并行渲染脚本：
```bash
node scripts/render-parallel.mjs episodes/epXX/index.html --out episodes/epXX/video_raw.mp4 --workers 4 --fps 30 --crf 18
```
脚本会自动探测 Chrome/Edge 与 FFmpeg，按整数帧边界切分 4 路并发渲染、无损拼接并用 `ffprobe` 校验总帧数。

### 6B. 48kHz 立体声混音（人声归一 + 复古剪纸音效）
1. 确保已通过 `npm run gen-sfx` 生成内置无版权音效（位于 `assets/sfx/`：`paper-slide.wav`、`paper-slice.wav`、`paper-slap.wav`、`camera-shutter.wav`、`ui-pop.wav`、`wind-swoosh.wav`），或者用 `--sfx-dir` 指定你自己的专业音效库；
2. 编写 `episodes/epXX/cues.json`（参考 `templates/episode/cues.example.json`，建议 14–18 记，`vol: 0.22–0.30` 不压人声）；
3. 运行混音器（自动把人声归一至 ~-16 dBFS 并做 -1.2 dBFS 柔和防削波限幅）：
```bash
node scripts/mix-audio.mjs --voice episodes/epXX/narration.wav --cues episodes/epXX/cues.json --out episodes/epXX/mixed_audio.wav
```

### 6C. 封装最终成片 MP4
```bash
ffmpeg -y -v error -i episodes/epXX/video_raw.mp4 -i episodes/epXX/mixed_audio.wav -map 0:v:0 -map 1:a:0 -c:v copy -c:a aac -b:a 192k -ar 48000 -ac 2 -shortest -movflags +faststart episodes/epXX/EPXX_1080p.mp4
```

### 6D. 硬性出片验收（无证据不得宣称完成）
1. **运行 `ffprobe` 核验参数**：确认视频流 `h264 / 1920x1080 / 30fps`、音频流 `aac / 48000Hz / stereo`、音画总时长误差 `< 0.1s`；
2. **从最终 MP4 抽取 4 张关键帧并亲眼检视**（片头、中段、高潮对比/抄作业卡、片尾），确认无黑屏、无花屏、无音画截断、无字幕出框；
3. 验收通过后，按 `cutout-ai-studio` 输出 `episodes/epXX/PUBLISH.md` 完成交付。
