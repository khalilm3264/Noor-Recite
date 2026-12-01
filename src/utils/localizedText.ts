import type { TranslationLanguage } from '../types/quran';

export interface TranslatableEntry {
  key: string;
  text: string;
  arabic?: string;
}

/** Keep bundled study text when a verified localized edition is unavailable. */
export function useBatchTranslations(_lang: TranslationLanguage, _entries: TranslatableEntry[]) {
  return { resolve: (fallbackText: string) => fallbackText, isTranslating: false };
}
