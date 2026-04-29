// =============================================================================
// Browser-side text translation via the existing Anthropic Messages client.
//
// Used by the in-page "Explain" popover to translate plain-language viz
// summaries into the user's chosen language. Falls back to the original
// English text on any error so the popover never goes blank.
// =============================================================================
import { streamChat } from './claude';
import { hasAnthropic } from './env';

export interface Language {
  code: string;
  /** Native-script display name. */
  label: string;
  /** English name passed to the LLM for unambiguous targeting. */
  english: string;
  /** ISO 639-1 hint for ElevenLabs. */
  bcp47: string;
}

/** Source language plus the ten supported targets. */
export const LANGUAGES: Language[] = [
  { code: 'en', label: 'EN',     english: 'English',                        bcp47: 'en' },
  { code: 'es', label: 'ES',     english: 'Spanish',                        bcp47: 'es' },
  { code: 'fr', label: 'FR',     english: 'French',                         bcp47: 'fr' },
  { code: 'de', label: 'DE',     english: 'German',                         bcp47: 'de' },
  { code: 'pt', label: 'PT',     english: 'Portuguese (Brazil)',            bcp47: 'pt' },
  { code: 'it', label: 'IT',     english: 'Italian',                        bcp47: 'it' },
  { code: 'zh', label: '中',     english: 'Mandarin Chinese (Simplified)',  bcp47: 'zh' },
  { code: 'ja', label: '日',     english: 'Japanese',                       bcp47: 'ja' },
  { code: 'hi', label: 'हिं',    english: 'Hindi',                          bcp47: 'hi' },
  { code: 'ar', label: 'عر',     english: 'Arabic (Modern Standard)',       bcp47: 'ar' },
  { code: 'ru', label: 'RU',     english: 'Russian',                        bcp47: 'ru' },
];

export function findLanguage(code: string): Language | undefined {
  return LANGUAGES.find((l) => l.code === code);
}

const cache = new Map<string, string>();

function cacheKey(code: string, text: string): string {
  return `${code}::${text}`;
}

/**
 * Translates `text` into the language identified by `targetCode`. Returns the
 * source text untouched when targeting English, when no Anthropic key is
 * configured, or when the API errors. Cached in-memory across calls.
 */
export async function translate(
  text: string,
  targetCode: string,
  signal?: AbortSignal,
): Promise<string> {
  if (targetCode === 'en' || !text || !text.trim()) return text;
  const key = cacheKey(targetCode, text);
  const cached = cache.get(key);
  if (cached) return cached;

  if (!hasAnthropic()) return text;

  const lang = findLanguage(targetCode);
  if (!lang) return text;

  const system = [
    `You are a translation engine. Translate the user's text into ${lang.english}.`,
    'Return ONLY the translation — no preamble, no quotation marks, no commentary.',
    'Preserve sentence structure, technical refining/oil-and-gas terminology, and proper nouns.',
    'Numbers, units (bbl, $/bbl, %, σ), and product names (3-2-1, WTI, Brent, RBOB, ULSD, jet) stay as-is.',
  ].join(' ');

  try {
    let out = '';
    for await (const chunk of streamChat({
      system,
      messages: [{ role: 'user', content: text }],
      maxTokens: 1024,
      signal,
    })) {
      out += chunk;
    }
    const trimmed = out.trim();
    if (trimmed.length === 0) return text;
    cache.set(key, trimmed);
    return trimmed;
  } catch {
    return text;
  }
}
