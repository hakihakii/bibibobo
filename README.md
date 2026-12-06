<div align="center">

<a href="https://hakihakii.github.io/bibibobo/"><img src="assets/banner.svg" alt="哔哔啵啵 bibibobo：把一句话变成小人说话声" width="820"></a>

**把一句话变成小人说话的「哔哔啵啵」声。**<br>
一条锯齿波、两个滤波器，一个字一声。没有录音，没有 AI 配音，零依赖，浏览器和 Node 都能用。<br>
**独立游戏 / 视觉小说的对话框音效 · 动画和短视频配音 · 表情包 · 桌宠 · 打字机效果**，像动森、Undertale 里角色说话那样，免费可商用。

[![在线试玩](https://img.shields.io/badge/demo-%E5%9C%A8%E7%BA%BF%E8%AF%95%E7%8E%A9-FFD84D?style=flat-square&labelColor=16244A)](https://hakihakii.github.io/bibibobo/)
[![MIT](https://img.shields.io/badge/license-MIT-7CF5C6?style=flat-square&labelColor=16244A)](LICENSE)
[![零依赖](https://img.shields.io/badge/dependencies-0-7CF5C6?style=flat-square&labelColor=16244A)](package.json)
[![GitHub Stars](https://img.shields.io/github/stars/hakihakii/bibibobo?style=flat-square&color=FF4D5E&labelColor=16244A)](https://github.com/hakihakii/bibibobo/stargazers)

[在线试玩](https://hakihakii.github.io/bibibobo/) · [快速上手](#快速上手) · [API](#api) · [AI 工具](#在-ai-工具里用) · [原理](#它是怎么做的) · [常见问题](#常见问题) · [English](README.en.md)

</div>

---

由 [哈基科技](https://www.hakihakii.com/about)（[路墨 Lumoswitch](https://lumoswitch.com/)）维护。这是 B 站 [哈基科技](https://space.bilibili.com/3707062397700195)《路墨小剧场》里大肥鱼和路墨的说话声，取自每期配乐脚本里的同一段代码。

## 特性

- **零依赖、一个文件**：核心只有 `bibibobo.js`，不到一百行，拷进项目就能用。
- **不要素材、不联网**：没有录音文件，不调用任何模型或在线服务，声音全部实时合成。
- **同一个字永远同一声**：按字哈希选音高和口型，同一句台词每次听起来都一样。
- **标点管语气**：问号尾音上扬，感叹号整句升高，省略号压低下滑。
- **两种现成声线，也能自己捏**：大肥鱼（高）、路墨（低），音阶、共振峰、语速都能改。
- **到处能跑**：网页、Node、命令行；导出标准 16 位 WAV。
- **AI 工具能直接用**：自带 MCP 服务器和 Claude Code 插件，让 AI 帮你生成音效、接进项目。

## 能拿来做什么

- **视频和动画配音**：给小人、吉祥物、表情包配上「叽里咕噜」的说话声，导出 WAV 直接拖进剪辑软件。
- **游戏和视觉小说**：对话框逐字出现时每字一声，类似动森、Undertale 那种角色说话音效。
- **桌宠和聊天界面**：AI 回复一个字一个字冒出来，同时哔哔啵啵地「念」出来。
- **打字机效果、提示音**：任何想让文字「有声音」但不想做真人配音的地方。

## 快速上手

### 网页版

打开 **<https://hakihakii.github.io/bibibobo/>**，或者把仓库下载下来双击 `index.html`：输入一句话，选声线，点「说！」，也可以下载 WAV。网页只有一个文件，不联网也能用。

<p align="center"><a href="https://hakihakii.github.io/bibibobo/"><img src="assets/screenshot.png" alt="哔哔啵啵网页版：输入台词、选声线、点「说！」，下方显示波形" width="720"></a></p>

连续点击「说！」会停止上一段，并按当前输入从头播放，不会叠加。

### 命令行

```bash
git clone https://github.com/hakihakii/bibibobo.git && cd bibibobo
node cli.mjs "今天吃白饭？" out.wav
node cli.mjs "真没饭了。" lumo.wav --voice lumo
node cli.mjs "慢慢说……" slow.wav --step 0.2
```

### 在代码里用

把 `bibibobo.js` 拷进项目就行，一个文件，没有依赖。

```js
import {synth, toWav} from './bibibobo.js';

const samples = synth('没饭了？没饭了！没饭了……', {voice: 'fish'}); // Float32Array，44.1 kHz 单声道
const wav = toWav(samples);                                          // Uint8Array，可以直接存成 .wav
```

在浏览器里直接播放：

```js
const ctx = new AudioContext();
const samples = synth('你好呀！', {voice: 'lumo'});
const buf = ctx.createBuffer(1, samples.length, 44100);
buf.copyToChannel(samples, 0);
const src = ctx.createBufferSource();
src.buffer = buf; src.connect(ctx.destination); src.start();
```

## API

| 导出 | 说明 |
|---|---|
| `synth(text, opts?)` | 把一句话合成为单声道采样，返回 `Float32Array`（范围 -1..1） |
| `toWav(samples, sampleRate = 44100)` | 把采样打包成 16 位单声道 WAV，返回 `Uint8Array` |
| `VOICES` | 内置声线 `fish`、`lumo` 的参数 |
| `VOWELS` | 五种口型，每种是两个共振峰频率（Hz） |
| `syllables(text)` | 把文字切成「一声一声」：一个汉字一声，一串英文或数字一声 |

`synth(text, opts)` 的选项：

| 选项 | 默认 | 说明 |
|---|---|---|
| `voice` | `'fish'` | `'fish'`（大肥鱼）、`'lumo'`（路墨），或传一个对象覆盖 `VOICES.fish` 里的参数 |
| `step` | 声线自带 | 每个字间隔多少秒（大肥鱼 0.13，路墨 0.16） |
| `gap` | `0.22` | 句子之间停多少秒 |
| `sampleRate` | `44100` | 采样率 |

自己捏一个声线：

```js
synth('我是新角色！', {voice: {scale: [60, 63, 65, 67, 70], formant: 1.1, chirp: 0.8}});
```

| 声线参数 | 说明 |
|---|---|
| `scale` | 音阶，MIDI 音高数组；每个字从里面挑一个 |
| `formant` | 共振峰倍率，越大越尖、越小越闷 |
| `chirp` | 每个字开头的小滑音（半音），0 为关闭 |
| `fall` | 句尾最后一个字往下落多少个半音 |
| `step` / `maxDur` / `hold` | 字间隔、单字最长时长、单字占间隔的比例 |
| `gain` | 音量 |

## 在 AI 工具里用

bibibobo 自带一个零依赖的 [MCP](https://modelcontextprotocol.io/) 服务器（`mcp.mjs`）和一个技能（`skills/bibibobo/SKILL.md`）。装上以后，可以直接对 AI 说：

> 用哔哔啵啵给这三句台词各生成一个 WAV，放到 `assets/voice/`，NPC 用路墨的声线。
>
> 给我网页里的对话框加上逐字出现的说话音效。

### Claude Code

```text
/plugin marketplace add hakihakii/bibibobo
/plugin install bibibobo@hakihakii
```

插件会同时装上 MCP 服务器和技能，需要本机有 Node。

### Codex、Cursor 等其他支持 MCP 的工具

先 `git clone` 本仓库，再把 `mcp.mjs` 配成 stdio 服务器（路径换成你的绝对路径）：

```bash
codex mcp add bibibobo -- node /绝对路径/bibibobo/mcp.mjs
```

```json
{
  "mcpServers": {
    "bibibobo": {"command": "node", "args": ["/绝对路径/bibibobo/mcp.mjs"]}
  }
}
```

### 提供的工具

| 工具 | 说明 |
|---|---|
| `bibibobo_speak` | 一句台词生成一个 WAV。参数：`text`、`voice`、`step`、`gap`、`custom`（自定义声线）、`output`（保存路径） |
| `bibibobo_speak_lines` | 一批台词各生成一个 WAV，按 `01-名字.wav`、`02-名字.wav` 保存到 `dir`，每句可以用不同声线 |

不传保存路径时，文件写到系统临时目录，AI 会在回复里告诉你路径。

## 它是怎么做的

1. **一条锯齿波。** 最普通的电子音。
2. **两个带通滤波器捏出口型。** 人说「啊」「衣」「呜」的区别，主要是两个共振峰频率不同。这里有五种口型，每种就是两个数（Hz）：`[800, 1200]`、`[400, 2200]`、`[350, 800]`、`[600, 1700]`、`[300, 2600]`。锯齿波只留下这两段，其余滤掉，听起来就像在张嘴。
3. **一个字一声。** 一个汉字算一声，一串英文或数字算一声。每个字用一个很小的哈希函数算出一个数，拿它去选音高和口型，所以同一个字永远是同一声。
4. **每个角色一组音阶。** 大肥鱼是 E5 G5 A5 B5 C6，路墨是 D4 E4 G4 A4。大肥鱼的共振峰整体乘 1.25（更尖），每个字开头还有一个很短的小滑音；路墨乘 0.9，句尾轻轻往下落。
5. **标点管语气。** 问号结尾，最后一个字往上滑 5 个半音；带感叹号，整句升高 3 个半音；省略号结尾，整句压低 3 个半音，最后一个字往下滑 4 个半音。

全部加起来不到一百行，都在 `bibibobo.js` 里，注释是中文的。

`index.html` 里嵌了一份 `bibibobo.js` 的原样拷贝。改了 `bibibobo.js` 之后运行 `node build.mjs` 同步过去。

## 和其他做法比

做「角色说话音效」常见的有这几种做法，各有取舍：

| 做法 | 优点 | 缺点 |
|---|---|---|
| 录音切片拼接（动森 Animalese 式，每个字母或音节一段录音） | 更像人声，辨识度高 | 要准备和打包音频素材；中文音节多，素材量大 |
| 一个「哔」声循环播放（Undertale 式） | 最简单，一个音效文件就够 | 每个字都一样，没有语气 |
| TTS 加变调、加速 | 能听出说的是什么 | 依赖语音引擎或在线服务，体积和延迟都大 |
| **bibibobo（合成）** | 零素材、零依赖、不联网；同一个字永远同一声，标点能改语气 | 听不出具体说了什么；音色偏电子 |

如果你想要「听得懂的台词」，用 TTS；想要「有性格的叽里咕噜」，又不想管素材，可以用 bibibobo。

## 常见问题

**怎么做动森、Undertale 那种角色说话的声音？**
最省事的办法是按字发声：每个字发一个短音，音高随字变化。bibibobo 就是这么做的，打开 [网页版](https://hakihakii.github.io/bibibobo/) 输入台词即可，想自己实现可以看上面「它是怎么做的」。

**它是 AI 配音或 TTS 吗？**
不是。没有录音，也不调用任何模型或在线服务，声音全部由代码实时合成。

**可以商用吗？要署名吗？**
MIT 协议，可以商用，拿去做视频、做桌宠、做游戏都行，不用问。按 MIT 的要求在代码里保留版权声明即可，作品里不强制署名。

**支持英文、日文吗？**
汉字一个字一声；英文和数字按「一串」算一声（`hello world` 是两声）。日文假名、韩文目前会被跳过，不出声。

**怎么调成别的声线？**
传 `voice` 对象覆盖参数：`scale` 是音阶（MIDI 音高），`formant` 越大越尖，`chirp` 是字头小滑音，`step` 是语速。想加口型，往 `VOWELS` 里加一对频率。

**能让 AI 直接帮我生成吗？**
可以。在 Claude Code 里装插件，或者在 Codex、Cursor 等工具里配上 `mcp.mjs`，见 [在 AI 工具里用](#在-ai-工具里用)。

**能在 Unity、Godot 之类的引擎里用吗？**
可以先用网页版或命令行导出 WAV 当素材；也可以照着 `bibibobo.js` 移植，核心只是一个振荡器、两个滤波器和一个哈希函数。

## 和视频里的差别

- 视频里一句台词只套一条语气规则；这里会按标点把一段话切成几句，每句各套一条，方便直接输入长句。
- 视频里说话声还过了一点混响，和配乐一起做了限幅；这里只做了软限幅，没有混响。
- 想改声线，改 `VOICES` 里的音阶和 `formant` 就行；想加口型，往 `VOWELS` 里加一对频率。

## 在哪里用到了它

- **《路墨小剧场》**：哈基科技在 [B 站](https://space.bilibili.com/3707062397700195) 更新的动画短剧，大肥鱼和路墨每一句台词都是这个声音。
- **路墨桌宠**：[路墨 Lumoswitch](https://lumoswitch.com/) 桌面客户端里的桌宠用的是同一套声线。聊天回复一个字一个字冒出来，每个字一声，可以在路墨和大肥鱼两种声线之间切换，声音在本机合成。桌宠里的版本另外加了混响和响度平衡。客户端在 [官网下载](https://lumoswitch.com/download)。

路墨是面向 AI Agent 用户的多模型 API 接入与管理平台；bibibobo 是我们做小剧场时顺手拆出来的小工具，单独开源，和路墨的账号、接口都没有关系。

## 参与贡献

欢迎提 [Issue](https://github.com/hakihakii/bibibobo/issues) 和 Pull Request：新声线、新口型、bug 修复，或者分享你用 bibibobo 做的作品都可以。

- 核心逻辑都在 `bibibobo.js`，请保持零依赖、注释用中文。
- 改了 `bibibobo.js` 之后运行 `node build.mjs`，把代码同步进 `index.html`。
- 提交前用 `node cli.mjs "测试一下？" test.wav` 听一听。
- 改了 MCP 工具或技能，记得同步更新 `README.md` 和 `README.en.md` 里的说明。

## 协议

[MIT](LICENSE)。拿去做视频、做桌宠、做游戏都可以，不用问。
