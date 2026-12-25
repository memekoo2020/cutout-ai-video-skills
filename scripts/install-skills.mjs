#!/usr/bin/env node
/**
 * 一键安装 5 个 Agent Skills 到主流 AI 客户端目录（Windows / macOS / Linux 通用）
 * 用法：
 *   node scripts/install-skills.mjs --target antigravity|claude|codex|cursor
 *   node scripts/install-skills.mjs --all
 *   node scripts/install-skills.mjs --dir <自定义技能目录>
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SKILLS_SRC = path.join(ROOT, 'skills');
const HOME = os.homedir();

const TARGETS = {
  antigravity: path.join(HOME, '.gemini', 'config', 'skills'),
  claude: path.join(HOME, '.claude', 'skills'),
  codex: path.join(HOME, '.codex', 'skills'),
  cursor: path.join(HOME, '.cursor', 'skills'),
};

const HELP = `用法：
  node scripts/install-skills.mjs --target <antigravity|claude|codex|cursor>
  node scripts/install-skills.mjs --all
  node scripts/install-skills.mjs --dir <自定义目录>

预设目标目录：
  antigravity -> ${TARGETS.antigravity}
  claude      -> ${TARGETS.claude}
  codex       -> ${TARGETS.codex}
  cursor      -> ${TARGETS.cursor}
`;

function copyDirRecursive(src, dst) {
  fs.mkdirSync(dst, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const s = path.join(src, entry.name);
    const d = path.join(dst, entry.name);
    if (entry.isDirectory()) copyDirRecursive(s, d);
    else fs.copyFileSync(s, d);
  }
}

const args = process.argv.slice(2);
if (args.includes('-h') || args.includes('--help') || args.length === 0) {
  console.log(HELP);
  process.exit(0);
}

const destDirs = [];
for (let i = 0; i < args.length; i++) {
  const a = args[i];
  if (a === '--all') {
    destDirs.push(...Object.entries(TARGETS).map(([name, dir]) => ({ name, dir })));
  } else if (a === '--target' && args[i + 1]) {
    const name = args[++i].toLowerCase();
    if (!TARGETS[name]) {
      console.error(`✗ 不支持的目标：${name}（可选：${Object.keys(TARGETS).join(', ')}）`);
      process.exit(1);
    }
    destDirs.push({ name, dir: TARGETS[name] });
  } else if (a === '--dir' && args[i + 1]) {
    destDirs.push({ name: 'custom', dir: path.resolve(args[++i]) });
  }
}

if (!destDirs.length) {
  console.log(HELP);
  process.exit(1);
}

const skillNames = fs.readdirSync(SKILLS_SRC, { withFileTypes: true })
  .filter((e) => e.isDirectory())
  .map((e) => e.name);

for (const { name, dir } of destDirs) {
  console.log(`\n正在安装 ${skillNames.length} 个 Skills 到 [${name}] -> ${dir}`);
  fs.mkdirSync(dir, { recursive: true });
  for (const sk of skillNames) {
    copyDirRecursive(path.join(SKILLS_SRC, sk), path.join(dir, sk));
    console.log(`  ✓ ${sk}`);
  }
}
console.log('\n全部安装完成！重启或刷新你的 AI 客户端即可直接唤起 cutout-ai-studio 等 5 个 Skill。');
