#!/usr/bin/env node
/**
 * 跨平台一键初始化脚本（npm run setup）
 * 1. 创建 episodes/ 与 assets/sfx/ 目录
 * 2. 若缺失，从模板复制 creator-profile.md 与 .env
 * 3. 若缺失，自动克隆 chuspeeism/dashi-animationstyle 到 vendor/dashi-engine
 * 4. 运行 scripts/gen-sfx.mjs 合成 6 种无版权 48kHz 复古剪纸音效 WAV
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const UPSTREAM_ENGINE = 'https://github.com/chuspeeism/dashi-animationstyle.git';

console.log('=== Cutout AI Video Skills 一键初始化 ===\n');

// 1. 目录准备
for (const rel of ['episodes', path.join('assets', 'sfx'), 'vendor']) {
  fs.mkdirSync(path.join(ROOT, rel), { recursive: true });
}
console.log('✓ 工作目录已就绪（episodes/、assets/sfx/、vendor/）');

// 2. 初始化 creator-profile.md 与 .env
const copyIfMissing = (srcRel, dstRel) => {
  const src = path.join(ROOT, srcRel);
  const dst = path.join(ROOT, dstRel);
  if (fs.existsSync(dst)) {
    console.log(`- 跳过已存在：${dstRel}`);
  } else if (fs.existsSync(src)) {
    fs.copyFileSync(src, dst);
    console.log(`✓ 已生成模板：${dstRel}（请按需修改）`);
  }
};
copyIfMissing(path.join('templates', 'creator-profile.example.md'), 'creator-profile.md');
copyIfMissing('.env.example', '.env');

// 3. 拉取上游复古剪纸渲染引擎
const engineDir = path.join(ROOT, 'vendor', 'dashi-engine');
const engineEntry = path.join(engineDir, 'pipeline', 'render.mjs');
if (fs.existsSync(engineEntry)) {
  console.log('- 跳过已存在：vendor/dashi-engine');
} else {
  console.log(`⏳ 正在拉取复古剪纸渲染引擎：${UPSTREAM_ENGINE} ...`);
  try {
    execFileSync('git', ['clone', '--depth', '1', UPSTREAM_ENGINE, engineDir], { stdio: 'inherit' });
    console.log('✓ 已安装渲染引擎：vendor/dashi-engine');
  } catch (err) {
    console.warn(`⚠ 自动克隆失败（${err.message}）。请稍后手动运行：\n  git clone --depth 1 ${UPSTREAM_ENGINE} vendor/dashi-engine`);
  }
}

// 4. 合成 6 类无版权内置复古剪纸音效
console.log('\n⏳ 正在合成内置复古剪纸音效（assets/sfx/*.wav）...');
execFileSync(process.execPath, [path.join(ROOT, 'scripts', 'gen-sfx.mjs')], { stdio: 'inherit' });

console.log('\n=== 初始化完成！下一步建议 ===');
console.log('  1. 运行环境体检：npm run doctor');
console.log('  2. 安装 5 个 Agent Skills：npm run install-skills -- --target antigravity');
console.log('     （支持 antigravity | claude | codex | cursor | --all）');
console.log('  3. 编辑 creator-profile.md（自定义频道名/课表）和 .env（可选填 GEMINI_API_KEY）');
