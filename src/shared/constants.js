export const PAGE_ENGINES = [
  { id: 'chrome-builtin', labelKey: 'engineChromeBuiltin' },
  { id: 'llm', labelKey: 'engineLlm' }
];

export const PROVIDER_PRESETS = [
  {
    id: 'gemini',
    name: 'Google Gemini (Free Tier)',
    apiType: 'gemini',
    baseUrl: 'https://generativelanguage.googleapis.com/v1beta',
    defaultModel: 'gemini-3.8-flash',
    models: ['gemini-3.8-flash', 'gemini-3.5-flash-lite', 'gemini-4-hydrogen', 'gemini-4-neon', 'gemini-4-carbon'],
    requiresKey: true,
    docUrl: 'https://aistudio.google.com/apikey'
  },
  {
    id: 'groq',
    name: 'Groq (Free Tier)',
    apiType: 'openai',
    baseUrl: 'https://api.groq.com/openai/v1',
    defaultModel: 'llama-3.3-70b-versatile',
    models: ['llama-3.3-70b-versatile', 'qwen/qwen3-32b', 'llama-3.1-8b-instant'],
    requiresKey: true,
    docUrl: 'https://console.groq.com/keys'
  },
  {
    id: 'cerebras',
    name: 'Cerebras (Free Tier)',
    apiType: 'openai',
    baseUrl: 'https://api.cerebras.ai/v1',
    defaultModel: 'qwen-3-32b',
    models: ['qwen-3-32b', 'llama-3.3-70b', 'llama3.1-8b'],
    requiresKey: true,
    docUrl: 'https://cloud.cerebras.ai'
  },
  {
    id: 'deepl-free',
    name: 'DeepL API Free (500k/mo)',
    apiType: 'deepl',
    baseUrl: 'https://api-free.deepl.com/v2',
    defaultModel: 'deepl-free',
    models: ['deepl-free', 'deepl-pro'],
    requiresKey: true,
    docUrl: 'https://www.deepl.com/pro-api'
  },
  {
    id: 'openrouter',
    name: 'OpenRouter (Free / Paid)',
    apiType: 'openai',
    baseUrl: 'https://openrouter.ai/api/v1',
    defaultModel: 'google/gemini-3.8-flash:free',
    models: [
      'google/gemini-3.8-flash:free',
      'deepseek/deepseek-flash:free',
      'qwen/qwen3-32b:free',
      'openai/gpt-5-mini',
      'anthropic/claude-haiku-5-5'
    ],
    requiresKey: true,
    docUrl: 'https://openrouter.ai/keys'
  },
  {
    id: 'deepseek',
    name: 'DeepSeek',
    apiType: 'openai',
    baseUrl: 'https://api.deepseek.com/v1',
    defaultModel: 'deepseek-flash',
    models: ['deepseek-flash', 'deepseek-v4-pro'],
    requiresKey: true,
    docUrl: 'https://platform.deepseek.com/api_keys'
  },
  {
    id: 'openai',
    name: 'OpenAI',
    apiType: 'openai',
    baseUrl: 'https://api.openai.com/v1',
    defaultModel: 'gpt-5-mini',
    models: ['gpt-5-mini', 'gpt-5-nano', 'gpt-5', 'gpt-4.1-mini', 'gpt-4.1'],
    requiresKey: true,
    docUrl: 'https://platform.openai.com/api-keys'
  },
  {
    id: 'anthropic',
    name: 'Anthropic Claude',
    apiType: 'anthropic',
    baseUrl: 'https://api.anthropic.com/v1',
    defaultModel: 'claude-haiku-5-5',
    models: ['claude-haiku-5-5', 'claude-sonnet-5-5', 'claude-opus-5-5'],
    requiresKey: true,
    docUrl: 'https://console.anthropic.com/settings/keys'
  },
  {
    id: 'siliconflow',
    name: 'SiliconFlow',
    apiType: 'openai',
    baseUrl: 'https://api.siliconflow.cn/v1',
    defaultModel: 'Qwen/Qwen3-8B',
    models: ['Qwen/Qwen3-8B', 'Qwen/Qwen3-32B', 'deepseek-ai/DeepSeek-V4-Flash'],
    requiresKey: true,
    docUrl: 'https://cloud.siliconflow.cn/account/ak'
  },
  {
    id: 'ollama',
    name: 'Ollama (Local Free)',
    apiType: 'openai',
    baseUrl: 'http://localhost:11434/v1',
    defaultModel: 'qwen3:8b',
    models: ['qwen3:8b', 'gemma3:4b', 'llama3.3:latest'],
    requiresKey: false,
    docUrl: 'https://ollama.com'
  },
  {
    id: 'custom',
    name: 'Custom OpenAI-Compatible',
    apiType: 'openai',
    baseUrl: 'https://api.example.com/v1',
    defaultModel: 'gpt-5-mini',
    models: [],
    requiresKey: true,
    docUrl: ''
  }
];

