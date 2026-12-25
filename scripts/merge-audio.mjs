#!/usr/bin/env node
/**
 * 纯 Node 分幕 WAV 合并与时间轴生成器（零外部依赖）
 *
 * 用法：
 *   node scripts/merge-audio.mjs <audioDir> --out <narration.wav> --timing <scenes_timing.json> [--gap 0.18] [--fps 30]
 *
 * 自动按文件名自然排序读取目录内所有 .wav 文件（如 s01.wav .. s07.wav），
 * 校验采样率/声道/位深一致，在幕间插入呼吸静音，输出合并 WAV 与精确的 scenes_timing.json。
 */
import fs from 'node:fs';
import path from 'node:path';

const HELP = `用法：
  node scripts/merge-audio.mjs <分幕WAV目录> --out <合并输出.wav> [--timing <scenes_timing.json>] [--gap 0.18] [--fps 30]
`;

function die(msg) {
  console.error(`✗ ${msg}`);
  process.exit(1);
}

function parseArgs(argv) {
  const o = { _: [], gap: 0.18, fps: 30 };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    const val = () => { if (i + 1 >= argv.length) die(`参数 ${a} 缺值`); return argv[++i]; };
    if (a === '-h' || a === '--help') o.help = true;
    else if (a === '-o' || a === '--out') o.out = val();
    else if (a === '--timing') o.timing = val();
    else if (a === '--gap') o.gap = +val();
    else if (a === '--fps') o.fps = +val();
    else if (a.startsWith('-')) die(`未知参数：${a}`);
    else o._.push(a);
  }
  return o;
}

function parseWav(filePath) {
  const buf = fs.readFileSync(filePath);
  if (buf.length < 44 || buf.toString('ascii', 0, 4) !== 'RIFF' || buf.toString('ascii', 8, 12) !== 'WAVE') {
    die(`非标准 WAV 文件：${filePath}`);
  }
  let fmt = null;
  let data = null;
  let off = 12;
  while (off + 8 <= buf.length) {
    const id = buf.toString('ascii', off, off + 4);
    const sz = buf.readUInt32LE(off + 4);
    if (id === 'fmt ') {
      fmt = {
        audioFormat: buf.readUInt16LE(off + 8),
        channels: buf.readUInt16LE(off + 10),
        sampleRate: buf.readUInt32LE(off + 12),
        bitsPerSample: buf.readUInt16LE(off + 22),
      };
    } else if (id === 'data') {
      data = buf.subarray(off + 8, Math.min(buf.length, off + 8 + sz));
    }
    off += 8 + sz + (sz % 2);
  }
  if (!fmt || !data) die(`WAV 缺少 fmt 或 data 块：${filePath}`);
  if (fmt.audioFormat !== 1) die(`仅支持 PCM WAV（audioFormat=1）：${filePath}`);
  return { fmt, data };
}

function writeWav(filePath, pcm, fmt) {
  const bytesPerSample = fmt.bitsPerSample / 8;
  const blockAlign = fmt.channels * bytesPerSample;
  const byteRate = fmt.sampleRate * blockAlign;
  const header = Buffer.alloc(44);
  header.write('RIFF', 0);
  header.writeUInt32LE(36 + pcm.length, 4);
  header.write('WAVE', 8);
  header.write('fmt ', 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(fmt.channels, 22);
  header.writeUInt32LE(fmt.sampleRate, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(blockAlign, 32);
  header.writeUInt16LE(fmt.bitsPerSample, 34);
  header.write('data', 36);
  header.writeUInt32LE(pcm.length, 40);
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, Buffer.concat([header, pcm]));
}

function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.help || !opts._.length) {
    console.log(HELP);
    process.exit(opts.help ? 0 : 1);
  }
  const audioDir = path.resolve(opts._[0]);
  if (!fs.existsSync(audioDir)) die(`目录不存在：${audioDir}`);

  const wavFiles = fs.readdirSync(audioDir)
    .filter((f) => /\.wav$/i.test(f))
    .sort((a, b) => a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' }));

  if (!wavFiles.length) die(`目录内没有 .wav 文件：${audioDir}`);

  const outWav = path.resolve(opts.out || path.join(path.dirname(audioDir), 'narration.wav'));
  const timingFile = path.resolve(opts.timing || path.join(path.dirname(outWav), 'scenes_timing.json'));

  let refFmt = null;
  const parts = [];
  const scenes = [];
  let cursorSec = 0;

  for (let i = 0; i < wavFiles.length; i++) {
    const file = wavFiles[i];
    const parsed = parseWav(path.join(audioDir, file));
    if (!refFmt) {
      refFmt = parsed.fmt;
    } else if (
      parsed.fmt.sampleRate !== refFmt.sampleRate ||
      parsed.fmt.channels !== refFmt.channels ||
      parsed.fmt.bitsPerSample !== refFmt.bitsPerSample
    ) {
      die(`音频格式不一致：${file}（请确保全部幕 WAV 采样率/声道/位深一致）`);
    }

    const bytesPerFrame = refFmt.channels * (refFmt.bitsPerSample / 8);
    const dur = parsed.data.length / (refFmt.sampleRate * bytesPerFrame);
    const start = cursorSec;
    const end = start + dur;
    scenes.push({
      id: path.basename(file, path.extname(file)),
      label: path.basename(file, path.extname(file)),
      start: +start.toFixed(3),
      end: +end.toFixed(3),
      duration: +dur.toFixed(3),
    });
    parts.push(parsed.data);
    cursorSec = end;

    if (i < wavFiles.length - 1 && opts.gap > 0) {
      const gapFrames = Math.round(opts.gap * refFmt.sampleRate);
      parts.push(Buffer.alloc(gapFrames * bytesPerFrame));
      cursorSec += gapFrames / refFmt.sampleRate;
    }
  }

  const merged = Buffer.concat(parts);
  writeWav(outWav, merged, refFmt);

  const totalSec = +cursorSec.toFixed(3);
  const totalFrames = Math.ceil(totalSec * opts.fps - 1e-6);
  const timingObj = { totalSec, fps: opts.fps, totalFrames, scenes };
  fs.mkdirSync(path.dirname(timingFile), { recursive: true });
  fs.writeFileSync(timingFile, JSON.stringify(timingObj, null, 2) + '\n', 'utf8');

  console.log(`✓ 已合并 ${wavFiles.length} 段音频 -> ${outWav}（${totalSec}s，${refFmt.sampleRate}Hz ${refFmt.channels}ch）`);
  console.log(`✓ 已输出时间轴 -> ${timingFile}（${totalFrames} 帧 @ ${opts.fps}fps）`);
}

main();
