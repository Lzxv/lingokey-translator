# TransMint

**Lightweight, Privacy-First Bilingual AI Translator Extension (BYOK)** for Chrome & Edge (Manifest V3).

Translate webpages and selected text using **Chrome/Edge Built-in On-Device AI** or your own official API keys (**Google Gemini Free Tier, Groq, Cerebras, DeepL API Free, OpenRouter, DeepSeek, OpenAI, Anthropic Claude, SiliconFlow, local Ollama**, or any OpenAI-compatible endpoint) — zero proxy servers, zero tracking, zero external runtime dependencies.

[简体中文说明](#简体中文)

---

## Features

- **Flexible Translation Engines**:
  - **Browser Built-in On-Device AI (`Translator` API)**: Free, offline translation directly inside supported Chrome/Edge browsers, with hover **`✨`** one-click LLM refinement per paragraph.
  - **Official Free-Tier & BYOK APIs**: Native support for **Google Gemini** (Free Tier & Pro), **Groq** (Free Tier), **Cerebras** (Free Tier), **DeepL Official API** (Free 500k chars/mo & Pro), **OpenRouter** (Free & Paid), **DeepSeek**, **OpenAI**, **Anthropic Claude**, **SiliconFlow**, **local Ollama**, and any custom OpenAI-compatible endpoint.
- **Live Model Fetch Picker**: Up-to-date presets plus one-click **Fetch Models** with an instant dropdown selector.
- **Multiple Saved Profiles**: Save multiple providers/models and switch in one click, with built-in connection latency testing.
- **Three Translation Modes**:
  - **Streaming Selection Translate (`Alt+Q`)**: Floating trigger icon + Shadow DOM isolated card with real-time SSE streaming.
  - **Immersive Bilingual Page Translate (`Alt+T`)**: Batched, concurrent side-by-side webpage translation that skips code blocks and navigation bars, with show/hide toggle.
  - **Quick Popup Translator**: Translate pasted text directly from the toolbar popup.
- **Local LRU Translation Cache**: Caches translated segments locally to save repeated token usage.
- **Multilingual UI (8 Languages)**: Supports English, 简体中文, 繁體中文, 日本語, Deutsch, Español, Français, and Русский.

## Installation

### Option 1: Download from Releases
1. Download the latest `transmint-v*.zip` from [GitHub Releases](https://github.com/Lzxv/lingokey-translator/releases) and unzip it.
2. Open `chrome://extensions/` (or `edge://extensions/`) and enable **Developer mode**.
3. Click **Load unpacked** and select the unzipped folder.

### Option 2: Build from Source
Requires Node.js 20+ (zero `npm install` dependencies required):

```bash
npm test
npm run build
npm run pack
```

## Privacy & Trademark Notice

All API keys, profiles, preferences, and translation caches are stored exclusively in your browser's `chrome.storage.local`. Translation requests are sent directly from your browser to the official API endpoint you configure.

*All third-party product names and APIs (OpenAI, DeepSeek, Anthropic, Google, DeepL, Groq, etc.) are trademarks of their respective owners. TransMint is an independent open-source tool and is not affiliated with or endorsed by them.*

## License

[MIT](./LICENSE)

---

<a id="简体中文"></a>
## 简体中文

**TransMint** 是一款轻量、零外部依赖、隐私优先（BYOK）的 Chrome / Edge（Manifest V3）双语翻译扩展。所有 API Key 仅存储在本地浏览器，直连你指定的官方服务商。

### 核心特性

- **多引擎自由接入**：
  - 支持 **Chrome / Edge 端侧离线 `Translator` API**（官方内置、免费离线），配合单段悬停 **`✨`** 按钮按需调用大模型精翻。
  - 原生支持 **DeepL 官方 API Free**（每月 50 万字符免费额度）、**Google Gemini 免费层**、**Groq / Cerebras 免费层**、**OpenRouter `:free`**、**本地 Ollama** 以及 DeepSeek、OpenAI、Anthropic Claude、硅基流动和任意自定义 OpenAI 兼容接口。
- **一键拉取模型下拉选择**：内置最新主力模型预设，支持一键从服务商接口拉取全部可用模型并通过下拉框点选。
- **三种翻译体验**：划词流式翻译（`Alt+Q`）、沉浸式双语网页对照（`Alt+T`）、弹窗快捷翻译。
- **本地 LRU 缓存 & 八国语言界面**：内置 English、简体中文、繁體中文、日本語、Deutsch、Español、Français、Русский。

*免责声明：文中提及的第三方产品与接口名称均归其各自商标所有者所有，TransMint 为独立开源工具，与上述厂商无隶属或背书关系。*
