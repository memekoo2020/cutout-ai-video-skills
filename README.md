# Cutout AI Video Skills · 16:9 复古剪纸 AI 小白科普全流程套件

一套面向 **AI 编程助手（Antigravity / Claude Code / Cursor / Codex）** 的开源 Agent Skills 与零 Python 纯 Node.js 工具链，把「**三层评论区抓选题 → 固定 16:9 复古剪纸封面 → 实时热梗 + 钩中钩口播 + 三道自审 → 分幕配音与合并 → 15fps 复古剪纸动画 → 4 路并行渲染 → 48kHz 真实纸张音效混音 → ffprobe + 关键帧硬验收 → 多平台发布包**」完整打通。

> 专为「**不露脸、横屏 16:9（1920×1080）、大白话讲 AI 术语 + 酷炫轻实操**」的知识博主打造，一鱼多吃适配抖音横屏、B 站、小红书、视频号。

---

## 效果预览

| 16:9 复古剪纸固定封面模板（可换图 / 对比卡 / 自定义头像） | 16:9 复古剪纸动画样板（15fps 拍纸停格 + 彩纸横扫转场 + 关键词垫纸字幕） |
| :---: | :---: |
| ![16:9 复古剪纸固定封面示例](docs/preview-cover.png) | ![16:9 复古剪纸动画预览](docs/preview-demo.gif) |

---

## 核心特性

- **5 个 100% 自包含 Agent Skills**：无需额外安装其他 Skill，直接内置「三道终审门禁（去 AI 味 + 相邻句三关系逻辑 + 抖音/星图合规）」、「一拍一重音」字幕切分规范和多平台发布包模板。
- **3 道人工签字硬门禁**：① 选题 + 封面 + 终稿口播签字 → ② 7 幕静帧视觉核验签字 → ③ 终片 `ffprobe` + 4 关键帧 + 发布包交付，绝不盲渲浪费时间。
- **零 Python、跨平台纯 Node.js（Windows / macOS / Linux）**：自动探测 Chrome/Edge 与 FFmpeg，内置一键环境体检（`doctor`）和一键初始化（`setup`）。
- **开箱自带无版权复古剪纸音效合成器**：`npm run gen-sfx` 纯代码合成 6 类 48kHz 立体声纸张滑动 / 撕纸横扫 / 拍纸重音 / 相机快门 / 弹窗 / 风声 WAV，零版权风险，也支持替换成你自己的 MP3/WAV 音效库。
- **4 路并行渲染加速**：纯 2D Canvas 无 WebGL 抢显卡冲突，按精确帧边界切片并发渲染并无损拼接，100 秒 1080p 成片提速约 3 倍。

---

## 7 阶段全流程架构

```text
阶段 1 选题立项     ──▶ cutout-topic-hunter（Tier1自家评论 → Tier2同类爆款评论 → Tier3官方号评论 + 4关立项卡）
阶段 2 固定封面     ──▶ templates/cover/render-cover.mjs（Before/After对比卡 + 左下角固定IP名牌 + 390px小图自检）
阶段 3 口播成稿     ──▶ cutout-meme-radar（近30天安全轻热梗）+ cutout-copywriter（第4秒起钩中钩逐拍兑现 + 真人口语）
阶段 4 三道终审     ──▶ 内置去AI味 + 相邻句逻辑 + 平台合规预审
                       ══════════ 🛑 门禁 ①：选题 + 封面 + 终稿口播签字 ══════════
阶段 5 视听与动画   ──▶ cutout-video-prod：分幕TTS配音 → 纯Node合并对齐 → 真实对比素材 → 7幕复古剪纸静帧QA
                       ══════════ 🛑 门禁 ②：7 幕静帧视觉与文字核验签字 ══════════
阶段 6 并行出片     ──▶ 4路并行渲染 → 48kHz人声归一+纸张音效混音 → 封装1080p MP4 → ffprobe + 4关键帧抽检
阶段 7 包装发布     ──▶ 输出多平台 PUBLISH.md（抖音横屏 / B站 / 小红书 / 视频号标题、简介、话题、置顶评论）
                       ══════════ 🛑 门禁 ③：成片 + 验收证据 + 发布包交付 ══════════
```

---

## 环境前置条件

| 依赖 | 最低要求 | 说明 |
| :--- | :--- | :--- |
| **Node.js** | `>= 22.0.0` | 需要内置 `WebSocket` 与 ESM 支持 |
| **Chrome / Edge / Chromium** | 任意现代版本 | 无头浏览器渲染封面与逐帧动画截图 |
| **FFmpeg & FFprobe** | 任意支持 `libx264` + `aac` 版本 | 视频编码、无损拼接、媒体参数核验与抽帧 |
| **Git** | 任意版本 | `npm run setup` 自动拉取上游复古剪纸渲染引擎 |
| **Gemini API Key**（可选） | Google AI Studio 免费/付费 Key | 仅在用内置 `scripts/tts-gemini.mjs` 配音时需要；你也可以换成任何自己习惯的配音工具（如 Edge TTS / 剪映 / Fish Audio 等） |

---

## 3 分钟快速开始

```bash
# 1. 克隆仓库并安装极简依赖（仅 @google/genai 和 dotenv）
git clone https://github.com/memekoo2020/cutout-ai-video-skills.git
cd cutout-ai-video-skills
npm install

# 2. 一键初始化（自动拉取复古剪纸引擎、合成 6 种内置剪纸音效、生成 creator-profile.md 和 .env）
npm run setup

# 3. 环境一键体检（检查 Node / Chrome / FFmpeg / 引擎 / 音效 / API Key）
npm run doctor

# 4. 一键安装 5 个 Agent Skills 到你的 AI 客户端
# 支持 --target antigravity | claude | codex | cursor | custom，或 --all 全部安装
npm run install-skills -- --target antigravity
```