export const UI_LANGUAGES = [
  { code: 'auto', label: 'Auto (Browser)' },
  { code: 'en', label: 'English' },
  { code: 'zh-CN', label: '简体中文' },
  { code: 'zh-TW', label: '繁體中文' },
  { code: 'ja', label: '日本語' },
  { code: 'de', label: 'Deutsch' },
  { code: 'es', label: 'Español' },
  { code: 'fr', label: 'Français' },
  { code: 'ru', label: 'Русский' }
];

export const LANGUAGES = [
  { code: 'auto', label: 'Auto Detect', enLabel: 'Auto Detect', i18nKey: 'langAuto' },
  { code: 'zh-CN', label: '简体中文', enLabel: 'Simplified Chinese' },
  { code: 'zh-TW', label: '繁體中文', enLabel: 'Traditional Chinese' },
  { code: 'en', label: 'English', enLabel: 'English' },
  { code: 'ja', label: '日本語', enLabel: 'Japanese' },
  { code: 'ko', label: '한국어', enLabel: 'Korean' },
  { code: 'fr', label: 'Français', enLabel: 'French' },
  { code: 'de', label: 'Deutsch', enLabel: 'German' },
  { code: 'es', label: 'Español', enLabel: 'Spanish' },
  { code: 'ru', label: 'Русский', enLabel: 'Russian' }
];

export const TRANSLATION_STYLES = [
  {
    id: 'natural',
    labelKey: 'styleNatural',
    descKey: 'styleNaturalDesc',
    instruction: 'Translate naturally and idiomatically while preserving the original meaning and tone.'
  },
  {
    id: 'technical',
    labelKey: 'styleTechnical',
    descKey: 'styleTechnicalDesc',
    instruction: 'Translate accurately for a technical audience. Keep code identifiers, API names, CLI flags, and widely accepted technical terms intact.'
  },
  {
    id: 'academic',
    labelKey: 'styleAcademic',
    descKey: 'styleAcademicDesc',
    instruction: 'Use formal, precise academic register. Maintain logical nuance and domain terminology.'
  },
  {
    id: 'concise',
    labelKey: 'styleConcise',
    descKey: 'styleConciseDesc',
    instruction: 'Translate concisely and closely to the source structure for side-by-side comprehension.'
  }
];

export const DEFAULT_SETTINGS = {
  uiLang: 'auto',
  pageEngine: 'llm', // 'chrome-builtin' | 'llm'
  selectionEngine: 'llm', // 'llm' | 'chrome-builtin'
  activeProfileId: 'profile-default',
  profiles: [
    {
      id: 'profile-default',
      name: 'Gemini Flash (Free Tier)',
      presetId: 'gemini',
      apiType: 'gemini',
      baseUrl: 'https://generativelanguage.googleapis.com/v1beta',
      apiKey: '',
      model: 'gemini-3.8-flash',
      temperature: 0.2,
      customHeaders: ''
    }
  ],
  sourceLang: 'auto',
  targetLang: 'zh-CN',
  style: 'natural',
  customSystemPrompt: '',
  enableSelectionButton: true,
  enableCache: true,
  concurrency: 3,
  bilingualStyle: 'subtle',
  excludedDomains: ['localhost', '127.0.0.1']
};
