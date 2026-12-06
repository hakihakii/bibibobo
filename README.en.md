<div align="center">

<a href="https://hakihakii.github.io/bibibobo/"><img src="assets/banner.svg" alt="bibibobo: turn a sentence into a cute character voice" width="820"></a>

**Turn any sentence into a cute "bee-bee-boo-boo" character voice.**<br>
One sawtooth wave, two band-pass filters, one blip per character. No recordings, no AI voice, zero dependencies. Works in the browser and in Node.<br>
**Dialogue blips for indie games and visual novels · voices for animation and short videos · stickers · desktop pets · typewriter effects**, like the talking sounds in Animal Crossing or Undertale. Free for commercial use.

[![Live demo](https://img.shields.io/badge/demo-try%20it%20online-FFD84D?style=flat-square&labelColor=16244A)](https://hakihakii.github.io/bibibobo/)
[![MIT](https://img.shields.io/badge/license-MIT-7CF5C6?style=flat-square&labelColor=16244A)](LICENSE)
[![Zero dependencies](https://img.shields.io/badge/dependencies-0-7CF5C6?style=flat-square&labelColor=16244A)](package.json)
[![GitHub Stars](https://img.shields.io/github/stars/hakihakii/bibibobo?style=flat-square&color=FF4D5E&labelColor=16244A)](https://github.com/hakihakii/bibibobo/stargazers)

[Live demo](https://hakihakii.github.io/bibibobo/) · [Quick start](#quick-start) · [API](#api) · [AI tools](#use-it-from-ai-tools) · [How it works](#how-it-works) · [FAQ](#faq) · [中文](README.md)

</div>

---

Maintained by [hakihakii](https://www.hakihakii.com/about) ([Lumoswitch](https://lumoswitch.com/)). It is the speaking voice of 大肥鱼 (Big Fat Fish) and 路墨 (Lumo) in our Bilibili animated series *Lumo Theater* (路墨小剧场), taken from the same code in every episode's soundtrack script.

## Features

- **Zero dependencies, one file**: the core is `bibibobo.js`, under 100 lines. Copy it into your project.
- **No assets, no network**: no audio files, no models, no online services. Everything is synthesized in real time.
- **Same character, same sound**: pitch and mouth shape are picked by hashing each character, so a line sounds the same every time.
- **Punctuation sets the mood**: `?` bends up, `!` raises the pitch, `…` lowers and falls.
- **Two built-in voices, or make your own**: Fish (high) and Lumo (low); scale, formants and speed are all tweakable.
- **Runs anywhere**: browser, Node, command line; exports standard 16-bit WAV.
- **Works with AI tools**: ships an MCP server and a Claude Code plugin, so your agent can generate sounds and wire them into your project.

## What it's for

- **Videos and animation**: give mascots and stickers a gibberish voice, export WAV, drop it into your editor.
- **Games and visual novels**: one blip per character as dialogue types out, like the talking sounds in Animal Crossing or Undertale.
- **Desktop pets and chat UIs**: let an AI reply "speak" as it appears character by character.
- **Typewriter effects and UI sounds**: anywhere text should make a sound without real voice acting.

## Quick start

### Web

Open **<https://hakihakii.github.io/bibibobo/>**, or download the repo and double-click `index.html`. Type a line, pick a voice, press 「说！」(Speak), or download the WAV. The page is a single file and works offline.

<p align="center"><a href="https://hakihakii.github.io/bibibobo/"><img src="assets/screenshot.png" alt="bibibobo web demo: type a line, pick a voice, press Speak, see the waveform" width="720"></a></p>

### Command line

```bash
git clone https://github.com/hakihakii/bibibobo.git && cd bibibobo
node cli.mjs "Hello world!" out.wav
node cli.mjs "今天吃白饭？" lumo.wav --voice lumo --step 0.2
```

### In code

Copy `bibibobo.js` into your project: one file, no dependencies.

```js
import {synth, toWav} from './bibibobo.js';

const samples = synth('没饭了？没饭了！没饭了……', {voice: 'fish'}); // Float32Array, 44.1 kHz mono
const wav = toWav(samples);                                          // Uint8Array, save as .wav
```

Play it in the browser:

```js
const ctx = new AudioContext();
const samples = synth('Hi there!', {voice: 'lumo'});
const buf = ctx.createBuffer(1, samples.length, 44100);
buf.copyToChannel(samples, 0);
const src = ctx.createBufferSource();
src.buffer = buf; src.connect(ctx.destination); src.start();
```

## API

| Export | Description |
|---|---|
| `synth(text, opts?)` | Synthesize a sentence into mono samples, returns `Float32Array` (-1..1) |
| `toWav(samples, sampleRate = 44100)` | Pack samples into a 16-bit mono WAV, returns `Uint8Array` |
| `VOICES` | Parameters of the built-in `fish` and `lumo` voices |
| `VOWELS` | Five mouth shapes, each a pair of formant frequencies (Hz) |
| `syllables(text)` | Split text into blips: one per Chinese character, one per run of letters or digits |

`synth(text, opts)` options:

| Option | Default | Description |
|---|---|---|
| `voice` | `'fish'` | `'fish'` (high), `'lumo'` (low), or an object overriding fields of `VOICES.fish` |
| `step` | per voice | Seconds between characters (fish 0.13, lumo 0.16) |
| `gap` | `0.22` | Pause between sentences, in seconds |
| `sampleRate` | `44100` | Sample rate |

Make your own voice:

```js
synth('I am a new character!', {voice: {scale: [60, 63, 65, 67, 70], formant: 1.1, chirp: 0.8}});
```

| Voice field | Description |
|---|---|
| `scale` | Scale as MIDI notes; each character picks one |
| `formant` | Formant multiplier: higher is brighter, lower is duller |
| `chirp` | Short pitch chirp at each onset (semitones), 0 to disable |
| `fall` | Semitones the last character falls at the end of a sentence |
| `step` / `maxDur` / `hold` | Character spacing, max blip length, blip length as a fraction of spacing |
| `gain` | Volume |

## Use it from AI tools

bibibobo ships a zero-dependency [MCP](https://modelcontextprotocol.io/) server (`mcp.mjs`) and a skill (`skills/bibibobo/SKILL.md`). Once installed, just ask your agent:

> Generate a bibibobo WAV for each of these three lines into `assets/voice/`, using the lumo voice for the NPC.
>
> Add typewriter talking blips to the dialogue box on my web page.

### Claude Code

```text
/plugin marketplace add hakihakii/bibibobo
/plugin install bibibobo@hakihakii
```

The plugin installs both the MCP server and the skill. Node is required.

### Codex, Cursor and other MCP clients

`git clone` this repo, then register `mcp.mjs` as a stdio server (use your absolute path):

```bash
codex mcp add bibibobo -- node /absolute/path/to/bibibobo/mcp.mjs
```

```json
{
  "mcpServers": {
    "bibibobo": {"command": "node", "args": ["/absolute/path/to/bibibobo/mcp.mjs"]}
  }
}
```

### Tools

| Tool | Description |
|---|---|
| `bibibobo_speak` | One line to one WAV. Arguments: `text`, `voice`, `step`, `gap`, `custom` (custom voice), `output` (file path) |
| `bibibobo_speak_lines` | Many lines to one WAV each, saved as `01-name.wav`, `02-name.wav` … in `dir`; each line can use its own voice |

Without an output path, files go to the system temp directory and the agent reports where.

## How it works

1. **A sawtooth wave.** The plainest electronic tone.
2. **Two band-pass filters shape a mouth.** Vowels like "ah", "ee" and "oo" differ mainly in two formant frequencies. There are five mouth shapes, each just two numbers in Hz: `[800, 1200]`, `[400, 2200]`, `[350, 800]`, `[600, 1700]`, `[300, 2600]`.
3. **One blip per character.** Each Chinese character is one blip; each run of letters or digits is one blip. A tiny hash picks pitch and mouth shape, so the same character always sounds the same.
4. **A scale per character voice.** Fish uses E5 G5 A5 B5 C6 with formants ×1.25 and a short chirp at each onset; Lumo uses D4 E4 G4 A4 with formants ×0.9 and a slight fall at the end.
5. **Punctuation sets the mood.** Ending with `?` bends the last blip up 5 semitones; `!` raises the sentence 3 semitones; ending with `…` lowers it 3 semitones and bends the last blip down 4.

All of it is under 100 lines in `bibibobo.js` (comments are in Chinese). `index.html` embeds a copy; run `node build.mjs` after editing `bibibobo.js`.

## Compared with other approaches

| Approach | Pros | Cons |
|---|---|---|
| Spliced recordings (Animalese style) | Sounds closer to a voice | Needs audio assets; many assets for Chinese syllables |
| One looping blip (Undertale style) | Simplest, one sound file | Every character sounds the same, no intonation |
| TTS with pitch/speed shift | Words are intelligible | Needs a speech engine or online service; heavier, slower |
| **bibibobo (synthesis)** | No assets, no dependencies, offline; consistent per character; punctuation changes intonation | Not intelligible; electronic timbre |

## FAQ

**How do I make Animal Crossing / Undertale style talking sounds?**
Play one short tone per character with pitch varying by character. That is exactly what bibibobo does: type your line in the [web version](https://hakihakii.github.io/bibibobo/).

**Is this AI voice or TTS?**
No. No recordings, no models, no network: the sound is synthesized by code.

**Can I use it commercially? Do I need to credit you?**
Yes, MIT licensed. Keep the license notice in the code; crediting your videos or games is not required.

**Does it support English or Japanese?**
Chinese characters are one blip each; each run of letters or digits is one blip (`hello world` is two). Japanese kana and Korean are currently skipped.

**Can an AI agent generate them for me?**
Yes. Install the Claude Code plugin, or register `mcp.mjs` in Codex, Cursor or any MCP client. See [Use it from AI tools](#use-it-from-ai-tools).

**Can I use it in Unity or Godot?**
Export WAV files from the web version or CLI, or port `bibibobo.js`: it is just an oscillator, two filters and a hash.

## Where it's used

- **Lumo Theater (路墨小剧场)**: our animated shorts on [Bilibili](https://space.bilibili.com/3707062397700195); every line from Fish and Lumo uses this voice.
- **Lumoswitch desktop pet**: the desktop pet in the [Lumoswitch](https://lumoswitch.com/) desktop app uses the same voices. Chat replies appear character by character with one blip each, switchable between Lumo and Fish, synthesized locally (the app version adds reverb and loudness balancing). [Download](https://lumoswitch.com/download).

Lumoswitch is a multi-model API access and management platform for AI agent users. bibibobo is a small tool we split out while making the series; it is open-sourced on its own and has nothing to do with Lumoswitch accounts or APIs.

## Contributing

Issues and pull requests are welcome: new voices, new mouth shapes, bug fixes, or just show us what you made with bibibobo.

- Core logic lives in `bibibobo.js`; please keep it dependency-free.
- After editing `bibibobo.js`, run `node build.mjs` to sync it into `index.html`.
- Listen before submitting: `node cli.mjs "Testing?" test.wav`.
- If you change the MCP tools or the skill, update both `README.md` and `README.en.md`.

## License

[MIT](LICENSE).
