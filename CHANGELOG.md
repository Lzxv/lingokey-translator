# Changelog

## [1.2.1] - 2026-12-04

### Added
- **Expanded to 8 UI & Store Languages**: Added full German (`de`), Spanish (`es`), French (`fr`), and Russian (`ru`) translations across Chrome `_locales`, popup, options, content UI, and context menus.

## [1.2.0] - 2026-12-04

### Changed
- **Brand Renamed to TransMint**: Rebranded from LingoKey to **TransMint** across manifest, 4-language `_locales`, UI, icons (new mint-teal palette), and documentation to avoid trademark collisions.
- **Streamlined Translation Engines**: Removed undocumented third-party endpoints (`edge.microsoft.com` and `translate.googleapis.com`) in favor of browser-native `Translator` API and official BYOK APIs.
- **Added Official DeepL API Support (`apiType: 'deepl'`)**: Supports official DeepL API Free (500,000 chars/month free tier) and DeepL Pro (`/v2/translate`) alongside Chrome/Edge Built-in On-Device AI and official BYOK LLM free tiers.
- **Trademark Disclaimer**: Added standard third-party trademark notice to README, landing page, and privacy policy.

## [1.1.0] - 2026-12-03

### Added
- **Zero-Cost Free Translation Engines**: Built-in support for Microsoft Free batch translation, Google Free translation, and Chrome/Edge on-device `Translator` API (with automatic fallback), enabling zero-config out-of-the-box translation.
- **Hybrid Dual-Engine Mode + On-Demand `✨` LLM Refine**: Use free engines for full-page bilingual reading (0 token cost) and click the hover `✨` button on any paragraph to refine it on demand with your configured LLM.
- **Free & Low-Cost LLM Presets**: Added Groq (Free Tier), Cerebras (Free Tier), Google Gemini Free Tier, and OpenRouter `:free` model presets alongside Ollama local models.

### Fixed
- **Interactive Model Picker Dropdown**: Added a dedicated model `<select>` picker right below the Model ID input after clicking **Fetch Models**, fixing native `<datalist>` filtering so all fetched models can be selected directly in one click.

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
