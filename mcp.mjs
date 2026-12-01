#!/usr/bin/env node
// bibibobo 的 MCP 服务器（stdio）：让 Claude Code、Codex、Cursor 等 AI 工具直接生成「哔哔啵啵」说话声 WAV。零依赖。
// 同时支持新版（2026-07-28，每个请求自带 _meta）和旧版（initialize 握手）的 MCP 客户端。
import {mkdirSync, writeFileSync, readFileSync} from 'node:fs';
import {dirname, join, resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {createInterface} from 'node:readline';
import {synth, toWav, syllables, VOICES} from './bibibobo.js';

const {version} = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8'));
const SERVER = {name: 'bibibobo', title: '哔哔啵啵 bibibobo', version};
const MODERN = ['2026-07-28'], LEGACY = ['2025-11-25', '2025-06-18', '2025-03-26', '2024-11-05'];
const META = 'io.modelcontextprotocol/';
const INSTRUCTIONS = 'Generates cute gibberish "bee-bee-boo-boo" character talking sounds (哔哔啵啵) as WAV files: one blip per Chinese character or per run of letters/digits. Not TTS: the words are not intelligible. Pass an absolute `output` path to save into the user\'s project.';

const voiceProps = {
  voice: {type: 'string', enum: Object.keys(VOICES), default: 'fish', description: 'fish = 大肥鱼 (high, cute), lumo = 路墨 (low, calm)'},
  step: {type: 'number', minimum: 0.04, maximum: 0.5, description: 'Seconds between characters. Defaults: fish 0.13, lumo 0.16. Smaller is faster.'},
  gap: {type: 'number', minimum: 0, maximum: 2, description: 'Pause between sentences in seconds (default 0.22).'},
  custom: {
    type: 'object', additionalProperties: false, description: 'Optional overrides on top of `voice` to make a new character voice.',
    properties: {
      scale: {type: 'array', items: {type: 'number', minimum: 24, maximum: 108}, minItems: 1, description: 'Scale as MIDI notes; each character picks one. e.g. [60, 63, 65, 67, 70]'},
      formant: {type: 'number', minimum: 0.5, maximum: 2, description: 'Formant multiplier: higher is brighter, lower is duller.'},
      chirp: {type: 'number', minimum: 0, maximum: 6, description: 'Onset pitch chirp in semitones, 0 disables.'},
      fall: {type: 'number', minimum: -12, maximum: 12, description: 'Semitones the last character bends at the end of a sentence.'},
      gain: {type: 'number', minimum: 0.01, maximum: 0.5, description: 'Volume.'},
    },
  },
};
const TOOLS = [
  {
    name: 'bibibobo_speak',
    title: 'Speak a line as 哔哔啵啵',
    description: 'Turn one line of dialogue into a 哔哔啵啵 character talking sound and save it as a 16-bit 44.1 kHz mono WAV. Punctuation sets intonation: ending "?" bends up, "!" raises pitch, ending "…" lowers and falls. Kana and Hangul are skipped.',
    inputSchema: {
      type: 'object', required: ['text'], additionalProperties: false,
      properties: {text: {type: 'string', minLength: 1, maxLength: 2000, description: 'The line to speak, e.g. "今天吃白饭？"'}, output: {type: 'string', description: 'Where to save the .wav (absolute path recommended). Defaults to a temp file.'}, ...voiceProps},
    },
    annotations: {readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: false},
  },
  {
    name: 'bibibobo_speak_lines',
    title: 'Speak many lines as 哔哔啵啵',
    description: 'Batch version for game or visual-novel dialogue: save one WAV per line into a directory as 01-<name>.wav, 02-<name>.wav … Each line may use its own voice.',
    inputSchema: {
      type: 'object', required: ['lines'], additionalProperties: false,
      properties: {
        lines: {
          type: 'array', minItems: 1, maxItems: 200,
          items: {type: 'object', required: ['text'], additionalProperties: false, properties: {text: {type: 'string', minLength: 1, maxLength: 2000}, voice: voiceProps.voice, name: {type: 'string', description: 'File name part, e.g. "npc-hello". Defaults to "line".'}}},
        },
        dir: {type: 'string', description: 'Output directory (absolute path recommended). Defaults to a temp directory.'},
        ...voiceProps,
      },
    },
    annotations: {readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: false},
  },
];

const fail = (message) => { throw Object.assign(new Error(message), {toolError: true}); };
const defaultDir = () => join(tmpdir(), 'bibibobo');
const safeName = (s) => (s ?? 'line').replace(/[^\p{L}\p{N}_-]+/gu, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'line';

function render(text, args, voiceName = args.voice ?? 'fish', file) {
  if (!VOICES[voiceName]) fail(`未知声线 voice="${voiceName}"，可选：${Object.keys(VOICES).join(', ')}`);
  const count = syllables(text).length;
  if (!count) fail('这句话里没有能发声的字（只处理汉字、英文和数字）。');
  const samples = synth(text, {voice: {...VOICES[voiceName], ...args.custom}, step: args.step, gap: args.gap});
  const path = resolve(file);
  if (!/\.wav$/i.test(path)) fail('output 必须是 .wav 文件。');
  mkdirSync(dirname(path), {recursive: true});
  writeFileSync(path, toWav(samples));
  return {path, text, voice: voiceName, syllables: count, seconds: +(samples.length / 44100).toFixed(2)};
}

function callTool(name, args = {}) {
  if (name === 'bibibobo_speak') {
    if (typeof args.text !== 'string') fail('缺少 text。');
    const r = render(args.text, args, undefined, args.output ?? join(defaultDir(), `bibibobo-${Date.now()}.wav`));
    return {summary: `已生成 ${r.path}（${r.seconds} 秒，${r.syllables} 声，声线 ${r.voice}）`, data: r};
  }
  if (name === 'bibibobo_speak_lines') {
    if (!Array.isArray(args.lines) || !args.lines.length) fail('缺少 lines。');
    const dir = resolve(args.dir ?? join(defaultDir(), `lines-${Date.now()}`)), width = Math.max(2, String(args.lines.length).length);
    const files = args.lines.map((l, i) => render(l.text, args, l.voice ?? args.voice, join(dir, `${String(i + 1).padStart(width, '0')}-${safeName(l.name)}.wav`)));
    return {summary: `已在 ${dir} 生成 ${files.length} 个 WAV：\n${files.map((f) => `${f.path}（${f.seconds} 秒）`).join('\n')}`, data: {dir, files}};
  }
  return null;
}

// —— JSON-RPC over stdio ——
const send = (msg) => process.stdout.write(JSON.stringify({jsonrpc: '2.0', ...msg}) + '\n');
const serverMeta = {[`${META}serverInfo`]: SERVER};
const capabilities = {tools: {}};

function handle({id, method, params = {}}) {
  const requested = params._meta?.[`${META}protocolVersion`];
  if (requested && !MODERN.includes(requested)) return {error: {code: -32022, message: 'Unsupported protocol version', data: {supported: [...MODERN, ...LEGACY], requested}}};
  const done = (result, cache) => ({result: {resultType: 'complete', ...result, ...(cache && {ttlMs: 3600000, cacheScope: 'public'}), _meta: serverMeta}});
  switch (method) {
    case 'initialize': {
      const v = LEGACY.includes(params.protocolVersion) ? params.protocolVersion : LEGACY[0];
      return {result: {protocolVersion: v, capabilities, serverInfo: SERVER, instructions: INSTRUCTIONS}};
    }
    case 'server/discover': return done({supportedVersions: [...MODERN, ...LEGACY], capabilities, instructions: INSTRUCTIONS}, true);
    case 'ping': return {result: {}};
    case 'tools/list': return done({tools: TOOLS}, true);
    case 'tools/call': {
      try {
        const out = callTool(params.name, params.arguments);
        if (!out) return {error: {code: -32602, message: `Unknown tool: ${params.name}`}};
        return done({content: [{type: 'text', text: out.summary}], structuredContent: out.data, isError: false});
      } catch (e) {
        if (!e.toolError) console.error(e);
        return done({content: [{type: 'text', text: e.toolError ? e.message : `生成失败：${e.message}`}], isError: true});
      }
    }
    default: return id === undefined ? null : {error: {code: -32601, message: `Method not found: ${method}`}};
  }
}

createInterface({input: process.stdin}).on('line', (line) => {
  if (!line.trim()) return;
  let msg;
  try { msg = JSON.parse(line); } catch { return send({id: null, error: {code: -32700, message: 'Parse error'}}); }
  for (const m of Array.isArray(msg) ? msg : [msg]) {
    if (!m.method) continue; // 客户端发来的响应，这里不需要
    const reply = handle(m);
    if (reply && m.id !== undefined) send({id: m.id, ...reply});
  }
});
