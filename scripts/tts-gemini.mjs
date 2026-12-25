#!/usr/bin/env node
/**
 * Gemini 3.8 TTS 配音工具（支持单句模式 & --batch 批量分幕模式）
 *
 * 单句用法：
 *   node scripts/tts-gemini.mjs "为什么别人用 AI 出电影大片？" --voice Puck --out episodes/ep01/audio/s01.wav
 *
 * 批量分幕用法：
 *   node scripts/tts-gemini.mjs --batch episodes/ep01/scenes.json --outdir episodes/ep01/audio --voice Puck
 *   （scenes.json 格式：[{"id": "s01", "text": "..."}, {"id": "s02", "text": "..."}]）
 */
import 'dotenv/config';
import { GoogleGenAI } from '@google/genai';
import fs from 'node:fs';
import path from 'node:path';

const HELP = `用法：
  node scripts/tts-gemini.mjs "<口播文本>" --out <输出.wav> [--voice Puck] [--style "..."] [--model gemini-3.8-flash-tts]
  node scripts/tts-gemini.mjs --batch <scenes.json> --outdir <目录> [--voice Puck] [--style "..."]
`;

function parseArgs(argv) {
  const opts = {
    voice: 'Puck',
    style: 'upbeat, natural, conversational Chinese short-video creator',
    model: 'gemini-3.8-flash-tts',
    out: 'out-single.wav',
    batch: null,
    outdir: '.',
    text: '',
  };
  const pos = [];
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '-h' || a === '--help') { opts.help = true; break; }
    else if (a === '--voice' && argv[i + 1]) opts.voice = argv[++i];
    else if (a === '--style' && argv[i + 1]) opts.style = argv[++i];
    else if (a === '--model' && argv[i + 1]) opts.model = argv[++i];
    else if ((a === '-o' || a === '--out') && argv[i + 1]) opts.out = argv[++i];
    else if (a === '--batch' && argv[i + 1]) opts.batch = argv[++i];
    else if (a === '--outdir' && argv[i + 1]) opts.outdir = argv[++i];
    else pos.push(a);
  }
  if (pos.length) opts.text = pos.join(' ');
  return opts;
}

async function synthOne(client, text, outPath, opts) {
  console.log(`🎙️ 合成中 -> ${path.basename(outPath)}（${text.length} 字 | 音色 ${opts.voice}）`);
  const interaction = await client.interactions.create({
    model: opts.model,
    input: [{
      type: 'user_input',
      content: [{
        type: 'text',
        text,
        annotations: [{ type: 'speech_metadata', style: opts.style }],
      }],
    }],
    response_format: { type: 'audio' },
    generation_config: {
      speech_config: [{ voice: opts.voice }],
    },
  });

  if (!interaction.output_audio?.data) {
    throw new Error(`接口未返回音频数据：${JSON.stringify(interaction, null, 2)}`);
  }
  const absOut = path.resolve(outPath);
  fs.mkdirSync(path.dirname(absOut), { recursive: true });
  const buf = Buffer.from(interaction.output_audio.data, 'base64');
  fs.writeFileSync(absOut, buf);
  console.log(`  ✓ 已保存：${absOut} (${(buf.length / 1024).toFixed(1)} KB)`);
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.help || (!opts.batch && !opts.text)) {
    console.log(HELP);
    process.exit(opts.help ? 0 : 1);
  }

  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'your_gemini_api_key_here') {
    console.error('✗ 未检测到有效 GEMINI_API_KEY，请先在 .env 文件中配置密钥（或改用自备 WAV 跳过本步）。');
    process.exit(1);
  }

  const client = new GoogleGenAI({ apiKey, httpOptions: { apiVersion: 'v1beta' } });

  if (opts.batch) {
    const items = JSON.parse(fs.readFileSync(path.resolve(opts.batch), 'utf8'));
    if (!Array.isArray(items) || !items.length) {
      throw new Error('scenes.json 必须是非空数组：[{"id":"s01","text":"..."}]');
    }
    fs.mkdirSync(path.resolve(opts.outdir), { recursive: true });
    for (const item of items) {
      const id = item.id || 'scene';
      const outFile = path.join(opts.outdir, `${id}.wav`);
      await synthOne(client, item.text, outFile, {
        ...opts,
        voice: item.voice || opts.voice,
        style: item.style || opts.style,
      });
    }
    console.log(`\n✓ 全部 ${items.length} 幕配音完成！`);
  } else {
    await synthOne(client, opts.text, opts.out, opts);
  }
}

main().catch((err) => {
  console.error('✗ 配音失败：', err?.message || err);
  process.exit(1);
});