安装完成后：
1. 编辑项目根目录生成的 `creator-profile.md`，把频道名、受众和 10 期课表改成你自己的；
2. 如需使用 Gemini 3.8 TTS 自动配音，打开 `.env` 填入 `GEMINI_API_KEY`；
3. 把你的专属头像放进 `templates/cover/assets/`（默认使用内置复古剪纸矢量占位头像 `avatar-placeholder.svg`）；
4. 直接对你的 AI 助手说：**「用 cutout-ai-studio 帮我做新一期 AI 小白科普视频」** 或 **「帮我从评论区抓个选题」**！

---

## CLI 工具速查表

所有脚本均为纯 Node.js（零 Python 依赖），既可由 Agent 自动调用，也能手动独立运行：

```bash
# 1. 生成 16:9 复古剪纸封面（先试跑内置示例）
npm run cover -- templates/cover/cover.example.json tmp/demo-cover.png

# 2. 单句或批量分幕配音（Gemini 3.8 TTS，需 .env 配好 GEMINI_API_KEY）
npm run tts -- "为什么别人用 AI 出电影大片？" --voice Puck --out episodes/ep01/audio/s01.wav
npm run tts -- --batch episodes/ep01/scenes.json --outdir episodes/ep01/audio

# 3. 合并分幕 WAV（默认幕间 0.18s 呼吸间隔）并生成 scenes_timing.json
npm run merge-audio -- episodes/ep01/audio --out episodes/ep01/narration.wav --timing episodes/ep01/scenes_timing.json

# 4. 生成/重置 6 种内置无版权复古剪纸音效 WAV（到 assets/sfx/）
npm run gen-sfx

# 5. 4 路并行渲染 1920x1080 复古剪纸动画（自动寻 Chrome/FFmpeg + 校验总帧数）
npm run render -- episodes/ep01/index.html --out episodes/ep01/video_raw.mp4 --workers 4 --fps 30

# 6. 48kHz 立体声混音（人声自动归一 -16 dBFS + 纸张/拍纸/快门音效 + -1.2 dBFS 防削波）
npm run mix-audio -- --voice episodes/ep01/narration.wav --cues episodes/ep01/cues.json --out episodes/ep01/mixed_audio.wav

# 7. 封装最终成片（H.264 + AAC 48kHz 192kbps）
ffmpeg -y -i episodes/ep01/video_raw.mp4 -i episodes/ep01/mixed_audio.wav -map 0:v:0 -map 1:a:0 -c:v copy -c:a aac -b:a 192k -ar 48000 -ac 2 -shortest -movflags +faststart episodes/ep01/EP01_1080p.mp4
```

---

## 目录结构

```text
cutout-ai-video-skills/
├── skills/                         # 5 个自包含开源 Agent Skills
│   ├── cutout-ai-studio/           # 全流程总控 + 3道门禁 + 多平台发布包模板
│   ├── cutout-topic-hunter/        # 三层评论区抓选题 + 4关立项卡
│   ├── cutout-meme-radar/          # 实时中文热梗抓取 + 安全常备词库
│   ├── cutout-copywriter/          # 钩中钩口播成稿 + 内置三道终审门禁
│   └── cutout-video-prod/          # 配音/静帧QA/并行渲染/48kHz混音/硬验收指南
├── scripts/                        # 8 个跨平台纯 Node.js 工具脚本
│   ├── setup.mjs                   # 一键初始化（拉引擎、生音效、建模板配置）
│   ├── doctor.mjs                  # 一键环境体检
│   ├── install-skills.mjs          # 一键把 Skills 安装到各大 AI 客户端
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

---

## 常见问题（FAQ）

1. **我不想用 Gemini TTS，可以用自己的录音或其他配音吗？**
   完全可以！只要把各幕配音放进 `episodes/epXX/audio/s01.wav` … `s07.wav`（统一 16-bit PCM WAV 即可），后续 `merge-audio`、`mix-audio` 和并行渲染完全不依赖 Gemini API。
2. **如何换成我自己的专业音效库？**
   在运行 `mix-audio.mjs` 时加上 `--sfx-dir <你的音效目录>`，并在 `cues.json` 里写对应文件名（支持 `.wav` / `.mp3` / `.m4a`）即可。
3. **如何把封面左下角头像换成我自己的？**
   把你的头像图片放到 `templates/cover/assets/my-avatar.jpg`，然后在 `cover.json` 中把 `"ipAvatar"` 改成 `"assets/my-avatar.jpg"`（或相对 `cover.json` 的路径）重新跑 `npm run cover` 即可。
4. **Windows 上跑 `render.mjs --stills` 报 `No such filter: 'vstack'` 怎么办？**
   这是部分精简版 FFmpeg 缺少 `vstack` 滤镜导致的，不影响单张 1920×1080 静帧 PNG 输出；建议安装完整版 FFmpeg（Windows 可运行 `winget install Gyan.FFmpeg`），或逐张单点截取静帧。

---

## 致谢（Credits）

- 复古剪纸底层无头渲染引擎与动效美学致敬开源项目 **[chuspeeism/dashi-animationstyle](https://github.com/chuspeeism/dashi-animationstyle)**（本仓库不直接打包上游代码，通过 `npm run setup` 自动克隆至 `vendor/dashi-engine`）。
- 开源协议：**MIT License**，欢迎 Star、Fork 与二次定制！
