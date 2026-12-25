#!/usr/bin/env node
/**
 * 跨平台 16:9 复古剪纸固定封面渲染器（Windows / macOS / Linux，零外部依赖）
 * 用法：node templates/cover/render-cover.mjs <cover.json> <output.png> [--chrome <path>]
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

function findChrome(explicit) {
  if (explicit && fs.existsSync(explicit)) return explicit;
  if (process.env.CHROME_PATH && fs.existsSync(process.env.CHROME_PATH)) return process.env.CHROME_PATH;
  const home = os.homedir();
  const candidates = [
    // Windows
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
    // macOS
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    path.join(home, 'Applications/Google Chrome.app/Contents/MacOS/Google Chrome'),
    '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
    '/Applications/Chromium.app/Contents/MacOS/Chromium',
    '/Applications/Brave Browser.app/Contents/MacOS/Brave Browser',
  ];
  for (const p of candidates) {
    if (fs.existsSync(p)) return p;
  }
  // Linux / PATH
  for (const cmd of ['google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser', 'microsoft-edge']) {
    try {
      const p = execFileSync(process.platform === 'win32' ? 'where' : 'which', [cmd], { encoding: 'utf8' }).trim().split(/\r?\n/)[0];
      if (p && fs.existsSync(p)) return p;
    } catch {}
  }
  return null;
}

const args = process.argv.slice(2);
let explicitChrome = null;
const pos = [];
for (let i = 0; i < args.length; i++) {
  if (args[i] === '--chrome' && args[i + 1]) {
    explicitChrome = args[++i];
  } else {
    pos.push(args[i]);
  }
}

const [cfgArg, outArg] = pos;
if (!cfgArg || !outArg) {
  console.error('用法: node render-cover.mjs <cover.json> <output.png> [--chrome <路径>]');
  process.exit(2);
}

const here = path.dirname(fileURLToPath(import.meta.url));
const cfgPath = path.resolve(cfgArg);
const outPath = path.resolve(outArg);
const htmlPath = path.join(here, 'cover.html');

const data = JSON.parse(fs.readFileSync(cfgPath, 'utf8'));
const resolveLocal = (val) => {
  if (!val || /^(https?:|file:|data:)/i.test(val)) return val;
  const fromCfg = path.resolve(path.dirname(cfgPath), val);
  if (fs.existsSync(fromCfg)) return pathToFileURL(fromCfg).href;
  const fromTpl = path.resolve(here, val);
  if (fs.existsSync(fromTpl)) return pathToFileURL(fromTpl).href;
  return pathToFileURL(fromCfg).href;
};

for (const key of ['rightImage', 'ipAvatar']) {
  if (data[key]) data[key] = resolveLocal(data[key]);
}
if (data.rightCompare) {
  if (data.rightCompare.before) data.rightCompare.before = resolveLocal(data.rightCompare.before);
  if (data.rightCompare.after) data.rightCompare.after = resolveLocal(data.rightCompare.after);
}

const b64 = Buffer.from(JSON.stringify(data), 'utf8').toString('base64');
const targetUrl = `${pathToFileURL(htmlPath).href}#data=${encodeURIComponent(b64)}`;

fs.mkdirSync(path.dirname(outPath), { recursive: true });

const chrome = findChrome(explicitChrome);
if (!chrome) {
  console.error('未找到 Chrome / Edge / Chromium，请安装后重试或通过 --chrome / CHROME_PATH 指定路径');
  process.exit(1);
}

execFileSync(chrome, [
  '--headless=new',
  '--disable-gpu',
  '--hide-scrollbars',
  '--force-device-scale-factor=1',
  '--window-size=1920,1080',
  '--virtual-time-budget=2000',
  `--screenshot=${outPath}`,
  targetUrl,
], { stdio: 'pipe' });

if (!fs.existsSync(outPath) || fs.statSync(outPath).size < 10000) {
  console.error(`封面渲染失败或文件异常: ${outPath}`);
  process.exit(1);
}
console.log(`✓ 封面已生成: ${outPath} (${(fs.statSync(outPath).size / 1024).toFixed(1)} KB)`);
