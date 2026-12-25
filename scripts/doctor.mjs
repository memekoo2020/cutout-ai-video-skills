#!/usr/bin/env node
/**
 * 跨平台一键环境体检（零外部依赖，Windows / macOS / Linux 通用）
 * 检查项：Node >= 22、Chrome/Edge、FFmpeg/FFprobe、dashi-engine、内置 SFX、creator-profile.md、GEMINI_API_KEY
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function loadDotEnv(filePath) {
  const env = {};
  if (!fs.existsSync(filePath)) return env;
  for (const raw of fs.readFileSync(filePath, 'utf8').split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const eq = line.indexOf('=');
    if (eq <= 0) continue;
    const k = line.slice(0, eq).trim();
    let v = line.slice(eq + 1).trim();
    if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) {
      v = v.slice(1, -1);
    }
    env[k] = v;
  }
  return env;
}

const dotEnv = loadDotEnv(path.join(ROOT, '.env'));
const getEnv = (k) => process.env[k] || dotEnv[k] || '';

function findChrome() {
  const explicit = getEnv('CHROME_PATH');
  if (explicit && fs.existsSync(explicit)) return explicit;
  const home = os.homedir();
  const candidates = [
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    path.join(home, 'Applications/Google Chrome.app/Contents/MacOS/Google Chrome'),
    '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
    '/Applications/Chromium.app/Contents/MacOS/Chromium',
  ];
  for (const p of candidates) if (fs.existsSync(p)) return p;
  for (const cmd of ['google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser', 'microsoft-edge']) {
    try {
      const p = execFileSync(process.platform === 'win32' ? 'where' : 'which', [cmd], { encoding: 'utf8' }).trim().split(/\r?\n/)[0];
      if (p && fs.existsSync(p)) return p;
    } catch {}
  }
  return null;
}

function findFfTool(name) {
  const dir = getEnv('FFMPEG_DIR');
  const ext = process.platform === 'win32' ? '.exe' : '';
  if (dir) {
    const p = path.join(dir, name + ext);
    if (fs.existsSync(p)) return p;
  }
  try {
    execFileSync(name, ['-version'], { stdio: 'ignore' });
    return name;
  } catch {
    return null;
  }
}

let hardFails = 0;
const ok = (label, detail) => console.log(`  [OK]   ${label}: ${detail}`);
const warn = (label, detail, fix) => {
  console.log(`  [WARN] ${label}: ${detail}`);
  if (fix) console.log(`         -> 建议：${fix}`);
};
const fail = (label, detail, fix) => {
  hardFails++;
  console.log(`  [FAIL] ${label}: ${detail}`);
  if (fix) console.log(`         -> 修复：${fix}`);
};

console.log('=== Cutout AI Video Skills 环境体检 ===\n');

// 1. Node.js
const major = parseInt(process.versions.node.split('.')[0], 10);
if (major >= 22) ok('Node.js', `v${process.versions.node}（支持内置 WebSocket）`);
else fail('Node.js', `当前 v${process.versions.node}，需要 >= 22.0.0`, '前往 https://nodejs.org 升级 Node 22+');

// 2. Chrome / Edge
const chrome = findChrome();
if (chrome) ok('Chrome/Edge', chrome);
else fail('Chrome/Edge', '未检测到浏览器可执行文件', '安装 Google Chrome / Edge，或在 .env 中设置 CHROME_PATH');

// 3. FFmpeg / FFprobe
const ff = findFfTool('ffmpeg');
const fp = findFfTool('ffprobe');
if (ff && fp) ok('FFmpeg/FFprobe', `${ff} / ${fp}`);
else {
  const hint = process.platform === 'win32'
    ? '运行 winget install Gyan.FFmpeg 或在 .env 设置 FFMPEG_DIR'
    : process.platform === 'darwin'
      ? '运行 brew install ffmpeg'
      : '运行 sudo apt install ffmpeg';
  fail('FFmpeg/FFprobe', `缺失（ffmpeg=${ff || '无'}, ffprobe=${fp || '无'}）`, hint);
}

// 4. dashi-engine
const enginePath = path.join(ROOT, 'vendor', 'dashi-engine', 'pipeline', 'render.mjs');
if (fs.existsSync(enginePath)) ok('复古剪纸引擎', enginePath);
else warn('复古剪纸引擎', '尚未安装 vendor/dashi-engine', '运行 npm run setup 自动拉取 chuspeeism/dashi-animationstyle');

// 5. Built-in SFX
const sfxDir = path.join(ROOT, 'assets', 'sfx');
const sfxFiles = fs.existsSync(sfxDir) ? fs.readdirSync(sfxDir).filter((f) => f.endsWith('.wav')) : [];
if (sfxFiles.length >= 6) ok('内置剪纸音效', `已就绪 ${sfxFiles.length} 个 WAV（${sfxDir}）`);
else warn('内置剪纸音效', `当前 ${sfxFiles.length} 个 WAV`, '运行 npm run gen-sfx 生成 6 类无版权复古剪纸音效');

// 6. creator-profile.md
const profilePath = path.join(ROOT, 'creator-profile.md');
if (fs.existsSync(profilePath)) ok('频道档案', profilePath);
else warn('频道档案', '尚未创建 ./creator-profile.md', '运行 npm run setup 复制模板并填入你的频道信息');

// 7. GEMINI_API_KEY (optional)
const apiKey = getEnv('GEMINI_API_KEY');
if (apiKey && apiKey !== 'your_gemini_api_key_here') {
  ok('Gemini TTS 密钥', '已配置（可使用 npm run tts 自动配音）');
} else {
  warn('Gemini TTS 密钥', '未配置（仅使用内置自动配音时需要，可改用自备 WAV）', '在 .env 中填入 GEMINI_API_KEY');
}

console.log('');
if (hardFails > 0) {
  console.log(`体检结束：发现 ${hardFails} 项核心依赖缺失，请按上方提示修复后重试。`);
  process.exitCode = 1;
} else {
  console.log('体检通过：核心环境已就绪，可以开始创作！');
}
