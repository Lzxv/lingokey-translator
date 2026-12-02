# LingoKey

**Privacy-first, Bring-Your-Own-Key (BYOK) LLM Browser Translation Extension** for Chrome & Edge (Manifest V3).

Use your own API keys with OpenAI, DeepSeek, Anthropic Claude, Google Gemini, OpenRouter, SiliconFlow, local Ollama, or any OpenAI-compatible endpoint — zero proxy servers, zero tracking, zero external runtime dependencies.

[简体中文说明](#简体中文)

---

## Features

- **Multi-Provider BYOK Support**:
  - OpenAI-compatible APIs (OpenAI, DeepSeek, OpenRouter, SiliconFlow, local Ollama, custom gateways)
  - Anthropic Claude native `/v1/messages` API
  - Google Gemini native `generateContent` / `streamGenerateContent` API
- **Up-to-Date Model Presets + Live Model Fetch**: Built-in presets (`gpt-5-mini`, `deepseek-flash`, `claude-haiku-5-5`, `gemini-3.8-flash`, etc.) plus a one-click **Fetch Models** button to sync available models directly from your provider.
- **Multiple Saved Profiles**: Save multiple providers/models and switch in one click from the popup, with built-in connection latency testing.
- **Three Translation Modes**:
  - **Streaming Selection Translate (`Alt+Q`)**: Floating trigger icon + Shadow DOM isolated card with real-time SSE streaming.
  - **Immersive Bilingual Page Translate (`Alt+T`)**: Batched, concurrent side-by-side webpage translation that skips code blocks and navigation bars, with show/hide toggle.
  - **Quick Popup Translator**: Translate pasted text directly from the toolbar popup.
- **Local LRU Translation Cache**: Caches translated segments locally to reduce repeated token usage.
- **Multilingual UI**: Supports English, 简体中文, 繁體中文, and 日本語 (auto-detected or manually selectable).

## Installation

### Option 1: Download from Releases
1. Download the latest `lingokey-v*.zip` from [GitHub Releases](https://github.com/Lzxv/lingokey-translator/releases) and unzip it.
2. Open `chrome://extensions/` (or `edge://extensions/`) and enable **Developer mode**.
3. Click **Load unpacked** and select the unzipped folder.

### Option 2: Build from Source
Requires Node.js 20+ (zero `npm install` dependencies required):

```bash
git clone https://github.com/Lzxv/lingokey-translator.git
cd lingokey-translator

# Run unit tests
npm test

# Build extension into dist/
npm run build

# Build and pack zip archive
npm run pack
```

Load the generated `dist/` folder via **Load unpacked** in `chrome://extensions/`.

## Privacy

All API keys, provider profiles, preferences, and translation caches are stored exclusively in your browser's `chrome.storage.local`. Translation requests are sent directly from your browser to the LLM endpoint you configure.

## License

[MIT](./LICENSE)

---

<a id="简体中文"></a>
## 简体中文

**LingoKey** 是一款零外部依赖、隐私优先（BYOK）的 Chrome / Edge（Manifest V3）大模型翻译插件。所有 API Key 仅存储在本地浏览器，直连你指定的大模型服务商。

### 核心特性

- **多模型协议原生支持**：OpenAI 兼容接口（OpenAI、DeepSeek、OpenRouter、硅基流动、Ollama 本地模型及任意兼容中转）、Anthropic Claude 与 Google Gemini。
- **最新模型预设 + 一键拉取模型列表**：内置主流模型预设，并支持直接从服务商 `/models` 接口拉取最新可用模型。
- **多配置管理与连通性测试**：可保存多套模型配置在弹窗中一键切换，内置延迟诊断与自定义请求头。
- **三种翻译体验**：
  - **划词流式翻译（`Alt+Q` / 右键菜单）**：Shadow DOM 隔离浮窗，SSE 实时流式输出。
  - **沉浸式双语网页翻译（`Alt+T`）**：批量并发双语对照，自动跳过代码块与导航栏，支持一键隐藏/恢复。
  - **弹窗快捷翻译**：点击工具栏图标即可粘贴翻译。
- **本地 LRU 缓存**：减少重复段落的 Token 消耗。
- **多语言界面**：内置 English、简体中文、繁體中文、日本語，自动跟随浏览器语言并支持手动切换。

### 本地安装与构建

项目基于 Node.js 20+，无需安装任何第三方 npm 依赖：

```bash
# 运行单元测试
npm test

# 构建扩展到 dist/
npm run build

# 构建并打包 zip
npm run pack
```

在 `chrome://extensions/`（或 `edge://extensions/`）中开启**开发者模式**，点击**加载已解压的扩展程序**并选择 `dist/` 目录即可使用。
