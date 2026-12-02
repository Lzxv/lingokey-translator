export const PROVIDER_PRESETS = [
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
    id: 'gemini',
    name: 'Google Gemini',
    apiType: 'gemini',
    baseUrl: 'https://generativelanguage.googleapis.com/v1beta',
    defaultModel: 'gemini-3.8-flash',
    models: ['gemini-3.8-flash', 'gemini-4-hydrogen', 'gemini-4-neon', 'gemini-4-carbon', 'gemini-3.5-flash-lite'],
    requiresKey: true,
    docUrl: 'https://aistudio.google.com/apikey'
  },
  {
    id: 'openrouter',
    name: 'OpenRouter',
    apiType: 'openai',
    baseUrl: 'https://openrouter.ai/api/v1',
    defaultModel: 'google/gemini-3.8-flash',
    models: [
      'google/gemini-3.8-flash',
      'openai/gpt-5-mini',
      'deepseek/deepseek-flash',
      'anthropic/claude-haiku-5-5'
    ],
    requiresKey: true,
    docUrl: 'https://openrouter.ai/keys'
  },
  {
    id: 'siliconflow',
    name: 'SiliconFlow',
    apiType: 'openai',
    baseUrl: 'https://api.siliconflow.cn/v1',
    defaultModel: 'Qwen/Qwen3-32B',
    models: ['Qwen/Qwen3-32B', 'Qwen/Qwen3-8B', 'deepseek-ai/DeepSeek-V4-Flash'],
    requiresKey: true,
    docUrl: 'https://cloud.siliconflow.cn/account/ak'
  },
  {
    id: 'ollama',
    name: 'Ollama (Local)',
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
  { code: 'ja', label: '日本語' }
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
  activeProfileId: 'profile-default',
  profiles: [
    {
      id: 'profile-default',
      name: 'OpenAI (Default)',
      presetId: 'openai',
      apiType: 'openai',
      baseUrl: 'https://api.openai.com/v1',
      apiKey: '',
      model: 'gpt-5-mini',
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
