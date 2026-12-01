---
name: bibibobo
description: Add cute gibberish character talking sounds (哔哔啵啵, Animal Crossing / Undertale style text blips) to videos, games, visual novels, desktop pets, chat UIs or typewriter effects. Use when the user wants characters to "talk" with blips instead of real voice or TTS, wants 说话音效 / 叽里咕噜 / 小人说话声, or wants WAV files of such sounds.
---

# bibibobo：哔哔啵啵说话声

bibibobo 把一句话合成为「哔哔啵啵」的小人说话声：一个汉字一声，一串英文或数字一声；问号尾音上扬，感叹号整句升高，省略号压低下滑。不是 TTS，听不出具体字词；零依赖、不联网。日文假名和韩文会被跳过。

本技能所在目录是 `skills/bibibobo/`，库文件在上两级：`../../bibibobo.js`（核心）、`../../cli.mjs`（命令行）、`../../mcp.mjs`（MCP 服务器）。源码与文档：https://github.com/hakihakii/bibibobo ，在线试玩：https://hakihakii.github.io/bibibobo/ 。

## 先选路径

1. **只要音频文件**（视频配音、给游戏引擎当素材）：
   - 有 `bibibobo_speak` / `bibibobo_speak_lines` 工具时直接调用，`output` / `dir` 传用户项目里的绝对路径。一批台词用 `bibibobo_speak_lines`。
   - 没有工具时用命令行：`node <库目录>/cli.mjs "今天吃白饭？" out.wav --voice lumo --step 0.16`。
2. **要在网页或 Node 项目里实时发声**：把 `bibibobo.js` 拷进用户项目（一个文件，MIT，保留文件头的版权注释），再按下面接入。不要为此安装别的音频库。
3. **Unity、Godot 等非 JS 引擎**：优先导出 WAV；用户明确要求时再参照 `bibibobo.js` 移植（锯齿波 + 两个带通滤波器 + 字哈希选音高和口型）。

## 声线

- `fish`（大肥鱼）：高、尖、可爱，默认语速每字 0.13 秒。
- `lumo`（路墨）：低、稳，默认每字 0.16 秒。
- 新角色：传对象覆盖参数，例如 `{voice: {scale: [60, 63, 65, 67, 70], formant: 1.1, chirp: 0.8}}`。`scale` 是 MIDI 音阶，`formant` 越大越尖，`chirp` 是字头小滑音（半音），`fall` 是句尾下落（半音）。给多个角色配音时，让每个角色的音阶和 `formant` 明显不同。

## 网页里播放

```js
import {synth} from './bibibobo.js';
const ctx = new AudioContext(); // 必须在用户点击等手势之后创建或 resume
export function speak(text, opts) {
  const samples = synth(text, opts);
  const buf = ctx.createBuffer(1, samples.length, 44100);
  buf.copyToChannel(samples, 0);
  const src = ctx.createBufferSource();
  src.buffer = buf; src.connect(ctx.destination); src.start();
  return src; // 需要打断时调用 src.stop()
}
```

## 和逐字出现的文字同步

`synth` 里第 i 个字从 `0.02 + i * step` 秒开始，句子之间多停 `gap`（默认 0.22）秒。打字机效果按同一个 `step` 逐字显示即可对齐；只按汉字、英文串、数字串计数，标点不占时间。新的一句开始前先 `stop()` 上一句，避免声音叠加。

## 完成前检查

- 生成的 WAV 能播放、时长合理（每字约 `step` 秒）。
- 告诉用户文件保存的位置，以及用了哪个声线和语速。
