#!/usr/bin/env node
/**
 * 纯 Node 无版权 48kHz 立体声复古剪纸音效程序化合成器（零外部依赖）
 * 生成 6 类常用复古剪纸拟音 WAV 到 assets/sfx/：
 *   1. paper-slide.wav    — 卡纸滑入/卡片拍入
 *   2. paper-slice.wav    — 彩纸条横扫/撕纸转场
 *   3. paper-slap.wav     — 重点拍纸/对比图重音登场
 *   4. camera-shutter.wav — 复古相机快门/暂停截图提示
 *   5. ui-pop.wav         — 小标签/气泡弹出
 *   6. wind-swoosh.wav    — 撕走硬切风声
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT_DIR = path.resolve(process.argv[2] || path.join(ROOT, 'assets', 'sfx'));
const SR = 48000;
const CH = 2;

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function writeStereoWav(filePath, left, right) {
  const n = left.length;
  const pcm = Buffer.alloc(n * 4);
  for (let i = 0; i < n; i++) {
    const l = Math.max(-1, Math.min(1, left[i]));
    const r = Math.max(-1, Math.min(1, right[i]));
    pcm.writeInt16LE(Math.round(l * 32767), i * 4);
    pcm.writeInt16LE(Math.round(r * 32767), i * 4 + 2);
  }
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
  fs.writeFileSync(filePath, Buffer.concat([header, pcm]));
}

// 简单一阶带通/低通滤波工具
function genPaperSlide() {
  const dur = 0.28, n = Math.floor(SR * dur);
  const L = new Float32Array(n), R = new Float32Array(n);
  const rng = mulberry32(101);
  let lpL = 0, lpR = 0, prevL = 0, prevR = 0;
  for (let i = 0; i < n; i++) {
    const t = i / SR, p = t / dur;
    const env = Math.sin(Math.PI * Math.pow(p, 0.72)) * Math.exp(-p * 1.4);
    const wL = rng() * 2 - 1, wR = rng() * 2 - 1;
    // 中高频纸纤维摩擦质感
    lpL = lpL * 0.62 + wL * 0.38;
    lpR = lpR * 0.62 + wR * 0.38;
    const hpL = lpL - prevL * 0.78; prevL = lpL;
    const hpR = lpR - prevR * 0.78; prevR = lpR;
    L[i] = hpL * env * 0.85;
    R[i] = hpR * env * 0.85;
  }
  return [L, R];
}

function genPaperSlice() {
  const dur = 0.22, n = Math.floor(SR * dur);
  const L = new Float32Array(n), R = new Float32Array(n);
  const rng = mulberry32(202);
  let prevL = 0, prevR = 0;
  for (let i = 0; i < n; i++) {
    const t = i / SR, p = t / dur;
    const env = Math.pow(Math.sin(Math.PI * Math.pow(p, 0.55)), 1.3);
    // 左右微声像横扫
    const panL = 0.75 - 0.3 * p, panR = 0.45 + 0.3 * p;
    const wL = rng() * 2 - 1, wR = rng() * 2 - 1;
    const hpL = wL - prevL * 0.86; prevL = wL;
    const hpR = wR - prevR * 0.86; prevR = wR;
    const crinkle = 0.7 + 0.3 * Math.sin(2 * Math.PI * (2600 - 1400 * p) * t);
    L[i] = hpL * env * crinkle * panL * 0.85;
    R[i] = hpR * env * crinkle * panR * 0.85;
  }
  return [L, R];
}

function genPaperSlap() {
  const dur = 0.24, n = Math.floor(SR * dur);
  const L = new Float32Array(n), R = new Float32Array(n);
  const rng = mulberry32(303);
  let lp = 0;
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    // 低中频拍桌闷响 + 短促脆纸击
    const body = Math.sin(2 * Math.PI * (145 * Math.exp(-t * 16) + 52) * t) * Math.exp(-t * 20) * 0.72;
    const w = rng() * 2 - 1;
    lp = lp * 0.55 + w * 0.45;
    const snap = lp * Math.exp(-t * 48) * 0.65;
    const v = Math.tanh((body + snap) * 1.1);
    L[i] = v * 0.92;
    R[i] = (v * 0.88 + (rng() * 2 - 1) * Math.exp(-t * 60) * 0.08);
  }
  return [L, R];
}

function genCameraShutter() {
  const dur = 0.19, n = Math.floor(SR * dur);
  const L = new Float32Array(n), R = new Float32Array(n);
  const rng = mulberry32(404);
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    // 两记机械快门清脆咔哒（0.005s 与 0.068s）
    const c1 = t >= 0.004 ? Math.exp(-(t - 0.004) * 180) : 0;
    const c2 = t >= 0.066 ? Math.exp(-(t - 0.066) * 140) : 0;
    const click = (c1 + c2 * 0.82) * ((rng() * 2 - 1) * 0.65 + Math.sin(2 * Math.PI * 2400 * t) * 0.35);
    L[i] = click * 0.9;
    R[i] = click * 0.88;
  }
  return [L, R];
}

function genUiPop() {
  const dur = 0.13, n = Math.floor(SR * dur);
  const L = new Float32Array(n), R = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    const freq = 360 + 520 * (1 - Math.exp(-t * 36));
    const env = Math.min(1, t / 0.006) * Math.exp(-t * 32);
    const v = Math.sin(2 * Math.PI * freq * t) * env * 0.72;
    L[i] = v;
    R[i] = v;
  }
  return [L, R];
}

function genWindSwoosh() {
  const dur = 0.34, n = Math.floor(SR * dur);
  const L = new Float32Array(n), R = new Float32Array(n);
  const rng = mulberry32(606);
  let lpL = 0, lpR = 0, hpL = 0, hpR = 0;
  for (let i = 0; i < n; i++) {
    const t = i / SR, p = t / dur;
    const env = Math.pow(Math.sin(Math.PI * p), 1.5);
    const a = 0.08 + 0.32 * Math.sin(Math.PI * p);
    const wL = rng() * 2 - 1, wR = rng() * 2 - 1;
    lpL = lpL * (1 - a) + wL * a;
    lpR = lpR * (1 - a) + wR * a;
    hpL = hpL * 0.94 + lpL * 0.06;
    hpR = hpR * 0.94 + lpR * 0.06;
    L[i] = (lpL - hpL) * env * 1.1;
    R[i] = (lpR - hpR) * env * 1.1;
  }
  return [L, R];
}

fs.mkdirSync(OUT_DIR, { recursive: true });
const specs = [
  ['paper-slide.wav', genPaperSlide],
  ['paper-slice.wav', genPaperSlice],
  ['paper-slap.wav', genPaperSlap],
  ['camera-shutter.wav', genCameraShutter],
  ['ui-pop.wav', genUiPop],
  ['wind-swoosh.wav', genWindSwoosh],
];

for (const [name, fn] of specs) {
  const [L, R] = fn();
  const outPath = path.join(OUT_DIR, name);
  writeStereoWav(outPath, L, R);
  console.log(`  ✓ ${name} (${(fs.statSync(outPath).size / 1024).toFixed(1)} KB)`);
}
console.log(`✓ 共生成 ${specs.length} 个无版权 48kHz 立体声复古剪纸音效 -> ${OUT_DIR}`);
