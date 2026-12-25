#!/usr/bin/env node
/**
 * 跨平台纯 Node 48kHz 立体声混音器（零外部依赖，兼容精简版 FFmpeg）
 *
 * 特性：
 * - 自动读取 .env（FFMPEG_DIR）或系统 PATH 的 ffmpeg；
 * - 解码全部经由临时 .wav 读写（不使用 -f s16le 管道，兼容精简版 FFmpeg）；
 * - 自动计算人声有效段 RMS 并归一至约 -16 dBFS，再叠加音效卡点，末尾做 -1.2 dBFS 柔和防削波限幅。
 *
 * 用法：
 *   node scripts/mix-audio.mjs --voice <narration.wav> --cues <cues.json> --out <mixed_audio.wav> [--sfx-dir <目录>]
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SR = 48000;
const CH = 2;

const HELP = `用法：
  node scripts/mix-audio.mjs --voice <narration.wav> --cues <cues.json> --out <mixed_audio.wav> [--sfx-dir assets/sfx]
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

function resolveFfmpeg() {
  const dotEnv = loadDotEnv(path.join(ROOT, '.env'));
  const dir = process.env.FFMPEG_DIR || dotEnv.FFMPEG_DIR || '';
  const ext = process.platform === 'win32' ? '.exe' : '';
  if (dir) {
    const p = path.join(dir, 'ffmpeg' + ext);
    if (fs.existsSync(p)) return p;
  }
  try {
    execFileSync('ffmpeg', ['-version'], { stdio: 'ignore' });
    return 'ffmpeg';
  } catch {
    die('找不到 ffmpeg，请安装 FFmpeg 或在 .env 中设置 FFMPEG_DIR');
  }
}

function parseArgs(argv) {
  const o = { sfxDir: path.join(ROOT, 'assets', 'sfx') };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    const val = () => { if (i + 1 >= argv.length) die(`参数 ${a} 缺值`); return argv[++i]; };
    if (a === '-h' || a === '--help') o.help = true;
    else if (a === '--voice') o.voice = val();
    else if (a === '--cues') o.cues = val();
    else if (a === '-o' || a === '--out') o.out = val();
    else if (a === '--sfx-dir') o.sfxDir = val();
    else die(`未知参数：${a}`);
  }
  return o;
}

function extractWavPcm(buf) {
  let off = 12;
  while (off + 8 <= buf.length) {
    const id = buf.toString('ascii', off, off + 4);
    const sz = buf.readUInt32LE(off + 4);
    if (id === 'data') return buf.subarray(off + 8, Math.min(buf.length, off + 8 + sz));
    off += 8 + sz + (sz % 2);
  }
  throw new Error('WAV 文件中找不到 data 块');
}

function decodePcm48kStereo(ffmpeg, filePath) {
  const tmp = path.join(os.tmpdir(), `mix_${process.pid}_${Math.random().toString(36).slice(2)}.wav`);
  try {
    execFileSync(ffmpeg, ['-y', '-v', 'error', '-i', filePath, '-ar', String(SR), '-ac', String(CH), '-c:a', 'pcm_s16le', tmp]);
    return extractWavPcm(fs.readFileSync(tmp));
  } finally {
    try { fs.unlinkSync(tmp); } catch {}
  }
}

function writeWav(filePath, pcm) {
  const header = Buffer.alloc(44);
  header.write('RIFF', 0);
  header.writeUInt32LE(36 + pcm.length, 4);
  header.write('WAVE', 8);
  header.write('fmt ', 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(CH, 22);
  header.writeUInt32LE(SR, 24);
  header.writeUInt32LE(SR * CH * 2, 28);
  header.writeUInt16LE(CH * 2, 32);
  header.writeUInt16LE(16, 34);
  header.write('data', 36);
  header.writeUInt32LE(pcm.length, 40);
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, Buffer.concat([header, pcm]));
}

function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.help || !opts.voice || !opts.out) {
    console.log(HELP);
    process.exit(opts.help ? 0 : 1);
  }

  const ffmpeg = resolveFfmpeg();
  const voicePath = path.resolve(opts.voice);
  const outPath = path.resolve(opts.out);
  const sfxDir = path.resolve(opts.sfxDir);
  if (!fs.existsSync(voicePath)) die(`找不到人声音频：${voicePath}`);

  let cues = [];
  if (opts.cues) {
    const cuesPath = path.resolve(opts.cues);
    if (!fs.existsSync(cuesPath)) die(`找不到音效卡点文件：${cuesPath}`);
    cues = JSON.parse(fs.readFileSync(cuesPath, 'utf8'));
  }

  const voiceBuf = decodePcm48kStereo(ffmpeg, voicePath);
  const totalSamples = voiceBuf.length / 2;
  const mix = new Float32Array(totalSamples);

  // 计算人声有效段 RMS 并归一到 ~-16 dBFS
  let sumSq = 0, activeCnt = 0;
  for (let i = 0; i < totalSamples; i++) {
    const v = voiceBuf.readInt16LE(i * 2) / 32768;
    mix[i] = v;
    if (Math.abs(v) > 0.015) { sumSq += v * v; activeCnt++; }
  }
  const voiceRms = Math.sqrt(sumSq / Math.max(1, activeCnt));
  const targetRms = 0.16;
  const voiceGain = Math.min(2.0, Math.max(0.7, targetRms / Math.max(0.02, voiceRms)));
  for (let i = 0; i < totalSamples; i++) mix[i] *= voiceGain;

  // 叠加音效卡点
  const sfxCache = new Map();
  let applied = 0;
  for (const cue of cues) {
    const sfxFile = path.isAbsolute(cue.file) ? cue.file : path.join(sfxDir, cue.file);
    if (!fs.existsSync(sfxFile)) {
      console.warn(`⚠ 跳过缺失音效：${sfxFile}`);
      continue;
    }
    let sBuf = sfxCache.get(sfxFile);
    if (!sBuf) {
      sBuf = decodePcm48kStereo(ffmpeg, sfxFile);
      sfxCache.set(sfxFile, sBuf);
    }
    const startIdx = Math.max(0, Math.round(cue.t * SR) * CH);
    const vol = Number.isFinite(cue.vol) ? cue.vol : 0.25;
    const sSamples = sBuf.length / 2;
    for (let j = 0; j < sSamples; j++) {
      const idx = startIdx + j;
      if (idx >= totalSamples) break;
      mix[idx] += (sBuf.readInt16LE(j * 2) / 32768) * vol;
    }
    applied++;
  }

  // -1.2 dBFS（0.87）柔和防削波限幅
  const outBuf = Buffer.alloc(totalSamples * 2);
  const ceil = 0.87;
  for (let i = 0; i < totalSamples; i++) {
    let v = mix[i];
    if (Math.abs(v) > ceil) {
      v = Math.sign(v) * (ceil + (1 - ceil) * Math.tanh((Math.abs(v) - ceil) / (1 - ceil)));
    }
    const s16 = Math.max(-32767, Math.min(32767, Math.round(v * 32767)));
    outBuf.writeInt16LE(s16, i * 2);
  }

  writeWav(outPath, outBuf);
  console.log(`✓ 混音完成：人声(${voiceGain.toFixed(2)}x) + ${applied} 记音效 -> ${outPath} (${(outBuf.length / 1048576).toFixed(2)} MB)`);
}

main();
