# Changelog

## [1.0.0] - 2026-12-02

### Added
- **BYOK Multi-Provider LLM Support**: Native adapters for OpenAI-compatible APIs (OpenAI, DeepSeek, OpenRouter, SiliconFlow, Ollama, custom endpoints), Anthropic Claude, and Google Gemini.
- **Up-to-Date Model Presets & Live Model Fetch**: Built-in 2026 model presets (`gpt-5-mini`, `deepseek-flash`, `claude-haiku-5-5`, `gemini-3.8-flash`, etc.) plus one-click `Fetch Models` from provider `/models` endpoints.
- **Three Translation Modes**:
  - Selection floating icon & Shadow DOM SSE streaming translation card (`Alt+Q`).
  - Immersive bilingual webpage translation with smart block extraction, batching, concurrency control, and show/hide toggle (`Alt+T`).
  - Popup quick translator with active profile/language/style switchers.
- **Full Internationalization (i18n)**: Chrome `_locales` (`en`, `zh_CN`, `zh_TW`, `ja`) and runtime UI language switcher.
- **Local LRU Translation Cache**: Saves repeated API tokens with hit-rate statistics.
- **Zero-Dependency Build & Landing Page**: Pure Node 20+ build pipeline, unit tests, and multilingual static landing + privacy policy pages in `landing/`.
