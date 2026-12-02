import { LANGUAGES, TRANSLATION_STYLES } from './constants.js';

export function getLanguageName(code) {
  const found = LANGUAGES.find((l) => l.code === code);
  return found ? found.enLabel : code;
}

export function getStyleInstruction(styleId) {
  const found = TRANSLATION_STYLES.find((s) => s.id === styleId);
  return found ? found.instruction : TRANSLATION_STYLES[0].instruction;
}

export function buildSinglePrompt({ text, sourceLang = 'auto', targetLang = 'zh-CN', style = 'natural', customSystemPrompt = '' }) {
  const targetName = getLanguageName(targetLang);
  const sourceClause =
    sourceLang && sourceLang !== 'auto'
      ? `from ${getLanguageName(sourceLang)} `
      : '';

  const baseSystem = customSystemPrompt?.trim()
    ? customSystemPrompt.trim()
    : [
        `You are a professional translator.`,
        `Translate the user's text ${sourceClause}into ${targetName}.`,
        getStyleInstruction(style),
        `Output ONLY the translation without explanations, quotes, or markdown wrappers unless present in the original text.`,
        `If the text is already in ${targetName}, return it as-is.`
      ].join(' ');

  return {
    system: baseSystem,
    user: text
  };
}

export const BATCH_SEPARATOR = '<<<LK_SEG_';

export function buildBatchPrompt({ texts, sourceLang = 'auto', targetLang = 'zh-CN', style = 'natural', customSystemPrompt = '' }) {
  const targetName = getLanguageName(targetLang);
  const sourceClause =
    sourceLang && sourceLang !== 'auto'
      ? `from ${getLanguageName(sourceLang)} `
      : '';

  const system = [
    customSystemPrompt?.trim() ||
      `You are a professional translator. Translate each segment ${sourceClause}into ${targetName}. ${getStyleInstruction(style)}`,
    `CRITICAL FORMAT RULE: Input segments are delimited by markers like ${BATCH_SEPARATOR}0>>>, ${BATCH_SEPARATOR}1>>>, etc.`,
    `You MUST output every translated segment prefixed with its exact corresponding marker (${BATCH_SEPARATOR}0>>>, ${BATCH_SEPARATOR}1>>>, ...).`,
    `Do not add commentary, numbering, or extra markers. Preserve the exact number of segments.`
  ].join('\n');

  const user = texts.map((t, i) => `${BATCH_SEPARATOR}${i}>>>\n${t}`).join('\n\n');
  return { system, user };
}

export function parseBatchResponse(rawText, expectedCount) {
  const results = new Array(expectedCount).fill('');
  if (!rawText) return results;

  const regex = /<<<LK_SEG_(\d+)>>>\s*([\s\S]*?)(?=<<<LK_SEG_\d+>>>|$)/g;
  let match;
  let matchedCount = 0;

  while ((match = regex.exec(rawText)) !== null) {
    const idx = Number(match[1]);
    if (idx >= 0 && idx < expectedCount) {
      results[idx] = match[2].trim();
      matchedCount++;
    }
  }

  // Fallback: if single item and model omitted marker
  if (matchedCount === 0 && expectedCount === 1) {
    results[0] = rawText.trim();
  }

  return results;
}
