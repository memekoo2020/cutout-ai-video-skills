#!/usr/bin/env node
/**
 * 跨平台 4 路并行复古剪纸渲染器（Windows / macOS / Linux，零外部依赖）
 *
 * 原理：
 * 1. 自动定位 Chrome/Edge、FFmpeg/FFprobe（支持 PATH 或 .env 的 CHROME_PATH / FFMPEG_DIR）与 vendor/dashi-engine；
 * 2. 按整数帧精确切分为 N 段并发渲染，各自独立临时目录与随机 CDP 端口；
 * 3. 使用 ffmpeg -f concat -safe 0 -c copy 无损拼接为完整 video_raw.mp4，并用 ffprobe 校验总帧数。
 */
import { spawn, execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DEFAULT_ENGINE = path.join(ROOT, 'vendor', 'dashi-engine', 'pipeline', 'render.mjs');

const HELP = `用法：
  node scripts/render-parallel.mjs <episodes/epXX/index.html> [选项]

选项：
  -o, --out <路径>       输出无音轨 MP4（默认：<页面目录>/video_raw.mp4）
  -w, --workers <n>      并行路数（默认 4，范围 1–8）
  --fps <n>              帧率（默认 30）
  --crf <n>              x264 质量 CRF（默认 18）
  --format <png|jpeg>    截图格式（默认 png）
  --quality <n>          jpeg 质量（默认 92）
  --duration <秒>        显式指定总时长（默认读取同目录 scenes_timing.json 或 narration.wav）
  --no-subtitle          传递给 render.mjs，不画字幕
  --chrome <路径>        手动指定 Chrome 路径（默认自动寻找 Chrome/Edge/Chromium）
  --engine <路径>        指定 dashi-engine/pipeline/render.mjs（默认：vendor/dashi-engine/pipeline/render.mjs）
  --keep-chunks          保留分片临时目录（调试用）
  -h, --help             显示帮助
`;

function die(msg) {
  console.error(`✗ ${msg}`);
  process.exit(1);
}

function loadDotEnv(filePath) {
  const env = {};
  if (!fs.existsSync(filePath)) return env;
  for (const raw of fs.readFileSync(filePath, 'utf8').split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const eq = line.indexOf('=');
    if (eq <= 0) continue;
    env[line.slice(0, eq).trim()] = line.slice(eq + 1).trim().replace(/^['"]|['"]$/g, '');
  }
  return env;
}

const dotEnv = loadDotEnv(path.join(ROOT, '.env'));
const getEnv = (k) => process.env[k] || dotEnv[k] || '';

function parseArgs(argv) {
  const o = { _: [], workers: 4, fps: 30, crf: 18, format: 'png', quality: 92 };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    const val = () => { if (i + 1 >= argv.length) die(`参数 ${a} 后面缺值`); return argv[++i]; };
    switch (a) {
      case '-h': case '--help': o.help = true; break;
      case '-o': case '--out': o.out = val(); break;
      case '-w': case '--workers': o.workers = parseInt(val(), 10); break;
      case '--fps': o.fps = +val(); break;
      case '--crf': o.crf = +val(); break;
      case '--format': o.format = val(); break;
      case '--quality': o.quality = +val(); break;
      case '--duration': o.duration = +val(); break;
      case '--no-subtitle': case '--nosub': o.noSub = true; break;
      case '--chrome': o.chrome = val(); break;
      case '--engine': o.engine = val(); break;
      case '--keep-chunks': o.keepChunks = true; break;
      default:
        if (a.startsWith('-')) die(`未知参数：${a}\n\n${HELP}`);
        o._.push(a);
    }
  }
  return o;
}

function findChrome(explicit) {
  if (explicit) return fs.existsSync(explicit) ? explicit : null;
  const envChrome = getEnv('CHROME_PATH');
  if (envChrome && fs.existsSync(envChrome)) return envChrome;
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

function resolveFfTools() {
  const dir = getEnv('FFMPEG_DIR');
  const ext = process.platform === 'win32' ? '.exe' : '';
  if (dir) {
    const ff = path.join(dir, 'ffmpeg' + ext);
    const fp = path.join(dir, 'ffprobe' + ext);
    if (fs.existsSync(ff) && fs.existsSync(fp)) {
      return { ffmpeg: ff, ffprobe: fp, extraPathDir: dir };
    }
  }
  try {
    execFileSync('ffmpeg', ['-version'], { stdio: 'ignore' });
    execFileSync('ffprobe', ['-version'], { stdio: 'ignore' });
    return { ffmpeg: 'ffmpeg', ffprobe: 'ffprobe', extraPathDir: null };
  } catch {
    die('找不到 ffmpeg / ffprobe：请安装 FFmpeg 或在 .env 设置 FFMPEG_DIR');
  }
}

function probeDuration(ffprobe, mediaFile) {
  try {
    const out = execFileSync(ffprobe, ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', mediaFile], { encoding: 'utf8' }).trim();
    const val = parseFloat(out);
    return Number.isFinite(val) && val > 0 ? val : null;
  } catch {
    return null;
  }
}

function probeFrameCount(ffprobe, videoFile) {
  for (const args of [
    ['-v', 'error', '-select_streams', 'v:0', '-count_packets', '-show_entries', 'stream=nb_read_packets', '-of', 'csv=p=0', videoFile],
    ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=nb_frames', '-of', 'csv=p=0', videoFile],
  ]) {
    try {
      const n = parseInt(execFileSync(ffprobe, args, { encoding: 'utf8' }).trim(), 10);
      if (Number.isFinite(n) && n > 0) return n;
    } catch {}
  }
  return null;
}

function detectDuration(opts, pageDir, ffprobe) {
  if (Number.isFinite(opts.duration) && opts.duration > 0) {
    return { sec: opts.duration, source: '--duration' };
  }
  for (const fname of ['scenes_timing.json', 'scenes_timing.example.json']) {
    const timingPath = path.join(pageDir, fname);
    if (fs.existsSync(timingPath)) {
      try {
        const data = JSON.parse(fs.readFileSync(timingPath, 'utf8'));
        if (Number.isFinite(data.totalSec) && data.totalSec > 0) return { sec: data.totalSec, source: fname };
        if (Number.isFinite(data.totalFrames) && data.totalFrames > 0) {
          const f = Number.isFinite(data.fps) && data.fps > 0 ? data.fps : opts.fps;
          return { sec: data.totalFrames / f, source: `${fname}(totalFrames)` };
        }
      } catch {}
    }
  }
  for (const name of ['narration.wav', 'mixed_audio.wav', '口播.wav']) {
    const p = path.join(pageDir, name);
    if (fs.existsSync(p)) {
      const dur = probeDuration(ffprobe, p);
      if (dur) return { sec: dur, source: name };
    }
  }
  die('无法自动判断视频时长：请传 --duration <秒>，或确保页面同目录存在 scenes_timing.json / narration.wav');
}

function fmtSec(ms) {
  const s = ms / 1000;
  if (s < 60) return `${s.toFixed(1)}s`;
  const m = Math.floor(s / 60);
  return `${m}m${(s - m * 60).toFixed(1)}s`;
}

function runWorker(idx, chunk, cfg, childEnv, activeProcs) {
  return new Promise((resolve, reject) => {
    const tag = `[W${idx + 1}]`;
    const args = [
      cfg.engine,
      cfg.html,
      '--no-audio',
      '--chrome', cfg.chrome,
      '--fps', String(cfg.fps),
      '--crf', String(cfg.crf),
      '--format', cfg.format,
      '--quality', String(cfg.quality),
      '--duration', cfg.alignedTotalSec.toFixed(6),
      '--from', chunk.fromSec.toFixed(6),
      '--to', chunk.toSec.toFixed(6),
      '--tmp', chunk.tmpDir,
      '-o', chunk.outFile,
    ];
    if (cfg.noSub) args.push('--no-subtitle');

    const proc = spawn(process.execPath, args, { env: childEnv, stdio: ['ignore', 'pipe', 'pipe'] });
    activeProcs.add(proc);

    let lastLog = 0;
    let errBuf = '';
    const handleLines = (buf, isErr) => {
      const text = buf.toString('utf8');
      if (isErr && errBuf.length < 8000) errBuf += text;
      for (const raw of text.split(/\r?\n/)) {
        const line = raw.trim();
        if (!line) continue;
        if (isErr || line.startsWith('✗') || line.includes('✓')) {
          console.log(`${tag} ${line}`);
        } else if (line.startsWith('帧 ')) {
          const now = Date.now();
          if (now - lastLog > 8000 || line.includes(`/${chunk.expectedFrames} `)) {
            lastLog = now;
            console.log(`${tag} ${line}`);
          }
        }
      }
    };

    proc.stdout.on('data', (d) => handleLines(d, false));
    proc.stderr.on('data', (d) => handleLines(d, true));
    proc.on('error', (err) => { activeProcs.delete(proc); reject(new Error(`${tag} 启动失败：${err.message}`)); });
    proc.on('close', (code) => {
      activeProcs.delete(proc);
      if (code !== 0) return reject(new Error(`${tag} 渲染失败（退出码 ${code}）\n${errBuf.slice(-1500)}`));
      if (!fs.existsSync(chunk.outFile) || fs.statSync(chunk.outFile).size < 1024) {
        return reject(new Error(`${tag} 输出分片缺失或异常：${chunk.outFile}`));
      }
      resolve(chunk);
    });
  });
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.help || !opts._.length) {
    console.log(HELP);
    process.exit(opts.help ? 0 : 1);
  }

  const html = path.resolve(opts._[0]);
  if (!fs.existsSync(html)) die(`找不到 HTML 页面：${html}`);

  const engine = path.resolve(opts.engine || DEFAULT_ENGINE);
  if (!fs.existsSync(engine)) die(`找不到渲染引擎（${engine}），请先运行 npm run setup 拉取 dashi-engine`);

  const chrome = findChrome(opts.chrome);
  if (!chrome) die('找不到 Chrome / Edge / Chromium，请安装或通过 --chrome / CHROME_PATH 指定');

  const ff = resolveFfTools();
  const pageDir = path.dirname(html);
  const fps = opts.fps;
  if (!(fps > 0 && fps <= 120)) die(`--fps 无效：${fps}`);

  const durInfo = detectDuration(opts, pageDir, ff.ffprobe);
  const totalFrames = Math.ceil(durInfo.sec * fps - 1e-6);
  const alignedTotalSec = totalFrames / fps;
  const workers = Math.max(1, Math.min(8, opts.workers || 4, totalFrames));

  let outPath = path.resolve(opts.out || path.join(pageDir, 'video_raw.mp4'));
  if (opts.noSub && !path.basename(outPath).includes('无字幕')) {
    const ext = path.extname(outPath) || '.mp4';
    outPath = outPath.slice(0, outPath.length - ext.length) + '_无字幕' + ext;
  }
  fs.mkdirSync(path.dirname(outPath), { recursive: true });

  const workDir = fs.mkdtempSync(path.join(os.tmpdir(), 'cutout-par-'));
  const chunks = [];
  for (let i = 0; i < workers; i++) {
    const fStart = Math.floor((i * totalFrames) / workers);
    const fEnd = Math.floor(((i + 1) * totalFrames) / workers);
    const expectedFrames = fEnd - fStart;
    if (expectedFrames <= 0) continue;
    const tmpDir = path.join(workDir, `tmp_${i + 1}`);
    fs.mkdirSync(tmpDir, { recursive: true });
    let outFile = path.join(workDir, `chunk_${String(i + 1).padStart(2, '0')}.mp4`);
    if (opts.noSub) outFile = outFile.replace(/\.mp4$/, '_无字幕.mp4');
    chunks.push({ index: i, fStart, fEnd, expectedFrames, fromSec: fStart / fps, toSec: fEnd / fps, tmpDir, outFile });
  }

  const childEnv = { ...process.env };
  if (ff.extraPathDir) {
    const pathKey = Object.keys(childEnv).find((k) => k.toLowerCase() === 'path') || 'PATH';
    childEnv[pathKey] = `${ff.extraPathDir}${path.delimiter}${childEnv[pathKey] || ''}`;
  }

  console.log(`=== Cutout AI · ${chunks.length} 路并行渲染 ===`);
  console.log(`页面：${html}`);
  console.log(`时长：${durInfo.sec.toFixed(2)}s（来源：${durInfo.source}）-> 总帧数 ${totalFrames} 帧 @ ${fps}fps`);
  console.log(`输出：${outPath}`);
  for (const c of chunks) {
    console.log(`  分片 ${c.index + 1}：帧 [${c.fStart}, ${c.fEnd}) 共 ${c.expectedFrames} 帧（${c.fromSec.toFixed(2)}s–${c.toSec.toFixed(2)}s）`);
  }

  const activeProcs = new Set();
  const killAll = () => { for (const p of activeProcs) { try { p.kill('SIGTERM'); } catch {} } };
  for (const sig of ['SIGINT', 'SIGTERM']) {
    process.on(sig, () => {
      killAll();
      if (!opts.keepChunks) fs.rmSync(workDir, { recursive: true, force: true });
      process.exit(130);
    });
  }

  const T0 = Date.now();
  const cfg = { engine, html, chrome, fps, crf: opts.crf, format: opts.format, quality: opts.quality, noSub: !!opts.noSub, alignedTotalSec };

  try {
    await Promise.all(chunks.map((c, idx) => runWorker(idx, c, cfg, childEnv, activeProcs)));

    let sumFrames = 0;
    for (const c of chunks) {
      const actual = probeFrameCount(ff.ffprobe, c.outFile);
      if (actual !== null && actual !== c.expectedFrames) {
        console.warn(`⚠ 分片 ${c.index + 1} 帧数偏差：期望 ${c.expectedFrames}，实测 ${actual}`);
      }
      sumFrames += actual ?? c.expectedFrames;
    }

    const listFile = path.join(workDir, 'concat_list.txt');
    const listBody = chunks.map((c) => `file '${c.outFile.replace(/\\/g, '/').replace(/'/g, "'\\''")}'`).join('\n') + '\n';
    fs.writeFileSync(listFile, listBody, 'utf8');

    const partOut = outPath.replace(/\.mp4$/i, '') + '.concat.mp4';
    execFileSync(ff.ffmpeg, ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', listFile, '-c', 'copy', '-movflags', '+faststart', partOut], { stdio: 'inherit' });
    fs.renameSync(partOut, outPath);

    const finalFrames = probeFrameCount(ff.ffprobe, outPath);
    const finalDur = probeDuration(ff.ffprobe, outPath);
    const sizeMB = (fs.statSync(outPath).size / 1048576).toFixed(1);
    const elapsed = Date.now() - T0;

    console.log(`\n✓ 并行渲染与拼接完成：${outPath}`);
    console.log(`  总耗时：${fmtSec(elapsed)}（折合 ${(elapsed / totalFrames).toFixed(1)} ms/帧，${chunks.length} 路并发）`);
    console.log(`  成片核验：${finalFrames ?? sumFrames}/${totalFrames} 帧，时长 ${finalDur?.toFixed(2) ?? '?'}s，大小 ${sizeMB} MB`);
    if (finalFrames !== null && Math.abs(finalFrames - totalFrames) > 1) {
      throw new Error(`拼接后总帧数异常：期望 ${totalFrames}，实测 ${finalFrames}`);
    }
  } catch (err) {
    killAll();
    console.error(`\n✗ 并行渲染失败：${err.message}`);
    process.exitCode = 1;
  } finally {
    if (!opts.keepChunks && process.exitCode !== 1) fs.rmSync(workDir, { recursive: true, force: true });
    else if (opts.keepChunks) console.log(`  临时分片已保留：${workDir}`);
  }
}

main();
